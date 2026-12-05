import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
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
  normalizeVisualAnalogy,
  normalizeVisualAnimation,
} from './utils/studyNormalizer';
import { postStudyApi } from './utils/apiClient';
import { useStudyDeskControls } from './hooks/useStudyDeskControls';
import { SAMPLE_STUDY_PACKAGE } from './data/sampleLesson';
import { SAMPLE_LENS_SOLUTION } from './data/sampleLens';
import { AmbientBlushBackdrop } from './components/AmbientBlushBackdrop';
import { OnboardingCard } from './components/OnboardingCard';
import { HeaderBar } from './components/HeaderBar';
import { StudyInputPanel } from './components/StudyInputPanel';
import { BentoDeskSidebar } from './components/BentoDeskSidebar';
import { StudyLoadingState } from './components/StudyLoadingState';
import { LessonSummaryTab } from './components/LessonSummaryTab';
import { MindmapTab } from './components/MindmapTab';
import { FlashcardsTab } from './components/FlashcardsTab';
import { PracticeQuizTab } from './components/PracticeQuizTab';
import { ChatAiPanel } from './components/ChatAiPanel';
import { LensSolutionView } from './components/LensSolutionView';
import { EncouragementModal } from './components/EncouragementModal';
import { ConceptAnimatorCard } from './components/ConceptAnimatorCard';
import { VisualAnalogyCard } from './components/VisualAnalogyCard';
import { DockedMiniControls } from './components/DockedMiniControls';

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
  {
    id: 'starter-akuntansi',
    topic: 'Pengantar Akuntansi: Persamaan Dasar',
    title: 'Persamaan Dasar Akuntansi',
    subjectContext: 'Akuntansi',
    updatedAt: 3,
  },
  {
    id: 'starter-hukum',
    topic: 'Hukum Perdata: Perikatan & Kontrak',
    title: 'Perikatan & Kontrak',
    subjectContext: 'Hukum Perdata',
    updatedAt: 4,
  },
];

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
    const params = new URLSearchParams(window.location.search);
    const isAutostart = params.get('autostart') === '1';
    const nameOverride = params.get('name')?.trim();
    const saved = parseStudyProfile(safeGetStorageItem(PROFILE_STORAGE_KEY));

    if (saved && !(isAutostart && nameOverride)) {
      return saved;
    }

    if (isAutostart) {
      const baseProfile = saved ?? getDefaultAutostartProfile();
      const autostartProfile = nameOverride
        ? { ...baseProfile, name: nameOverride }
        : baseProfile;
      safeSetStorageItem(PROFILE_STORAGE_KEY, JSON.stringify(autostartProfile));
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

  const desk = useStudyDeskControls();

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

  const handleReturnHome = () => {
    setStudyPackage(null);
    setLensSolution(null);
    setActiveTab('materi');
    setApiError(null);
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

  const primaryStudyTabs: Array<{
    id: StudyTab;
    label: string;
    icon: typeof BookOpen;
  }> = studyPackage
    ? [
        { id: 'materi', label: 'Ringkasan Materi', icon: BookOpen },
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
      ]
    : [];

  const secondaryStudyTabs: Array<{
    id: StudyTab;
    label: string;
    icon: typeof BookOpen;
  }> = studyPackage
    ? [
        { id: 'mindmap', label: 'Peta Konsep', icon: Compass },
        { id: 'chat', label: 'Tanya AI', icon: MessageCircle },
      ]
    : [];

  const buddyMode: StudyBuddyMode = isCelebrating
    ? 'celebrate'
    : desk.timer.phase === 'rest'
    ? 'rest'
    : 'focus';

  const resolvedAnimation = studyPackage
    ? studyPackage.visualAnimation ??
      normalizeVisualAnimation(undefined, {
        title: studyPackage.title,
        topic: studyPackage.topic,
        sections: studyPackage.sections,
      })
    : null;

  const resolvedAnalogy = studyPackage
    ? studyPackage.visualAnalogy ??
      normalizeVisualAnalogy(undefined, {
        topic: studyPackage.topic,
        title: studyPackage.title,
        sections: studyPackage.sections,
      })
    : null;

  return (
    <div
      data-ambient-paused={isAmbientPaused ? 'true' : 'false'}
      className="relative min-h-screen bg-[#FAF5F4] text-[#2D2627] flex flex-col overflow-x-hidden"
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
          onEditProfile={() => setIsEditingProfile(true)}
        />

        <main
          id="main-content"
          tabIndex={-1}
          className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-5 space-y-4 focus:outline-none min-w-0"
        >
          {/* Error Banner */}
          <AnimatePresence initial={false}>
            {apiError && (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 6 }}
                transition={{ duration: 0.32, ease: EASE_CALM }}
                role="alert"
                className="bg-[#F7EFEF] border border-[#C97A7E]/60 rounded-xl p-5 text-sm text-[#2D2627]"
              >
                <p className="font-medium text-[#9E5162]">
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
                        className="btn-editorial inline-flex items-center justify-center gap-2 bg-[#FFFDFB] hover:bg-[#FAF5F4] border border-[#E5D6D3] text-xs font-medium text-[#2D2627] min-h-[42px] px-4 py-2 rounded-lg cursor-pointer"
                      >
                        <span>Coba Lagi</span>
                      </button>
                    </div>
                  )}
              </motion.div>
            )}
          </AnimatePresence>

          <AnimatePresence mode="wait">
            {isLoading ? (
              <StudyLoadingState
                key="loading-state"
                topic={loadingTopic}
                mode={loadingMode}
                recipientName={profile.name}
              />
            ) : lensSolution ? (
              <motion.div
                key={lensKey}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.18, ease: EASE_CALM }}
                className="space-y-4"
              >
                <div className="flex items-center justify-between">
                  <button
                    type="button"
                    onClick={handleReturnHome}
                    className="btn-editorial inline-flex items-center gap-1.5 text-xs font-medium text-[#756769] hover:text-[#2D2627] bg-[#FFFDFB] border border-[#E5D6D3] rounded-lg px-3.5 py-2 cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5 text-[#B36274]" aria-hidden="true" />
                    <span>Kembali ke Meja Belajar</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                  <div className="lg:col-span-8 min-w-0">
                    <LensSolutionView
                      solution={lensSolution}
                      mood={studyMood}
                      onPracticeTopic={(suggestedTopic) =>
                        void handleGenerateStudy({ topic: suggestedTopic })
                      }
                    />
                  </div>
                  <div className="lg:col-span-4 lg:sticky lg:top-5">
                    <BentoDeskSidebar
                      desk={desk}
                      buddyMode={buddyMode}
                      recipientName={profile.name}
                      notePreview={encouragementNote}
                      hasUnreadLetter={hasUnreadNote}
                      onOpenLetter={handleOpenNoteModal}
                    />
                  </div>
                </div>
              </motion.div>
            ) : studyPackage ? (
              /* 2-Column Hybrid Visual-First Study Workspace (62% Journal / 38% Visual Bento Stack) */
              <motion.div
                key={lessonKey}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.18, ease: EASE_CALM }}
                data-testid="study-workspace-grid"
                className="space-y-4"
              >
                {/* Compact Top Workspace Return + Secondary Mode Strip */}
                <div className="flex flex-wrap items-center justify-between gap-2.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={handleReturnHome}
                      data-testid="back-to-home-btn"
                      className="btn-editorial inline-flex items-center gap-1.5 text-xs font-medium text-[#756769] hover:text-[#2D2627] bg-[#FFFDFB] border border-[#E5D6D3] rounded-lg px-3.5 py-2 cursor-pointer"
                    >
                      <ArrowLeft className="w-3.5 h-3.5 text-[#B36274]" aria-hidden="true" />
                      <span>Kembali ke Meja Belajar</span>
                    </button>

                    <div
                      role="group"
                      aria-label="Alat bantu pemahaman tambahan"
                      className="inline-flex items-center gap-1.5"
                    >
                      {secondaryStudyTabs.map((tab) => {
                        const Icon = tab.icon;
                        const isActive = activeTab === tab.id;
                        return (
                          <button
                            key={tab.id}
                            type="button"
                            aria-pressed={isActive}
                            onClick={() => setActiveTab(tab.id)}
                            className={`btn-editorial inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-medium transition-colors duration-250 cursor-pointer whitespace-nowrap ${
                              isActive
                                ? 'bg-[#B36274] border-[#B36274] text-[#FFFDFB]'
                                : 'bg-[#FFFDFB] border-[#E5D6D3] text-[#756769] hover:text-[#2D2627] hover:bg-[#F7EFEF]'
                            }`}
                          >
                            <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>{tab.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <span className="text-xs text-[#756769] truncate max-w-md">
                    Sedang belajar:{' '}
                    <span className="font-medium text-[#2D2627]">
                      {studyPackage.title}
                    </span>
                  </span>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                  {/* Left Column (~62% -> 7 cols): Kinfolk Ruled Journal */}
                  <div className="lg:col-span-7 min-w-0">
                    {/* 3 Bookmark Tabs Flush on Top Edge of Journal */}
                    <div
                      role="tablist"
                      aria-label="Mode belajar materi"
                      className="flex items-end gap-1 pl-1 sm:pl-3 overflow-x-auto"
                    >
                      {primaryStudyTabs.map((tab) => {
                        const Icon = tab.icon;
                        const isActive = activeTab === tab.id;
                        return (
                          <button
                            key={tab.id}
                            type="button"
                            role="tab"
                            aria-selected={isActive}
                            onClick={() => setActiveTab(tab.id)}
                            className={`inline-flex items-center gap-1.5 px-3 sm:px-4 rounded-t-lg border border-b-0 text-xs sm:text-[13px] font-medium transition-colors duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] cursor-pointer whitespace-nowrap shrink-0 ${
                              isActive
                                ? 'bg-[#FFFDFB] border-[#E5D6D3] border-t-2 border-t-[#B36274] text-[#2D2627] pt-2.5 pb-2.5 relative z-10 -mb-px'
                                : 'bg-[#F7EFEF] border-[#E5D6D3] text-[#756769] hover:text-[#2D2627] py-2'
                            }`}
                          >
                            <Icon
                              className={`w-3.5 h-3.5 ${
                                isActive ? 'text-[#B36274]' : 'text-[#756769]'
                              }`}
                              aria-hidden="true"
                            />
                            <span>{tab.label}</span>
                          </button>
                        );
                      })}
                    </div>

                    {/* Ruled Journal Paper Container */}
                    <div className="journal-ruled-paper border border-[#E5D6D3] rounded-b-xl rounded-tr-xl rounded-tl-sm p-5 sm:p-7">
                      <AnimatePresence mode="wait">
                        {activeTab === 'materi' && (
                          <motion.div
                            key="tab-materi"
                            role="tabpanel"
                            initial={{ opacity: 0, y: 6 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -4 }}
                            transition={{ duration: 0.18, ease: EASE_CALM }}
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
                            initial={{ opacity: 0, y: 6 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -4 }}
                            transition={{ duration: 0.18, ease: EASE_CALM }}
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
                            initial={{ opacity: 0, y: 6 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -4 }}
                            transition={{ duration: 0.18, ease: EASE_CALM }}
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
                            initial={{ opacity: 0, y: 6 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -4 }}
                            transition={{ duration: 0.18, ease: EASE_CALM }}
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
                            initial={{ opacity: 0, y: 6 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -4 }}
                            transition={{ duration: 0.18, ease: EASE_CALM }}
                          >
                            <ChatAiPanel
                              studyPackage={studyPackage}
                              mood={studyMood}
                              embedded
                            />
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  </div>

                  {/* Right Column (~38% -> 5 cols): Visual Understanding Bento Stack */}
                  <aside
                    aria-label="Panel Visual dan Kontrol Belajar"
                    className="lg:col-span-5 lg:sticky lg:top-5 space-y-4 min-w-0"
                  >
                    {resolvedAnimation && (
                      <ConceptAnimatorCard
                        animation={resolvedAnimation}
                        topicTitle={studyPackage.title}
                      />
                    )}

                    {resolvedAnalogy && resolvedAnimation && (
                      <VisualAnalogyCard
                        analogy={resolvedAnalogy}
                        sceneKind={resolvedAnimation.sceneKind}
                      />
                    )}

                    <DockedMiniControls
                      desk={desk}
                      hasUnreadLetter={hasUnreadNote}
                      onOpenLetter={handleOpenNoteModal}
                    />
                  </aside>
                </div>
              </motion.div>
            ) : (
              /* Home / Input Screen: Asymmetric 2-Column Editorial Bento (65% Journal / 35% Sidebar) */
              <motion.div
                key="home-editorial-bento"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.18, ease: EASE_CALM }}
                data-testid="home-bento-grid"
                className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start"
              >
                <div className="lg:col-span-8 min-w-0">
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
                    recentTopics={recentTopics}
                    onSelectRecentTopic={handleSelectRecentStickyNote}
                    chatSlot={
                      <ChatAiPanel
                        studyPackage={null}
                        mood={studyMood}
                        embedded
                      />
                    }
                  />
                </div>

                <div className="lg:col-span-4 min-w-0">
                  <BentoDeskSidebar
                    desk={desk}
                    buddyMode={buddyMode}
                    recipientName={profile.name}
                    notePreview={encouragementNote}
                    hasUnreadLetter={hasUnreadNote}
                    onOpenLetter={handleOpenNoteModal}
                  />
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </main>

        <footer className="max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 pb-4 pt-1 flex items-center justify-end">
          <button
            type="button"
            onClick={() => setIsAmbientPaused((prev) => !prev)}
            aria-pressed={isAmbientPaused}
            className="btn-editorial inline-flex items-center gap-1.5 text-xs text-[#756769] hover:text-[#2D2627] min-h-[36px] px-3 py-1 rounded-lg cursor-pointer"
          >
            {isAmbientPaused ? (
              <>
                <Play className="w-3.5 h-3.5 text-[#B36274]" aria-hidden="true" />
                <span>Nyalakan animasi lembut</span>
              </>
            ) : (
              <>
                <Pause className="w-3.5 h-3.5 text-[#B36274]" aria-hidden="true" />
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
