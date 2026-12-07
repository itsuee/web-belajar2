import test from 'node:test';
import assert from 'node:assert/strict';
import { Readable } from 'node:stream';
import type { ApiRequest, ApiResponse } from './studyApiHandlers';
import {
  buildSystemInstructionWithMood,
  formatApiError,
  handleHealth,
  handleRegenerateFlashcards,
  handleRegenerateQuiz,
  handleStudyChat,
  handleStudyGenerate,
  handleStudyLens,
  handleStudyWorkedExample,
  handleStudyYouTube,
  normalizeFlashcards,
  normalizeQuizQuestions,
  normalizeReferenceSources,
  readJsonBody,
} from './studyApiHandlers';

function createMockReq(options: {
  method: string;
  body?: unknown;
  raw?: string;
}): ApiRequest {
  const stream = Readable.from(options.raw ? [Buffer.from(options.raw, 'utf8')] : []);
  const req = stream as unknown as ApiRequest;
  req.method = options.method;
  if (options.body !== undefined) {
    req.body = options.body;
  }
  return req;
}

function createMockRes(): {
  res: ApiResponse;
  getStatus: () => number;
  getJson: () => Record<string, unknown>;
} {
  let statusCode = 200;
  const headers: Record<string, string> = {};
  let body = '';

  const res = {
    get statusCode() {
      return statusCode;
    },
    set statusCode(code: number) {
      statusCode = code;
    },
    setHeader(name: string, value: string) {
      headers[name.toLowerCase()] = String(value);
    },
    end(chunk?: string | Buffer) {
      if (chunk) {
        body += Buffer.isBuffer(chunk) ? chunk.toString('utf8') : chunk;
      }
    },
  } as unknown as ApiResponse;

  return {
    res,
    getStatus: () => statusCode,
    getJson: () => (body ? (JSON.parse(body) as Record<string, unknown>) : {}),
  };
}

test('handleHealth returns ok JSON on GET and 405 on POST', () => {
  const getMock = createMockRes();
  handleHealth(createMockReq({ method: 'GET' }), getMock.res);
  assert.equal(getMock.getStatus(), 200);
  assert.equal(getMock.getJson().ok, true);

  const postMock = createMockRes();
  handleHealth(createMockReq({ method: 'POST' }), postMock.res);
  assert.equal(postMock.getStatus(), 405);
  assert.ok(typeof postMock.getJson().error === 'string');
});

test('readJsonBody supports both Vercel pre-parsed req.body and raw Node stream', async () => {
  const preParsed = await readJsonBody<{ topic: string }>(
    createMockReq({ method: 'POST', body: { topic: 'Kalimat Paragraf' } })
  );
  assert.equal(preParsed.topic, 'Kalimat Paragraf');

  const streamed = await readJsonBody<{ topic: string }>(
    createMockReq({ method: 'POST', raw: JSON.stringify({ topic: 'Hukum Newton' }) })
  );
  assert.equal(streamed.topic, 'Hukum Newton');
});

test('handleStudyGenerate validates empty input with 400 JSON and rejects GET with 405', async () => {
  const emptyMock = createMockRes();
  await handleStudyGenerate(
    createMockReq({ method: 'POST', body: { topic: '   ' } }),
    emptyMock.res
  );
  assert.equal(emptyMock.getStatus(), 400);
  assert.ok(String(emptyMock.getJson().error).includes('Tuliskan judul buku'));

  const getMock = createMockRes();
  await handleStudyGenerate(createMockReq({ method: 'GET' }), getMock.res);
  assert.equal(getMock.getStatus(), 405);
});

test('handleStudyLens rejects missing photo or non-image MIME type with 400 JSON', async () => {
  const missingMock = createMockRes();
  await handleStudyLens(createMockReq({ method: 'POST', body: {} }), missingMock.res);
  assert.equal(missingMock.getStatus(), 400);

  const badMimeMock = createMockRes();
  await handleStudyLens(
    createMockReq({
      method: 'POST',
      body: { imageBase64: 'abc', imageMimeType: 'application/pdf' },
    }),
    badMimeMock.res
  );
  assert.equal(badMimeMock.getStatus(), 400);
  assert.ok(String(badMimeMock.getJson().error).includes('gambar'));
});

test('formatApiError returns clear Indonesian message when GEMINI_API_KEY is missing or model is busy', () => {
  const formatted = formatApiError(
    new Error('Kunci API Gemini (GEMINI_API_KEY) belum terpasang di server.')
  );
  assert.equal(formatted.status, 500);
  assert.equal(formatted.code, 'MISSING_API_KEY');

  const busy = formatApiError(
    Object.assign(
      new Error('{"error":{"code":503,"message":"This model is currently experiencing high demand."}}'),
      { status: 503 }
    )
  );
  assert.equal(busy.status, 503);
  assert.equal(busy.code, 'MODEL_UNAVAILABLE');
  assert.ok(!busy.message.includes('{"error"'));
});

test('normalizeReferenceSources and normalizeFlashcards clean valid multi-source entries', () => {
  const refs = normalizeReferenceSources([
    { sourceType: 'Buku', title: 'Campbell', authorOrPublisher: 'Pearson', insight: 'Konsep dasar.' },
    { sourceType: 'Jurnal', title: 'Nature', authorOrPublisher: 'Nature Portfolio', insight: 'Temuan baru.' },
    { sourceType: 'Majalah', title: '', insight: 'Kosong judulnya.' },
  ]);
  assert.equal(refs.length, 2);
  assert.equal(refs[0].sourceType, 'Buku');
  assert.equal(refs[1].id, 'ref-2');

  const cards = normalizeFlashcards([
    { front: 'Pertanyaan 1', back: 'Jawaban 1', hint: 'Petunjuk 1' },
    { front: '', back: 'Tidak valid' },
  ]);
  assert.equal(cards.length, 1);
  assert.equal(cards[0].hint, 'Petunjuk 1');
});

test('normalizeQuizQuestions deduplicates, clamps correctIndex, enforces 4 options, and caps at 25', () => {
  const raw = Array.from({ length: 28 }, (_, i) => ({
    id: `raw-${i}`,
    type: 'mcq',
    question: `Pertanyaan ke-${i + 1}?`,
    options: ['Opsi A', 'Opsi B', 'Opsi C', 'Opsi D', 'Opsi E ekstra'],
    correctIndex: i === 0 ? 9 : i % 4,
    explanation: `Penjelasan soal ${i + 1}`,
  }));
  // Inject a duplicate question to verify deduplication
  raw.splice(2, 0, { ...raw[1] });

  const normalized = normalizeQuizQuestions(raw, 25);
  assert.equal(normalized.length, 25);
  assert.equal(normalized[0].correctIndex, 0);
  assert.equal(normalized[0].options?.length, 4);
  assert.equal(normalized[24].id, 'q-25');
});

test('handleStudyYouTube, handleStudyChat, handleRegenerateFlashcards, handleRegenerateQuiz reject invalid inputs cleanly', async () => {
  const ytBad = createMockRes();
  await handleStudyYouTube(
    createMockReq({ method: 'POST', body: { url: 'http://127.0.0.1:8080/internal' } }),
    ytBad.res
  );
  assert.equal(ytBad.getStatus(), 400);
  assert.ok(String(ytBad.getJson().error).includes('youtube.com'));

  const chatEmpty = createMockRes();
  await handleStudyChat(
    createMockReq({ method: 'POST', body: { message: '   ' } }),
    chatEmpty.res
  );
  assert.equal(chatEmpty.getStatus(), 400);

  const regenCardsEmpty = createMockRes();
  await handleRegenerateFlashcards(
    createMockReq({ method: 'POST', body: { topic: '' } }),
    regenCardsEmpty.res
  );
  assert.equal(regenCardsEmpty.getStatus(), 400);

  const regenQuizEmpty = createMockRes();
  await handleRegenerateQuiz(
    createMockReq({ method: 'POST', body: { topic: '' } }),
    regenQuizEmpty.res
  );
  assert.equal(regenQuizEmpty.getStatus(), 400);
});

test('buildSystemInstructionWithMood appends gentler pacing instructions for tired and slow moods', () => {
  const baseSemangat = buildSystemInstructionWithMood('semangat');
  const capek = buildSystemInstructionWithMood('agak_capek');
  const pelan = buildSystemInstructionWithMood('pelan_aja');
  const fallback = buildSystemInstructionWithMood('unknown');

  assert.ok(baseSemangat.includes('ATURAN BAHASA & PEDAGOGI'));
  assert.ok(capek.includes('Agak Capek') && capek.includes('ekstra lembut'));
  assert.ok(pelan.includes('Pelan-pelan') && pelan.includes('tanpa melompat'));
  assert.equal(fallback, baseSemangat);
});

test('handleStudyWorkedExample validates empty topic and handleStudyChat handles missing API key cleanly with question field', async () => {
  const workedEmpty = createMockRes();
  await handleStudyWorkedExample(
    createMockReq({ method: 'POST', body: { topic: '   ' } }),
    workedEmpty.res
  );
  assert.equal(workedEmpty.getStatus(), 400);

  const prevKey = process.env.GEMINI_API_KEY;
  delete process.env.GEMINI_API_KEY;
  try {
    const chatQuestionMock = createMockRes();
    await handleStudyChat(
      createMockReq({
        method: 'POST',
        body: { question: 'Jelaskan gaya gesek', lessonContext: 'Topik Aktif: Fisika' },
      }),
      chatQuestionMock.res
    );
    // Passes input validation cleanly and reaches getGeminiClient() check instead of 400
    assert.equal(chatQuestionMock.getStatus(), 500);
    assert.ok(String(chatQuestionMock.getJson().error).includes('GEMINI_API_KEY'));
  } finally {
    if (prevKey !== undefined) {
      process.env.GEMINI_API_KEY = prevKey;
    }
  }
});
