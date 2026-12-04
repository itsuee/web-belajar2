import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  BookOpen,
  Compass,
  Layers,
  MessageCircle,
  Pause,
  PenTool,
  Play,
} from 'lucide-react';
import type {
  InputWorkspaceMode,
  LensImageAttachment,
  LensSolution,
  NoteAttachment,
  StudyPackage,
  StudyTab,
  UserStudyProfile,
} from './types/study';
import {
  DEFAULT_ENCOURAGEMENT_NOTE,
  getDefaultAutostartProfile,
  parseStudyProfile,
  safeGetStorageItem,
  safeSetStorageItem,
} from './utils/studyLogic';
import {
  normalizeFlashcards,
  normalizeLensSolution,
  normalizeMindmap,
  normalizeQuizQuestions,
  normalizeStudyPackage,
} from './utils/studyNormalizer';
import { postStudyApi } from './utils/apiClient';
import { SAMPLE_STUDY_PACKAGE } from './data/sampleLesson';
import { SAMPLE_LENS_SOLUTION } from './data/sampleLens';
import { AmbientBlushBackdrop } from './components/AmbientBlushBackdrop';
import { OnboardingCard } from './components/OnboardingCard';
import { HeaderBar } from './components/HeaderBar';
import { StudyInputPanel } from './components/StudyInputPanel';
import { StudyLoadingState } from './components/StudyLoadingState';
import { LessonSummaryTab } from './components/LessonSummaryTab';
import { MindmapTab } from './components/MindmapTab';
import { FlashcardsTab } from './components/FlashcardsTab';
import { PracticeQuizTab } from './components/PracticeQuizTab';
import { ChatAiPanel } from './components/ChatAiPanel';
import { LensSolutionView } from './components/LensSolutionView';
import { EncouragementModal } from './components/EncouragementModal';

const PROFILE_STORAGE_KEY = 'lembar_belajar_profile_v1';
const NOTE_STORAGE_KEY = 'lembar_belajar_note_v1';
const EASE_CALM = [0.22, 1, 0.36, 1] as const;

interface GeneratePayload {
  topic: string;
  focus?: string;
  notesText?: string;
  youtubeUrl?: string;
  youtubeTitle?: string;
  youtubeTranscript?: string;
  attachment?: NoteAttachment | null;
}

function buildLessonSummaryText(pkg: StudyPackage): string {
  const parts: string[] = [];
  if (pkg.overview?.bigPicture) {
    parts.push(`Gambaran Umum: ${pkg.overview.bigPicture}`);
  }
  if (pkg.studyNotes && pkg.studyNotes.length > 0) {
    parts.push(
      `Isi Catatan:\n${pkg.studyNotes
        .map((n) => `- ${n.label}: ${n.content}`)
        .join('\n')}`
    );
  }
  if (pkg.sections.length > 0) {
    parts.push(
      `Ringkasan Bagian:\n${pkg.sections
        .map((s) => `- ${s.heading}: ${s.keyTakeaway || s.paragraphs[0] || ''}`)
        .join('\n')}`
    );
  }
  return parts.join('\n\n').slice(0, 5200);
}

export default function App() {
  const [profile, setProfile] = useState<UserStudyProfile | null>(() => {
    const saved = parseStudyProfile(safeGetStorageItem(PROFILE_STORAGE_KEY));
    if (saved) return saved;

    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      const autostartProfile = getDefaultAutostartProfile();
      safeSetStorageItem(
        PROFILE_STORAGE_KEY,
        JSON.stringify(autostartProfile)
      );
      return autostartProfile;
    }
    return null;
  });

  const [isEditingProfile, setIsEditingProfile] = useState(false);

  const [encouragementNote, setEncouragementNote] = useState<string>(() => {
    const savedNote = safeGetStorageItem(NOTE_STORAGE_KEY);
    return savedNote && savedNote.trim()
      ? savedNote
      : DEFAULT_ENCOURAGEMENT_NOTE;
  });
  const [isNoteModalOpen, setIsNoteModalOpen] = useState(false);
  const [isAmbientPaused, setIsAmbientPaused] = useState(false);

  const [inputMode, setInputMode] = useState<InputWorkspaceMode>('materi');
  const [activeTab, setActiveTab] = useState<StudyTab>('materi');
  const [studyPackage, setStudyPackage] = useState<StudyPackage | null>(null);
  const [lessonKey, setLessonKey] = useState<string>('');
  const [lensSolution, setLensSolution] = useState<LensSolution | null>(null);
  const [lensKey, setLensKey] = useState<string>('');

  const [isLoading, setIsLoading] = useState(false);
  const [loadingMode, setLoadingMode] = useState<'materi' | 'lensa'>('materi');
  const [loadingTopic, setLoadingTopic] = useState('');
  const [apiError, setApiError] = useState<string | null>(null);
  const [isRegeneratingCards, setIsRegeneratingCards] = useState(false);
  const [isRegeneratingQuiz, setIsRegeneratingQuiz] = useState(false);
  const [lastPayload, setLastPayload] = useState<GeneratePayload | null>(null);
  const [lastLensPayload, setLastLensPayload] = useState<{
    image: LensImageAttachment;
    extraQuestion?: string;
  } | null>(null);
  const [lastRequestType, setLastRequestType] = useState<'materi' | 'lensa'>('materi');

  const activeRequestRef = useRef<AbortController | null>(null);
  const regenCardsAbortRef = useRef<AbortController | null>(null);
  const regenQuizAbortRef = useRef<AbortController | null>(null);
  const lessonKeyRef = useRef<string>(lessonKey);
  lessonKeyRef.current = lessonKey;

  const cancelRegenerationRequests = () => {
    if (regenCardsAbortRef.current) {
      regenCardsAbortRef.current.abort();
      regenCardsAbortRef.current = null;
    }
    if (regenQuizAbortRef.current) {
      regenQuizAbortRef.current.abort();
      regenQuizAbortRef.current = null;
    }
    setIsRegeneratingCards(false);
    setIsRegeneratingQuiz(false);
  };

  const cancelActiveRequest = () => {
    if (activeRequestRef.current) {
      activeRequestRef.current.abort();
      activeRequestRef.current = null;
    }
    cancelRegenerationRequests();
  };

  useEffect(() => {
    return () => {
      cancelActiveRequest();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (profile) {
      safeSetStorageItem(PROFILE_STORAGE_KEY, JSON.stringify(profile));
    }
  }, [profile]);

  const handleSaveProfile = (nextProfile: UserStudyProfile) => {
    setProfile(nextProfile);
    setIsEditingProfile(false);
  };

  const handleSaveNote = (newNote: string) => {
    setEncouragementNote(newNote);
    safeSetStorageItem(NOTE_STORAGE_KEY, newNote);
  };

  const handleGenerateStudy = async (payload: GeneratePayload) => {
    cancelActiveRequest();
    const controller = new AbortController();
    activeRequestRef.current = controller;

    setInputMode('materi');
    setLastRequestType('materi');
    setLastPayload(payload);
    setIsLoading(true);
    setLoadingMode('materi');
    setApiError(null);
    setLoadingTopic(
      payload.topic ||
        payload.youtubeTitle ||
        payload.attachment?.fileName ||
        payload.youtubeUrl ||
        ''
    );

    try {
      const data = await postStudyApi<StudyPackage>(
        '/api/study/generate',
        {
          topic: payload.topic,
          focus: payload.focus,
          notesText: payload.notesText,
          youtubeUrl: payload.youtubeUrl,
          youtubeTitle: payload.youtubeTitle,
          youtubeTranscript: payload.youtubeTranscript,
          fileBase64: payload.attachment?.base64Data,
          fileMimeType: payload.attachment?.mimeType,
          fileName: payload.attachment?.fileName,
        },
        undefined,
        { signal: controller.signal }
      );

      if (controller.signal.aborted || activeRequestRef.current !== controller) {
        return;
      }

      const normalized = normalizeStudyPackage(data, {
        topic:
          payload.topic ||
          payload.youtubeTitle ||
          payload.attachment?.fileName,
        focus: payload.focus,
      });

      if (!normalized) {
        throw new Error(
          'Maaf, materi belum berhasil dirangkum. Coba ulangi sebentar lagi ya.'
        );
      }

      setLensSolution(null);
      setStudyPackage(normalized);
      setLessonKey(`${normalized.title}-${Date.now()}`);
      setActiveTab('materi');
    } catch (err) {
      if (
        controller.signal.aborted ||
        (err instanceof Error && err.name === 'AbortError')
      ) {
        return;
      }
      if (activeRequestRef.current === controller) {
        setApiError(
          err instanceof Error
            ? err.message
            : 'Terjadi gangguan jaringan saat menyiapkan materi.'
        );
      }
    } finally {
      if (activeRequestRef.current === controller) {
        activeRequestRef.current = null;
        setIsLoading(false);
      }
    }
  };

  const handleSolveLens = async (payload: {
    image: LensImageAttachment;
    extraQuestion?: string;
  }) => {
    cancelActiveRequest();
    const controller = new AbortController();
    activeRequestRef.current = controller;

    setInputMode('lensa');
    setLastRequestType('lensa');
    setLastLensPayload(payload);
    setIsLoading(true);
    setLoadingMode('lensa');
    setApiError(null);
    setLoadingTopic(payload.image.fileName);

    try {
      const data = await postStudyApi<LensSolution>(
        '/api/study/lens',
        {
          imageBase64: payload.image.base64Data,
          imageMimeType: payload.image.mimeType,
          extraQuestion: payload.extraQuestion,
        },
        undefined,
        { signal: controller.signal }
      );

      if (controller.signal.aborted || activeRequestRef.current !== controller) {
        return;
      }

      const normalized = normalizeLensSolution(data);
      if (!normalized) {
        throw new Error(
          'Maaf, soal di foto belum berhasil terbaca. Coba ambil ulang agar lebih jelas ya.'
        );
      }

      setStudyPackage(null);
      setLensSolution({
        ...normalized,
        imagePreviewUrl: payload.image.previewDataUrl,
      });
      setLensKey(`lens-${Date.now()}`);
    } catch (err) {
      if (
        controller.signal.aborted ||
        (err instanceof Error && err.name === 'AbortError')
      ) {
        return;
      }
      if (activeRequestRef.current === controller) {
        setApiError(
          err instanceof Error
            ? err.message
            : 'Terjadi gangguan jaringan saat membaca foto soal.'
        );
      }
    } finally {
      if (activeRequestRef.current === controller) {
        activeRequestRef.current = null;
        setIsLoading(false);
      }
    }
  };

  const handleRegenerateFlashcards = async () => {
    if (!studyPackage || isRegeneratingCards) return;

    regenCardsAbortRef.current?.abort();
    const controller = new AbortController();
    regenCardsAbortRef.current = controller;
    const reqLessonKey = lessonKey;

    setIsRegeneratingCards(true);
    setApiError(null);

    try {
      const data = await postStudyApi<{ flashcards?: unknown[] }>(
        '/api/study/regenerate-flashcards',
        {
          topic: studyPackage.title || studyPackage.topic,
          focus: studyPackage.focus,
          lessonSummary: buildLessonSummaryText(studyPackage),
          existingFronts: studyPackage.flashcards.map((c) => c.front),
        },
        undefined,
        { signal: controller.signal }
      );

      if (
        controller.signal.aborted ||
        regenCardsAbortRef.current !== controller ||
        lessonKeyRef.current !== reqLessonKey
      ) {
        return;
      }

      const nextCards = normalizeFlashcards(data.flashcards);
      if (nextCards.length === 0) {
        throw new Error(
          'Maaf, kartu hafalan baru belum berhasil disusun. Coba ulangi sebentar lagi ya.'
        );
      }

      setStudyPackage((prev) =>
        prev ? { ...prev, flashcards: nextCards } : prev
      );
    } catch (err) {
      if (
        controller.signal.aborted ||
        (err instanceof Error && err.name === 'AbortError')
      ) {
        return;
      }
      if (regenCardsAbortRef.current === controller) {
        setApiError(
          err instanceof Error
            ? err.message
            : 'Gagal membuat ulang kartu hafalan. Coba lagi sebentar ya.'
        );
      }
    } finally {
      if (regenCardsAbortRef.current === controller) {
        regenCardsAbortRef.current = null;
        setIsRegeneratingCards(false);
      }
    }
  };

  const handleRegenerateQuiz = async () => {
    if (!studyPackage || isRegeneratingQuiz) return;

    regenQuizAbortRef.current?.abort();
    const controller = new AbortController();
    regenQuizAbortRef.current = controller;
    const reqLessonKey = lessonKey;

    setIsRegeneratingQuiz(true);
    setApiError(null);

    try {
      const data = await postStudyApi<{ quiz?: unknown[] }>(
        '/api/study/regenerate-quiz',
        {
          topic: studyPackage.title || studyPackage.topic,
          focus: studyPackage.focus,
          lessonSummary: buildLessonSummaryText(studyPackage),
          existingQuestions: studyPackage.quiz.map((q) => q.question),
        },
        undefined,
        { signal: controller.signal }
      );

      if (
        controller.signal.aborted ||
        regenQuizAbortRef.current !== controller ||
        lessonKeyRef.current !== reqLessonKey
      ) {
        return;
      }

      const nextQuiz = normalizeQuizQuestions(data.quiz, 25);
      if (nextQuiz.length === 0) {
        throw new Error(
          'Maaf, 25 soal latihan baru belum berhasil dibuat. Coba ulangi sebentar lagi ya.'
        );
      }

      setStudyPackage((prev) =>
        prev ? { ...prev, quiz: nextQuiz } : prev
      );
    } catch (err) {
      if (
        controller.signal.aborted ||
        (err instanceof Error && err.name === 'AbortError')
      ) {
        return;
      }
      if (regenQuizAbortRef.current === controller) {
        setApiError(
          err instanceof Error
            ? err.message
            : 'Gagal membuat ulang 25 soal latihan. Coba lagi sebentar ya.'
        );
      }
    } finally {
      if (regenQuizAbortRef.current === controller) {
        regenQuizAbortRef.current = null;
        setIsRegeneratingQuiz(false);
      }
    }
  };

  const handleLoadSamplePreview = () => {
    cancelActiveRequest();
    setInputMode('materi');
    setIsLoading(false);
    setApiError(null);
    setLensSolution(null);
    setStudyPackage(SAMPLE_STUDY_PACKAGE);
    setLessonKey(`sample-${Date.now()}`);
    setActiveTab('materi');
  };

  const handleLoadSampleLens = () => {
    cancelActiveRequest();
    setInputMode('lensa');
    setIsLoading(false);
    setApiError(null);
    setStudyPackage(null);
    setLensSolution(SAMPLE_LENS_SOLUTION);
    setLensKey(`sample-lens-${Date.now()}`);
  };

  if (!profile || isEditingProfile) {
    return (
      <div data-ambient-paused={isAmbientPaused ? 'true' : 'false'}>
        <AmbientBlushBackdrop />
        <OnboardingCard
          initialProfile={profile}
          onSave={handleSaveProfile}
          onCancel={profile ? () => setIsEditingProfile(false) : undefined}
        />
      </div>
    );
  }

  const lessonTabs: Array<{
    id: StudyTab;
    label: string;
    icon: typeof BookOpen;
  }> = studyPackage
    ? [
        { id: 'materi', label: 'Materi & Ringkasan', icon: BookOpen },
        { id: 'mindmap', label: 'Peta Konsep', icon: Compass },
        {
          id: 'flashcards',
          label: `Kartu Hafalan (${studyPackage.flashcards.length})`,
          icon: Layers,
        },
        {
          id: 'quiz',
          label: `Latihan Soal (${studyPackage.quiz.length})`,
          icon: PenTool,
        },
        { id: 'chat', label: 'Tanya AI', icon: MessageCircle },
      ]
    : [];

  return (
    <div
      data-ambient-paused={isAmbientPaused ? 'true' : 'false'}
      className="relative min-h-screen bg-[#FDF7F8] text-[#2E2327] flex flex-col overflow-x-hidden"
    >
      <AmbientBlushBackdrop />

      <a href="#main-content" className="skip-link">
        Lewati ke konten utama
      </a>

      <div className="relative z-10 flex-1 flex flex-col min-w-0">
        <HeaderBar
          profile={profile}
          onEditProfile={() => setIsEditingProfile(true)}
          onOpenNoteModal={() => setIsNoteModalOpen(true)}
        />

        <main
          id="main-content"
          tabIndex={-1}
          className="flex-1 w-full max-w-4xl mx-auto px-3.5 sm:px-6 lg:px-8 py-6 sm:py-10 space-y-6 sm:space-y-8 focus:outline-none min-w-0"
        >
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, ease: EASE_CALM }}
          >
            <StudyInputPanel
              mode={inputMode}
              onModeChange={(nextMode) => {
                setInputMode(nextMode);
                setApiError(null);
              }}
              isLoading={isLoading}
              onGenerate={handleGenerateStudy}
              onSolveLens={handleSolveLens}
              onLoadSamplePreview={handleLoadSamplePreview}
              onLoadSampleLens={handleLoadSampleLens}
              hasActiveLesson={Boolean(studyPackage)}
              hasActiveLens={Boolean(lensSolution)}
            />
          </motion.div>

          {/* Error Banner */}
          <AnimatePresence initial={false}>
            {apiError && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 8 }}
                transition={{ duration: 0.45, ease: EASE_CALM }}
                role="alert"
                className="bg-[#F8ECEF] border border-[#C97A7E]/60 rounded-xl p-6 text-sm text-[#2E2327]"
              >
                <p className="font-medium text-[#A14D63]">
                  Sebentar, ada kendala kecil:
                </p>
                <p className="mt-1 leading-relaxed">{apiError}</p>
                {((lastRequestType === 'materi' && lastPayload) ||
                  (lastRequestType === 'lensa' && lastLensPayload)) &&
                  !isLoading && (
                    <div className="mt-4">
                      <button
                        type="button"
                        onClick={() => {
                          if (lastRequestType === 'lensa' && lastLensPayload) {
                            void handleSolveLens(lastLensPayload);
                          } else if (lastPayload) {
                            void handleGenerateStudy(lastPayload);
                          }
                        }}
                        className="btn-editorial inline-flex items-center justify-center gap-2 bg-[#FFFBFB] hover:bg-[#FDF7F8] border border-[#EAD8DD] text-xs font-medium text-[#2E2327] min-h-[44px] px-4 py-2.5 rounded-lg cursor-pointer"
                      >
                        <span>Coba Lagi</span>
                      </button>
                    </div>
                  )}
              </motion.div>
            )}
          </AnimatePresence>

          {/* Loading, Chat Mode, Lens Result, or Active Study Workspace */}
          <AnimatePresence mode="wait">
            {isLoading ? (
              <StudyLoadingState
                key="loading-state"
                topic={loadingTopic}
                mode={loadingMode}
              />
            ) : inputMode === 'chat' ? (
              <motion.div
                key="standalone-chat-panel"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 8 }}
                transition={{ duration: 0.55, ease: EASE_CALM }}
              >
                <ChatAiPanel studyPackage={studyPackage} />
              </motion.div>
            ) : lensSolution ? (
              <motion.div
                key={lensKey}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 8 }}
                transition={{ duration: 0.6, ease: EASE_CALM }}
              >
                <LensSolutionView
                  solution={lensSolution}
                  onPracticeTopic={(suggestedTopic) =>
                    void handleGenerateStudy({ topic: suggestedTopic })
                  }
                />
              </motion.div>
            ) : studyPackage ? (
              <motion.div
                key={lessonKey}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 8 }}
                transition={{ duration: 0.6, ease: EASE_CALM }}
                className="space-y-6"
              >
                {/* Five-Tab Navigation with Shared-Layout Underline */}
                <div
                  role="tablist"
                  aria-label="Mode belajar"
                  className="flex items-center gap-1 sm:gap-2 border-b border-[#EAD8DD] overflow-x-auto"
                >
                  {lessonTabs.map((tab) => {
                    const Icon = tab.icon;
                    const isActive = activeTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        role="tab"
                        aria-selected={isActive}
                        onClick={() => setActiveTab(tab.id)}
                        className={`relative btn-editorial inline-flex items-center gap-2 px-3.5 sm:px-4 py-3 text-xs sm:text-sm font-medium cursor-pointer whitespace-nowrap shrink-0 ${
                          isActive
                            ? 'text-[#2E2327]'
                            : 'text-[#6E5B61] hover:text-[#2E2327]'
                        }`}
                      >
                        <Icon
                          className={`w-4 h-4 ${
                            isActive ? 'text-[#B85D74]' : ''
                          }`}
                          aria-hidden="true"
                        />
                        <span>{tab.label}</span>
                        {isActive && (
                          <motion.span
                            layoutId="study-tab-underline"
                            transition={{ duration: 0.35, ease: EASE_CALM }}
                            aria-hidden="true"
                            className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#B85D74]"
                          />
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* Tab Panels with Unhurried Crossfade + Settle */}
                <AnimatePresence mode="wait">
                  {activeTab === 'materi' && (
                    <motion.div
                      key="tab-materi"
                      role="tabpanel"
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 6 }}
                      transition={{ duration: 0.48, ease: EASE_CALM }}
                    >
                      <LessonSummaryTab studyPackage={studyPackage} />
                    </motion.div>
                  )}

                  {activeTab === 'mindmap' && (
                    <motion.div
                      key="tab-mindmap"
                      role="tabpanel"
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 6 }}
                      transition={{ duration: 0.48, ease: EASE_CALM }}
                    >
                      <MindmapTab
                        mindmap={
                          studyPackage.mindmap ??
                          normalizeMindmap(undefined, {
                            title: studyPackage.title,
                            introWarm: studyPackage.introWarm,
                            sections: studyPackage.sections,
                          })
                        }
                        lessonTitle={studyPackage.title}
                      />
                    </motion.div>
                  )}

                  {activeTab === 'flashcards' && (
                    <motion.div
                      key="tab-flashcards"
                      role="tabpanel"
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 6 }}
                      transition={{ duration: 0.48, ease: EASE_CALM }}
                    >
                      <FlashcardsTab
                        cards={studyPackage.flashcards}
                        lessonKey={lessonKey}
                        onRegenerateCards={() =>
                          void handleRegenerateFlashcards()
                        }
                        isRegeneratingCards={isRegeneratingCards}
                      />
                    </motion.div>
                  )}

                  {activeTab === 'quiz' && (
                    <motion.div
                      key="tab-quiz"
                      role="tabpanel"
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 6 }}
                      transition={{ duration: 0.48, ease: EASE_CALM }}
                    >
                      <PracticeQuizTab
                        topic={studyPackage.title || studyPackage.topic}
                        questions={studyPackage.quiz}
                        lessonKey={lessonKey}
                        onRegenerateQuiz={() => void handleRegenerateQuiz()}
                        isRegeneratingQuiz={isRegeneratingQuiz}
                      />
                    </motion.div>
                  )}

                  {activeTab === 'chat' && (
                    <motion.div
                      key="tab-chat"
                      role="tabpanel"
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 6 }}
                      transition={{ duration: 0.48, ease: EASE_CALM }}
                    >
                      <ChatAiPanel studyPackage={studyPackage} />
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            ) : (
              /* Quiet Empty State with Gentle Swaying Rose Bookmark Motif */
              <motion.div
                key="empty-state"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 6 }}
                transition={{ duration: 0.65, ease: EASE_CALM }}
                className="border border-dashed border-[#EAD8DD] bg-[#FFFBFB]/75 rounded-xl p-8 sm:p-10 text-center space-y-3"
              >
                <div className="flex justify-center pb-1" aria-hidden="true">
                  <svg
                    viewBox="0 0 64 64"
                    className="animate-slow-sway w-11 h-11 text-[#B85D74]"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M32 52V24" />
                    <path
                      d="M32 36c-7 0-12-4.5-12-10.5 6 0 11 4.2 12 10.5Z"
                      fill="#F8ECEF"
                    />
                    <path
                      d="M32 31c7 0 12-4.5 12-10.5-6 0-11 4.2-12 10.5Z"
                      fill="#F8ECEF"
                    />
                    <path
                      d="M32 24c-5.5 0-9-4.5-9-9.5 4.2 1.2 7 3.8 9 7.2 2-3.4 4.8-6 9-7.2 0 5-3.5 9.5-9 9.5Z"
                      fill="#F3D9E0"
                    />
                  </svg>
                </div>
                <h3 className="font-serif text-xl text-[#2E2327]">
                  Meja belajarmu siap menemani
                </h3>
                <p className="text-sm text-[#6E5B61] max-w-md mx-auto leading-relaxed">
                  {inputMode === 'lensa'
                    ? 'Ambil foto soal atau tempel tangkapan layar di atas untuk mendapat jawaban lengkap beserta alur logika yang mudah dipahami.'
                    : 'Ketik judul buku, tempel link YouTube, atau unggah materi PPTX, Word, Excel, dan PDF di atas untuk membaca ringkasan, peta konsep, kartu hafalan, dan latihan soal.'}
                </p>
              </motion.div>
            )}
          </AnimatePresence>
        </main>

        <footer className="max-w-4xl w-full mx-auto px-4 sm:px-6 lg:px-8 pb-6 pt-2 flex items-center justify-end">
          <button
            type="button"
            onClick={() => setIsAmbientPaused((prev) => !prev)}
            aria-pressed={isAmbientPaused}
            className="btn-editorial inline-flex items-center gap-1.5 text-xs text-[#6E5B61] hover:text-[#2E2327] min-h-[40px] px-3 py-1.5 rounded-lg cursor-pointer"
          >
            {isAmbientPaused ? (
              <>
                <Play className="w-3.5 h-3.5 text-[#B85D74]" aria-hidden="true" />
                <span>Nyalakan animasi lembut</span>
              </>
            ) : (
              <>
                <Pause className="w-3.5 h-3.5 text-[#B85D74]" aria-hidden="true" />
                <span>Jeda animasi latar</span>
              </>
            )}
          </button>
        </footer>
      </div>

      <EncouragementModal
        isOpen={isNoteModalOpen}
        recipientName={profile.name}
        noteText={encouragementNote}
        onSaveNote={handleSaveNote}
        onClose={() => setIsNoteModalOpen(false)}
      />
    </div>
  );
}
