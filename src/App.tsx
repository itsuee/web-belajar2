import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  BookOpen,
  Compass,
  PenTool,
  Target,
} from 'lucide-react';
import type {
  InputWorkspaceMode,
  LensImageAttachment,
  LensSolution,
  NoteAttachment,
  StudyBuddyMode,
  StudyCheckpointItem,
  StudyMood,
  StudyPackage,
  StudyTab,
  UserStudyProfile,
} from './types/study';
import {
  DEFAULT_ENCOURAGEMENT_NOTE,
  getCheckpointLabelForTab,
  getDefaultAutostartProfile,
  parseStudyCheckpoints,
  parseStudyMood,
  parseStudyProfile,
  safeGetStorageItem,
  safeSetStorageItem,
  STARTER_STUDY_CHECKPOINTS,
  upsertStudyCheckpoint,
} from './utils/studyLogic';
import {
  normalizeExamPrediction,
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
import {
  SAMPLE_STEM_PHYSICS_PACKAGE,
  SAMPLE_STUDY_PACKAGE,
} from './data/sampleLesson';
import { SAMPLE_LENS_SOLUTION } from './data/sampleLens';
import { AmbientBlushBackdrop } from './components/AmbientBlushBackdrop';
import { OnboardingCard } from './components/OnboardingCard';
import { HeaderBar } from './components/HeaderBar';
import { StudyInputPanel } from './components/StudyInputPanel';
import { FloatingBottomDock } from './components/FloatingBottomDock';
import { StudyLoadingState } from './components/StudyLoadingState';
import { LessonSummaryTab } from './components/LessonSummaryTab';
import { MindmapTab } from './components/MindmapTab';
import { ExamPredictionTab } from './components/ExamPredictionTab';
import { PracticeAndFlashcardsTab } from './components/PracticeAndFlashcardsTab';
import { ChatAiPanel } from './components/ChatAiPanel';
import { LensSolutionView } from './components/LensSolutionView';
import { EncouragementModal } from './components/EncouragementModal';
import { ConceptAnimatorCard } from './components/ConceptAnimatorCard';
import { VisualAnalogyCard } from './components/VisualAnalogyCard';

const PROFILE_STORAGE_KEY = 'lembar_belajar_profile_v1';
const NOTE_STORAGE_KEY = 'lembar_belajar_note_v1';
const NOTE_UNREAD_STORAGE_KEY = 'lembar_belajar_note_unread_v1';
const MOOD_STORAGE_KEY = 'lembar_belajar_mood_v1';
const CHECKPOINTS_STORAGE_KEY = 'lembar_belajar_checkpoints_v1';
const RECENT_CACHE_STORAGE_KEY = 'lembar_belajar_recent_cache_v1';
const EASE_FLUID = [0.16, 1, 0.3, 1] as const;

type ActiveSurfaceView = 'home' | 'lesson' | 'lens' | 'chat';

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

  const [studyCheckpoints, setStudyCheckpoints] = useState<
    StudyCheckpointItem[]
  >(() => {
    const parsed = parseStudyCheckpoints(
      safeGetStorageItem(CHECKPOINTS_STORAGE_KEY)
    );
    return parsed.length > 0 ? parsed : STARTER_STUDY_CHECKPOINTS;
  });

  const [prefillSelection, setPrefillSelection] = useState<{
    topic: string;
    focus?: string;
    nonce: number;
  } | null>(null);

  const [inputMode, setInputMode] = useState<InputWorkspaceMode>('materi');
  const [activeView, setActiveView] = useState<ActiveSurfaceView>('home');
  const [activeTab, setActiveTab] = useState<StudyTab>('materi');
  const [studyPackage, setStudyPackage] = useState<StudyPackage | null>(null);
  const [activeSampleKey, setActiveSampleKey] = useState<'sel' | 'newton' | undefined>(
    undefined
  );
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
  const [lastRequestType, setLastRequestType] = useState<'materi' | 'lensa'>(
    'materi'
  );

  const desk = useStudyDeskControls();

  const activeRequestRef = useRef<AbortController | null>(null);
  const regenCardsAbortRef = useRef<AbortController | null>(null);
  const regenQuizAbortRef = useRef<AbortController | null>(null);
  const celebrationTimerRef = useRef<number | null>(null);
  const lessonKeyRef = useRef<string>(lessonKey);
  lessonKeyRef.current = lessonKey;

  const triggerCelebration = useCallback(() => {
    if (celebrationTimerRef.current !== null) {
      window.clearTimeout(celebrationTimerRef.current);
    }
    setIsCelebrating(true);
    celebrationTimerRef.current = window.setTimeout(() => {
      setIsCelebrating(false);
      celebrationTimerRef.current = null;
    }, 12_000);
  }, []);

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

  const persistCheckpoint = useCallback(
    (
      pkg: StudyPackage,
      tab: StudyTab,
      options: {
        sampleKey?: 'sel' | 'newton';
        quizRatio?: number;
        cardRatio?: number;
        cachePackage?: boolean;
      } = {}
    ) => {
      const { checkpointLabel, progressPercent } = getCheckpointLabelForTab(
        tab,
        {
          hasWorkedExamples: Boolean(
            pkg.workedExamples && pkg.workedExamples.length > 0
          ),
          quizRatio: options.quizRatio,
          cardRatio: options.cardRatio,
        }
      );

      setStudyCheckpoints((prev) => {
        const nextList = upsertStudyCheckpoint(prev, {
          topic: pkg.topic || pkg.title,
          title: pkg.title,
          subjectContext: pkg.subjectContext.split('·')[0]?.trim(),
          focus: pkg.focus,
          activeTab: tab,
          checkpointLabel,
          progressPercent,
          isSample: Boolean(options.sampleKey),
          sampleKey: options.sampleKey,
        });
        safeSetStorageItem(CHECKPOINTS_STORAGE_KEY, JSON.stringify(nextList));
        return nextList;
      });

      if (options.cachePackage && !options.sampleKey) {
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
          // Ignore storage quota errors
        }
      }
    },
    []
  );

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
      setActiveSampleKey(undefined);
      setLessonKey(`${normalized.title}-${Date.now()}`);
      setActiveTab('materi');
      setActiveView('lesson');
      persistCheckpoint(normalized, 'materi', { cachePackage: true });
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

      setLensSolution({
        ...normalized,
        imagePreviewUrl: payload.image.previewDataUrl,
      });
      setLensKey(`lens-${Date.now()}`);
      setActiveView('lens');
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

  const openSamplePackage = (
    sampleKey: 'sel' | 'newton',
    targetTab: StudyTab = 'materi'
  ) => {
    cancelActiveRequest();
    const pkg =
      sampleKey === 'newton'
        ? SAMPLE_STEM_PHYSICS_PACKAGE
        : SAMPLE_STUDY_PACKAGE;
    setInputMode('materi');
    setIsLoading(false);
    setApiError(null);
    setLensSolution(null);
    setStudyPackage(pkg);
    setActiveSampleKey(sampleKey);
    setLessonKey(`sample-${sampleKey}-${Date.now()}`);
    setActiveTab(targetTab);
    setActiveView('lesson');
    persistCheckpoint(pkg, targetTab, { sampleKey });
    triggerCelebration();
  };

  const handleLoadSamplePreview = () => {
    openSamplePackage('sel', 'materi');
  };

  const handleLoadSampleLens = () => {
    cancelActiveRequest();
    setInputMode('lensa');
    setIsLoading(false);
    setApiError(null);
    setLensSolution(SAMPLE_LENS_SOLUTION);
    setLensKey(`sample-lens-${Date.now()}`);
    setActiveView('lens');
    triggerCelebration();
  };

  const handleSelectCheckpoint = (entry: StudyCheckpointItem) => {
    if (entry.sampleKey === 'newton' || entry.sampleKey === 'sel') {
      openSamplePackage(entry.sampleKey, entry.activeTab);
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
          setActiveSampleKey(undefined);
          setLessonKey(`cached-${Date.now()}`);
          setActiveTab(entry.activeTab);
          setActiveView('lesson');
          return;
        }
      }
    } catch {
      // Fall back cleanly to pre-filling the topic input
    }

    setInputMode('materi');
    setActiveView('home');
    setApiError(null);
    setPrefillSelection({
      topic: entry.topic,
      focus: entry.focus,
      nonce: Date.now(),
    });
  };

  const handleReturnHome = () => {
    setActiveView('home');
    setInputMode('materi');
    setApiError(null);
  };

  const handleSelectDockMode = (nextMode: InputWorkspaceMode) => {
    setInputMode(nextMode);
    setApiError(null);
    if (nextMode === 'chat') {
      setActiveView('chat');
      return;
    }
    if (nextMode === 'lensa') {
      setActiveView(lensSolution ? 'lens' : 'home');
      return;
    }
    // 'materi'
    if (activeView === 'chat' || activeView === 'lens') {
      setActiveView(studyPackage ? 'lesson' : 'home');
      return;
    }
    setActiveView('home');
  };

  const handleTabChange = (nextTab: StudyTab) => {
    setActiveTab(nextTab);
    if (studyPackage) {
      persistCheckpoint(studyPackage, nextTab, {
        sampleKey: activeSampleKey,
        cachePackage: !activeSampleKey,
      });
    }
  };

  const handleFlashcardProgress = useCallback(
    (mastered: number, total: number) => {
      if (!studyPackage || total <= 0 || mastered <= 0) return;
      persistCheckpoint(studyPackage, 'latihan', {
        sampleKey: activeSampleKey,
        cardRatio: mastered / total,
      });
    },
    [studyPackage, activeSampleKey, persistCheckpoint]
  );

  const handleQuizProgress = useCallback(
    (answered: number, total: number) => {
      if (!studyPackage || total <= 0 || answered <= 0) return;
      persistCheckpoint(studyPackage, 'latihan', {
        sampleKey: activeSampleKey,
        quizRatio: answered / total,
      });
    },
    [studyPackage, activeSampleKey, persistCheckpoint]
  );

  if (!profile || isEditingProfile) {
    return (
      <div>
        <AmbientBlushBackdrop />
        <OnboardingCard
          initialProfile={profile}
          onSave={handleSaveProfile}
          onCancel={profile ? () => setIsEditingProfile(false) : undefined}
        />
      </div>
    );
  }

  const allStudyTabs: Array<{
    id: StudyTab;
    label: string;
    icon: typeof BookOpen;
  }> = studyPackage
    ? [
        { id: 'materi', label: 'Ringkasan & Hitungan', icon: BookOpen },
        { id: 'mindmap', label: 'Peta Konsep', icon: Compass },
        { id: 'prediksi', label: 'Prediksi Ujian', icon: Target },
        {
          id: 'latihan',
          label: 'Latihan & Hafalan',
          icon: PenTool,
        },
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

  const resolvedExamPrediction = studyPackage
    ? studyPackage.examPrediction ??
      normalizeExamPrediction(undefined, {
        title: studyPackage.title,
        examKeyPoints: studyPackage.examKeyPoints,
        sections: studyPackage.sections,
        workedExamples: studyPackage.workedExamples ?? [],
      })
    : null;

  return (
    <div className="relative min-h-dvh bg-[var(--bg-canvas)] text-[var(--text-primary)] flex flex-col overflow-x-hidden">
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
          hasUnreadLetter={hasUnreadNote}
          onOpenLetter={handleOpenNoteModal}
        />

        <main
          id="main-content"
          tabIndex={-1}
          className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-4 sm:pt-6 pb-24 sm:pb-28 space-y-5 focus:outline-none min-w-0"
        >
          {/* Error Banner */}
          <AnimatePresence initial={false}>
            {apiError && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 6 }}
                transition={{ duration: 1.0, ease: EASE_FLUID }}
                role="alert"
                className="glass-warm-callout p-5 text-sm text-[var(--text-primary)]"
              >
                <p className="font-semibold text-[#A64D37]">
                  Sebentar, ada kendala kecil:
                </p>
                <p className="mt-1 leading-relaxed text-[var(--text-secondary)]">
                  {apiError}
                </p>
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
                        className="btn-spatial inline-flex items-center justify-center gap-2 bg-white border border-[var(--border-hairline)] text-xs font-semibold text-[var(--text-primary)] min-h-[42px] px-4 py-2 rounded-full cursor-pointer"
                      >
                        <span>Coba Lagi</span>
                      </button>
                    </div>
                  )}
              </motion.div>
            )}
          </AnimatePresence>

          {isLoading ? (
            <StudyLoadingState
              key="loading-state"
              topic={loadingTopic}
              mode={loadingMode}
              recipientName={profile.name}
            />
          ) : activeView === 'chat' ? (
            <motion.div
              key="view-chat"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 1.0, ease: EASE_FLUID }}
              className="space-y-4 max-w-4xl mx-auto"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={
                    studyPackage
                      ? () => {
                          setInputMode('materi');
                          setActiveView('lesson');
                        }
                      : handleReturnHome
                  }
                  className="btn-spatial inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] bg-white border border-[var(--border-hairline)] rounded-full min-h-[38px] px-4 py-1.5 cursor-pointer"
                >
                  <ArrowLeft
                    className="w-3.5 h-3.5 text-[var(--accent-matcha)]"
                    aria-hidden="true"
                  />
                  <span>
                    {studyPackage
                      ? 'Kembali ke Materi Aktif'
                      : 'Kembali ke Meja Belajar'}
                  </span>
                </button>
              </div>

              <ChatAiPanel studyPackage={studyPackage} mood={studyMood} />
            </motion.div>
          ) : activeView === 'lens' && lensSolution ? (
            <motion.div
              key={lensKey}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 1.0, ease: EASE_FLUID }}
              className="space-y-4 max-w-4xl mx-auto"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={handleReturnHome}
                  className="btn-spatial inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] bg-white border border-[var(--border-hairline)] rounded-full min-h-[38px] px-4 py-1.5 cursor-pointer"
                >
                  <ArrowLeft
                    className="w-3.5 h-3.5 text-[var(--accent-matcha)]"
                    aria-hidden="true"
                  />
                  <span>Kembali ke Meja Belajar</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setLensSolution(null);
                    setActiveView('home');
                    setInputMode('lensa');
                  }}
                  className="btn-spatial inline-flex items-center gap-1.5 text-xs font-semibold text-[#3D684A] bg-[#E8F0EA] border border-[#4A7C59]/25 rounded-full min-h-[38px] px-4 py-1.5 cursor-pointer"
                >
                  <span>Foto Soal Lainnya</span>
                </button>
              </div>

              <LensSolutionView
                solution={lensSolution}
                mood={studyMood}
                onPracticeTopic={(suggestedTopic) =>
                  void handleGenerateStudy({ topic: suggestedTopic })
                }
              />
            </motion.div>
          ) : activeView === 'lesson' && studyPackage ? (
            /* 2-Column Spatial Study Workspace (62% Left Reading/Tabs · 38% Right Visual Studio) */
            <motion.div
              key={lessonKey}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 1.0, ease: EASE_FLUID }}
              data-testid="study-workspace-grid"
              className="space-y-4"
            >
              {/* Top Workspace Return Bar + Active Lesson Context */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={handleReturnHome}
                  data-testid="back-to-home-btn"
                  className="btn-spatial inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] bg-white border border-[var(--border-hairline)] rounded-full min-h-[38px] px-4 py-1.5 cursor-pointer"
                >
                  <ArrowLeft
                    className="w-3.5 h-3.5 text-[var(--accent-matcha)]"
                    aria-hidden="true"
                  />
                  <span>Kembali ke Meja Belajar</span>
                </button>

                <span className="bg-white border border-[var(--border-hairline)] rounded-full px-3.5 py-1.5 text-xs text-[var(--text-secondary)] truncate max-w-md">
                  Sedang belajar:{' '}
                  <span className="font-semibold text-[var(--text-primary)]">
                    {studyPackage.title}
                  </span>
                </span>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,62%)_minmax(0,38%)] gap-5 items-start">
                {/* Left Column Desktop (62%): 4 Clean Study Tabs */}
                <div className="order-2 lg:order-1 min-w-0 spatial-card rounded-3xl overflow-hidden">
                  <div
                    role="tablist"
                    aria-label="Mode belajar materi"
                    className="flex flex-wrap items-center gap-1.5 px-3.5 py-3 bg-[#FAF9F5] border-b border-[var(--border-hairline)]"
                  >
                    {allStudyTabs.map((tab) => {
                      const Icon = tab.icon;
                      const isActive = activeTab === tab.id;
                      return (
                        <button
                          key={tab.id}
                          type="button"
                          role="tab"
                          aria-selected={isActive}
                          data-testid={`workspace-tab-${tab.id}`}
                          onClick={() => handleTabChange(tab.id)}
                          className={`relative inline-flex items-center gap-1.5 px-3.5 min-h-[38px] rounded-full text-xs font-semibold cursor-pointer whitespace-nowrap transition-colors duration-1000 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                            isActive
                              ? 'text-white'
                              : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-white'
                          }`}
                        >
                          {isActive && (
                            <motion.span
                              layoutId="workspace-study-tab"
                              transition={{ duration: 1.0, ease: EASE_FLUID }}
                              className="absolute inset-0 rounded-full bg-[var(--accent-matcha)]"
                              aria-hidden="true"
                            />
                          )}
                          <Icon
                            className={`relative z-10 w-3.5 h-3.5 shrink-0 ${
                              isActive
                                ? 'text-white'
                                : 'text-[var(--accent-matcha)]'
                            }`}
                            aria-hidden="true"
                          />
                          <span className="relative z-10">{tab.label}</span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Study Tab Content */}
                  <div className="p-5 sm:p-7">
                    {activeTab === 'materi' && (
                      <motion.div
                        key="tab-materi"
                        role="tabpanel"
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 1.0, ease: EASE_FLUID }}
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
                        transition={{ duration: 1.0, ease: EASE_FLUID }}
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

                    {activeTab === 'prediksi' && resolvedExamPrediction && (
                      <motion.div
                        key="tab-prediksi"
                        role="tabpanel"
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 1.0, ease: EASE_FLUID }}
                      >
                        <ExamPredictionTab
                          topic={studyPackage.topic}
                          lessonTitle={studyPackage.title}
                          prediction={resolvedExamPrediction}
                          mood={studyMood}
                        />
                      </motion.div>
                    )}

                    {activeTab === 'latihan' && (
                      <motion.div
                        key="tab-latihan"
                        role="tabpanel"
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 1.0, ease: EASE_FLUID }}
                      >
                        <PracticeAndFlashcardsTab
                          topic={studyPackage.title || studyPackage.topic}
                          cards={studyPackage.flashcards}
                          questions={studyPackage.quiz}
                          lessonKey={lessonKey}
                          mood={studyMood}
                          onRegenerateCards={() =>
                            void handleRegenerateFlashcards()
                          }
                          isRegeneratingCards={isRegeneratingCards}
                          onRegenerateQuiz={() => void handleRegenerateQuiz()}
                          isRegeneratingQuiz={isRegeneratingQuiz}
                          onQuizComplete={() => triggerCelebration()}
                          onFlashcardProgress={handleFlashcardProgress}
                          onQuizProgress={handleQuizProgress}
                        />
                      </motion.div>
                    )}
                  </div>
                </div>

                {/* Right Column Desktop (38%): Visual Studio Stack (leads on mobile) */}
                <aside
                  aria-label="Panel Visual Penjelasan"
                  data-testid="visual-studio-stack"
                  className="order-1 lg:order-2 lg:sticky lg:top-5 space-y-4 min-w-0"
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
                </aside>
              </div>
            </motion.div>
          ) : (
            /* Open Airy Center Hero ("Mau belajar apa hari ini?") + 4 Pastel Subject Cards + Lanjutkan Belajar */
            <motion.div
              key="home-spatial-hero"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 1.0, ease: EASE_FLUID }}
              className="space-y-4"
            >
              {studyPackage && inputMode === 'materi' && (
                <div className="max-w-[680px] mx-auto flex items-center justify-between gap-2 bg-[#E8F0EA] border border-[#4A7C59]/25 rounded-full px-4 py-2 text-xs">
                  <span className="text-[#1F2421] truncate">
                    Materi terbuka:{' '}
                    <span className="font-semibold">{studyPackage.title}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => setActiveView('lesson')}
                    className="font-semibold text-[#3D684A] hover:underline shrink-0 cursor-pointer"
                  >
                    Buka lagi →
                  </button>
                </div>
              )}

              <StudyInputPanel
                mode={inputMode}
                isLoading={isLoading}
                prefillSelection={prefillSelection}
                onGenerate={handleGenerateStudy}
                onSolveLens={handleSolveLens}
                onLoadSamplePreview={handleLoadSamplePreview}
                onLoadSampleLens={handleLoadSampleLens}
                hasActiveLesson={Boolean(studyPackage)}
                hasActiveLens={Boolean(lensSolution)}
                studyCheckpoints={studyCheckpoints}
                onSelectCheckpoint={handleSelectCheckpoint}
                chatSlot={
                  <ChatAiPanel studyPackage={studyPackage} mood={studyMood} />
                }
              />
            </motion.div>
          )}
        </main>
      </div>

      {/* Spatial Floating Bottom Capsule Dock */}
      <FloatingBottomDock
        activeMode={inputMode}
        onSelectMode={handleSelectDockMode}
        desk={desk}
        buddyMode={buddyMode}
      />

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
