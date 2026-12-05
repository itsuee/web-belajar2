import type {
  AttachmentKind,
  FlashcardDeckState,
  FlashcardItem,
  PomodoroPhase,
  QuizQuestion,
  RecentStudyTopic,
  StudyMood,
  UserStudyProfile,
} from '../types/study';
import { detectAttachmentKind } from './documentParser.ts';

export const FOCUS_DURATION_SECONDS = 25 * 60;
export const REST_DURATION_SECONDS = 5 * 60;

export interface QuizScoreSummary {
  totalQuestions: number;
  answeredCount: number;
  correctCount: number;
  wrongCount: number;
  scoreOutOf100: number;
  isComplete: boolean;
  isPerfect: boolean;
}

export function calculateQuizScore(params: {
  questions: QuizQuestion[];
  mcqSelections: Record<string, number>;
  shortUnderstandingMap?: Record<string, boolean>;
}): QuizScoreSummary {
  const { questions, mcqSelections, shortUnderstandingMap = {} } = params;
  const totalQuestions = questions.length;
  let answeredCount = 0;
  let correctCount = 0;

  for (const q of questions) {
    if (q.type === 'mcq') {
      const selected = mcqSelections[q.id];
      if (selected !== undefined) {
        answeredCount += 1;
        if (selected === q.correctIndex) {
          correctCount += 1;
        }
      }
    } else if (q.id in shortUnderstandingMap) {
      answeredCount += 1;
      if (shortUnderstandingMap[q.id]) {
        correctCount += 1;
      }
    }
  }

  const wrongCount = Math.max(0, answeredCount - correctCount);
  const scoreOutOf100 =
    totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 100) : 0;
  const isComplete = totalQuestions > 0 && answeredCount === totalQuestions;
  const isPerfect = isComplete && correctCount === totalQuestions && scoreOutOf100 === 100;

  return {
    totalQuestions,
    answeredCount,
    correctCount,
    wrongCount,
    scoreOutOf100,
    isComplete,
    isPerfect,
  };
}

export const DEFAULT_ENCOURAGEMENT_NOTE = `Sayang, jangan terlalu keras sama diri sendiri ya. Kamu sudah berusaha sejauh ini, dan itu saja sudah hebat banget.

Ambil napas sebentar, minum air putih dulu, lalu lanjutkan pelan-pelan satu halaman demi satu halaman. Kamu nggak harus hafal semuanya dalam satu malam—yang penting kamu paham alurnya. Aku selalu bangga sama kamu, semangat ya!`;

/**
 * Computes integer day difference between today (local midnight) and examDateStr (YYYY-MM-DD).
 */
export function calculateDaysUntilExam(
  examDateStr: string,
  referenceDate: Date = new Date()
): number | null {
  if (!examDateStr || !/^\d{4}-\d{2}-\d{2}$/.test(examDateStr)) {
    return null;
  }
  const [year, month, day] = examDateStr.split('-').map(Number);
  const examMidnight = new Date(year, month - 1, day);
  if (
    examMidnight.getFullYear() !== year ||
    examMidnight.getMonth() !== month - 1 ||
    examMidnight.getDate() !== day
  ) {
    return null;
  }
  const refMidnight = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate()
  );
  const diffMs = examMidnight.getTime() - refMidnight.getTime();
  return Math.round(diffMs / (1000 * 60 * 60 * 24));
}

export function formatIndonesianDate(examDateStr: string): string {
  if (!examDateStr || !/^\d{4}-\d{2}-\d{2}$/.test(examDateStr)) {
    return '';
  }
  const [year, month, day] = examDateStr.split('-').map(Number);
  const months = [
    'Januari',
    'Februari',
    'Maret',
    'April',
    'Mei',
    'Juni',
    'Juli',
    'Agustus',
    'September',
    'Oktober',
    'November',
    'Desember',
  ];
  const monthName = months[month - 1];
  if (!monthName) return '';
  return `${day} ${monthName} ${year}`;
}

export function formatExamCountdown(
  days: number | null,
  examDateStr?: string
): string {
  if (days === null) {
    return 'Jadwal ujian belum diatur';
  }
  const dateLabel = examDateStr ? formatIndonesianDate(examDateStr) : '';
  const suffix = dateLabel ? ` · ${dateLabel}` : '';
  if (days === 0) {
    return `Hari ujian hari ini${suffix}`;
  }
  if (days > 0) {
    return `H-${days} menuju ujian${suffix}`;
  }
  return `Ujian ${Math.abs(days)} hari lalu${suffix}`;
}

export function safeGetStorageItem(key: string): string | null {
  try {
    if (typeof globalThis === 'undefined' || !('localStorage' in globalThis)) {
      return null;
    }
    return globalThis.localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function safeSetStorageItem(key: string, value: string): boolean {
  try {
    if (typeof globalThis === 'undefined' || !('localStorage' in globalThis)) {
      return false;
    }
    globalThis.localStorage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

export function parseStudyProfile(raw: string | null): UserStudyProfile | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<UserStudyProfile>;
    if (
      typeof parsed.name === 'string' &&
      parsed.name.trim().length > 0 &&
      typeof parsed.examDate === 'string' &&
      calculateDaysUntilExam(parsed.examDate) !== null
    ) {
      return {
        name: parsed.name.trim(),
        examDate: parsed.examDate,
      };
    }
    return null;
  } catch {
    return null;
  }
}

export function getDefaultAutostartProfile(
  referenceDate: Date = new Date()
): UserStudyProfile {
  const target = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate() + 14
  );
  const yyyy = target.getFullYear();
  const mm = String(target.getMonth() + 1).padStart(2, '0');
  const dd = String(target.getDate()).padStart(2, '0');
  return {
    name: 'Nadia',
    examDate: `${yyyy}-${mm}-${dd}`,
  };
}

export function createFlashcardDeckState(
  cards: FlashcardItem[]
): FlashcardDeckState {
  return {
    allCards: [...cards],
    queue: [...cards],
    masteredIds: [],
    reviewedIds: [],
    requeuedCount: 0,
  };
}

export function markFlashcardMastered(
  state: FlashcardDeckState
): FlashcardDeckState {
  if (state.queue.length === 0) return state;
  const [current, ...rest] = state.queue;
  const masteredIds = state.masteredIds.includes(current.id)
    ? state.masteredIds
    : [...state.masteredIds, current.id];
  const reviewedIds = state.reviewedIds.includes(current.id)
    ? state.reviewedIds
    : [...state.reviewedIds, current.id];

  return {
    ...state,
    queue: rest,
    masteredIds,
    reviewedIds,
  };
}

export function markFlashcardDoubtful(
  state: FlashcardDeckState
): FlashcardDeckState {
  if (state.queue.length === 0) return state;
  const [current, ...rest] = state.queue;
  // Re-insert 2 cards ahead (or at the end if queue is shorter) so she gets a quick breather before seeing it again
  const insertAt = Math.min(2, rest.length);
  const nextQueue = [
    ...rest.slice(0, insertAt),
    current,
    ...rest.slice(insertAt),
  ];
  const reviewedIds = state.reviewedIds.includes(current.id)
    ? state.reviewedIds
    : [...state.reviewedIds, current.id];

  return {
    ...state,
    queue: nextQueue,
    reviewedIds,
    requeuedCount: state.requeuedCount + 1,
  };
}

export function getFlashcardProgressPercent(state: FlashcardDeckState): number {
  if (state.allCards.length === 0) return 0;
  return Math.round((state.masteredIds.length / state.allCards.length) * 100);
}

export function formatTimerClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function getNextPomodoroPhase(currentPhase: PomodoroPhase): {
  phase: PomodoroPhase;
  seconds: number;
  reminderText: string;
} {
  if (currentPhase === 'focus') {
    return {
      phase: 'rest',
      seconds: REST_DURATION_SECONDS,
      reminderText:
        'Waktunya istirahat 5 menit dulu. Minum air putih dan lemaskan bahu sebentar ya.',
    };
  }
  return {
    phase: 'focus',
    seconds: FOCUS_DURATION_SECONDS,
    reminderText:
      'Istirahat selesai! Yuk fokus pelan-pelan lagi selama 25 menit ke depan.',
  };
}

export function lockMcqSelection(
  selections: Record<string, number>,
  questionId: string,
  optionIdx: number
): Record<string, number> {
  if (Object.prototype.hasOwnProperty.call(selections, questionId)) {
    return selections;
  }
  return {
    ...selections,
    [questionId]: optionIdx,
  };
}

export function validateAttachmentFile(file: {
  name: string;
  size: number;
  type: string;
}): { ok: boolean; kind?: AttachmentKind; error?: string } {
  return detectAttachmentKind(file);
}

export const STUDY_MOOD_OPTIONS: ReadonlyArray<{
  id: StudyMood;
  emoji: string;
  label: string;
  helperText: string;
}> = [
  {
    id: 'semangat',
    emoji: '🌸',
    label: 'Semangat',
    helperText: 'Ritme jelas, hangat, dan penuh dorongan positif',
  },
  {
    id: 'agak_capek',
    emoji: '🥱',
    label: 'Agak Capek',
    helperText: 'Penjelasan ekstra lembut dengan jeda napas yang nyaman',
  },
  {
    id: 'pelan_aja',
    emoji: '🍵',
    label: 'Pelan-pelan aja',
    helperText: 'Diurai sangat sabar langkah demi langkah tanpa buru-buru',
  },
];

export function parseStudyMood(raw: unknown): StudyMood {
  if (raw === 'semangat' || raw === 'agak_capek' || raw === 'pelan_aja') {
    return raw;
  }
  return 'semangat';
}

export function buildMoodPedagogyInstruction(mood: StudyMood): string {
  switch (mood) {
    case 'agak_capek':
      return 'PENYESUAIAN SUASANA HATI PENGGUNA ("Agak Capek"): Hari ini dia sedang sedikit lelah. Gunakan kalimat yang ekstra lembut, menenangkan, dan pendek-pendek agar tidak terasa melelahkan di mata. Hindari membombardir istilah bertumpuk sekaligus, sisipkan pengingat hangat untuk jangan terlalu memaksakan diri, dan beri analogi yang sangat ringan dicerna.';
    case 'pelan_aja':
      return 'PENYESUAIAN SUASANA HATI PENGGUNA ("Pelan-pelan aja"): Dia ingin belajar sangat pelan dan bertahap. Uraikan setiap konsep dari fondasi paling dasar dengan sabar tanpa melompat satu langkah pun. Pecah ide besar menjadi langkah-langkah kecil yang jelas, pakai nada paling penuh kesabaran dan kasih sayang, dan yakinkan dia bahwa memahami pelan-pelan itu sangat bagus.';
    case 'semangat':
    default:
      return 'PENYESUAIAN SUASANA HATI PENGGUNA ("Semangat"): Hari ini energinya sedang baik dan siap menyerap materi. Sajikan alur belajar yang mengalir jernih, penuh semangat yang hangat, kaya wawasan, serta tetap santai dan bersahabat.';
  }
}

export const MAX_RECENT_STUDY_TOPICS = 4;

export function parseRecentStudyTopics(raw: string | null): RecentStudyTopic[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const results: RecentStudyTopic[] = [];
    for (const item of parsed) {
      if (!item || typeof item !== 'object') continue;
      const obj = item as Record<string, unknown>;
      const topic = typeof obj.topic === 'string' ? obj.topic.trim() : '';
      const title = typeof obj.title === 'string' ? obj.title.trim() : '';
      if (!topic || !title) continue;
      results.push({
        id:
          typeof obj.id === 'string' && obj.id.trim()
            ? obj.id.trim()
            : `recent-${results.length + 1}`,
        topic,
        title,
        ...(typeof obj.focus === 'string' && obj.focus.trim()
          ? { focus: obj.focus.trim() }
          : {}),
        ...(typeof obj.subjectContext === 'string' && obj.subjectContext.trim()
          ? { subjectContext: obj.subjectContext.trim() }
          : {}),
        updatedAt:
          typeof obj.updatedAt === 'number' && Number.isFinite(obj.updatedAt)
            ? obj.updatedAt
            : Date.now(),
        ...(obj.isSample === true ? { isSample: true } : {}),
      });
      if (results.length >= MAX_RECENT_STUDY_TOPICS) break;
    }
    return results;
  } catch {
    return [];
  }
}

export function addRecentStudyTopic(
  existing: RecentStudyTopic[],
  entry: {
    topic: string;
    title: string;
    focus?: string;
    subjectContext?: string;
    isSample?: boolean;
  },
  now: number = Date.now()
): RecentStudyTopic[] {
  const cleanTopic = entry.topic.trim();
  const cleanTitle = entry.title.trim() || cleanTopic;
  if (!cleanTopic) return existing;

  const dedupKey = `${cleanTopic.toLowerCase()}::${(entry.focus ?? '')
    .trim()
    .toLowerCase()}`;

  const filtered = existing.filter((item) => {
    if (entry.isSample && item.isSample) {
      return false;
    }
    const itemKey = `${item.topic.toLowerCase()}::${(item.focus ?? '')
      .trim()
      .toLowerCase()}`;
    return itemKey !== dedupKey;
  });

  const nextItem: RecentStudyTopic = {
    id: `sticky-${now}-${filtered.length + 1}`,
    topic: cleanTopic,
    title: cleanTitle,
    ...(entry.focus?.trim() ? { focus: entry.focus.trim() } : {}),
    ...(entry.subjectContext?.trim()
      ? { subjectContext: entry.subjectContext.trim() }
      : {}),
    updatedAt: now,
    ...(entry.isSample ? { isSample: true } : {}),
  };

  return [nextItem, ...filtered].slice(0, MAX_RECENT_STUDY_TOPICS);
}
