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
  PomodoroPhase,
  RecentStudyTopic,
  StudyBuddyMode,
  StudyMood,
  StudyPackage,
  StudyTab,
  UserStudyProfile,
} from './types/study';
import {
  addRecentStudyTopic,
  DEFAULT_ENCOURAGEMENT_NOTE,
  getDefaultAutostartProfile,
  parseRecentStudyTopics,
  parseStudyMood,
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
import { CozyStudyBuddy } from './components/CozyStudyBuddy';

const PROFILE_STORAGE_KEY = 'lembar_belajar_profile_v1';
const NOTE_STORAGE_KEY = 'lembar_belajar_note_v1';
const NOTE_UNREAD_STORAGE_KEY = 'lembar_belajar_note_unread_v1';
const MOOD_STORAGE_KEY = 'lembar_belajar_mood_v1';
const RECENT_TOPICS_STORAGE_KEY = 'lembar_belajar_recent_v1';
const RECENT_CACHE_STORAGE_KEY = 'lembar_belajar_recent_cache_v1';
const EASE_CALM = [0.22, 1, 0.36, 1] as const;

const STARTER_RECENT_TOPICS: RecentStudyTopic[] = [
  {
    id: 'starter-sel',
    topic: SAMPLE_STUDY_PACKAGE.topic,
    title: 'Sel & Organel',
    subjectContext: 'Biologi Sel',
    updatedAt: 1,
    isSample: true,
  },
  {
    id: 'starter-newton',
    topic: 'Fisika Dasar: Hukum Newton & Gaya Gesek',
    title: 'Hukum Newton & Gaya Gesek',
    subjectContext: 'Fisika Dasar',
    updatedAt: 2,
  },
];

const STICKY_NOTE_STYLES = [
  'bg-[#FDF2F5] border-[#EAC8D3] -rotate-1',
  'bg-[#F2F7F4] border-[#CADDD3] rotate-1',
  'bg-[#FCF6EE] border-[#E7D4C0] -rotate-[0.6deg]',
  'bg-[#F7F1F8] border-[#DEC9E0] rotate-[0.8deg]',
] as const;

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
  const [hasUnreadNote, setHasUnreadNote] = useState<boolean>(() => {
    const saved = safeGetStorageItem(NOTE_UNREAD_STORAGE_KEY);
    return saved !== '0';
  });
  const [studyMood, setStudyMood] = useState<StudyMood>(() =>
    parseStudyMood(safeGetStorageItem(MOOD_STORAGE_KEY))
  );
  const [pomodoroPhase, setPomodoroPhase] = useState<PomodoroPhase>('focus');
  const [isCelebrating, setIsCelebrating] = useState(false);
  const [recentTopics, setRecentTopics] = useState<RecentStudyTopic[]>(() => {
    const parsed = parseRecentStudyTopics(
      safeGetStorageItem(RECENT_TOPICS_STORAGE_KEY)
    );
    return parsed.length > 0 ? parsed : STARTER_RECENT_TOPICS;
  });
  const [prefillSelection, setPrefillSelection] = useState<{
    topic: string;
    focus?: string;
    nonce: number;
  } | null>(null);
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
  const celebrationTimerRef = useRef<number | null>(null);
  const lessonKeyRef = useRef<string>(lessonKey);
  lessonKeyRef.current = lessonKey;

  const triggerCelebration = () => {
    if (celebrationTimerRef.current !== null) {
      window.clearTimeout(celebrationTimerRef.current);
    }
    setIsCelebrating(true);
    celebrationTimerRef.current = window.setTimeout(() => {
      setIsCelebrating(false);
      celebrationTimerRef.current = null;
    }, 12_000);
  };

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
      if (celebrationTimerRef.current !== null) {
        window.clearTimeout(celebrationTimerRef.current);
      }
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

  const handleMoodChange = (nextMood: StudyMood) => {
    setStudyMood(nextMood);
    safeSetStorageItem(MOOD_STORAGE_KEY, nextMood);
  };

  const handlePomodoroPhaseChange = (nextPhase: PomodoroPhase) => {
    setPomodoroPhase(nextPhase);
    setIsCelebrating(false);
    if (celebrationTimerRef.current !== null) {
      window.clearTimeout(celebrationTimerRef.current);
      celebrationTimerRef.current = null;
    }
  };

  const handleOpenNoteModal = () => {
    setIsNoteModalOpen(true);
    if (hasUnreadNote) {
      setHasUnreadNote(false);
      safeSetStorageItem(NOTE_UNREAD_STORAGE_KEY, '0');
    }
  };

  const handleSaveNote = (newNote: string) => {
    setEncouragementNote(newNote);
    safeSetStorageItem(NOTE_STORAGE_KEY, newNote);
  };

  const recordRecentStudy = (pkg: StudyPackage, isSample = false) => {
    const nextList = addRecentStudyTopic(recentTopics, {
      topic: pkg.topic || pkg.title,
      title: pkg.title,
      focus: pkg.focus,
      subjectContext: pkg.subjectContext.split('·')[0]?.trim(),
      isSample,
    });
    setRecentTopics(nextList);
    safeSetStorageItem(RECENT_TOPICS_STORAGE_KEY, JSON.stringify(nextList));

    if (!isSample) {
      try {
        const rawCache = safeGetStorageItem(RECENT_CACHE_STORAGE_KEY);
        const cacheMap = rawCache
          ? (JSON.parse(rawCache) as Record<string, StudyPackage>)
          : {};
        const key = `${(pkg.topic || pkg.title).toLowerCase()}::${(
          pkg.focus ?? ''
        ).toLowerCase()}`;
        const updatedCache: Record<string, StudyPackage> = {
          [key]: pkg,
          ...cacheMap,
        };
        const trimmedEntries = Object.entries(updatedCache).slice(0, 4);
        safeSetStorageItem(
          RECENT_CACHE_STORAGE_KEY,
          JSON.stringify(Object.fromEntries(trimmedEntries))
        );
      } catch {
        // Ignore storage quota errors cleanly
      }
    }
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
          mood: studyMood,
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
      recordRecentStudy(normalized, false);
      triggerCelebration();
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
          mood: studyMood,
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
      triggerCelebration();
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
          mood: studyMood,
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
          mood: studyMood,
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
    recordRecentStudy(SAMPLE_STUDY_PACKAGE, true);
    triggerCelebration();
  };

  const handleLoadSampleLens = () => {
    cancelActiveRequest();
    setInputMode('lensa');
    setIsLoading(false);
    setApiError(null);
    setStudyPackage(null);
    setLensSolution(SAMPLE_LENS_SOLUTION);
    setLensKey(`sample-lens-${Date.now()}`);
    triggerCelebration();
  };

  const handleSelectRecentStickyNote = (entry: RecentStudyTopic) => {
    if (entry.isSample) {
      handleLoadSamplePreview();
      return;
    }
    try {
      const rawCache = safeGetStorageItem(RECENT_CACHE_STORAGE_KEY);
      if (rawCache) {
        const cacheMap = JSON.parse(rawCache) as Record<string, StudyPackage>;
        const key = `${entry.topic.toLowerCase()}::${(
          entry.focus ?? ''
        ).toLowerCase()}`;
        const cachedPkg = cacheMap[key];
        if (cachedPkg) {
          cancelActiveRequest();
          setInputMode('materi');
          setIsLoading(false);
          setApiError(null);
          setLensSolution(null);
          setStudyPackage(cachedPkg);
          setLessonKey(`cached-${Date.now()}`);
          setActiveTab('materi');
          return;
        }
      }
    } catch {
      // Fall back cleanly to pre-filling the topic input
    }

    setInputMode('materi');
    setApiError(null);
    setPrefillSelection({
      topic: entry.topic,
      focus: entry.focus,
      nonce: Date.now(),
    });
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

  const buddyMode: StudyBuddyMode = isCelebrating
    ? 'celebrate'
    : pomodoroPhase === 'rest'
    ? 'rest'
    : 'focus';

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
          mood={studyMood}
          onMoodChange={handleMoodChange}
          hasUnreadNote={hasUnreadNote}
          pomodoroPhase={pomodoroPhase}
          onPomodoroPhaseChange={handlePomodoroPhaseChange}
          onEditProfile={() => setIsEditingProfile(true)}
          onOpenNoteModal={handleOpenNoteModal}
        />

        <main
          id="main-content"
          tabIndex={-1}
          className="flex-1 w-full max-w-4xl mx-auto px-3.5 sm:px-6 lg:px-8 py-4 sm:py-6 space-y-4 sm:space-y-5 focus:outline-none min-w-0"
        >
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease: EASE_CALM }}
          >
            <StudyInputPanel
              mode={inputMode}
              onModeChange={(nextMode) => {
                setInputMode(nextMode);
                setApiError(null);
              }}
              isLoading={isLoading}
              prefillSelection={prefillSelection}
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
                className="bg-[#F8ECEF] border border-[#C97A7E]/60 rounded-xl p-5 text-sm text-[#2E2327]"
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
                transition={{ duration: 0.5, ease: EASE_CALM }}
              >
                <ChatAiPanel studyPackage={studyPackage} mood={studyMood} />
              </motion.div>
            ) : lensSolution ? (
              <motion.div
                key={lensKey}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 8 }}
                transition={{ duration: 0.52, ease: EASE_CALM }}
              >
                <LensSolutionView
                  solution={lensSolution}
                  mood={studyMood}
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
                transition={{ duration: 0.52, ease: EASE_CALM }}
                className="space-y-5"
              >
                {/* Compact Cozy Study Companion Strip */}
                <div className="flex flex-wrap items-center justify-between gap-3 bg-[#FFFBFB] border border-[#EAD8DD] rounded-xl px-4 py-2.5">
                  <CozyStudyBuddy mode={buddyMode} compact />
                  <button
                    type="button"
                    onClick={() => setStudyPackage(null)}
                    className="btn-editorial text-xs font-medium text-[#6E5B61] hover:text-[#2E2327] underline underline-offset-4 decoration-[#EAD8DD] hover:decoration-[#B85D74] cursor-pointer"
                  >
                    Tutup materi &amp; kembali ke meja belajar
                  </button>
                </div>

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
                      transition={{ duration: 0.44, ease: EASE_CALM }}
                    >
                      <LessonSummaryTab
                        studyPackage={studyPackage}
                        mood={studyMood}
                      />
                    </motion.div>
                  )}

                  {activeTab === 'mindmap' && (
                    <motion.div
                      key="tab-mindmap"
                      role="tabpanel"
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 6 }}
                      transition={{ duration: 0.44, ease: EASE_CALM }}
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
                      transition={{ duration: 0.44, ease: EASE_CALM }}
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
                      transition={{ duration: 0.44, ease: EASE_CALM }}
                    >
                      <PracticeQuizTab
                        topic={studyPackage.title || studyPackage.topic}
                        questions={studyPackage.quiz}
                        lessonKey={lessonKey}
                        mood={studyMood}
                        onRegenerateQuiz={() => void handleRegenerateQuiz()}
                        isRegeneratingQuiz={isRegeneratingQuiz}
                        onQuizComplete={() => triggerCelebration()}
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
                      transition={{ duration: 0.44, ease: EASE_CALM }}
                    >
                      <ChatAiPanel studyPackage={studyPackage} mood={studyMood} />
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            ) : (
              /* Compact Cozy Empty-State Desk with Interactive Study Buddy + Recent Sticky Notes */
              <motion.div
                key="empty-state"
                data-testid="cozy-bottom-desk"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 6 }}
                transition={{ duration: 0.5, ease: EASE_CALM }}
                className="border border-dashed border-[#EAD8DD] bg-[#FFFBFB]/85 rounded-xl p-4 sm:p-5 space-y-4"
              >
                <div className="flex flex-col sm:flex-row items-center gap-4 text-center sm:text-left">
                  <div className="shrink-0">
                    <CozyStudyBuddy mode={buddyMode} showLabel={false} />
                  </div>

                  <div className="min-w-0 flex-1 space-y-1">
                    <h3 className="font-serif text-lg sm:text-xl text-[#2E2327]">
                      Meja belajarmu siap menemani
                    </h3>
                    <p className="text-xs sm:text-[13.5px] text-[#6E5B61] leading-relaxed">
                      {inputMode === 'lensa'
                        ? 'Ambil foto soal atau tempel tangkapan layar di atas untuk mendapat jawaban lengkap beserta alur logika.'
                        : buddyMode === 'rest'
                        ? 'Lagi mode Istirahat—tarik napas dulu ya, teh hangat siap menemani sebelum lanjut belajar.'
                        : buddyMode === 'celebrate'
                        ? 'Keren sekali! Satu target belajarmu tuntas—klik topik baru atau lanjutkan catatan di bawah.'
                        : 'Ketik topik, tempel link YouTube, atau unggah materi PPTX, Word, Excel, dan PDF di atas untuk mulai.'}
                    </p>
                  </div>
                </div>

                {/* Clickable Pastel Sticky-Note Cards for Recently Studied Topics */}
                {recentTopics.length > 0 && (
                  <div
                    data-testid="recent-sticky-notes"
                    className="pt-3 border-t border-[#EAD8DD]/75 space-y-2"
                  >
                    <p className="text-[11px] font-medium tracking-wide text-[#6E5B61]">
                      Catatan tempel topik terakhir:
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                      {recentTopics.map((entry, idx) => (
                        <button
                          key={entry.id}
                          type="button"
                          onClick={() => handleSelectRecentStickyNote(entry)}
                          data-testid="recent-sticky-note-card"
                          className={`sticky-note-card relative text-left rounded-lg border px-3 py-2.5 cursor-pointer transition-colors ${
                            STICKY_NOTE_STYLES[idx % STICKY_NOTE_STYLES.length]
                          }`}
                        >
                          <span
                            aria-hidden="true"
                            className="block w-7 h-1.5 rounded-full bg-[#E5C1CC]/80 mb-1.5"
                          />
                          <p className="text-xs font-semibold text-[#2E2327] line-clamp-1">
                            {entry.title}
                          </p>
                          <p className="mt-0.5 text-[11px] text-[#6E5B61] truncate">
                            {entry.subjectContext
                              ? entry.subjectContext
                              : entry.isSample
                              ? 'Contoh rangkuman siap buka'
                              : 'Klik untuk buka lagi'}
                          </p>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </main>

        <footer className="max-w-4xl w-full mx-auto px-4 sm:px-6 lg:px-8 pb-4 pt-1 flex items-center justify-end">
          <button
            type="button"
            onClick={() => setIsAmbientPaused((prev) => !prev)}
            aria-pressed={isAmbientPaused}
            className="btn-editorial inline-flex items-center gap-1.5 text-xs text-[#6E5B61] hover:text-[#2E2327] min-h-[38px] px-3 py-1 rounded-lg cursor-pointer"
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
