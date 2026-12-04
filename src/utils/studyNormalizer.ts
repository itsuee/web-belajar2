import type {
  FlashcardItem,
  LensSolution,
  LensStep,
  LessonSection,
  QuizQuestion,
  StudyPackage,
  StudyReferenceSource,
} from '../types/study.ts';

function asTrimmedString(value: unknown): string {
  if (typeof value === 'string') return value.trim();
  if (typeof value === 'number' || typeof value === 'boolean') {
    return String(value).trim();
  }
  return '';
}

function findOutermostJsonSlice(text: string): string | null {
  const firstObj = text.indexOf('{');
  const firstArr = text.indexOf('[');
  let start = -1;
  let openChar = '{';
  let closeChar = '}';

  if (firstObj !== -1 && (firstArr === -1 || firstObj < firstArr)) {
    start = firstObj;
  } else if (firstArr !== -1) {
    start = firstArr;
    openChar = '[';
    closeChar = ']';
  }

  if (start === -1) return null;

  let depth = 0;
  let inString = false;
  let escaped = false;

  for (let i = start; i < text.length; i += 1) {
    const ch = text[i];
    if (inString) {
      if (escaped) {
        escaped = false;
      } else if (ch === '\\') {
        escaped = true;
      } else if (ch === '"') {
        inString = false;
      }
      continue;
    }

    if (ch === '"') {
      inString = true;
      continue;
    }
    if (ch === openChar) {
      depth += 1;
    } else if (ch === closeChar) {
      depth -= 1;
      if (depth === 0) {
        return text.slice(start, i + 1);
      }
    }
  }

  // If truncated before closing brace, fall back to last matching close char if any
  const lastClose = text.lastIndexOf(closeChar);
  if (lastClose > start) {
    return text.slice(start, lastClose + 1);
  }
  return null;
}

export function extractAndParseJson<T>(
  rawText: string | undefined,
  fallbackError: string
): T {
  const cleaned = (rawText ?? '')
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  if (!cleaned) {
    throw new Error(`EMPTY_MODEL_RESPONSE: ${fallbackError}`);
  }

  try {
    return JSON.parse(cleaned) as T;
  } catch {
    // Try extracting outermost JSON object/array and repairing trailing commas
    const extracted = findOutermostJsonSlice(cleaned) ?? cleaned;
    const withoutTrailingCommas = extracted.replace(/,\s*([}\]])/g, '$1');
    try {
      return JSON.parse(withoutTrailingCommas) as T;
    } catch {
      throw new Error(`MALFORMED_JSON_RESPONSE: ${fallbackError}`);
    }
  }
}

export function normalizeReferenceSources(
  rawRefs: unknown
): StudyReferenceSource[] {
  if (!Array.isArray(rawRefs)) return [];
  const results: StudyReferenceSource[] = [];
  for (let i = 0; i < rawRefs.length; i += 1) {
    const item = rawRefs[i];
    if (!item || typeof item !== 'object') continue;
    const obj = item as Record<string, unknown>;
    const title = asTrimmedString(obj.title);
    const insight = asTrimmedString(obj.insight);
    if (!title || !insight) continue;

    const sourceTypeRaw = asTrimmedString(obj.sourceType) || 'Buku';
    const sourceType =
      sourceTypeRaw === 'Buku' ||
      sourceTypeRaw === 'Jurnal' ||
      sourceTypeRaw === 'Majalah' ||
      sourceTypeRaw === 'Referensi Lain'
        ? sourceTypeRaw
        : sourceTypeRaw;

    results.push({
      id: asTrimmedString(obj.id) || `ref-${results.length + 1}`,
      sourceType,
      title,
      authorOrPublisher:
        asTrimmedString(obj.authorOrPublisher) || 'Sumber Akademik',
      insight,
    });
  }
  return results;
}

export function normalizeLessonSections(rawSections: unknown): LessonSection[] {
  if (!Array.isArray(rawSections)) return [];
  const results: LessonSection[] = [];

  for (let i = 0; i < rawSections.length; i += 1) {
    const item = rawSections[i];
    if (!item || typeof item !== 'object') continue;
    const obj = item as Record<string, unknown>;

    const heading =
      asTrimmedString(obj.heading) || `Bagian ${results.length + 1}`;
    const rawParas = Array.isArray(obj.paragraphs)
      ? obj.paragraphs
      : typeof obj.paragraphs === 'string'
      ? obj.paragraphs.split(/\n{2,}/)
      : [];

    const paragraphs = rawParas
      .map((p) => asTrimmedString(p))
      .filter((p) => p.length > 0);

    if (paragraphs.length === 0) continue;

    const analogy = asTrimmedString(obj.analogy);
    const keyTakeaway = asTrimmedString(obj.keyTakeaway);

    results.push({
      id: asTrimmedString(obj.id) || `sec-${results.length + 1}`,
      heading,
      paragraphs,
      ...(analogy ? { analogy } : {}),
      ...(keyTakeaway ? { keyTakeaway } : {}),
    });
  }

  return results;
}

export function normalizeExamKeyPoints(rawPoints: unknown): string[] {
  if (!Array.isArray(rawPoints)) return [];
  return rawPoints.map((p) => asTrimmedString(p)).filter(Boolean);
}

export function normalizeFlashcards(rawCards: unknown): FlashcardItem[] {
  if (!Array.isArray(rawCards)) return [];
  const results: FlashcardItem[] = [];
  for (let i = 0; i < rawCards.length; i += 1) {
    const item = rawCards[i];
    if (!item || typeof item !== 'object') continue;
    const obj = item as Record<string, unknown>;
    const front = asTrimmedString(obj.front);
    const back = asTrimmedString(obj.back);
    if (!front || !back) continue;
    const hint = asTrimmedString(obj.hint);
    results.push({
      id: asTrimmedString(obj.id) || `fc-${results.length + 1}`,
      front,
      back,
      ...(hint ? { hint } : {}),
    });
  }
  return results;
}

export function normalizeQuizQuestions(
  rawQuiz: unknown,
  targetCount = 25,
  options: { allowShort?: boolean } = {}
): QuizQuestion[] {
  if (!Array.isArray(rawQuiz)) return [];
  const results: QuizQuestion[] = [];
  const seenQuestions = new Set<string>();

  for (let i = 0; i < rawQuiz.length; i += 1) {
    const item = rawQuiz[i];
    if (!item || typeof item !== 'object') continue;
    const obj = item as Record<string, unknown>;
    const question = asTrimmedString(obj.question);
    if (!question) continue;

    const dedupKey = question.toLowerCase().replace(/\s+/g, ' ');
    if (seenQuestions.has(dedupKey)) continue;

    const rawType = asTrimmedString(obj.type).toLowerCase();
    if (options.allowShort && rawType === 'short') {
      const sampleAnswer = asTrimmedString(obj.sampleAnswer);
      const explanation =
        asTrimmedString(obj.explanation) || sampleAnswer || question;
      seenQuestions.add(dedupKey);
      results.push({
        id: asTrimmedString(obj.id) || `q-${results.length + 1}`,
        type: 'short',
        question,
        sampleAnswer: sampleAnswer || undefined,
        explanation,
      });
      if (results.length >= targetCount) break;
      continue;
    }

    const rawOptions = Array.isArray(obj.options)
      ? obj.options.map((opt) => asTrimmedString(opt)).filter(Boolean)
      : [];

    if (rawOptions.length < 2) continue;
    while (rawOptions.length < 4) {
      rawOptions.push(`Pilihan alternatif ${rawOptions.length + 1}`);
    }
    const cleanOptions = rawOptions.slice(0, 4);

    const parsedIdx =
      typeof obj.correctIndex === 'number'
        ? Math.round(obj.correctIndex)
        : Number.parseInt(asTrimmedString(obj.correctIndex) || '0', 10);
    const correctIndex =
      Number.isFinite(parsedIdx) && parsedIdx >= 0 && parsedIdx <= 3
        ? parsedIdx
        : 0;

    const explanation =
      asTrimmedString(obj.explanation) ||
      `Jawaban yang paling tepat adalah opsi ${String.fromCharCode(
        65 + correctIndex
      )} karena paling sesuai dengan konsep inti materi ini.`;

    seenQuestions.add(dedupKey);
    results.push({
      id: `q-${results.length + 1}`,
      type: 'mcq',
      question,
      options: cleanOptions,
      correctIndex,
      explanation,
    });

    if (results.length >= targetCount) break;
  }

  return results;
}

export function normalizeStudyPackage(
  raw: unknown,
  defaults: { topic?: string; focus?: string } = {}
): StudyPackage | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;

  const sections = normalizeLessonSections(obj.sections);
  const title =
    asTrimmedString(obj.title) ||
    asTrimmedString(defaults.topic) ||
    asTrimmedString(obj.topic);

  if (!title || sections.length === 0) {
    return null;
  }

  const topic =
    asTrimmedString(obj.topic) || asTrimmedString(defaults.topic) || title;
  const focus = asTrimmedString(obj.focus) || asTrimmedString(defaults.focus);
  const subjectContext =
    asTrimmedString(obj.subjectContext) ||
    'Rangkuman Materi · Buku Teks, Jurnal, & Majalah';
  const introWarm =
    asTrimmedString(obj.introWarm) ||
    `Yuk kita pelajari ${title} pelan-pelan dengan bahasa yang santai dan gampang dicerna.`;

  return {
    topic,
    ...(focus ? { focus } : {}),
    title,
    subjectContext,
    introWarm,
    references: normalizeReferenceSources(obj.references),
    sections,
    examKeyPoints: normalizeExamKeyPoints(obj.examKeyPoints),
    flashcards: normalizeFlashcards(obj.flashcards),
    quiz: normalizeQuizQuestions(obj.quiz, 25, { allowShort: true }),
  };
}

export function normalizeLensSolution(raw: unknown): LensSolution | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;

  const finalAnswer = asTrimmedString(obj.finalAnswer);
  const rawSteps = Array.isArray(obj.steps) ? obj.steps : [];
  const steps: LensStep[] = [];

  for (let i = 0; i < rawSteps.length; i += 1) {
    const item = rawSteps[i];
    if (!item || typeof item !== 'object') continue;
    const stepObj = item as Record<string, unknown>;
    const whyThisStep = asTrimmedString(stepObj.whyThisStep);
    const formulaOrWork = asTrimmedString(stepObj.formulaOrWork);
    if (!whyThisStep && !formulaOrWork) continue;

    steps.push({
      id: asTrimmedString(stepObj.id) || `step-${steps.length + 1}`,
      stepTitle:
        asTrimmedString(stepObj.stepTitle) || `Langkah ${steps.length + 1}`,
      ...(formulaOrWork ? { formulaOrWork } : {}),
      whyThisStep:
        whyThisStep ||
        'Perhatikan perubahan bentuk atau langkah hitungan di atas.',
    });
  }

  if (!finalAnswer || steps.length === 0) {
    return null;
  }

  const recognizedQuestion =
    asTrimmedString(obj.recognizedQuestion) ||
    'Soal yang terbaca dari foto terlampir.';

  return {
    subjectTag: asTrimmedString(obj.subjectTag) || 'Lensa Soal · Pembahasan',
    recognizedQuestion,
    finalAnswer,
    bigPictureLogic:
      asTrimmedString(obj.bigPictureLogic) ||
      'Mari kita pahami dulu informasi yang diketahui sebelum melangkah ke perhitungannya.',
    steps,
    everydayAnalogy:
      asTrimmedString(obj.everydayAnalogy) ||
      'Bayangkan setiap langkah seperti menyusun potongan puzzle agar gambaran besarnya langsung terlihat.',
    commonMistake:
      asTrimmedString(obj.commonMistake) ||
      'Periksa kembali satuan, tanda plus/minus, dan pertanyaan akhir yang diminta soal.',
    studyTopicSuggestion: asTrimmedString(obj.studyTopicSuggestion),
  };
}
