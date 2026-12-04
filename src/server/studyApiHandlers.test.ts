import test from 'node:test';
import assert from 'node:assert/strict';
import { Readable } from 'node:stream';
import type { ApiRequest, ApiResponse } from './studyApiHandlers';
import {
  formatApiError,
  handleHealth,
  handleStudyGenerate,
  handleStudyLens,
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

test('formatApiError returns clear Indonesian message when GEMINI_API_KEY is missing', () => {
  const formatted = formatApiError(
    new Error('Kunci API Gemini (GEMINI_API_KEY) belum terpasang di server.')
  );
  assert.equal(formatted.status, 500);
  assert.equal(formatted.code, 'MISSING_API_KEY');
});
