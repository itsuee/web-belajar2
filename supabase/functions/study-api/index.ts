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
6. Jangan pernah menambahkan ikon emoji robot atau format markdown rumit di dalam field JSON polos. Khusus untuk rumus matematika, fisika, atau kimia, boleh gunakan notasi LaTeX singkat dengan pembatas '$...$' atau '$$...$$' agar tampil rapi.`;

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
    'references',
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

function normalizeReferenceSources(rawRefs: unknown) {
  if (!Array.isArray(rawRefs)) return [];
  const results: Array<Record<string, string>> = [];
  for (let i = 0; i < rawRefs.length; i += 1) {
    const item = rawRefs[i];
    if (!item || typeof item !== 'object') continue;
    const obj = item as Record<string, unknown>;
    const title = String(obj.title ?? '').trim();
    const insight = String(obj.insight ?? '').trim();
    if (!title || !insight) continue;
    results.push({
      id: String(obj.id ?? `ref-${i + 1}`).trim() || `ref-${i + 1}`,
      sourceType: String(obj.sourceType ?? 'Buku').trim() || 'Referensi Lain',
      title,
      authorOrPublisher: String(obj.authorOrPublisher ?? 'Sumber Akademik').trim(),
      insight,
    });
  }
  return results;
}

function normalizeFlashcards(rawCards: unknown) {
  if (!Array.isArray(rawCards)) return [];
  const results: Array<Record<string, string>> = [];
  for (let i = 0; i < rawCards.length; i += 1) {
    const item = rawCards[i];
    if (!item || typeof item !== 'object') continue;
    const obj = item as Record<string, unknown>;
    const front = String(obj.front ?? '').trim();
    const back = String(obj.back ?? '').trim();
    if (!front || !back) continue;
    const hint = typeof obj.hint === 'string' && obj.hint.trim() ? obj.hint.trim() : undefined;
    results.push({
      id: String(obj.id ?? `fc-${i + 1}`).trim() || `fc-${i + 1}`,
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
    const question = String(obj.question ?? '').trim();
    if (!question) continue;
    const dedup = question.toLowerCase().replace(/\s+/g, ' ');
    if (seen.has(dedup)) continue;
    const rawOptions = Array.isArray(obj.options)
      ? obj.options.map((opt) => String(opt ?? '').trim()).filter(Boolean)
      : [];
    if (rawOptions.length < 2) continue;
    while (rawOptions.length < 4) {
      rawOptions.push(`Pilihan alternatif ${rawOptions.length + 1}`);
    }
    const parsedIdx =
      typeof obj.correctIndex === 'number'
        ? Math.round(obj.correctIndex)
        : Number.parseInt(String(obj.correctIndex ?? '0'), 10);
    const correctIndex =
      Number.isFinite(parsedIdx) && parsedIdx >= 0 && parsedIdx <= 3 ? parsedIdx : 0;
    const explanation =
      String(obj.explanation ?? '').trim() ||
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

function jsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      ...CORS_HEADERS,
      'Content-Type': 'application/json; charset=utf-8',
    },
  });
}

function safeParseJson<T>(rawText: string | undefined, fallbackError: string): T {
  const cleaned = (rawText ?? '')
    .trim()
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/i, '');
  if (!cleaned) {
    throw new Error(fallbackError);
  }
  return JSON.parse(cleaned) as T;
}

async function callGeminiWithFailover(params: {
  apiKey: string;
  contents: unknown;
  responseSchema: Record<string, unknown>;
  requireMultimodalFile?: boolean;
}): Promise<string> {
  const candidates = params.requireMultimodalFile
    ? FREE_TIER_MODEL_POOL.filter((c) => c.supportsMultimodalFile)
    : FREE_TIER_MODEL_POOL;

  let lastMessage = 'Maaf, lagi ada gangguan sebentar saat menyiapkan materi.';
  let lastStatus = 500;

  for (const candidate of candidates) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 24000);

    try {
      const generationConfig: Record<string, unknown> = {
        responseMimeType: 'application/json',
        responseSchema: params.responseSchema,
      };
      if (candidate.supportsThinkingLow) {
        generationConfig.thinkingConfig = { thinkingLevel: 'LOW' };
      }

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
            parts: [{ text: PEDAGOGY_SYSTEM_INSTRUCTION }],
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
        if (upstream.status === 400 || upstream.status === 401 || upstream.status === 403) {
          throw new Error(`AUTH_OR_BAD_REQUEST:${upstream.status}:${lastMessage}`);
        }
        continue;
      }

      const text = payload.candidates?.[0]?.content?.parts?.[0]?.text;
      if (text) {
        return text;
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.startsWith('AUTH_OR_BAD_REQUEST:')) {
        throw err;
      }
      lastMessage = msg;
    } finally {
      clearTimeout(timer);
    }
  }

  if (lastStatus === 429 || lastMessage.includes('RESOURCE_EXHAUSTED')) {
    throw new Error('QUOTA_EXHAUSTED');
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

    if (route === 'generate') {
      const cleanTopic = String(body.topic ?? '').trim();
      const cleanFocus = String(body.focus ?? '').trim();
      const cleanNotes = String(body.notesText ?? '').trim();
      const fileBase64 = typeof body.fileBase64 === 'string' ? body.fileBase64 : '';
      const fileMimeType = typeof body.fileMimeType === 'string' ? body.fileMimeType : '';
      const fileName = typeof body.fileName === 'string' ? body.fileName : '';

      if (!cleanTopic && !cleanNotes && !fileBase64) {
        return jsonResponse(
          { error: 'Tuliskan judul buku, bab materi, atau topik yang ingin dipelajari dulu ya.' },
          400
        );
      }

      const baseContextLines = [
        cleanTopic ? `Topik / Judul Buku / Bab: "${cleanTopic}"` : 'Topik: Berdasarkan catatan terlampir',
        cleanFocus ? `Fokus Pembahasan Khusus: "${cleanFocus}"` : '',
        cleanNotes
          ? `\nCatatan Pribadi Pengguna:\n"""\n${cleanNotes.slice(0, 18000)}\n"""`
          : '',
        fileName ? `\nFile lampiran disertakan: ${fileName}` : '',
      ].filter(Boolean);

      const lessonPromptLines = [
        'Tolong buatkan materi belajar yang PANJANG, MENDALAM, namun TETAP HANGAT dan SANGAT MUDAH DIMENGERTI dalam Bahasa Indonesia sehari-hari.',
        ...baseContextLines,
        '\nKETENTUAN WAJIB:',
        '1. Sintesis Lintas Sumber ("references"): Cantumkan 3 sampai 5 rujukan nyata mencakup campuran Buku, Jurnal, Majalah, atau Referensi Lain beserta inti wawasannya.',
        '2. Materi Panjang & Mengalir ("sections"): Buat 5 sampai 6 bagian pembahasan terstruktur. Tiap bagian wajib punya 3-4 paragraf utuh yang kaya penjelasan, sertakan analogi sehari-hari dan intisari.',
        '3. Poin Penting Ujian ("examKeyPoints"): Buat 5 sampai 6 poin kunci.',
        '4. Kartu Hafalan ("flashcards"): WAJIB buat 12 sampai 15 kartu hafalan aktif (minimal 10-15 kartu).',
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

      const [lessonRaw, quizRaw] = await Promise.all([
        callGeminiWithFailover({
          apiKey,
          contents: { role: 'user', parts: [...attachmentParts, { text: lessonPromptLines }] },
          responseSchema: LESSON_AND_FLASHCARDS_SCHEMA,
          requireMultimodalFile: hasMultimodalFile,
        }),
        callGeminiWithFailover({
          apiKey,
          contents: { role: 'user', parts: [...attachmentParts, { text: quizPromptLines }] },
          responseSchema: QUIZ_SET_SCHEMA,
          requireMultimodalFile: hasMultimodalFile,
        }),
      ]);

      const lessonGenerated = safeParseJson<Record<string, unknown>>(
        lessonRaw,
        'Respons materi kosong.'
      );
      const quizGenerated = safeParseJson<{ quiz?: unknown[] }>(
        quizRaw,
        'Respons latihan soal kosong.'
      );

      const references = normalizeReferenceSources(lessonGenerated.references);
      const flashcards = normalizeFlashcards(lessonGenerated.flashcards);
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
          const topUpRaw = await callGeminiWithFailover({
            apiKey,
            contents: { role: 'user', parts: [{ text: topUpPrompt }] },
            responseSchema: QUIZ_SET_SCHEMA,
          });
          const topUpParsed = safeParseJson<{ quiz?: unknown[] }>(topUpRaw, 'Respons tambahan kosong.');
          quiz = normalizeQuizQuestions(
            [...quiz, ...(Array.isArray(topUpParsed.quiz) ? topUpParsed.quiz : [])],
            25
          );
        } catch {
          // Keep initial normalized questions
        }
      }

      return jsonResponse({
        ...lessonGenerated,
        references,
        flashcards,
        quiz,
        topic: cleanTopic || fileName || 'Catatan Belajar',
        focus: cleanFocus || undefined,
      });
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

      const rawText = await callGeminiWithFailover({
        apiKey,
        contents: { role: 'user', parts: [{ text: prompt }] },
        responseSchema: {
          type: 'OBJECT',
          properties: {
            analogyTitle: { type: 'STRING' },
            analogyText: { type: 'STRING' },
          },
          required: ['analogyTitle', 'analogyText'],
        },
      });
      return jsonResponse(safeParseJson(rawText, 'Gagal membaca analogi.'));
    }

    if (route === 'simplify') {
      const question = String(body.question ?? '');
      const previousExplanation = String(body.previousExplanation ?? '');
      if (!question || !previousExplanation) {
        return jsonResponse({ error: 'Informasi soal belum lengkap.' }, 400);
      }
      const prompt = [
        `Topik: "${String(body.topic ?? 'Materi Ujian')}"`,
        `Pertanyaan: "${question}"`,
        body.correctAnswer ? `Jawaban tepat: "${String(body.correctAnswer)}"` : '',
        `Penjelasan sebelumnya: "${previousExplanation}"`,
        'Jelaskan ulang JAUH LEBIH SEDERHANA lagi dengan bahasa obrolan santai dan langkah logika pelan-pelan.',
      ]
        .filter(Boolean)
        .join('\n');

      const rawText = await callGeminiWithFailover({
        apiKey,
        contents: { role: 'user', parts: [{ text: prompt }] },
        responseSchema: {
          type: 'OBJECT',
          properties: { simplifiedExplanation: { type: 'STRING' } },
          required: ['simplifiedExplanation'],
        },
      });
      return jsonResponse(safeParseJson(rawText, 'Gagal menyederhanakan penjelasan.'));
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

      const rawText = await callGeminiWithFailover({
        apiKey,
        contents: { role: 'user', parts: [{ text: prompt }] },
        responseSchema: {
          type: 'OBJECT',
          properties: {
            isUnderstandingStrong: { type: 'BOOLEAN' },
            supportiveFeedback: { type: 'STRING' },
          },
          required: ['isUnderstandingStrong', 'supportiveFeedback'],
        },
      });
      return jsonResponse(safeParseJson(rawText, 'Gagal mengevaluasi jawaban.'));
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

      const rawText = await callGeminiWithFailover({
        apiKey,
        contents: {
          role: 'user',
          parts: [
            { inlineData: { mimeType: imageMimeType, data: imageBase64 } },
            { text: promptLines },
          ],
        },
        responseSchema: LENS_SOLUTION_SCHEMA,
        requireMultimodalFile: true,
      });
      return jsonResponse(safeParseJson(rawText, 'Gagal membaca soal dari gambar.'));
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

      const rawText = await callGeminiWithFailover({
        apiKey,
        contents: { role: 'user', parts: [{ text: prompt }] },
        responseSchema: {
          type: 'OBJECT',
          properties: { clearerLogic: { type: 'STRING' } },
          required: ['clearerLogic'],
        },
      });
      return jsonResponse(safeParseJson(rawText, 'Gagal menyederhanakan logika langkah ini.'));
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
    return jsonResponse(
      {
        error:
          'Maaf, lagi ada gangguan sebentar saat menyiapkan materi. Coba ulangi sekali lagi ya.',
      },
      500
    );
  }
});
