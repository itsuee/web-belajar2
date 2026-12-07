import type {
  ConcreteExampleItem,
  ExamCommonTrapItem,
  ExamKisiKisiItem,
  ExamPredictedQuestion,
  ExamPredictionData,
  ExamPriorityTag,
  FlashcardItem,
  LensSolution,
  LensStep,
  LessonSection,
  MindmapBranch,
  MindmapData,
  MindmapSubNode,
  QuizQuestion,
  StudyNoteItem,
  StudyOverview,
  StudyPackage,
  StudyReferenceSource,
  VisualAnalogyCallout,
  VisualAnalogySpec,
  VisualAnimationNode,
  VisualAnimationSpec,
  VisualAnimationStep,
  VisualSceneKind,
  WorkedExampleItem,
  WorkedExampleStep,
  WorkedExampleTier,
} from '../types/study.ts';
import {
  repairCorruptedLatex,
  repairJsonLatexEscapes,
} from './mathFormat.ts';

function asTrimmedString(value: unknown): string {
  if (typeof value === 'string') return repairCorruptedLatex(value).trim();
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

  const repairedFirst = repairJsonLatexEscapes(cleaned);
  try {
    return JSON.parse(repairedFirst) as T;
  } catch {
    try {
      return JSON.parse(cleaned) as T;
    } catch {
      const extracted =
        findOutermostJsonSlice(repairedFirst) ??
        findOutermostJsonSlice(cleaned) ??
        repairedFirst;
      const withoutTrailingCommas = repairJsonLatexEscapes(
        extracted.replace(/,\s*([}\]])/g, '$1')
      );
      try {
        return JSON.parse(withoutTrailingCommas) as T;
      } catch {
        throw new Error(`MALFORMED_JSON_RESPONSE: ${fallbackError}`);
      }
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

    const sourceType = asTrimmedString(obj.sourceType) || 'Buku';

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

export function normalizeWorkedExamples(rawList: unknown): WorkedExampleItem[] {
  if (!Array.isArray(rawList)) return [];
  const results: WorkedExampleItem[] = [];

  for (let i = 0; i < rawList.length; i += 1) {
    const rawItem = rawList[i];
    if (!rawItem || typeof rawItem !== 'object') continue;
    const obj = rawItem as Record<string, unknown>;

    const problem = asTrimmedString(obj.problem);
    const finalAnswer = asTrimmedString(obj.finalAnswer);
    if (!problem || !finalAnswer) continue;

    const rawTier = asTrimmedString(obj.tier);
    const tier: WorkedExampleTier = rawTier.toLowerCase().includes('ujian')
      ? 'Level Ujian'
      : 'Level Dasar';

    const givenObj =
      obj.givenAndAsked && typeof obj.givenAndAsked === 'object'
        ? (obj.givenAndAsked as Record<string, unknown>)
        : {};
    const given = Array.isArray(givenObj.given)
      ? givenObj.given.map((g) => asTrimmedString(g)).filter(Boolean)
      : [];
    const asked =
      asTrimmedString(givenObj.asked) ||
      'Tentukan nilai atau hasil yang diminta pada soal.';

    const formulaObj =
      obj.formulaConcept && typeof obj.formulaConcept === 'object'
        ? (obj.formulaConcept as Record<string, unknown>)
        : {};
    const formulaLatex = asTrimmedString(formulaObj.formulaLatex);
    const symbolMeanings = asTrimmedString(formulaObj.symbolMeanings);

    const rawSteps = Array.isArray(obj.steps) ? obj.steps : [];
    const steps: WorkedExampleStep[] = [];
    for (let j = 0; j < rawSteps.length; j += 1) {
      const sItem = rawSteps[j];
      if (!sItem || typeof sItem !== 'object') continue;
      const sObj = sItem as Record<string, unknown>;
      const expression = asTrimmedString(sObj.expression);
      const why = asTrimmedString(sObj.why);
      if (!expression && !why) continue;
      steps.push({
        stepNumber:
          typeof sObj.stepNumber === 'number' && Number.isFinite(sObj.stepNumber)
            ? Math.max(1, Math.round(sObj.stepNumber))
            : steps.length + 1,
        expression: expression || why,
        why: why || 'Perhatikan perubahan operasi pada langkah ini.',
      });
    }

    if (steps.length === 0) {
      steps.push({
        stepNumber: 1,
        expression: finalAnswer,
        why: 'Substitusikan data yang diketahui ke konsep inti lalu periksa satuannya.',
      });
    }

    results.push({
      id: asTrimmedString(obj.id) || `we-${results.length + 1}`,
      tier,
      title: asTrimmedString(obj.title) || `Contoh Hitungan #${results.length + 1}`,
      problem,
      givenAndAsked: {
        given: given.length > 0 ? given : ['Data utama sesuai pernyataan pada soal.'],
        asked,
      },
      formulaConcept: {
        formulaLatex: formulaLatex || '$$\\text{Gunakan hubungan konsep inti}$$',
        symbolMeanings:
          symbolMeanings ||
          'Cocokkan setiap variabel atau besaran dengan satuan yang konsisten.',
      },
      steps,
      finalAnswer,
    });

    if (results.length >= 4) break;
  }

  return results;
}

function normalizePriorityTag(raw: unknown): ExamPriorityTag {
  const text = asTrimmedString(raw).toLowerCase();
  if (text.includes('jebakan')) return 'Sering Jadi Jebakan';
  if (text.includes('kunci')) return 'Konsep Kunci';
  return 'Wajib Keluar';
}

export function normalizeExamPrediction(
  rawPrediction: unknown,
  fallback: {
    title: string;
    sections: LessonSection[];
    examKeyPoints: string[];
    workedExamples: WorkedExampleItem[];
  }
): ExamPredictionData {
  const obj =
    rawPrediction && typeof rawPrediction === 'object'
      ? (rawPrediction as Record<string, unknown>)
      : {};

  const kisiKisi: ExamKisiKisiItem[] = [];
  if (Array.isArray(obj.kisiKisi)) {
    for (let i = 0; i < obj.kisiKisi.length; i += 1) {
      const item = obj.kisiKisi[i];
      if (!item || typeof item !== 'object') continue;
      const kObj = item as Record<string, unknown>;
      const subTopic = asTrimmedString(kObj.subTopic);
      const reason = asTrimmedString(kObj.reason);
      if (!subTopic) continue;
      kisiKisi.push({
        id: asTrimmedString(kObj.id) || `kisi-${kisiKisi.length + 1}`,
        subTopic,
        priority: normalizePriorityTag(kObj.priority),
        reason:
          reason ||
          `Sering muncul sebagai materi inti pada ujian bab ${fallback.title}.`,
      });
      if (kisiKisi.length >= 6) break;
    }
  }

  const finalKisi: ExamKisiKisiItem[] =
    kisiKisi.length > 0
      ? kisiKisi
      : fallback.sections.slice(0, 4).map((sec, idx) => ({
          id: `kisi-${idx + 1}`,
          subTopic: sec.heading.replace(/^\d+\.\s*/, ''),
          priority:
            idx === 0
              ? 'Wajib Keluar'
              : idx === 1
              ? 'Sering Jadi Jebakan'
              : 'Konsep Kunci',
          reason:
            sec.keyTakeaway ||
            fallback.examKeyPoints[idx] ||
            sec.paragraphs[0] ||
            `Konsep pokok pada ${fallback.title}.`,
        }));

  const commonTraps: ExamCommonTrapItem[] = [];
  if (Array.isArray(obj.commonTraps)) {
    for (let i = 0; i < obj.commonTraps.length; i += 1) {
      const item = obj.commonTraps[i];
      if (!item || typeof item !== 'object') continue;
      const tObj = item as Record<string, unknown>;
      const trapTitle = asTrimmedString(tObj.trapTitle);
      const twistPattern = asTrimmedString(tObj.twistPattern);
      const howToAvoid = asTrimmedString(tObj.howToAvoid);
      if (!trapTitle && !twistPattern) continue;
      commonTraps.push({
        id: asTrimmedString(tObj.id) || `trap-${commonTraps.length + 1}`,
        trapTitle: trapTitle || `Jebakan Umum #${commonTraps.length + 1}`,
        twistPattern:
          twistPattern ||
          'Soal sering membalik kondisi atau mengubah satuan di tengah kalimat.',
        howToAvoid:
          howToAvoid ||
          'Baca ulang apa yang ditanyakan di akhir soal sebelum memilih rumus atau opsi jawaban.',
      });
      if (commonTraps.length >= 4) break;
    }
  }

  const finalTraps: ExamCommonTrapItem[] =
    commonTraps.length > 0
      ? commonTraps
      : (fallback.examKeyPoints.length > 0
          ? fallback.examKeyPoints.slice(0, 3).map((pt, idx) => ({
              id: `trap-${idx + 1}`,
              trapTitle: `Poin Rawan Keliru #${idx + 1}`,
              twistPattern: pt,
              howToAvoid:
                'Pahami logika sebab-akibatnya alih-alih sekadar menghafal definisi singkat.',
            }))
          : fallback.sections.slice(0, 3).map((sec, idx) => ({
              id: `trap-${idx + 1}`,
              trapTitle: `Kesalahpahaman Umum: ${sec.heading.replace(/^\d+\.\s*/, '')}`,
              twistPattern:
                sec.keyTakeaway ||
                sec.paragraphs[0] ||
                'Definisi dan penerapan sering tertukar saat soal diubah sudut pandangnya.',
              howToAvoid:
                'Baca ulang kalimat tanya secara utuh dan cocokkan dengan contoh nyatanya.',
            })));

  const predictedQuestions: ExamPredictedQuestion[] = [];
  if (Array.isArray(obj.predictedQuestions)) {
    for (let i = 0; i < obj.predictedQuestions.length; i += 1) {
      const item = obj.predictedQuestions[i];
      if (!item || typeof item !== 'object') continue;
      const qObj = item as Record<string, unknown>;
      const question = asTrimmedString(qObj.question);
      const finalAnswer = asTrimmedString(qObj.finalAnswer);
      if (!question || !finalAnswer) continue;
      const rawKind = asTrimmedString(qObj.kind).toLowerCase();
      const rawDiff = asTrimmedString(qObj.difficulty).toLowerCase();
      const rawSteps = Array.isArray(qObj.steps)
        ? qObj.steps.map((s) => asTrimmedString(s)).filter(Boolean)
        : [];
      predictedQuestions.push({
        id: asTrimmedString(qObj.id) || `pred-${predictedQuestions.length + 1}`,
        kind: rawKind.includes('hitung') ? 'Hitungan' : 'Konsep',
        difficulty: rawDiff.includes('dasar') ? 'Level Dasar' : 'Level Ujian',
        question,
        steps:
          rawSteps.length > 0
            ? rawSteps
            : [finalAnswer],
        finalAnswer,
        coreTip:
          asTrimmedString(qObj.coreTip) ||
          'Perhatikan kata kunci pada pertanyaan untuk menentukan konsep utama.',
      });
      if (predictedQuestions.length >= 8) break;
    }
  }

  const finalPredicted: ExamPredictedQuestion[] =
    predictedQuestions.length > 0
      ? predictedQuestions
      : [
          ...fallback.workedExamples.map((we, idx) => ({
            id: `pred-we-${idx + 1}`,
            kind: 'Hitungan' as const,
            difficulty: we.tier,
            question: we.problem,
            steps: we.steps.map((s) => `${s.expression} — ${s.why}`),
            finalAnswer: we.finalAnswer,
            coreTip: we.formulaConcept.symbolMeanings,
          })),
          ...fallback.sections.slice(0, 3).map((sec, idx) => ({
            id: `pred-sec-${idx + 1}`,
            kind: 'Konsep' as const,
            difficulty: idx === 0 ? ('Level Dasar' as const) : ('Level Ujian' as const),
            question: `Jelaskan inti dan alasan terjadinya fenomena pada bagian "${sec.heading.replace(
              /^\d+\.\s*/,
              ''
            )}"!`,
            steps: [
              sec.paragraphs[0] || sec.heading,
              sec.analogy || sec.keyTakeaway || 'Hubungkan sebab dengan akibatnya.',
            ],
            finalAnswer: sec.keyTakeaway || sec.paragraphs[0] || sec.heading,
            coreTip:
              fallback.examKeyPoints[idx] ||
              'Mulai jawaban dengan definisi singkat lalu beri 1 contoh nyata.',
          })),
        ].slice(0, 6);

  return {
    kisiKisi: finalKisi,
    commonTraps: finalTraps,
    predictedQuestions: finalPredicted,
  };
}

export function normalizeStudyOverview(
  rawOverview: unknown,
  fallback: {
    title: string;
    introWarm: string;
    sections: LessonSection[];
    examKeyPoints: string[];
  }
): StudyOverview {
  const obj =
    rawOverview && typeof rawOverview === 'object'
      ? (rawOverview as Record<string, unknown>)
      : {};

  const rawBigPicture = asTrimmedString(obj.bigPicture);
  const rawGoals = Array.isArray(obj.learningGoals)
    ? obj.learningGoals.map((g) => asTrimmedString(g)).filter(Boolean)
    : [];
  const rawPrerequisite = asTrimmedString(obj.prerequisiteHint);

  const fallbackGoals =
    fallback.sections.length > 0
      ? fallback.sections
          .slice(0, 4)
          .map((s) =>
            s.keyTakeaway
              ? s.keyTakeaway
              : `Memahami alur utama pada bagian ${s.heading.replace(/^\d+\.\s*/, '')}.`
          )
      : fallback.examKeyPoints.slice(0, 3);

  return {
    bigPicture:
      rawBigPicture ||
      `${fallback.introWarm} Secara menyeluruh, materi "${fallback.title}" menghubungkan konsep inti menjadi satu alur yang runtut dan siap dipraktikkan.`,
    learningGoals:
      rawGoals.length > 0
        ? rawGoals.slice(0, 5)
        : fallbackGoals.length > 0
        ? fallbackGoals
        : [`Menguasai konsep dasar dan penerapan utama dalam ${fallback.title}.`],
    ...(rawPrerequisite ? { prerequisiteHint: rawPrerequisite } : {}),
  };
}

export function normalizeStudyNotes(
  rawNotes: unknown,
  fallback: {
    sections: LessonSection[];
    examKeyPoints: string[];
  }
): StudyNoteItem[] {
  const results: StudyNoteItem[] = [];
  if (Array.isArray(rawNotes)) {
    for (let i = 0; i < rawNotes.length; i += 1) {
      const item = rawNotes[i];
      if (!item || typeof item !== 'object') continue;
      const obj = item as Record<string, unknown>;
      const content = asTrimmedString(obj.content);
      if (!content) continue;
      const highlight = asTrimmedString(obj.highlight);
      results.push({
        id: asTrimmedString(obj.id) || `note-${results.length + 1}`,
        label: asTrimmedString(obj.label) || `Catatan Inti #${results.length + 1}`,
        content,
        ...(highlight ? { highlight } : {}),
      });
    }
  }

  if (results.length > 0) {
    return results.slice(0, 6);
  }

  return fallback.sections.slice(0, 4).map((sec, idx) => ({
    id: `note-${idx + 1}`,
    label: sec.heading.replace(/^\d+\.\s*/, ''),
    content: sec.keyTakeaway || sec.paragraphs[0] || '',
    ...(fallback.examKeyPoints[idx]
      ? { highlight: fallback.examKeyPoints[idx] }
      : {}),
  }));
}

export function normalizeMindmap(
  rawMindmap: unknown,
  fallback: {
    title: string;
    introWarm: string;
    sections: LessonSection[];
  }
): MindmapData {
  const obj =
    rawMindmap && typeof rawMindmap === 'object'
      ? (rawMindmap as Record<string, unknown>)
      : {};

  const centerLabel =
    asTrimmedString(obj.centerLabel) || fallback.title;
  const centerSummary =
    asTrimmedString(obj.centerSummary) || fallback.introWarm;

  const branches: MindmapBranch[] = [];
  if (Array.isArray(obj.branches)) {
    for (let i = 0; i < obj.branches.length; i += 1) {
      const rawB = obj.branches[i];
      if (!rawB || typeof rawB !== 'object') continue;
      const bObj = rawB as Record<string, unknown>;
      const title = asTrimmedString(bObj.title);
      if (!title) continue;

      const rawSubs = Array.isArray(bObj.subNodes) ? bObj.subNodes : [];
      const subNodes: MindmapSubNode[] = [];
      for (let j = 0; j < rawSubs.length; j += 1) {
        const sItem = rawSubs[j];
        if (!sItem || typeof sItem !== 'object') continue;
        const sObj = sItem as Record<string, unknown>;
        const label = asTrimmedString(sObj.label);
        if (!label) continue;
        subNodes.push({
          id: asTrimmedString(sObj.id) || `sub-${branches.length + 1}-${subNodes.length + 1}`,
          label,
          detail:
            asTrimmedString(sObj.detail) ||
            `Konsep bagian dari ${title}.`,
        });
      }

      branches.push({
        id: asTrimmedString(bObj.id) || `branch-${branches.length + 1}`,
        title,
        relationLabel: asTrimmedString(bObj.relationLabel) || 'cabang konsep',
        summary:
          asTrimmedString(bObj.summary) ||
          `Pokok bahasan utama mengenai ${title}.`,
        subNodes: subNodes.slice(0, 4),
      });

      if (branches.length >= 6) break;
    }
  }

  if (branches.length > 0) {
    return {
      centerLabel,
      centerSummary,
      branches,
    };
  }

  const synthBranches: MindmapBranch[] = fallback.sections
    .slice(0, 6)
    .map((sec, idx) => {
      const cleanTitle = sec.heading.replace(/^\d+\.\s*/, '');
      const subNodes: MindmapSubNode[] = [];
      if (sec.keyTakeaway) {
        subNodes.push({
          id: `sub-${idx + 1}-1`,
          label: 'Inti Konsep',
          detail: sec.keyTakeaway,
        });
      }
      if (sec.analogy) {
        subNodes.push({
          id: `sub-${idx + 1}-2`,
          label: 'Analogi Cepat',
          detail: sec.analogy,
        });
      }
      if (subNodes.length === 0 && sec.paragraphs[0]) {
        subNodes.push({
          id: `sub-${idx + 1}-1`,
          label: 'Penjelasan Ringkas',
          detail: sec.paragraphs[0],
        });
      }

      return {
        id: `branch-${idx + 1}`,
        title:
          cleanTitle.length > 34 ? `${cleanTitle.slice(0, 31).trim()}...` : cleanTitle,
        relationLabel: `bagian ${idx + 1}`,
        summary: sec.keyTakeaway || sec.paragraphs[0] || cleanTitle,
        subNodes,
      };
    });

  return {
    centerLabel,
    centerSummary,
    branches: synthBranches,
  };
}

const VALID_SCENE_KINDS: ReadonlySet<VisualSceneKind> = new Set([
  'cell_city',
  'process_flow',
  'balance_scale',
  'signal_wave',
  'network_hub',
]);

function inferSceneKind(topic: string, title: string): VisualSceneKind {
  const combined = `${topic} ${title}`.toLowerCase();
  if (/(sel\b|biologi|organel|mitokondria|membran|nukleus)/.test(combined)) {
    return 'cell_city';
  }
  if (/(akuntansi|neraca|hukum|keseimbangan|ekonomi|kontrak|setimbang)/.test(combined)) {
    return 'balance_scale';
  }
  if (/(gelombang|listrik|fisika|energi|sinyal|optik|getaran|newton)/.test(combined)) {
    return 'signal_wave';
  }
  if (/(jaringan|komunikasi|sistem|sosial|manajemen|struktur)/.test(combined)) {
    return 'network_hub';
  }
  return 'process_flow';
}

export function normalizeConcreteExamples(
  rawExamples: unknown,
  fallback: {
    sections: LessonSection[];
    title: string;
  }
): ConcreteExampleItem[] {
  const results: ConcreteExampleItem[] = [];
  if (Array.isArray(rawExamples)) {
    for (let i = 0; i < rawExamples.length; i += 1) {
      const item = rawExamples[i];
      if (!item || typeof item !== 'object') continue;
      const obj = item as Record<string, unknown>;
      const title = asTrimmedString(obj.title);
      const scenario = asTrimmedString(obj.scenario);
      const connection = asTrimmedString(obj.connection);
      if (!scenario) continue;
      results.push({
        id: asTrimmedString(obj.id) || `ex-${results.length + 1}`,
        title: title || `Contoh Nyata #${results.length + 1}`,
        scenario,
        connection:
          connection ||
          `Menunjukkan cara kerja inti dari ${fallback.title} dalam keseharian.`,
      });
    }
  }

  if (results.length > 0) {
    return results.slice(0, 4);
  }

  return fallback.sections
    .filter((sec) => Boolean(sec.analogy || sec.keyTakeaway))
    .slice(0, 3)
    .map((sec, idx) => ({
      id: `ex-${idx + 1}`,
      title: sec.heading.replace(/^\d+\.\s*/, ''),
      scenario: sec.analogy || sec.paragraphs[0] || sec.heading,
      connection:
        sec.keyTakeaway ||
        `Menghubungkan gambaran sehari-hari dengan inti materi ${fallback.title}.`,
    }));
}

export function normalizeVisualAnimation(
  rawAnim: unknown,
  fallback: {
    topic: string;
    title: string;
    sections: LessonSection[];
  }
): VisualAnimationSpec {
  const obj =
    rawAnim && typeof rawAnim === 'object'
      ? (rawAnim as Record<string, unknown>)
      : {};

  const rawScene = asTrimmedString(obj.sceneKind) as VisualSceneKind;
  const sceneKind = VALID_SCENE_KINDS.has(rawScene)
    ? rawScene
    : inferSceneKind(fallback.topic, fallback.title);

  const nodes: VisualAnimationNode[] = [];
  if (Array.isArray(obj.nodes)) {
    for (let i = 0; i < obj.nodes.length; i += 1) {
      const item = obj.nodes[i];
      if (!item || typeof item !== 'object') continue;
      const nObj = item as Record<string, unknown>;
      const label = asTrimmedString(nObj.label);
      if (!label) continue;
      nodes.push({
        id: asTrimmedString(nObj.id) || `node-${nodes.length + 1}`,
        label,
        role: asTrimmedString(nObj.role) || 'Tahap konsep',
      });
      if (nodes.length >= 4) break;
    }
  }

  const finalNodes: VisualAnimationNode[] =
    nodes.length >= 3
      ? nodes
      : fallback.sections.slice(0, 4).map((sec, idx) => {
          const clean = sec.heading.replace(/^\d+\.\s*/, '');
          return {
            id: `node-${idx + 1}`,
            label: clean.length > 26 ? `${clean.slice(0, 23).trim()}...` : clean,
            role: sec.keyTakeaway
              ? sec.keyTakeaway.slice(0, 48)
              : `Bagian ${idx + 1}`,
          };
        });

  while (finalNodes.length < 3) {
    const idx = finalNodes.length + 1;
    finalNodes.push({
      id: `node-${idx}`,
      label: idx === 1 ? 'Dasar Konsep' : idx === 2 ? 'Proses Inti' : 'Penerapan Nyata',
      role: `Tahap ${idx}`,
    });
  }

  const nodeIds = new Set(finalNodes.map((n) => n.id));
  const steps: VisualAnimationStep[] = [];
  if (Array.isArray(obj.steps)) {
    for (let i = 0; i < obj.steps.length; i += 1) {
      const item = obj.steps[i];
      if (!item || typeof item !== 'object') continue;
      const sObj = item as Record<string, unknown>;
      const title = asTrimmedString(sObj.title);
      const caption = asTrimmedString(sObj.caption);
      if (!title && !caption) continue;

      const rawActive = Array.isArray(sObj.activeNodeIds)
        ? sObj.activeNodeIds.map((id) => asTrimmedString(id)).filter((id) => nodeIds.has(id))
        : [];
      const fallbackNode = finalNodes[steps.length % finalNodes.length]?.id;
      const activeNodeIds =
        rawActive.length > 0 ? rawActive : fallbackNode ? [fallbackNode] : [];
      const flowLabel = asTrimmedString(sObj.flowLabel);

      steps.push({
        id: asTrimmedString(sObj.id) || `vstep-${steps.length + 1}`,
        title: title || `Tahap ${steps.length + 1}`,
        caption: caption || title,
        activeNodeIds,
        ...(flowLabel ? { flowLabel } : {}),
      });
      if (steps.length >= 4) break;
    }
  }

  const finalSteps: VisualAnimationStep[] =
    steps.length >= 2
      ? steps
      : finalNodes.map((node, idx) => ({
          id: `vstep-${idx + 1}`,
          title: node.label,
          caption:
            fallback.sections[idx]?.keyTakeaway ||
            fallback.sections[idx]?.paragraphs[0] ||
            node.role,
          activeNodeIds: [node.id],
          flowLabel: idx < finalNodes.length - 1 ? 'Lanjut ke tahap berikutnya' : 'Selesai',
        }));

  const curatedYoutubeId = asTrimmedString(obj.curatedYoutubeId);
  const videoTitleHint = asTrimmedString(obj.videoTitleHint);

  return {
    title:
      asTrimmedString(obj.title) || `Alur Visual ${fallback.title}`,
    subtitle:
      asTrimmedString(obj.subtitle) ||
      'Animasi langkah demi langkah supaya alur materinya langsung kebayang.',
    sceneKind,
    nodes: finalNodes,
    steps: finalSteps,
    videoSearchQuery:
      asTrimmedString(obj.videoSearchQuery) ||
      `${fallback.topic} animasi penjelasan bahasa indonesia`,
    ...(videoTitleHint ? { videoTitleHint } : {}),
    ...(/^[a-zA-Z0-9_-]{11}$/.test(curatedYoutubeId)
      ? { curatedYoutubeId }
      : {}),
  };
}

export function normalizeVisualAnalogy(
  rawAnalogy: unknown,
  fallback: {
    topic: string;
    title: string;
    sections: LessonSection[];
  }
): VisualAnalogySpec {
  const obj =
    rawAnalogy && typeof rawAnalogy === 'object'
      ? (rawAnalogy as Record<string, unknown>)
      : {};

  const callouts: VisualAnalogyCallout[] = [];
  if (Array.isArray(obj.callouts)) {
    for (let i = 0; i < obj.callouts.length; i += 1) {
      const item = obj.callouts[i];
      if (!item || typeof item !== 'object') continue;
      const cObj = item as Record<string, unknown>;
      const everydayPart = asTrimmedString(cObj.everydayPart);
      const textbookConcept = asTrimmedString(cObj.textbookConcept);
      const meaning = asTrimmedString(cObj.meaning);
      if (!everydayPart || !textbookConcept) continue;
      callouts.push({
        id: asTrimmedString(cObj.id) || `cal-${callouts.length + 1}`,
        everydayPart,
        textbookConcept,
        meaning: meaning || `${everydayPart} bekerja mirip seperti ${textbookConcept}.`,
      });
      if (callouts.length >= 4) break;
    }
  }

  const finalCallouts: VisualAnalogyCallout[] =
    callouts.length > 0
      ? callouts
      : fallback.sections.slice(0, 3).map((sec, idx) => ({
          id: `cal-${idx + 1}`,
          everydayPart: `Gambaran Nyata #${idx + 1}`,
          textbookConcept: sec.heading.replace(/^\d+\.\s*/, ''),
          meaning:
            sec.analogy ||
            sec.keyTakeaway ||
            `Membantu membayangkan ${sec.heading.replace(/^\d+\.\s*/, '')} dengan lebih mudah.`,
        }));

  return {
    title:
      asTrimmedString(obj.title) || `Gambaran Sehari-hari: ${fallback.title}`,
    everydayScene:
      asTrimmedString(obj.everydayScene) ||
      'Meja belajar & benda sehari-hari sebagai jembatan membayangkan konsep inti.',
    caption:
      asTrimmedString(obj.caption) ||
      fallback.sections[0]?.analogy ||
      `Menghubungkan materi ${fallback.topic} dengan hal akrab yang sering kamu temui sehari-hari.`,
    callouts: finalCallouts,
  };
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
  const examKeyPoints = normalizeExamKeyPoints(obj.examKeyPoints);

  const overview = normalizeStudyOverview(obj.overview, {
    title,
    introWarm,
    sections,
    examKeyPoints,
  });

  const studyNotes = normalizeStudyNotes(obj.studyNotes, {
    sections,
    examKeyPoints,
  });

  const workedExamples = normalizeWorkedExamples(obj.workedExamples);

  const examPrediction = normalizeExamPrediction(obj.examPrediction, {
    title,
    sections,
    examKeyPoints,
    workedExamples,
  });

  const mindmap = normalizeMindmap(obj.mindmap, {
    title,
    introWarm,
    sections,
  });

  const concreteExamples = normalizeConcreteExamples(obj.concreteExamples, {
    sections,
    title,
  });

  const visualAnimation = normalizeVisualAnimation(obj.visualAnimation, {
    topic,
    title,
    sections,
  });

  const visualAnalogy = normalizeVisualAnalogy(obj.visualAnalogy, {
    topic,
    title,
    sections,
  });

  return {
    topic,
    ...(focus ? { focus } : {}),
    title,
    subjectContext,
    introWarm,
    overview,
    studyNotes,
    workedExamples,
    examPrediction,
    mindmap,
    references: normalizeReferenceSources(obj.references),
    concreteExamples,
    visualAnimation,
    visualAnalogy,
    sections,
    examKeyPoints,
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
