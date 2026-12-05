// Supabase Edge Function (Deno) for Lembar Belajar
// Deploy to Supabase project and configure secret:
//   supabase secrets set GEMINI_API_KEY=your_gemini_api_key
//   supabase functions deploy study-api --no-verify-jwt

const CORS_HEADERS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
};

const PEDAGOGY_SYSTEM_INSTRUCTION = `Kamu adalah teman belajar yang cerdas, hangat, sabar, dan suportif—ibarat sedang menjelaskan materi kuliah atau ujian sambil ngobrol santai minum kopi.

ATURAN BAHASA & PEDAGOGI (WAJIB DITAATI):
1. Gunakan Bahasa Indonesia sehari-hari yang natural, mengalir, ramah, dan mudah dipahami. Hindari kalimat kaku ala terjemahan mesin atau jargon akademik yang berbelit-belit.
2. Setiap kali harus menyebut istilah teknis, langsung jelaskan artinya dengan bahasa sederhana atau berikan analogi sehari-hari ("Ibaratnya seperti...").
3. Pengetahuan Lintas Sumber yang Akurat & Kaya: Tarik dan padukan pengetahuan dari BERBAGAI JENIS SUMBER belajar—buku teks universitas, jurnal ilmiah peer-reviewed (Nature, Science, Lancet, jurnal riset), majalah sains/edukasi populer (Scientific American, National Geographic, Majalah Tempo/Kompas), dan modul akademik—lalu uraikan panjang dan mendalam dengan bahasa yang tetap santai dan gampang dicerna.
4. Jika pengguna melampirkan catatan pribadi atau file materi, gabungkan dan perkaya catatan tersebut bersama wawasan lintas buku, jurnal, dan majalah yang akurat.
5. Nada bicaramu harus selalu menenangkan, menyemangati, dan tidak pernah menggurui atau meremehkan.
6. Jangan pernah menambahkan ikon emoji robot atau format markdown rumit di dalam field JSON polos. Khusus untuk rumus matematika, fisika, atau kimia, boleh gunakan notasi LaTeX singkat dengan pembatas '$...$' atau '$$...$$'. WAJIB double-escape setiap backslash LaTeX di dalam string JSON (contoh: "\\frac{1}{2}", "\\rightarrow", "\\Delta H") agar tidak rusak saat diurai.`;

function buildSystemInstructionWithMood(rawMood: unknown): string {
  if (rawMood === 'agak_capek') {
    return `${PEDAGOGY_SYSTEM_INSTRUCTION}\n\nPENYESUAIAN SUASANA HATI PENGGUNA ("Agak Capek"): Hari ini dia sedang sedikit lelah. Gunakan kalimat yang ekstra lembut, menenangkan, dan pendek-pendek agar tidak terasa melelahkan di mata. Hindari membombardir istilah bertumpuk sekaligus dan sisipkan pengingat hangat untuk jangan terlalu memaksakan diri.`;
  }
  if (rawMood === 'pelan_aja') {
    return `${PEDAGOGY_SYSTEM_INSTRUCTION}\n\nPENYESUAIAN SUASANA HATI PENGGUNA ("Pelan-pelan aja"): Dia ingin belajar sangat pelan dan bertahap. Uraikan setiap konsep dari fondasi paling dasar dengan sabar tanpa melompat satu langkah pun dan pecah ide besar menjadi langkah kecil yang jelas.`;
  }
  return `${PEDAGOGY_SYSTEM_INSTRUCTION}\n\nPENYESUAIAN SUASANA HATI PENGGUNA ("Semangat"): Hari ini energinya sedang baik. Sajikan alur belajar yang mengalir jernih, penuh semangat hangat, dan tetap bersahabat.`;
}

const FREE_TIER_MODEL_POOL = [
  { id: 'gemini-4-hydrogen', supportsThinkingLow: true, supportsMultimodalFile: true },
  { id: 'gemini-3.5-flash-lite', supportsThinkingLow: false, supportsMultimodalFile: true },
  { id: 'gemini-3.1-flash-lite', supportsThinkingLow: false, supportsMultimodalFile: true },
  { id: 'gemini-3.8-flash', supportsThinkingLow: false, supportsMultimodalFile: true },
  { id: 'gemini-3.7-flash', supportsThinkingLow: false, supportsMultimodalFile: true },
  { id: 'gemini-3.6-flash', supportsThinkingLow: false, supportsMultimodalFile: true },
  { id: 'gemini-3.5-flash', supportsThinkingLow: false, supportsMultimodalFile: true },
  { id: 'gemma-4-31b-it', supportsThinkingLow: false, supportsMultimodalFile: false },
  { id: 'gemma-4-26b-a4b-it', supportsThinkingLow: false, supportsMultimodalFile: false },
];

const LESSON_AND_FLASHCARDS_SCHEMA = {
  type: 'OBJECT',
  properties: {
    title: { type: 'STRING' },
    subjectContext: { type: 'STRING' },
    introWarm: { type: 'STRING' },
    overview: {
      type: 'OBJECT',
      properties: {
        bigPicture: { type: 'STRING' },
        learningGoals: { type: 'ARRAY', items: { type: 'STRING' } },
        prerequisiteHint: { type: 'STRING' },
      },
      required: ['bigPicture', 'learningGoals'],
    },
    studyNotes: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          id: { type: 'STRING' },
          label: { type: 'STRING' },
          content: { type: 'STRING' },
          highlight: { type: 'STRING' },
        },
        required: ['id', 'label', 'content'],
      },
    },
    mindmap: {
      type: 'OBJECT',
      properties: {
        centerLabel: { type: 'STRING' },
        centerSummary: { type: 'STRING' },
        branches: {
          type: 'ARRAY',
          items: {
            type: 'OBJECT',
            properties: {
              id: { type: 'STRING' },
              title: { type: 'STRING' },
              relationLabel: { type: 'STRING' },
              summary: { type: 'STRING' },
              subNodes: {
                type: 'ARRAY',
                items: {
                  type: 'OBJECT',
                  properties: {
                    id: { type: 'STRING' },
                    label: { type: 'STRING' },
                    detail: { type: 'STRING' },
                  },
                  required: ['id', 'label', 'detail'],
                },
              },
            },
            required: ['id', 'title', 'relationLabel', 'summary', 'subNodes'],
          },
        },
      },
      required: ['centerLabel', 'centerSummary', 'branches'],
    },
    references: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          id: { type: 'STRING' },
          sourceType: { type: 'STRING' },
          title: { type: 'STRING' },
          authorOrPublisher: { type: 'STRING' },
          insight: { type: 'STRING' },
        },
        required: ['id', 'sourceType', 'title', 'authorOrPublisher', 'insight'],
      },
    },
    concreteExamples: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          id: { type: 'STRING' },
          title: { type: 'STRING' },
          scenario: { type: 'STRING' },
          connection: { type: 'STRING' },
        },
        required: ['id', 'title', 'scenario', 'connection'],
      },
    },
    visualAnimation: {
      type: 'OBJECT',
      properties: {
        title: { type: 'STRING' },
        subtitle: { type: 'STRING' },
        sceneKind: { type: 'STRING' },
        nodes: {
          type: 'ARRAY',
          items: {
            type: 'OBJECT',
            properties: {
              id: { type: 'STRING' },
              label: { type: 'STRING' },
              role: { type: 'STRING' },
            },
            required: ['id', 'label', 'role'],
          },
        },
        steps: {
          type: 'ARRAY',
          items: {
            type: 'OBJECT',
            properties: {
              id: { type: 'STRING' },
              title: { type: 'STRING' },
              caption: { type: 'STRING' },
              activeNodeIds: { type: 'ARRAY', items: { type: 'STRING' } },
              flowLabel: { type: 'STRING' },
            },
            required: ['id', 'title', 'caption', 'activeNodeIds'],
          },
        },
        videoSearchQuery: { type: 'STRING' },
        videoTitleHint: { type: 'STRING' },
      },
      required: ['title', 'subtitle', 'sceneKind', 'nodes', 'steps', 'videoSearchQuery'],
    },
    visualAnalogy: {
      type: 'OBJECT',
      properties: {
        title: { type: 'STRING' },
        everydayScene: { type: 'STRING' },
        caption: { type: 'STRING' },
        callouts: {
          type: 'ARRAY',
          items: {
            type: 'OBJECT',
            properties: {
              id: { type: 'STRING' },
              everydayPart: { type: 'STRING' },
              textbookConcept: { type: 'STRING' },
              meaning: { type: 'STRING' },
            },
            required: ['id', 'everydayPart', 'textbookConcept', 'meaning'],
          },
        },
      },
      required: ['title', 'everydayScene', 'caption', 'callouts'],
    },
    sections: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          id: { type: 'STRING' },
          heading: { type: 'STRING' },
          paragraphs: { type: 'ARRAY', items: { type: 'STRING' } },
          analogy: { type: 'STRING' },
          keyTakeaway: { type: 'STRING' },
        },
        required: ['id', 'heading', 'paragraphs', 'analogy', 'keyTakeaway'],
      },
    },
    examKeyPoints: { type: 'ARRAY', items: { type: 'STRING' } },
    flashcards: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          id: { type: 'STRING' },
          front: { type: 'STRING' },
          back: { type: 'STRING' },
          hint: { type: 'STRING' },
        },
        required: ['id', 'front', 'back'],
      },
    },
  },
  required: [
    'title',
    'subjectContext',
    'introWarm',
    'overview',
    'studyNotes',
    'mindmap',
    'references',
    'concreteExamples',
    'visualAnimation',
    'visualAnalogy',
    'sections',
    'examKeyPoints',
    'flashcards',
  ],
};

const QUIZ_SET_SCHEMA = {
  type: 'OBJECT',
  properties: {
    quiz: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          id: { type: 'STRING' },
          type: { type: 'STRING' },
          question: { type: 'STRING' },
          options: { type: 'ARRAY', items: { type: 'STRING' } },
          correctIndex: { type: 'INTEGER' },
          explanation: { type: 'STRING' },
        },
        required: ['id', 'type', 'question', 'options', 'correctIndex', 'explanation'],
      },
    },
  },
  required: ['quiz'],
};

const LENS_SOLUTION_SCHEMA = {
  type: 'OBJECT',
  properties: {
    subjectTag: { type: 'STRING' },
    recognizedQuestion: { type: 'STRING' },
    finalAnswer: { type: 'STRING' },
    bigPictureLogic: { type: 'STRING' },
    steps: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          id: { type: 'STRING' },
          stepTitle: { type: 'STRING' },
          formulaOrWork: { type: 'STRING' },
          whyThisStep: { type: 'STRING' },
        },
        required: ['id', 'stepTitle', 'whyThisStep'],
      },
    },
    everydayAnalogy: { type: 'STRING' },
    commonMistake: { type: 'STRING' },
    studyTopicSuggestion: { type: 'STRING' },
  },
  required: [
    'subjectTag',
    'recognizedQuestion',
    'finalAnswer',
    'bigPictureLogic',
    'steps',
    'everydayAnalogy',
    'commonMistake',
    'studyTopicSuggestion',
  ],
};

const VALID_JSON_ESCAPE_CHARS = new Set(['"', '\\', '/', 'b', 'f', 'n', 'r', 't', 'u']);
const TAB_LATEX_STEM_RE =
  /^(?:times|text|textbf|textit|textrm|textsf|texttt|theta|Theta|tau|tan|tanh|tilde|triangle|top|to(?![a-zA-Z])|therefore|tfrac|tiny|tab)/;
const NEWLINE_LATEX_STEM_RE =
  /^(?:eq|abla|u|leq|geq|otin|atural|i|ewline)(?![a-zA-Z])/;

function repairJsonLatexEscapes(rawJson: string): string {
  if (typeof rawJson !== 'string' || !rawJson) return rawJson;
  let out = '';
  let inString = false;
  let inMath = false;

  for (let i = 0; i < rawJson.length; i += 1) {
    const ch = rawJson[i];
    if (!inString) {
      out += ch;
      if (ch === '"') {
        inString = true;
        inMath = false;
      }
      continue;
    }
    if (ch === '"') {
      out += ch;
      inString = false;
      inMath = false;
      continue;
    }
    if (ch === '$') {
      out += ch;
      if (rawJson[i + 1] === '$') {
        out += '$';
        i += 1;
        inMath = !inMath;
      } else {
        const nextAfterDollar = rawJson[i + 1];
        if (!inMath && nextAfterDollar && /\s|\d/.test(nextAfterDollar)) {
          // currency
        } else {
          inMath = !inMath;
        }
      }
      continue;
    }
    if (ch !== '\\') {
      out += ch;
      continue;
    }
    const next = rawJson[i + 1];
    if (next === undefined) {
      out += ch;
      continue;
    }
    if (next === '\\') {
      out += '\\\\';
      i += 1;
      continue;
    }
    if (next === '"' || next === '/') {
      out += '\\' + next;
      i += 1;
      continue;
    }
    if (next === 'u') {
      const hex = rawJson.slice(i + 2, i + 6);
      if (/^[0-9a-fA-F]{4}$/.test(hex)) {
        out += '\\u' + hex;
        i += 5;
      } else {
        out += '\\\\u';
        i += 1;
      }
      continue;
    }
    const afterEscape = rawJson.slice(i + 1);
    const hasLetterAfter = /^[a-zA-Z]/.test(rawJson[i + 2] ?? '');
    if ((next === 'f' || next === 'r' || next === 'b') && hasLetterAfter) {
      out += '\\\\' + next;
      i += 1;
      continue;
    }
    if (next === 't' && hasLetterAfter) {
      if (inMath || TAB_LATEX_STEM_RE.test(afterEscape.slice(1))) {
        out += '\\\\t';
        i += 1;
        continue;
      }
      out += '\\t';
      i += 1;
      continue;
    }
    if (next === 'n' && hasLetterAfter) {
      if (NEWLINE_LATEX_STEM_RE.test(afterEscape.slice(1))) {
        out += '\\\\n';
        i += 1;
        continue;
      }
      out += '\\n';
      i += 1;
      continue;
    }
    if (!VALID_JSON_ESCAPE_CHARS.has(next)) {
      out += '\\\\' + next;
      i += 1;
      continue;
    }
    out += '\\' + next;
    i += 1;
  }
  return out;
}

function repairCorruptedLatex(input: string): string {
  if (typeof input !== 'string' || !input) return '';
  let fixed = input
    .replace(/\u000c(?=[a-zA-Z])/g, '\\f')
    .replace(/[\u2660\uFFFD]rac(?=\s*\{)/g, '\\frac')
    .replace(/\u0008(?=[a-zA-Z])/g, '\\b')
    .replace(/\u000d(?=[a-zA-Z])/g, '\\r')
    .replace(
      /\u0009(?=(?:times|text|textbf|textit|textrm|textsf|texttt|theta|Theta|tau|tan|tanh|tilde|triangle|top|to(?![a-zA-Z])|therefore|tfrac|tiny))/g,
      '\\t'
    );
  fixed = fixed.replace(/(\$\$[\s\S]*?\$\$|\$[^$\n]+\$)/g, (mathToken) =>
    mathToken
      .replace(/\u0009(?=[a-zA-Z])/g, '\\t')
      .replace(/\n(?=(?:eq|abla|u|leq|geq|otin|atural|i|ewline)(?![a-zA-Z]))/g, '\\n')
      .replace(/(?<![\\a-zA-Z])ightarrow\b/g, '\\rightarrow')
      .replace(/(?<![\\a-zA-Z])Rightarrow\b/g, '\\Rightarrow')
      .replace(/(?<![\\a-zA-Z])rac(?=\s*\{)/g, '\\frac')
  );
  return fixed;
}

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

function extractAndParseJson<T>(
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
        findOutermostJsonSlice(repairedFirst) ?? findOutermostJsonSlice(cleaned) ?? repairedFirst;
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

function normalizeReferenceSources(rawRefs: unknown) {
  if (!Array.isArray(rawRefs)) return [];
  const results: Array<Record<string, string>> = [];
  for (let i = 0; i < rawRefs.length; i += 1) {
    const item = rawRefs[i];
    if (!item || typeof item !== 'object') continue;
    const obj = item as Record<string, unknown>;
    const title = asTrimmedString(obj.title);
    const insight = asTrimmedString(obj.insight);
    if (!title || !insight) continue;
    results.push({
      id: asTrimmedString(obj.id) || `ref-${results.length + 1}`,
      sourceType: asTrimmedString(obj.sourceType) || 'Referensi Lain',
      title,
      authorOrPublisher: asTrimmedString(obj.authorOrPublisher) || 'Sumber Akademik',
      insight,
    });
  }
  return results;
}

function normalizeLessonSections(rawSections: unknown) {
  if (!Array.isArray(rawSections)) return [];
  const results: Array<{
    id: string;
    heading: string;
    paragraphs: string[];
    analogy?: string;
    keyTakeaway?: string;
  }> = [];

  for (let i = 0; i < rawSections.length; i += 1) {
    const item = rawSections[i];
    if (!item || typeof item !== 'object') continue;
    const obj = item as Record<string, unknown>;
    const heading = asTrimmedString(obj.heading) || `Bagian ${results.length + 1}`;
    const rawParas = Array.isArray(obj.paragraphs)
      ? obj.paragraphs
      : typeof obj.paragraphs === 'string'
      ? obj.paragraphs.split(/\n{2,}/)
      : [];
    const paragraphs = rawParas.map((p) => asTrimmedString(p)).filter(Boolean);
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

function normalizeExamKeyPoints(rawPoints: unknown): string[] {
  if (!Array.isArray(rawPoints)) return [];
  return rawPoints.map((p) => asTrimmedString(p)).filter(Boolean);
}

function normalizeFlashcards(rawCards: unknown) {
  if (!Array.isArray(rawCards)) return [];
  const results: Array<Record<string, string>> = [];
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

function normalizeQuizQuestions(rawQuiz: unknown, targetCount = 25) {
  if (!Array.isArray(rawQuiz)) return [];
  const results: Array<{
    id: string;
    type: 'mcq';
    question: string;
    options: string[];
    correctIndex: number;
    explanation: string;
  }> = [];
  const seen = new Set<string>();
  for (let i = 0; i < rawQuiz.length; i += 1) {
    const item = rawQuiz[i];
    if (!item || typeof item !== 'object') continue;
    const obj = item as Record<string, unknown>;
    const question = asTrimmedString(obj.question);
    if (!question) continue;
    const dedup = question.toLowerCase().replace(/\s+/g, ' ');
    if (seen.has(dedup)) continue;
    const rawOptions = Array.isArray(obj.options)
      ? obj.options.map((opt) => asTrimmedString(opt)).filter(Boolean)
      : [];
    if (rawOptions.length < 2) continue;
    while (rawOptions.length < 4) {
      rawOptions.push(`Pilihan alternatif ${rawOptions.length + 1}`);
    }
    const parsedIdx =
      typeof obj.correctIndex === 'number'
        ? Math.round(obj.correctIndex)
        : Number.parseInt(asTrimmedString(obj.correctIndex) || '0', 10);
    const correctIndex =
      Number.isFinite(parsedIdx) && parsedIdx >= 0 && parsedIdx <= 3 ? parsedIdx : 0;
    const explanation =
      asTrimmedString(obj.explanation) ||
      `Jawaban yang paling tepat adalah opsi ${String.fromCharCode(65 + correctIndex)}.`;
    seen.add(dedup);
    results.push({
      id: `q-${results.length + 1}`,
      type: 'mcq',
      question,
      options: rawOptions.slice(0, 4),
      correctIndex,
      explanation,
    });
    if (results.length >= targetCount) break;
  }
  return results;
}

function normalizeStudyPackage(
  raw: unknown,
  defaults: { topic?: string; focus?: string } = {}
) {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const sections = normalizeLessonSections(obj.sections);
  const title =
    asTrimmedString(obj.title) ||
    asTrimmedString(defaults.topic) ||
    asTrimmedString(obj.topic);
  if (!title || sections.length === 0) return null;

  const topic =
    asTrimmedString(obj.topic) || asTrimmedString(defaults.topic) || title;
  const focus = asTrimmedString(obj.focus) || asTrimmedString(defaults.focus);
  const introWarm =
    asTrimmedString(obj.introWarm) ||
    `Yuk kita pelajari ${title} pelan-pelan dengan bahasa yang santai dan gampang dicerna.`;
  const examKeyPoints = normalizeExamKeyPoints(obj.examKeyPoints);

  const rawOverview =
    obj.overview && typeof obj.overview === 'object'
      ? (obj.overview as Record<string, unknown>)
      : {};
  const goals = Array.isArray(rawOverview.learningGoals)
    ? rawOverview.learningGoals.map((g) => asTrimmedString(g)).filter(Boolean)
    : [];
  const overview = {
    bigPicture:
      asTrimmedString(rawOverview.bigPicture) ||
      `${introWarm} Secara menyeluruh, materi "${title}" menghubungkan konsep inti menjadi alur yang runtut.`,
    learningGoals:
      goals.length > 0
        ? goals
        : sections.slice(0, 4).map((s) => s.keyTakeaway || s.heading),
    ...(asTrimmedString(rawOverview.prerequisiteHint)
      ? { prerequisiteHint: asTrimmedString(rawOverview.prerequisiteHint) }
      : {}),
  };

  const rawNotes = Array.isArray(obj.studyNotes) ? obj.studyNotes : [];
  const studyNotes = rawNotes
    .filter((n): n is Record<string, unknown> => Boolean(n && typeof n === 'object'))
    .map((n, idx) => ({
      id: asTrimmedString(n.id) || `note-${idx + 1}`,
      label: asTrimmedString(n.label) || `Catatan Inti #${idx + 1}`,
      content: asTrimmedString(n.content),
      ...(asTrimmedString(n.highlight) ? { highlight: asTrimmedString(n.highlight) } : {}),
    }))
    .filter((n) => n.content.length > 0);

  const rawMindmap =
    obj.mindmap && typeof obj.mindmap === 'object'
      ? (obj.mindmap as Record<string, unknown>)
      : {};
  const rawBranches = Array.isArray(rawMindmap.branches) ? rawMindmap.branches : [];
  const branches = rawBranches
    .filter((b): b is Record<string, unknown> => Boolean(b && typeof b === 'object'))
    .map((b, idx) => ({
      id: asTrimmedString(b.id) || `branch-${idx + 1}`,
      title: asTrimmedString(b.title),
      relationLabel: asTrimmedString(b.relationLabel) || 'cabang konsep',
      summary: asTrimmedString(b.summary),
      subNodes: (Array.isArray(b.subNodes) ? b.subNodes : [])
        .filter((s): s is Record<string, unknown> => Boolean(s && typeof s === 'object'))
        .map((s, sIdx) => ({
          id: asTrimmedString(s.id) || `sub-${idx + 1}-${sIdx + 1}`,
          label: asTrimmedString(s.label),
          detail: asTrimmedString(s.detail),
        }))
        .filter((s) => s.label.length > 0),
    }))
    .filter((b) => b.title.length > 0);

  return {
    topic,
    ...(focus ? { focus } : {}),
    title,
    subjectContext:
      asTrimmedString(obj.subjectContext) ||
      'Rangkuman Materi · Buku Teks, Jurnal, & Majalah',
    introWarm,
    overview,
    studyNotes:
      studyNotes.length > 0
        ? studyNotes
        : sections.slice(0, 4).map((s, idx) => ({
            id: `note-${idx + 1}`,
            label: s.heading.replace(/^\d+\.\s*/, ''),
            content: s.keyTakeaway || s.paragraphs[0] || '',
          })),
    mindmap: {
      centerLabel: asTrimmedString(rawMindmap.centerLabel) || title,
      centerSummary: asTrimmedString(rawMindmap.centerSummary) || introWarm,
      branches:
        branches.length > 0
          ? branches
          : sections.slice(0, 6).map((s, idx) => ({
              id: `branch-${idx + 1}`,
              title: s.heading.replace(/^\d+\.\s*/, ''),
              relationLabel: `bagian ${idx + 1}`,
              summary: s.keyTakeaway || s.paragraphs[0] || '',
              subNodes: [
                {
                  id: `sub-${idx + 1}-1`,
                  label: 'Inti Konsep',
                  detail: s.keyTakeaway || s.paragraphs[0] || '',
                },
              ],
            })),
    },
    references: normalizeReferenceSources(obj.references),
    concreteExamples: Array.isArray(obj.concreteExamples)
      ? obj.concreteExamples
          .filter((e): e is Record<string, unknown> => Boolean(e && typeof e === 'object'))
          .map((e, idx) => ({
            id: asTrimmedString(e.id) || `ex-${idx + 1}`,
            title: asTrimmedString(e.title) || `Contoh Nyata #${idx + 1}`,
            scenario: asTrimmedString(e.scenario),
            connection: asTrimmedString(e.connection),
          }))
          .filter((e) => e.scenario.length > 0)
      : [],
    visualAnimation:
      obj.visualAnimation && typeof obj.visualAnimation === 'object'
        ? obj.visualAnimation
        : undefined,
    visualAnalogy:
      obj.visualAnalogy && typeof obj.visualAnalogy === 'object'
        ? obj.visualAnalogy
        : undefined,
    sections,
    examKeyPoints,
    flashcards: normalizeFlashcards(obj.flashcards),
    quiz: normalizeQuizQuestions(obj.quiz, 25),
  };
}

function normalizeLensSolution(raw: unknown) {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const finalAnswer = asTrimmedString(obj.finalAnswer);
  const rawSteps = Array.isArray(obj.steps) ? obj.steps : [];
  const steps: Array<{
    id: string;
    stepTitle: string;
    formulaOrWork?: string;
    whyThisStep: string;
  }> = [];

  for (let i = 0; i < rawSteps.length; i += 1) {
    const item = rawSteps[i];
    if (!item || typeof item !== 'object') continue;
    const stepObj = item as Record<string, unknown>;
    const whyThisStep = asTrimmedString(stepObj.whyThisStep);
    const formulaOrWork = asTrimmedString(stepObj.formulaOrWork);
    if (!whyThisStep && !formulaOrWork) continue;
    steps.push({
      id: asTrimmedString(stepObj.id) || `step-${steps.length + 1}`,
      stepTitle: asTrimmedString(stepObj.stepTitle) || `Langkah ${steps.length + 1}`,
      ...(formulaOrWork ? { formulaOrWork } : {}),
      whyThisStep:
        whyThisStep || 'Perhatikan perubahan bentuk atau langkah hitungan di atas.',
    });
  }

  if (!finalAnswer || steps.length === 0) return null;

  return {
    subjectTag: asTrimmedString(obj.subjectTag) || 'Lensa Soal · Pembahasan',
    recognizedQuestion:
      asTrimmedString(obj.recognizedQuestion) || 'Soal yang terbaca dari foto terlampir.',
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

function isModelCapability400Error(status: number, message: string): boolean {
  if (status !== 400) return false;
  const lower = message.toLowerCase();
  return (
    lower.includes('json mode') ||
    lower.includes('response_schema') ||
    lower.includes('response_mime_type') ||
    lower.includes('developer instruction') ||
    lower.includes('system instruction') ||
    lower.includes('thinking') ||
    lower.includes('not supported') ||
    lower.includes('unsupported')
  );
}

function jsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      ...CORS_HEADERS,
      'Content-Type': 'application/json; charset=utf-8',
    },
  });
}

async function callGeminiWithFailover<T>(params: {
  apiKey: string;
  contents: unknown;
  mood?: unknown;
  responseSchema: Record<string, unknown>;
  requireMultimodalFile?: boolean;
  parseError: string;
  validate?: (parsed: T) => boolean;
}): Promise<T> {
  const candidates = params.requireMultimodalFile
    ? FREE_TIER_MODEL_POOL.filter((c) => c.supportsMultimodalFile)
    : FREE_TIER_MODEL_POOL;

  let lastMessage = 'Maaf, lagi ada gangguan sebentar saat menyiapkan materi.';
  let lastStatus = 500;
  let lastKind: 'other' | 'quota' | 'invalid_output' = 'other';

  for (const candidate of candidates) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 24000);
    const isGemma = candidate.id.startsWith('gemma-');

    try {
      const generationConfig: Record<string, unknown> = isGemma
        ? {}
        : {
            responseMimeType: 'application/json',
            responseSchema: params.responseSchema,
          };
      if (candidate.supportsThinkingLow) {
        generationConfig.thinkingConfig = { thinkingLevel: 'LOW' };
      }

      const baseInstruction = buildSystemInstructionWithMood(params.mood);
      const instructionText = isGemma
        ? `${baseInstruction}\n\nPENTING: Jawab HANYA dengan objek JSON valid sesuai struktur yang diminta tanpa teks pengantar.`
        : baseInstruction;

      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${candidate.id}:generateContent`;
      const upstream = await fetch(endpoint, {
        method: 'POST',
        signal: controller.signal,
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': params.apiKey,
        },
        body: JSON.stringify({
          systemInstruction: {
            parts: [{ text: instructionText }],
          },
          contents: Array.isArray(params.contents)
            ? params.contents
            : [params.contents],
          generationConfig,
        }),
      });

      const payload = (await upstream.json().catch(() => ({}))) as {
        candidates?: Array<{
          content?: { parts?: Array<{ text?: string }> };
        }>;
        error?: { message?: string; status?: string };
      };

      if (!upstream.ok) {
        lastStatus = upstream.status;
        lastMessage = payload.error?.message || `HTTP ${upstream.status}`;
        if (upstream.status === 429 || lastMessage.includes('RESOURCE_EXHAUSTED')) {
          lastKind = 'quota';
          continue;
        }
        if (isModelCapability400Error(upstream.status, lastMessage)) {
          continue;
        }
        if (upstream.status === 400 || upstream.status === 401 || upstream.status === 403) {
          throw new Error(`AUTH_OR_BAD_REQUEST:${upstream.status}:${lastMessage}`);
        }
        continue;
      }

      const text = payload.candidates?.[0]?.content?.parts?.[0]?.text;
      const parsed = extractAndParseJson<T>(text, params.parseError);
      if (params.validate && !params.validate(parsed)) {
        throw new Error(`MALFORMED_JSON_RESPONSE: ${params.parseError}`);
      }
      return parsed;
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.startsWith('AUTH_OR_BAD_REQUEST:')) {
        throw err;
      }
      if (msg.includes('MALFORMED_JSON_RESPONSE') || msg.includes('EMPTY_MODEL_RESPONSE')) {
        lastKind = 'invalid_output';
      }
      lastMessage = msg;
    } finally {
      clearTimeout(timer);
    }
  }

  if (lastKind === 'quota' || lastStatus === 429 || lastMessage.includes('RESOURCE_EXHAUSTED')) {
    throw new Error('QUOTA_EXHAUSTED');
  }
  if (lastKind === 'invalid_output') {
    throw new Error(`INVALID_AI_OUTPUT:${lastMessage}`);
  }
  throw new Error(lastMessage);
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: CORS_HEADERS });
  }

  const url = new URL(req.url);
  const pathSegments = url.pathname.split('/').filter(Boolean);
  const route = pathSegments[pathSegments.length - 1] ?? 'health';

  if (req.method === 'GET' && (route === 'health' || route === 'study-api')) {
    const hasApiKey = Boolean(Deno.env.get('GEMINI_API_KEY')?.trim());
    return jsonResponse({ ok: true, provider: 'supabase', hasApiKey });
  }

  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Metode permintaan tidak didukung.' }, 405);
  }

  const apiKey = Deno.env.get('GEMINI_API_KEY')?.trim();
  if (!apiKey) {
    return jsonResponse(
      {
        error:
          'GEMINI_API_KEY belum dipasang di Supabase Edge Function Secrets.',
      },
      500
    );
  }

  try {
    const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;

    if (route === 'youtube') {
      const rawUrl = String(body.url ?? '').trim();
      let candidate = rawUrl;
      if (candidate && !/^https?:\/\//i.test(candidate)) {
        candidate = `https://${candidate}`;
      }
      let parsedYtUrl: URL;
      try {
        parsedYtUrl = new URL(candidate);
      } catch {
        return jsonResponse({ error: 'Format link YouTube belum valid.' }, 400);
      }
      const allowedHosts = new Set([
        'youtube.com',
        'www.youtube.com',
        'm.youtube.com',
        'music.youtube.com',
        'youtu.be',
      ]);
      if (
        (parsedYtUrl.protocol !== 'https:' && parsedYtUrl.protocol !== 'http:') ||
        !allowedHosts.has(parsedYtUrl.hostname.toLowerCase())
      ) {
        return jsonResponse(
          { error: 'Saat ini hanya mendukung link dari youtube.com atau youtu.be ya.' },
          400
        );
      }
      const host = parsedYtUrl.hostname.toLowerCase();
      const parts = parsedYtUrl.pathname.split('/').filter(Boolean);
      const videoId =
        host === 'youtu.be'
          ? parts[0] ?? ''
          : parsedYtUrl.pathname.startsWith('/watch')
          ? parsedYtUrl.searchParams.get('v') ?? ''
          : ['shorts', 'embed', 'live', 'v'].includes(parts[0] ?? '')
          ? parts[1] ?? ''
          : '';
      if (!/^[a-zA-Z0-9_-]{11}$/.test(videoId)) {
        return jsonResponse({ error: 'ID video YouTube tidak valid.' }, 400);
      }
      const canonicalUrl = `https://www.youtube.com/watch?v=${videoId}`;
      let title = '';
      let authorName = '';
      try {
        const oRes = await fetch(
          `https://www.youtube.com/oembed?url=${encodeURIComponent(canonicalUrl)}&format=json`
        );
        if (oRes.ok) {
          const oJson = (await oRes.json()) as { title?: string; author_name?: string };
          title = (oJson.title ?? '').trim();
          authorName = (oJson.author_name ?? '').trim();
        }
      } catch {
        // Ignore oEmbed failure
      }
      return jsonResponse({
        url: canonicalUrl,
        videoId,
        title: title || `Video YouTube (${videoId})`,
        ...(authorName ? { authorName } : {}),
        transcriptExcerpt: '',
        hasTranscript: false,
      });
    }

    if (route === 'generate') {
      const cleanTopic = String(body.topic ?? '').trim();
      const cleanFocus = String(body.focus ?? '').trim();
      const cleanNotes = String(body.notesText ?? '').trim();
      const ytTitle = String(body.youtubeTitle ?? '').trim();
      const ytTranscript = String(body.youtubeTranscript ?? '').trim();
      const fileBase64 = typeof body.fileBase64 === 'string' ? body.fileBase64 : '';
      const fileMimeType = typeof body.fileMimeType === 'string' ? body.fileMimeType : '';
      const fileName = typeof body.fileName === 'string' ? body.fileName : '';

      const effectiveTopic = cleanTopic || ytTitle;

      if (!effectiveTopic && !cleanNotes && !fileBase64 && !ytTranscript) {
        return jsonResponse(
          { error: 'Tuliskan judul buku, bab materi, link YouTube, atau topik yang ingin dipelajari dulu ya.' },
          400
        );
      }

      const baseContextLines = [
        effectiveTopic ? `Topik / Judul Buku / Bab: "${effectiveTopic}"` : 'Topik: Berdasarkan catatan terlampir',
        cleanFocus ? `Fokus Pembahasan Khusus: "${cleanFocus}"` : '',
        ytTitle || ytTranscript
          ? `\nSumber YouTube (${ytTitle}):\n${ytTranscript.slice(0, 14000)}`
          : '',
        cleanNotes
          ? `\nCatatan Pribadi Pengguna:\n"""\n${cleanNotes.slice(0, 18000)}\n"""`
          : '',
        fileName ? `\nFile lampiran disertakan: ${fileName}` : '',
      ].filter(Boolean);

      const lessonPromptLines = [
        'Tolong buatkan materi belajar yang PANJANG, MENDALAM, namun TETAP HANGAT dan SANGAT MUDAH DIMENGERTI dalam Bahasa Indonesia sehari-hari (ibarat teman belajar pintar sambil ngopi).',
        ...baseContextLines,
        '\nKETENTUAN WAJIB:',
        '1. Gambaran Umum ("overview"): bigPicture (2-4 kalimat) + 3-4 learningGoals + prerequisiteHint.',
        '2. Isi Catatan ("studyNotes"): 3 sampai 5 catatan belajar terstruktur.',
        '3. Peta Konsep ("mindmap"): centerLabel, centerSummary, dan 5 sampai 6 cabang utama beserta subNodes.',
        '4. Sintesis Lintas Sumber ("references"): Cantumkan 3 sampai 5 rujukan nyata mencakup campuran Buku, Jurnal, Majalah, atau Referensi Lain beserta inti wawasannya.',
        '5. Contoh Nyata Biar Kebayang ("concreteExamples"): Buat 2 sampai 3 contoh nyata sehari-hari yang membuktikan konsep materi.',
        '6. Animasi & Visual ("visualAnimation" & "visualAnalogy"): Susun skenario animasi 4-node & 3-4 tahap ("sceneKind": "cell_city", "process_flow", "balance_scale", "signal_wave", atau "network_hub") + videoSearchQuery YouTube Indonesia + callout everydayPart vs textbookConcept.',
        '7. Materi Panjang & Mengalir ("sections"): Buat 5 sampai 6 bagian pembahasan terstruktur. Tiap bagian wajib punya 3-4 paragraf utuh, langsung jelaskan istilah teknis dengan "Ibaratnya seperti...", dan sertakan intisari.',
        '8. Poin Penting Ujian ("examKeyPoints"): Buat 5 sampai 6 poin kunci.',
        '9. Kartu Hafalan ("flashcards"): WAJIB buat 12 sampai 15 kartu hafalan aktif (minimal 10-15 kartu).',
      ].join('\n');

      const quizPromptLines = [
        'Tolong buatkan SET LATIHAN SOAL LENGKAP berisi TEPAT 25 SOAL pilihan ganda ("mcq") dalam Bahasa Indonesia yang santai dan jelas.',
        ...baseContextLines,
        '\nKETENTUAN WAJIB:',
        '1. Jumlah soal di array "quiz" HARUS TEPAT 25 butir (id: "q-1" sampai "q-25").',
        '2. Semua soal bertipe "mcq" dengan TEPAT 4 pilihan di "options" dan "correctIndex" bernilai 0..3.',
        '3. Sebar tingkat kesulitan secara seimbang (dasar, pemahaman/penerapan, studi kasus/analisis).',
        '4. Tulis "explanation" hangat pada setiap nomor tanpa diawali kata "Benar" atau "Tepat".',
      ].join('\n');

      const attachmentParts: Array<Record<string, unknown>> = [];
      if (fileBase64 && fileMimeType) {
        attachmentParts.push({ inlineData: { mimeType: fileMimeType, data: fileBase64 } });
      }
      const hasMultimodalFile = Boolean(fileBase64 && fileMimeType);

      const [lessonGenerated, quizGenerated] = await Promise.all([
        callGeminiWithFailover<Record<string, unknown>>({
          apiKey,
          mood: body.mood,
          contents: { role: 'user', parts: [...attachmentParts, { text: lessonPromptLines }] },
          responseSchema: LESSON_AND_FLASHCARDS_SCHEMA,
          requireMultimodalFile: hasMultimodalFile,
          parseError: 'Respons materi kosong atau tidak lengkap.',
          validate: (parsed) =>
            Boolean(
              parsed &&
                typeof parsed.title === 'string' &&
                parsed.title.trim().length > 0 &&
                Array.isArray(parsed.sections) &&
                parsed.sections.length > 0
            ),
        }),
        new Promise<void>((resolve) => setTimeout(resolve, 300)).then(() =>
          callGeminiWithFailover<{ quiz?: unknown[] }>({
            apiKey,
            mood: body.mood,
            contents: { role: 'user', parts: [...attachmentParts, { text: quizPromptLines }] },
            responseSchema: QUIZ_SET_SCHEMA,
            requireMultimodalFile: hasMultimodalFile,
            parseError: 'Respons latihan soal kosong atau tidak lengkap.',
            validate: (parsed) =>
              Boolean(parsed && Array.isArray(parsed.quiz) && parsed.quiz.length > 0),
          })
        ),
      ]);

      let quiz = normalizeQuizQuestions(quizGenerated.quiz, 25);

      if (quiz.length > 0 && quiz.length < 25) {
        const missingCount = 25 - quiz.length;
        const existingStems = quiz.map((q, idx) => `${idx + 1}. ${q.question.slice(0, 90)}`).join('\n');
        const topUpPrompt = [
          `Tolong buatkan TEPAT ${missingCount} soal pilihan ganda ("mcq") TAMBAHAN yang BERBEDA agar total genap 25 soal.`,
          ...baseContextLines,
          `\nSoal yang sudah ada (jangan diulang):\n${existingStems}`,
        ].join('\n');
        try {
          const topUpParsed = await callGeminiWithFailover<{ quiz?: unknown[] }>({
            apiKey,
            mood: body.mood,
            contents: { role: 'user', parts: [{ text: topUpPrompt }] },
            responseSchema: QUIZ_SET_SCHEMA,
            parseError: 'Respons soal tambahan kosong.',
            validate: (parsed) =>
              Boolean(parsed && Array.isArray(parsed.quiz) && parsed.quiz.length > 0),
          });
          quiz = normalizeQuizQuestions(
            [...quiz, ...(Array.isArray(topUpParsed.quiz) ? topUpParsed.quiz : [])],
            25
          );
        } catch {
          // Keep initial normalized questions
        }
      }

      const normalized = normalizeStudyPackage(
        {
          ...lessonGenerated,
          quiz,
        },
        {
          topic: cleanTopic || fileName || 'Catatan Belajar',
          focus: cleanFocus || undefined,
        }
      );

      if (!normalized) {
        throw new Error('INVALID_AI_OUTPUT: Struktur materi belum lengkap.');
      }

      return jsonResponse(normalized);
    }

    if (route === 'analogy') {
      const topic = String(body.topic ?? '');
      const sectionHeading = String(body.sectionHeading ?? '');
      if (!topic || !sectionHeading) {
        return jsonResponse({ error: 'Data topik kurang lengkap untuk membuat contoh baru.' }, 400);
      }
      const prompt = [
        `Materi utama: "${topic}"`,
        `Bagian yang sedang dipelajari: "${sectionHeading}"`,
        body.sectionSummary ? `Ringkasan isi bagian: ${String(body.sectionSummary)}` : '',
        body.previousAnalogy ? `Analogi sebelumnya (buat sudut pandang baru): ${String(body.previousAnalogy)}` : '',
        'Berikan 1 analogi kehidupan sehari-hari di Indonesia yang relatable dan hangat.',
      ]
        .filter(Boolean)
        .join('\n');

      const data = await callGeminiWithFailover<{
        analogyTitle?: string;
        analogyText?: string;
      }>({
        apiKey,
        mood: body.mood,
        contents: { role: 'user', parts: [{ text: prompt }] },
        responseSchema: {
          type: 'OBJECT',
          properties: {
            analogyTitle: { type: 'STRING' },
            analogyText: { type: 'STRING' },
          },
          required: ['analogyTitle', 'analogyText'],
        },
        parseError: 'Gagal membaca analogi.',
        validate: (parsed) =>
          Boolean(parsed && typeof parsed.analogyText === 'string' && parsed.analogyText.trim()),
      });
      return jsonResponse({
        analogyTitle: asTrimmedString(data.analogyTitle) || 'Contoh Sehari-hari Lainnya',
        analogyText: asTrimmedString(data.analogyText),
      });
    }

    if (route === 'simplify') {
      const question = String(body.question ?? '');
      const previousExplanation = String(body.previousExplanation ?? '');
      const currentSummary = String(body.currentSummary ?? '').trim();
      const hasQuizPayload = Boolean(question && previousExplanation);
      if (!hasQuizPayload && !currentSummary) {
        return jsonResponse({ error: 'Informasi materi atau soal belum lengkap.' }, 400);
      }
      const prompt = hasQuizPayload
        ? [
            `Topik: "${String(body.topic ?? 'Materi Ujian')}"`,
            `Pertanyaan: "${question}"`,
            body.correctAnswer ? `Jawaban tepat: "${String(body.correctAnswer)}"` : '',
            `Penjelasan sebelumnya: "${previousExplanation}"`,
            'Jelaskan ulang JAUH LEBIH SEDERHANA lagi dengan bahasa obrolan santai dan langkah logika pelan-pelan.',
          ]
            .filter(Boolean)
            .join('\n')
        : [
            `Topik: "${String(body.topic ?? 'Materi Ujian')}"`,
            `Ringkasan:\n"""\n${currentSummary.slice(0, 4000)}\n"""`,
            'Rangkum ulang inti materi ini dengan bahasa JAUH LEBIH SEDERHANA lagi (3-5 kalimat pendek yang hangat).',
          ].join('\n');

      const data = await callGeminiWithFailover<{
        simplifiedExplanation?: string;
      }>({
        apiKey,
        mood: body.mood,
        contents: { role: 'user', parts: [{ text: prompt }] },
        responseSchema: {
          type: 'OBJECT',
          properties: { simplifiedExplanation: { type: 'STRING' } },
          required: ['simplifiedExplanation'],
        },
        parseError: 'Gagal menyederhanakan penjelasan.',
        validate: (parsed) =>
          Boolean(
            parsed &&
              typeof parsed.simplifiedExplanation === 'string' &&
              parsed.simplifiedExplanation.trim()
          ),
      });
      const cleanSimplified = asTrimmedString(data.simplifiedExplanation);
      return jsonResponse({
        simplifiedExplanation: cleanSimplified,
        simplifiedText: cleanSimplified,
      });
    }

    if (route === 'evaluate-short') {
      const question = String(body.question ?? '');
      const userAnswer = String(body.userAnswer ?? '').trim();
      if (!question || !userAnswer) {
        return jsonResponse({ error: 'Tulis jawaban singkatmu dulu sebelum dicek ya.' }, 400);
      }
      const prompt = [
        `Topik: "${String(body.topic ?? 'Materi Ujian')}"`,
        `Pertanyaan: "${question}"`,
        body.sampleAnswer ? `Patokan jawaban: "${String(body.sampleAnswer)}"` : '',
        `Jawaban mahasiswi: "${userAnswer}"`,
        'Berikan umpan balik yang hangat, mendukung, dan tidak menggurui.',
      ]
        .filter(Boolean)
        .join('\n');

      const data = await callGeminiWithFailover<{
        isUnderstandingStrong?: boolean;
        supportiveFeedback?: string;
      }>({
        apiKey,
        mood: body.mood,
        contents: { role: 'user', parts: [{ text: prompt }] },
        responseSchema: {
          type: 'OBJECT',
          properties: {
            isUnderstandingStrong: { type: 'BOOLEAN' },
            supportiveFeedback: { type: 'STRING' },
          },
          required: ['isUnderstandingStrong', 'supportiveFeedback'],
        },
        parseError: 'Gagal mengevaluasi jawaban.',
        validate: (parsed) =>
          Boolean(
            parsed &&
              typeof parsed.supportiveFeedback === 'string' &&
              parsed.supportiveFeedback.trim()
          ),
      });
      return jsonResponse({
        isUnderstandingStrong: Boolean(data.isUnderstandingStrong),
        supportiveFeedback: asTrimmedString(data.supportiveFeedback),
      });
    }

    if (route === 'lens') {
      const imageBase64 = typeof body.imageBase64 === 'string' ? body.imageBase64 : '';
      const imageMimeType = typeof body.imageMimeType === 'string' ? body.imageMimeType : '';
      if (!imageBase64 || !imageMimeType) {
        return jsonResponse(
          { error: 'Kirimkan foto atau tangkapan layar soal terlebih dahulu ya.' },
          400
        );
      }
      if (!imageMimeType.toLowerCase().startsWith('image/')) {
        return jsonResponse(
          { error: 'Format yang diunggah harus berupa gambar (JPG, PNG, atau WebP) ya.' },
          400
        );
      }

      const cleanExtra = String(body.extraQuestion ?? '').trim();
      const promptLines = [
        'Tolong baca soal atau materi yang terlihat di gambar terlampir seperti fitur Google Lens untuk belajar.',
        '1. Baca dan tuliskan ulang soal di foto seakurat mungkin.',
        '2. TETAP BERIKAN JAWABAN AKHIRNYA secara jelas.',
        '3. Fokus menjelaskan LOGIKA BERPIKIR yang mudah dicerna di pikiran.',
        '4. Pada setiap langkah pengerjaan, jelaskan "kenapa kita melakukan langkah ini?".',
        cleanExtra ? `Catatan pengguna: "${cleanExtra}"` : '',
      ]
        .filter(Boolean)
        .join('\n');

      const rawData = await callGeminiWithFailover<Record<string, unknown>>({
        apiKey,
        mood: body.mood,
        contents: {
          role: 'user',
          parts: [
            { inlineData: { mimeType: imageMimeType, data: imageBase64 } },
            { text: promptLines },
          ],
        },
        responseSchema: LENS_SOLUTION_SCHEMA,
        requireMultimodalFile: true,
        parseError: 'Gagal membaca soal dari gambar.',
        validate: (parsed) => normalizeLensSolution(parsed) !== null,
      });

      const normalized = normalizeLensSolution(rawData);
      if (!normalized) {
        throw new Error('INVALID_AI_OUTPUT: Gagal membaca soal dari gambar.');
      }
      return jsonResponse(normalized);
    }

    if (route === 'lens-clarify') {
      const recognizedQuestion = String(body.recognizedQuestion ?? '');
      const currentLogic = String(body.currentLogic ?? '');
      if (!recognizedQuestion || !currentLogic) {
        return jsonResponse(
          { error: 'Informasi langkah yang ingin diperjelas belum lengkap.' },
          400
        );
      }
      const prompt = [
        `Soal: "${recognizedQuestion}"`,
        body.stepTitle ? `Bagian langkah: "${String(body.stepTitle)}"` : '',
        `Penjelasan sebelumnya: "${currentLogic}"`,
        'Jelaskan ulang logika bagian ini JAUH LEBIH PELAN dan mudah dicerna.',
      ]
        .filter(Boolean)
        .join('\n');

      const data = await callGeminiWithFailover<{ clearerLogic?: string }>({
        apiKey,
        mood: body.mood,
        contents: { role: 'user', parts: [{ text: prompt }] },
        responseSchema: {
          type: 'OBJECT',
          properties: { clearerLogic: { type: 'STRING' } },
          required: ['clearerLogic'],
        },
        parseError: 'Gagal menyederhanakan logika langkah ini.',
        validate: (parsed) =>
          Boolean(parsed && typeof parsed.clearerLogic === 'string' && parsed.clearerLogic.trim()),
      });
      return jsonResponse({
        clearerLogic: asTrimmedString(data.clearerLogic),
      });
    }

    if (route === 'chat') {
      const userMessage = String(body.message ?? '').trim();
      if (!userMessage) {
        return jsonResponse(
          { error: 'Tulis pertanyaan atau soal yang ingin ditanyakan dulu ya.' },
          400
        );
      }
      const ctx =
        body.lessonContext && typeof body.lessonContext === 'object'
          ? (body.lessonContext as Record<string, string | undefined>)
          : undefined;
      const historyLines = Array.isArray(body.history)
        ? body.history
            .slice(-8)
            .map((m: Record<string, unknown>) =>
              `${m.role === 'assistant' ? 'Teman Belajar' : 'Pengguna'}: ${String(m.text ?? '')
                .trim()
                .slice(0, 800)}`
            )
            .filter(Boolean)
        : [];
      const prompt = [
        ctx?.title ? `Materi: ${ctx.title}` : 'Percakapan belajar umum',
        ctx?.overviewSummary ? `Gambaran umum: ${ctx.overviewSummary}` : '',
        historyLines.length > 0 ? `Riwayat:\n${historyLines.join('\n')}` : '',
        `Pertanyaan:\n"${userMessage}"`,
        'Jawab dengan hangat, jernih, runtut, dan sabar dalam Bahasa Indonesia. Sertakan 2-3 saran pertanyaan lanjutan.',
      ]
        .filter(Boolean)
        .join('\n');

      const data = await callGeminiWithFailover<{ reply?: string; suggestions?: string[] }>({
        apiKey,
        mood: body.mood,
        contents: { role: 'user', parts: [{ text: prompt }] },
        responseSchema: {
          type: 'OBJECT',
          properties: {
            reply: { type: 'STRING' },
            suggestions: { type: 'ARRAY', items: { type: 'STRING' } },
          },
          required: ['reply', 'suggestions'],
        },
        parseError: 'Gagal membaca jawaban AI.',
        validate: (parsed) => Boolean(parsed && typeof parsed.reply === 'string' && parsed.reply.trim()),
      });
      return jsonResponse({
        reply: asTrimmedString(data.reply),
        suggestions: Array.isArray(data.suggestions)
          ? data.suggestions.map((s) => asTrimmedString(s)).filter(Boolean).slice(0, 3)
          : [],
      });
    }

    if (route === 'regenerate-flashcards') {
      const topic = String(body.topic ?? '').trim();
      if (!topic) {
        return jsonResponse({ error: 'Topik materi belum tersedia.' }, 400);
      }
      const prompt = [
        `Topik: "${topic}"`,
        body.lessonSummary ? `Ringkasan:\n${String(body.lessonSummary).slice(0, 5000)}` : '',
        'Buatkan 12 sampai 15 kartu hafalan BARU yang segar dalam Bahasa Indonesia santai.',
      ]
        .filter(Boolean)
        .join('\n');
      const data = await callGeminiWithFailover<{ flashcards?: unknown[] }>({
        apiKey,
        mood: body.mood,
        contents: { role: 'user', parts: [{ text: prompt }] },
        responseSchema: {
          type: 'OBJECT',
          properties: {
            flashcards: LESSON_AND_FLASHCARDS_SCHEMA.properties.flashcards,
          },
          required: ['flashcards'],
        },
        parseError: 'Gagal membuat ulang kartu hafalan.',
        validate: (parsed) => Boolean(parsed && Array.isArray(parsed.flashcards) && parsed.flashcards.length > 0),
      });
      return jsonResponse({ flashcards: normalizeFlashcards(data.flashcards) });
    }

    if (route === 'regenerate-quiz') {
      const topic = String(body.topic ?? '').trim();
      if (!topic) {
        return jsonResponse({ error: 'Topik materi belum tersedia.' }, 400);
      }
      const prompt = [
        `Topik: "${topic}"`,
        body.lessonSummary ? `Ringkasan:\n${String(body.lessonSummary).slice(0, 5500)}` : '',
        'Buatkan TEPAT 25 SOAL pilihan ganda BARU ("mcq") dengan 4 pilihan jawaban dan correctIndex 0..3.',
      ]
        .filter(Boolean)
        .join('\n');
      const data = await callGeminiWithFailover<{ quiz?: unknown[] }>({
        apiKey,
        mood: body.mood,
        contents: { role: 'user', parts: [{ text: prompt }] },
        responseSchema: QUIZ_SET_SCHEMA,
        parseError: 'Gagal membuat ulang latihan soal.',
        validate: (parsed) => Boolean(parsed && Array.isArray(parsed.quiz) && parsed.quiz.length > 0),
      });
      return jsonResponse({ quiz: normalizeQuizQuestions(data.quiz, 25) });
    }

    return jsonResponse({ error: 'Endpoint Lensa/Materi tidak ditemukan.' }, 404);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (msg === 'QUOTA_EXHAUSTED') {
      return jsonResponse(
        {
          error:
            'Kuota pemanggilan gratis di semua model AI lagi penuh sementara. Tunggu sebentar lalu klik "Coba Lagi" ya.',
        },
        429
      );
    }
    if (msg.startsWith('AUTH_OR_BAD_REQUEST:401') || msg.startsWith('AUTH_OR_BAD_REQUEST:403')) {
      return jsonResponse(
        {
          error:
            'Kunci API Gemini belum valid di Supabase Edge Function Secrets.',
        },
        401
      );
    }
    if (msg.startsWith('INVALID_AI_OUTPUT') || msg.includes('MALFORMED_JSON_RESPONSE') || msg.includes('EMPTY_MODEL_RESPONSE')) {
      return jsonResponse(
        {
          error:
            'Respons AI sempat terpotong atau belum lengkap. Tunggu beberapa detik lalu klik "Coba Lagi" ya.',
        },
        500
      );
    }
    return jsonResponse(
      {
        error:
          'Maaf, lagi ada gangguan sebentar saat menyiapkan materi. Coba ulangi sekali lagi ya.',
      },
      500
    );
  }
});
