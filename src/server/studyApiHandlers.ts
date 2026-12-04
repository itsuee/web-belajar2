import type { IncomingMessage, ServerResponse } from 'node:http';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import {
  executeWithModelFailover,
  FREE_TIER_MODEL_POOL,
} from '../utils/modelFailover.ts';
import {
  extractAndParseJson,
  normalizeFlashcards,
  normalizeLensSolution,
  normalizeQuizQuestions,
  normalizeReferenceSources,
  normalizeStudyPackage,
} from '../utils/studyNormalizer.ts';

export {
  normalizeFlashcards,
  normalizeQuizQuestions,
  normalizeReferenceSources,
};

export type ApiRequest = IncomingMessage & {
  body?: unknown;
  method?: string;
};

export type ApiResponse = ServerResponse;

const MAX_JSON_BODY_BYTES = 15 * 1024 * 1024;
const COOLDOWN_STORE_PATH = path.join(
  os.tmpdir(),
  'lembar-belajar-model-cooldowns.json'
);

function getKeyFingerprint(): string {
  const apiKey = process.env.GEMINI_API_KEY?.trim() ?? '';
  if (!apiKey) return 'none';
  return crypto.createHash('sha256').update(apiKey).digest('hex').slice(0, 12);
}

function loadCooldownState(): {
  cooldowns: Record<string, number>;
  lastWorkingModel?: string;
} {
  try {
    if (!fs.existsSync(COOLDOWN_STORE_PATH)) return { cooldowns: {} };
    const parsed = JSON.parse(
      fs.readFileSync(COOLDOWN_STORE_PATH, 'utf8')
    ) as {
      keyHash?: string;
      cooldowns?: Record<string, number>;
      lastWorkingModel?: string;
    };
    if (parsed.keyHash !== getKeyFingerprint() || !parsed.cooldowns) {
      return { cooldowns: {} };
    }
    const now = Date.now();
    const active: Record<string, number> = {};
    for (const [id, until] of Object.entries(parsed.cooldowns)) {
      if (typeof until === 'number' && until > now) {
        active[id] = until;
      }
    }
    return {
      cooldowns: active,
      lastWorkingModel:
        typeof parsed.lastWorkingModel === 'string'
          ? parsed.lastWorkingModel
          : undefined,
    };
  } catch {
    return { cooldowns: {} };
  }
}

function persistCooldownState(
  cooldowns: Record<string, number>,
  lastWorkingModel?: string
): void {
  try {
    fs.writeFileSync(
      COOLDOWN_STORE_PATH,
      JSON.stringify({
        keyHash: getKeyFingerprint(),
        cooldowns,
        lastWorkingModel,
      })
    );
  } catch {
    // Ignore filesystem errors; in-memory cooldowns remain active
  }
}

const loadedState = loadCooldownState();
const modelCooldownUntil: Record<string, number> = loadedState.cooldowns;
let lastWorkingModel: string | undefined = loadedState.lastWorkingModel;

export const PEDAGOGY_SYSTEM_INSTRUCTION = `Kamu adalah teman belajar yang cerdas, hangat, sabar, dan suportif—ibarat sedang menjelaskan materi kuliah atau ujian sambil ngobrol santai minum kopi.

ATURAN BAHASA & PEDAGOGI (WAJIB DITAATI):
1. Gunakan Bahasa Indonesia sehari-hari yang natural, mengalir, ramah, dan mudah dipahami. Hindari kalimat kaku ala terjemahan mesin atau jargon akademik yang berbelit-belit.
2. Setiap kali harus menyebut istilah teknis (misalnya "fosfolipid bilayer", "asetil-KoA", "wanprestasi", atau "jurnal penyesuaian"), langsung jelaskan artinya dengan bahasa sederhana atau berikan analogi sehari-hari ("Ibaratnya seperti...").
3. Pengetahuan Lintas Sumber yang Akurat & Kaya: Tarik dan padukan pengetahuan yang kuat dari BERBAGAI JENIS SUMBER belajar—mulai dari buku teks standar (misalnya Biologi Campbell, Fisika Halliday-Resnick, Akuntansi Kieso, Ekonomi Mankiw, Hukum Perdata Subekti), jurnal ilmiah peer-reviewed (seperti Nature, Science, Lancet, Jurnal Riset Indonesia), majalah sains/edukasi populer (seperti Scientific American, National Geographic, Majalah Tempo/Kompas Edukasi), hingga modul ajar universitas—lalu uraikan panjang dan mendalam dengan bahasa yang tetap santai dan gampang dicerna.
4. Jika pengguna melampirkan catatan pribadi atau file materi, gabungkan dan perkaya catatan tersebut bersama wawasan lintas buku, jurnal, dan majalah yang akurat.
5. Nada bicaramu harus selalu menenangkan, menyemangati, dan tidak pernah menggurui atau meremehkan.
6. Jangan pernah menambahkan ikon emoji robot, bintang/kilau berlebihan, atau format markdown rumit (seperti heading # atau tabel markdown) di dalam field JSON polos—tulis teks yang bersih dan enak dibaca. Khusus untuk rumus matematika, fisika, atau kimia (pecahan, pangkat, akar, reaksi), boleh gunakan notasi LaTeX singkat dengan pembatas '$...$' atau '$$...$$' agar tampil rapi.`;

export function sendJson(res: ApiResponse, status: number, payload: unknown): void {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(payload));
}

export async function readJsonBody<T extends Record<string, unknown>>(
  req: ApiRequest
): Promise<T> {
  if (req.body !== undefined && req.body !== null) {
    if (typeof req.body === 'string') {
      return (req.body.trim() ? JSON.parse(req.body) : {}) as T;
    }
    if (Buffer.isBuffer(req.body)) {
      const text = req.body.toString('utf8').trim();
      return (text ? JSON.parse(text) : {}) as T;
    }
    if (typeof req.body === 'object') {
      return req.body as T;
    }
  }

  const chunks: Buffer[] = [];
  let totalBytes = 0;

  for await (const chunk of req) {
    const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    totalBytes += buf.length;
    if (totalBytes > MAX_JSON_BODY_BYTES) {
      const err = new Error('PAYLOAD_TOO_LARGE');
      (err as { status?: number }).status = 413;
      throw err;
    }
    chunks.push(buf);
  }

  const raw = Buffer.concat(chunks).toString('utf8').trim();
  if (!raw) {
    return {} as T;
  }

  try {
    return JSON.parse(raw) as T;
  } catch {
    const err = new Error('INVALID_ARGUMENT: JSON body is malformed');
    (err as { status?: number }).status = 400;
    throw err;
  }
}

function handlePreflightAndMethod(
  req: ApiRequest,
  res: ApiResponse,
  expectedMethod: 'GET' | 'POST'
): boolean {
  const method = (req.method ?? 'GET').toUpperCase();
  if (method === 'OPTIONS') {
    res.statusCode = 204;
    res.setHeader('Allow', `${expectedMethod}, OPTIONS`);
    res.end();
    return false;
  }
  if (method !== expectedMethod) {
    res.setHeader('Allow', `${expectedMethod}, OPTIONS`);
    sendJson(res, 405, {
      error: `Metode permintaan tidak sesuai (harus ${expectedMethod}).`,
    });
    return false;
  }
  return true;
}

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new Error(
      'Kunci API Gemini (GEMINI_API_KEY) belum terpasang di server. Silakan cek pengaturan Secrets atau Environment Variables ya.'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

export function formatApiError(err: unknown): {
  status: number;
  message: string;
  code?: string;
} {
  const raw = err instanceof Error ? err.message : String(err);
  const errStatus =
    typeof err === 'object' &&
    err !== null &&
    'status' in err &&
    typeof (err as { status?: unknown }).status === 'number'
      ? (err as { status: number }).status
      : undefined;

  if (raw.includes('PAYLOAD_TOO_LARGE') || errStatus === 413) {
    return {
      status: 413,
      code: 'PAYLOAD_TOO_LARGE',
      message: 'Ukuran foto atau catatan terlalu besar. Coba kompres atau perkecil ukuran filenya ya.',
    };
  }
  if (raw.includes('Kunci API Gemini')) {
    return { status: 500, message: raw, code: 'MISSING_API_KEY' };
  }
  if (
    raw.includes('API_KEY_INVALID') ||
    raw.includes('API key not valid') ||
    raw.includes('PERMISSION_DENIED') ||
    raw.includes('ACCESS_TOKEN_SCOPE_INSUFFICIENT') ||
    errStatus === 403
  ) {
    return {
      status: 401,
      code: 'API_KEY_AUTH_ERROR',
      message:
        'Kunci API Gemini belum terpasang dengan benar atau belum valid. Silakan cek kunci di Environment Variables / Secrets ya.',
    };
  }
  if (
    raw.includes('RESOURCE_EXHAUSTED') ||
    raw.includes('429') ||
    errStatus === 429
  ) {
    return {
      status: 429,
      code: 'QUOTA_EXHAUSTED',
      message:
        'Kuota pemanggilan gratis di semua model AI lagi penuh sementara. Tunggu sebentar lalu klik "Coba Lagi", atau pasang kunci API dengan penagihan aktif.',
    };
  }
  if (
    raw.includes('UNAVAILABLE') ||
    raw.includes('high demand') ||
    raw.includes('MODEL_TIMEOUT') ||
    errStatus === 503
  ) {
    return {
      status: 500,
      code: 'MODEL_UNAVAILABLE',
      message:
        'Server beberapa model AI lagi ramai bersamaan. Tunggu beberapa detik lalu klik "Coba Lagi" ya.',
    };
  }
  if (raw.includes('NOT_FOUND') || errStatus === 404) {
    return {
      status: 500,
      code: 'MODEL_NOT_FOUND',
      message: 'Model AI sedang tidak tersedia. Coba ulangi sebentar lagi ya.',
    };
  }
  if (errStatus === 400 || raw.includes('INVALID_ARGUMENT')) {
    return {
      status: 400,
      code: 'INVALID_REQUEST',
      message: 'Format permintaan perlu disesuaikan. Coba ringkas teks atau topikmu ya.',
    };
  }
  if (
    raw.includes('MALFORMED_JSON_RESPONSE') ||
    raw.includes('EMPTY_MODEL_RESPONSE') ||
    err instanceof SyntaxError
  ) {
    return {
      status: 500,
      code: 'INVALID_AI_OUTPUT',
      message:
        'Respons AI sempat terpotong atau belum lengkap. Tunggu beberapa detik lalu klik "Coba Lagi" ya.',
    };
  }
  return {
    status: 500,
    code: 'UPSTREAM_ERROR',
    message:
      'Maaf, lagi ada gangguan sebentar saat menyiapkan materi. Coba ulangi sekali lagi ya.',
  };
}

function logRouteError(route: string, err: unknown): { status: number; message: string } {
  const { status, message, code } = formatApiError(err);
  if (
    code === 'QUOTA_EXHAUSTED' ||
    code === 'MODEL_UNAVAILABLE' ||
    code === 'MODEL_NOT_FOUND'
  ) {
    console.info(`[study-api] ${route} upstream ${code} (HTTP ${status})`);
  } else {
    console.error(`Error in ${route}:`, err);
  }
  return { status, message };
}

async function generateContentResilient<T>(
  ai: GoogleGenAI,
  params: {
    contents: unknown;
    systemInstruction: string;
    responseSchema: Record<string, unknown>;
    requireMultimodalFile?: boolean;
    attemptTimeoutMs?: number;
    parseError: string;
    validate?: (parsed: T) => boolean;
  }
): Promise<T> {
  const isVercel = Boolean(process.env.VERCEL);
  try {
    const { value, modelUsed } = await executeWithModelFailover(
      FREE_TIER_MODEL_POOL,
      modelCooldownUntil,
      async (candidate, abortSignal) => {
        const isGemma = candidate.id.startsWith('gemma-');
        const res = await ai.models.generateContent({
          model: candidate.id,
          contents: params.contents as Parameters<
            typeof ai.models.generateContent
          >[0]['contents'],
          config: {
            abortSignal,
            systemInstruction: isGemma
              ? `${params.systemInstruction}\n\nPENTING: Jawab HANYA dengan objek JSON valid sesuai struktur yang diminta tanpa teks pengantar.`
              : params.systemInstruction,
            ...(isGemma
              ? {}
              : {
                  responseMimeType: 'application/json',
                  responseSchema: params.responseSchema,
                }),
            ...(candidate.supportsThinkingLow
              ? { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } }
              : {}),
          },
        });
        const parsed = extractAndParseJson<T>(res.text, params.parseError);
        if (params.validate && !params.validate(parsed)) {
          throw new Error(`MALFORMED_JSON_RESPONSE: ${params.parseError}`);
        }
        return parsed;
      },
      {
        attemptTimeoutMs: params.attemptTimeoutMs ?? 20_000,
        totalBudgetMs: isVercel ? 52_000 : 58_000,
        requireMultimodalFile: params.requireMultimodalFile,
        preferModelId: lastWorkingModel,
        onSwitch: (failedModel, kind, err) => {
          if (lastWorkingModel === failedModel) {
            lastWorkingModel = undefined;
          }
          persistCooldownState(modelCooldownUntil, lastWorkingModel);
          const snippet =
            err instanceof Error ? err.message.replace(/\s+/g, ' ').slice(0, 120) : '';
          console.info(
            `[model-failover] Switching from ${failedModel} (${kind}: ${snippet})`
          );
        },
      }
    );
    lastWorkingModel = modelUsed;
    persistCooldownState(modelCooldownUntil, lastWorkingModel);
    console.info(`[model-failover] Served via ${modelUsed}`);
    return value;
  } finally {
    persistCooldownState(modelCooldownUntil, lastWorkingModel);
  }
}

const lessonAndFlashcardsSchema = {
  type: Type.OBJECT,
  properties: {
    title: {
      type: Type.STRING,
      description: 'Judul materi belajar yang hangat dan jelas dalam Bahasa Indonesia.',
    },
    subjectContext: {
      type: Type.STRING,
      description:
        'Konteks ringkas bidang ilmu & paduan lintas sumber, dipisah titik tengah, misal: "Biologi Sel · Buku Teks, Jurnal Ilmiah, & Majalah Sains".',
    },
    introWarm: {
      type: Type.STRING,
      description:
        'Paragraf pembuka 2-3 kalimat yang ramah dan menenangkan untuk memulai topik.',
    },
    references: {
      type: Type.ARRAY,
      description:
        '3 sampai 5 rujukan lintas jenis sumber (wajib mencakup campuran Buku, Jurnal, Majalah, atau Referensi Lain) yang dipakai menyusun materi.',
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          sourceType: {
            type: Type.STRING,
            description: 'Pilih salah satu: "Buku", "Jurnal", "Majalah", atau "Referensi Lain".',
          },
          title: {
            type: Type.STRING,
            description: 'Judul buku, artikel jurnal, atau liputan majalah yang relevan.',
          },
          authorOrPublisher: {
            type: Type.STRING,
            description: 'Nama penulis, jurnal, atau penerbit sumber tersebut.',
          },
          insight: {
            type: Type.STRING,
            description:
              '1-2 kalimat bahasa sederhana tentang sudut pandang atau temuan penting yang diambil dari sumber ini.',
          },
        },
        required: ['id', 'sourceType', 'title', 'authorOrPublisher', 'insight'],
      },
    },
    sections: {
      type: Type.ARRAY,
      description:
        '5 sampai 6 bagian pembahasan yang LEBIH PANJANG, mendalam, runtut dari dasar ke penerapan, dan mudah dipahami.',
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          heading: {
            type: Type.STRING,
            description: 'Subjudul bernomor rapi, misal: "1. Mengapa Sel Butuh Membran?"',
          },
          paragraphs: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description:
              '3 sampai 4 paragraf utuh dan kaya penjelasan (masing-masing 3-5 kalimat mengalir) dalam Bahasa Indonesia sehari-hari yang gampang dicerna.',
          },
          analogy: {
            type: Type.STRING,
            description:
              'Analogi sehari-hari yang membumi diawali frasa seperti "Ibaratnya seperti...".',
          },
          keyTakeaway: {
            type: Type.STRING,
            description: 'Intisari 1-2 kalimat yang paling penting diingat dari bagian ini.',
          },
        },
        required: ['id', 'heading', 'paragraphs', 'analogy', 'keyTakeaway'],
      },
    },
    examKeyPoints: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: '5 sampai 6 poin penting yang paling sering keluar di ujian.',
    },
    flashcards: {
      type: Type.ARRAY,
      description:
        'WAJIB 12 sampai 15 kartu hafalan aktif (tanya-jawab singkat, padat, dan jelas dalam Bahasa Indonesia).',
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          front: { type: Type.STRING, description: 'Pertanyaan atau pemicu ingatan di sisi depan.' },
          back: { type: Type.STRING, description: 'Jawaban lugas dan mudah diingat di sisi belakang.' },
          hint: { type: Type.STRING, description: 'Petunjuk kecil opsional untuk membantu mengingat.' },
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

const quizSetSchema = {
  type: Type.OBJECT,
  properties: {
    quiz: {
      type: Type.ARRAY,
      description:
        'WAJIB TEPAT 25 soal latihan pilihan ganda (type: "mcq") yang bervariasi dari pemahaman dasar, alur logika, studi kasus/penerapan, hingga analisis.',
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          type: {
            type: Type.STRING,
            description: 'Harus selalu bernilai "mcq".',
          },
          question: { type: Type.STRING },
          options: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: 'Isi TEPAT 4 pilihan jawaban yang masuk akal dan jelas.',
          },
          correctIndex: {
            type: Type.INTEGER,
            description: 'Indeks jawaban benar (0, 1, 2, atau 3).',
          },
          explanation: {
            type: Type.STRING,
            description:
              'Penjelasan hangat dan suportif dalam Bahasa Indonesia sederhana tentang alasan jawabannya. Jangan diawali kata "Benar" atau "Tepat".',
          },
        },
        required: ['id', 'type', 'question', 'options', 'correctIndex', 'explanation'],
      },
    },
  },
  required: ['quiz'],
};

const lensSolutionSchema = {
  type: Type.OBJECT,
  properties: {
    subjectTag: {
      type: Type.STRING,
      description:
        'Bidang ilmu dan subtopik singkat, misal: "Matematika · Integral Tentu" atau "Fisika · Hukum Newton".',
    },
    recognizedQuestion: {
      type: Type.STRING,
      description:
        'Salinan teks atau deskripsi lengkap soal yang terbaca dari foto. Gunakan $...$ jika ada rumus atau simbol matematika/kimia.',
    },
    finalAnswer: {
      type: Type.STRING,
      description:
        'Jawaban akhir yang tegas, jelas, dan langsung menjawab pertanyaan di foto (lengkap dengan satuannya jika hitungan). Gunakan $...$ jika mengandung rumus/pecahan.',
    },
    bigPictureLogic: {
      type: Type.STRING,
      description:
        'Inti logika berpikir (2-3 kalimat hangat) SEBELUM mulai menghitung atau menjawab: kenapa soal ini diselesaikan dengan cara ini dan bagaimana pola pikirnya supaya mudah dicerna.',
    },
    steps: {
      type: Type.ARRAY,
      description:
        '3 sampai 5 langkah pengerjaan urut dari awal sampai ketemu jawaban akhir.',
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          stepTitle: {
            type: Type.STRING,
            description:
              'Judul singkat langkah, misal: "Langkah 1: Kenali dulu informasi yang ada".',
          },
          formulaOrWork: {
            type: Type.STRING,
            description:
              'Rumus atau coretan hitungan bersih pada langkah ini (boleh pakai $$...$$ atau $...$). Kosongkan jika soal konseptual non-hitungan.',
          },
          whyThisStep: {
            type: Type.STRING,
            description:
              'Penjelasan logika di balik langkah ini ("kenapa langkah ini dilakukan?") dengan bahasa obrolan sehari-hari yang gampang masuk ke pikiran.',
          },
        },
        required: ['id', 'stepTitle', 'whyThisStep'],
      },
    },
    everydayAnalogy: {
      type: Type.STRING,
      description:
        'Analogi kehidupan sehari-hari atau trik membayangkan konsep soal ini agar tidak sekadar hafal rumus.',
    },
    commonMistake: {
      type: Type.STRING,
      description:
        'Satu pengingat lembut tentang kesalahan atau jebakan kecil yang sering terjadi saat mengerjakan soal seperti ini.',
    },
    studyTopicSuggestion: {
      type: Type.STRING,
      description:
        'Judul topik singkat (3-6 kata) jika pengguna ingin membuat ringkasan & latihan soal lanjutan tentang materi ini.',
    },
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

export function handleHealth(req: ApiRequest, res: ApiResponse): void {
  if (!handlePreflightAndMethod(req, res, 'GET')) return;
  sendJson(res, 200, { ok: true, hasApiKey: Boolean(process.env.GEMINI_API_KEY?.trim()) });
}

export async function handleStudyGenerate(
  req: ApiRequest,
  res: ApiResponse
): Promise<void> {
  if (!handlePreflightAndMethod(req, res, 'POST')) return;
  try {
    const body = await readJsonBody<{
      topic?: string;
      focus?: string;
      notesText?: string;
      fileBase64?: string;
      fileMimeType?: string;
      fileName?: string;
    }>(req);

    const cleanTopic = (body.topic ?? '').trim();
    const cleanFocus = (body.focus ?? '').trim();
    const cleanNotes = (body.notesText ?? '').trim();
    const fileBase64 = body.fileBase64;
    const fileMimeType = body.fileMimeType;
    const fileName = body.fileName;

    if (!cleanTopic && !cleanNotes && !fileBase64) {
      sendJson(res, 400, {
        error: 'Tuliskan judul buku, bab materi, atau topik yang ingin dipelajari dulu ya.',
      });
      return;
    }

    const ai = getGeminiClient();

    const baseContextLines = [
      cleanTopic ? `Topik / Judul Buku / Bab: "${cleanTopic}"` : 'Topik: Berdasarkan catatan terlampir',
      cleanFocus ? `Fokus Pembahasan Khusus: "${cleanFocus}"` : '',
      cleanNotes
        ? `\nCatatan Pribadi Pengguna (gabungkan dan perkaya bersama pengetahuan buku, jurnal, dan majalah):\n"""\n${cleanNotes.slice(0, 18000)}\n"""`
        : '',
      fileName ? `\nFile lampiran disertakan: ${fileName}` : '',
    ].filter(Boolean);

    const lessonPromptLines = [
      'Tolong buatkan materi belajar yang PANJANG, MENDALAM, namun TETAP HANGAT dan SANGAT MUDAH DIMENGERTI dalam Bahasa Indonesia sehari-hari.',
      ...baseContextLines,
      '\nKETENTUAN WAJIB:',
      '1. Sintesis Lintas Sumber ("references"): Cantumkan 3 sampai 5 rujukan nyata dan relevan yang mencakup campuran Buku Teks, Jurnal Ilmiah, dan Majalah Sains/Edukasi (atau Referensi Lain) beserta inti wawasan dari tiap sumber tersebut.',
      '2. Materi Panjang & Mengalir ("sections"): Buat 5 sampai 6 bagian pembahasan terstruktur dari dasar ke penerapan & miskonsepsi umum. Tiap bagian wajib punya 3-4 paragraf yang cukup panjang dan bernas (jangan pelit penjelasan), sertakan analogi sehari-hari, dan poin intisari.',
      '3. Poin Penting Ujian ("examKeyPoints"): Buat 5 sampai 6 poin kunci yang paling sering diujikan.',
      '4. Kartu Hafalan ("flashcards"): WAJIB buat antara 12 sampai 15 kartu hafalan aktif (minimal 10-15 kartu) dengan tanya-jawab ringkas serta hint.',
    ].join('\n');

    const quizPromptLines = [
      'Tolong buatkan SET LATIHAN SOAL LENGKAP berisi TEPAT 25 SOAL pilihan ganda ("mcq") dalam Bahasa Indonesia yang santai, jelas, dan berkualitas untuk persiapan ujian.',
      ...baseContextLines,
      '\nKETENTUAN WAJIB:',
      '1. Jumlah soal di array "quiz" HARUS TEPAT 25 butir (id: "q-1" sampai "q-25").',
      '2. Semua soal bertipe "mcq" dengan TEPAT 4 pilihan jawaban di "options" dan "correctIndex" bernilai 0, 1, 2, atau 3.',
      '3. Sebar tingkat kesulitan secara seimbang: ~8 soal pemahaman konsep dasar, ~9 soal penalaran/alur logika & contoh penerapan, ~8 soal studi kasus/hitungan/analisis jebakan ujian.',
      '4. Tulis "explanation" yang hangat dan mudah dicerna di pikiran pada setiap nomor tanpa diawali kata "Benar" atau "Tepat".',
    ].join('\n');

    const attachmentParts: Array<
      { text: string } | { inlineData: { mimeType: string; data: string } }
    > = [];

    if (fileBase64 && fileMimeType) {
      attachmentParts.push({
        inlineData: {
          mimeType: fileMimeType,
          data: fileBase64,
        },
      });
    }

    const hasMultimodalFile = Boolean(fileBase64 && fileMimeType);

    const [lessonGenerated, quizGenerated] = await Promise.all([
      generateContentResilient<Record<string, unknown>>(ai, {
        contents: { parts: [...attachmentParts, { text: lessonPromptLines }] },
        systemInstruction: PEDAGOGY_SYSTEM_INSTRUCTION,
        responseSchema: lessonAndFlashcardsSchema,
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
        generateContentResilient<{ quiz?: unknown[] }>(ai, {
          contents: { parts: [...attachmentParts, { text: quizPromptLines }] },
          systemInstruction: PEDAGOGY_SYSTEM_INSTRUCTION,
          responseSchema: quizSetSchema,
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
      const existingStems = quiz
        .map((q, idx) => `${idx + 1}. ${q.question.slice(0, 90)}`)
        .join('\n');
      const topUpPrompt = [
        `Tolong buatkan TEPAT ${missingCount} soal pilihan ganda ("mcq") TAMBAHAN yang BERBEDA untuk melengkapi latihan soal berikut agar total genap 25 soal.`,
        ...baseContextLines,
        `\nSoal yang sudah ada (jangan diulang):\n${existingStems}`,
      ].join('\n');

      try {
        const topUpParsed = await generateContentResilient<{ quiz?: unknown[] }>(ai, {
          contents: { parts: [{ text: topUpPrompt }] },
          systemInstruction: PEDAGOGY_SYSTEM_INSTRUCTION,
          responseSchema: quizSetSchema,
          parseError: 'Respons soal tambahan kosong.',
          validate: (parsed) =>
            Boolean(parsed && Array.isArray(parsed.quiz) && parsed.quiz.length > 0),
        });
        quiz = normalizeQuizQuestions(
          [...quiz, ...(Array.isArray(topUpParsed.quiz) ? topUpParsed.quiz : [])],
          25
        );
      } catch {
        // Keep the initial normalized questions if top-up fails
      }
    }

    const normalizedPackage = normalizeStudyPackage(
      {
        ...lessonGenerated,
        quiz,
      },
      {
        topic: cleanTopic || fileName || 'Catatan Belajar',
        focus: cleanFocus || undefined,
      }
    );

    if (!normalizedPackage) {
      throw new Error('MALFORMED_JSON_RESPONSE: Struktur materi belum lengkap.');
    }

    sendJson(res, 200, normalizedPackage);
  } catch (err) {
    const { status, message } = logRouteError('/api/study/generate', err);
    sendJson(res, status, { error: message });
  }
}

export async function handleStudyAnalogy(
  req: ApiRequest,
  res: ApiResponse
): Promise<void> {
  if (!handlePreflightAndMethod(req, res, 'POST')) return;
  try {
    const body = await readJsonBody<{
      topic?: string;
      sectionHeading?: string;
      sectionSummary?: string;
      previousAnalogy?: string;
    }>(req);

    if (!body.topic || !body.sectionHeading) {
      sendJson(res, 400, { error: 'Data topik kurang lengkap untuk membuat contoh baru.' });
      return;
    }

    const ai = getGeminiClient();
    const prompt = [
      `Materi utama: "${body.topic}"`,
      `Bagian yang sedang dipelajari: "${body.sectionHeading}"`,
      body.sectionSummary ? `Ringkasan isi bagian: ${body.sectionSummary}` : '',
      body.previousAnalogy
        ? `Analogi sebelumnya (buatkan sudut pandang baru yang BERBEDA): ${body.previousAnalogy}`
        : '',
      `Berikan 1 analogi atau contoh kehidupan sehari-hari di Indonesia yang sangat relatable, hangat, dan langsung bikin "oh, gitu toh maksudnya!".`,
    ]
      .filter(Boolean)
      .join('\n');

    const data = await generateContentResilient<{
      analogyTitle: string;
      analogyText: string;
    }>(ai, {
      contents: prompt,
      systemInstruction: PEDAGOGY_SYSTEM_INSTRUCTION,
      attemptTimeoutMs: 12_000,
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          analogyTitle: {
            type: Type.STRING,
            description: 'Judul singkat contoh sehari-hari (3-6 kata).',
          },
          analogyText: {
            type: Type.STRING,
            description:
              'Penjelasan analogi sehari-hari 2-4 kalimat dalam Bahasa Indonesia santai.',
          },
        },
        required: ['analogyTitle', 'analogyText'],
      },
      parseError: 'Gagal membaca analogi.',
      validate: (parsed) =>
        Boolean(parsed && typeof parsed.analogyText === 'string' && parsed.analogyText.trim()),
    });

    sendJson(res, 200, {
      analogyTitle: (data.analogyTitle || 'Contoh Sehari-hari Lainnya').trim(),
      analogyText: data.analogyText.trim(),
    });
  } catch (err) {
    const { status, message } = logRouteError('/api/study/analogy', err);
    sendJson(res, status, { error: message });
  }
}

export async function handleStudySimplify(
  req: ApiRequest,
  res: ApiResponse
): Promise<void> {
  if (!handlePreflightAndMethod(req, res, 'POST')) return;
  try {
    const body = await readJsonBody<{
      topic?: string;
      question?: string;
      correctAnswer?: string;
      previousExplanation?: string;
    }>(req);

    if (!body.question || !body.previousExplanation) {
      sendJson(res, 400, { error: 'Informasi soal belum lengkap.' });
      return;
    }

    const ai = getGeminiClient();
    const prompt = [
      `Topik: "${body.topic ?? 'Materi Ujian'}"`,
      `Pertanyaan: "${body.question}"`,
      body.correctAnswer ? `Jawaban yang tepat: "${body.correctAnswer}"` : '',
      `Penjelasan sebelumnya: "${body.previousExplanation}"`,
      `Tolong jelaskan ulang dengan cara yang JAUH LEBIH SEDERHANA lagi—pakai bahasa obrolan santai, kalimat pendek, tanpa istilah rumit yang tidak dijelaskan, dan sertakan langkah logika pelan-pelan supaya langsung klik.`,
    ]
      .filter(Boolean)
      .join('\n');

    const data = await generateContentResilient<{
      simplifiedExplanation: string;
    }>(ai, {
      contents: prompt,
      systemInstruction: PEDAGOGY_SYSTEM_INSTRUCTION,
      attemptTimeoutMs: 12_000,
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          simplifiedExplanation: {
            type: Type.STRING,
            description:
              'Penjelasan super sederhana dalam 2-4 kalimat hangat dan sangat mudah dicerna.',
          },
        },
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

    sendJson(res, 200, {
      simplifiedExplanation: data.simplifiedExplanation.trim(),
    });
  } catch (err) {
    const { status, message } = logRouteError('/api/study/simplify', err);
    sendJson(res, status, { error: message });
  }
}

export async function handleStudyEvaluateShort(
  req: ApiRequest,
  res: ApiResponse
): Promise<void> {
  if (!handlePreflightAndMethod(req, res, 'POST')) return;
  try {
    const body = await readJsonBody<{
      topic?: string;
      question?: string;
      sampleAnswer?: string;
      userAnswer?: string;
    }>(req);

    if (!body.question || !body.userAnswer?.trim()) {
      sendJson(res, 400, { error: 'Tulis jawaban singkatmu dulu sebelum dicek ya.' });
      return;
    }

    const ai = getGeminiClient();
    const prompt = [
      `Topik: "${body.topic ?? 'Materi Ujian'}"`,
      `Pertanyaan uraian singkat: "${body.question}"`,
      body.sampleAnswer ? `Patokan konsep jawaban tepat: "${body.sampleAnswer}"` : '',
      `Jawaban mahasiswi: "${body.userAnswer.trim()}"`,
      `Berikan umpan balik yang hangat, mendukung, dan tidak menggurui. Apresiasi bagian yang sudah tepat, lalu jika ada hal penting yang terlewat, jelaskan pelan-pelan dengan bahasa sehari-hari.`,
    ]
      .filter(Boolean)
      .join('\n');

    const data = await generateContentResilient<{
      isUnderstandingStrong: boolean;
      supportiveFeedback: string;
    }>(ai, {
      contents: prompt,
      systemInstruction: PEDAGOGY_SYSTEM_INSTRUCTION,
      attemptTimeoutMs: 12_000,
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          isUnderstandingStrong: {
            type: Type.BOOLEAN,
            description: 'True jika inti konsepnya sudah tertangkap dengan baik.',
          },
          supportiveFeedback: {
            type: Type.STRING,
            description:
              'Tanggapan hangat dan suportif dalam 2-3 kalimat yang membahas jawaban pengguna secara spesifik.',
          },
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

    sendJson(res, 200, {
      isUnderstandingStrong: Boolean(data.isUnderstandingStrong),
      supportiveFeedback: data.supportiveFeedback.trim(),
    });
  } catch (err) {
    const { status, message } = logRouteError('/api/study/evaluate-short', err);
    sendJson(res, status, { error: message });
  }
}

export async function handleStudyLens(
  req: ApiRequest,
  res: ApiResponse
): Promise<void> {
  if (!handlePreflightAndMethod(req, res, 'POST')) return;
  try {
    const body = await readJsonBody<{
      imageBase64?: string;
      imageMimeType?: string;
      extraQuestion?: string;
    }>(req);

    if (!body.imageBase64 || !body.imageMimeType) {
      sendJson(res, 400, {
        error: 'Kirimkan foto atau tangkapan layar soal terlebih dahulu ya.',
      });
      return;
    }

    if (!body.imageMimeType.toLowerCase().startsWith('image/')) {
      sendJson(res, 400, {
        error: 'Format yang diunggah harus berupa gambar (JPG, PNG, atau WebP) ya.',
      });
      return;
    }

    const ai = getGeminiClient();
    const cleanExtra = (body.extraQuestion ?? '').trim();

    const promptLines = [
      'Tolong baca soal atau materi yang terlihat di gambar terlampir seperti fitur Google Lens untuk belajar.',
      'Tugasmu:',
      '1. Baca dan tuliskan ulang soal yang terlihat di foto seakurat mungkin.',
      '2. TETAP BERIKAN JAWABAN AKHIRNYA secara jelas dan akurat.',
      '3. Fokus utamamu adalah menjelaskan LOGIKA BERPIKIR yang benar-benar bisa dicerna di pikiran—bukan sekadar melempar rumus atau angka tiba-tiba.',
      '4. Pada setiap langkah pengerjaan, jelaskan "kenapa kita melakukan langkah ini?" (misalnya kenapa ruas dipindah, kenapa rumus itu yang dipilih, atau logika fisik/kimia/ekonominya).',
      '5. Jika gambar tampak buram atau ada bagian terpotong, tetap jelaskan apa yang terbaca dengan jujur dan beri tahu bagian mana yang kurang jelas.',
      cleanExtra
        ? `Catatan / pertanyaan tambahan dari pengguna tentang foto ini: "${cleanExtra}"`
        : '',
    ]
      .filter(Boolean)
      .join('\n');

    const rawData = await generateContentResilient<Record<string, unknown>>(ai, {
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: body.imageMimeType,
              data: body.imageBase64,
            },
          },
          { text: promptLines },
        ],
      },
      systemInstruction: PEDAGOGY_SYSTEM_INSTRUCTION,
      responseSchema: lensSolutionSchema,
      requireMultimodalFile: true,
      parseError: 'Gagal membaca soal dari gambar.',
      validate: (parsed) => normalizeLensSolution(parsed) !== null,
    });

    const normalized = normalizeLensSolution(rawData);
    if (!normalized) {
      throw new Error('MALFORMED_JSON_RESPONSE: Gagal membaca soal dari gambar.');
    }
    sendJson(res, 200, normalized);
  } catch (err) {
    const { status, message } = logRouteError('/api/study/lens', err);
    sendJson(res, status, { error: message });
  }
}

export async function handleStudyLensClarify(
  req: ApiRequest,
  res: ApiResponse
): Promise<void> {
  if (!handlePreflightAndMethod(req, res, 'POST')) return;
  try {
    const body = await readJsonBody<{
      recognizedQuestion?: string;
      stepTitle?: string;
      currentLogic?: string;
      userConfusion?: string;
    }>(req);

    if (!body.recognizedQuestion || !body.currentLogic) {
      sendJson(res, 400, {
        error: 'Informasi langkah yang ingin diperjelas belum lengkap.',
      });
      return;
    }

    const ai = getGeminiClient();
    const prompt = [
      `Soal yang sedang dibahas: "${body.recognizedQuestion}"`,
      body.stepTitle ? `Bagian langkah: "${body.stepTitle}"` : '',
      `Penjelasan logika sebelumnya: "${body.currentLogic}"`,
      body.userConfusion?.trim()
        ? `Bagian yang masih bikin bingung: "${body.userConfusion.trim()}"`
        : '',
      'Tolong jelaskan ulang logika bagian ini JAUH LEBIH PELAN dan mudah dicerna di pikiran—seolah lagi membimbing satu per satu tanpa melompat satu langkah pun.',
    ]
      .filter(Boolean)
      .join('\n');

    const data = await generateContentResilient<{ clearerLogic: string }>(ai, {
      contents: prompt,
      systemInstruction: PEDAGOGY_SYSTEM_INSTRUCTION,
      attemptTimeoutMs: 12_000,
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          clearerLogic: {
            type: Type.STRING,
            description:
              'Penjelasan logika super pelan dan jernih (3-5 kalimat) yang langsung mengklik di pikiran.',
          },
        },
        required: ['clearerLogic'],
      },
      parseError: 'Gagal menyederhanakan logika langkah ini.',
      validate: (parsed) =>
        Boolean(parsed && typeof parsed.clearerLogic === 'string' && parsed.clearerLogic.trim()),
    });

    sendJson(res, 200, {
      clearerLogic: data.clearerLogic.trim(),
    });
  } catch (err) {
    const { status, message } = logRouteError('/api/study/lens-clarify', err);
    sendJson(res, status, { error: message });
  }
}
