import test from 'node:test';
import assert from 'node:assert/strict';
import { postStudyApi, resolveSupabaseEdgeEndpoint } from './apiClient';

test('postStudyApi handles HTML error pages gracefully without JSON syntax crash', async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = (async () =>
    new Response('<!doctype html><html><body>Warmup</body></html>', {
      status: 503,
      headers: { 'Content-Type': 'text/html' },
    })) as typeof fetch;

  try {
    await assert.rejects(
      () => postStudyApi('/api/study/generate', { topic: 'Nilai Pancasila' }, {}),
      (err: Error) => {
        assert.ok(!err.message.includes('Unexpected token'));
        assert.ok(err.message.includes('Server AI sedang sibuk'));
        return true;
      }
    );
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('postStudyApi extracts Indonesian server error JSON message cleanly', async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = (async () =>
    new Response(
      JSON.stringify({
        error: 'Server AI lagi ramai sebentar karena banyak yang akses.',
      }),
      {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      }
    )) as typeof fetch;

  try {
    await assert.rejects(
      () => postStudyApi('/api/study/generate', { topic: 'Nilai Pancasila' }, {}),
      (err: Error) => {
        assert.equal(
          err.message,
          'Server AI lagi ramai sebentar karena banyak yang akses.'
        );
        return true;
      }
    );
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('resolveSupabaseEdgeEndpoint maps /api/study routes to Supabase Edge Function', () => {
  const endpoint = resolveSupabaseEdgeEndpoint('/api/study/generate', {
    supabaseUrl: 'https://demo-project.supabase.co/',
    supabasePublishableKey: 'sb_publishable_demo_key',
  });

  assert.ok(endpoint);
  assert.equal(endpoint.url, 'https://demo-project.supabase.co/functions/v1/study-api/generate');
  assert.equal(endpoint.headers.apikey, 'sb_publishable_demo_key');
  assert.equal(endpoint.headers.Authorization, 'Bearer sb_publishable_demo_key');
});

test('postStudyApi falls back to /api/study/* when Supabase Edge Function returns 404', async () => {
  const originalFetch = globalThis.fetch;
  const calledUrls: string[] = [];

  globalThis.fetch = (async (input: RequestInfo | URL) => {
    const url = String(input);
    calledUrls.push(url);
    if (url.includes('supabase.co')) {
      return new Response(JSON.stringify({ code: 'NOT_FOUND', message: 'Function not found' }), {
        status: 404,
        headers: { 'Content-Type': 'application/json' },
      });
    }
    return new Response(JSON.stringify({ title: 'Kalimat Paragraf', sections: [] }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  }) as typeof fetch;

  try {
    const result = await postStudyApi<{ title: string }>(
      '/api/study/generate',
      { topic: 'Kalimat Paragraf' },
      {
        supabaseUrl: 'https://demo-project.supabase.co',
        supabasePublishableKey: 'sb_publishable_demo_key',
      }
    );
    assert.equal(result.title, 'Kalimat Paragraf');
    assert.deepEqual(calledUrls, [
      'https://demo-project.supabase.co/functions/v1/study-api/generate',
      '/api/study/generate',
    ]);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('postStudyApi falls back to /api/study/* when Supabase returns default Hello starter template', async () => {
  const originalFetch = globalThis.fetch;
  const calledUrls: string[] = [];

  globalThis.fetch = (async (input: RequestInfo | URL) => {
    const url = String(input);
    calledUrls.push(url);
    if (url.includes('supabase.co')) {
      return new Response(JSON.stringify({ message: 'Hello undefined!' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }
    return new Response(JSON.stringify({ title: 'Biologi Campbell Bab Sel', sections: [] }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  }) as typeof fetch;

  try {
    const result = await postStudyApi<{ title: string }>(
      '/api/study/generate',
      { topic: 'Biologi Campbell Bab Sel' },
      {
        supabaseUrl: 'https://demo-project.supabase.co',
        supabasePublishableKey: 'sb_publishable_demo_key',
      }
    );
    assert.equal(result.title, 'Biologi Campbell Bab Sel');
    assert.deepEqual(calledUrls, [
      'https://demo-project.supabase.co/functions/v1/study-api/generate',
      '/api/study/generate',
    ]);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('postStudyApi falls back to /api/study/* when Supabase returns 401 Invalid JWT or key mismatch', async () => {
  const originalFetch = globalThis.fetch;
  const calledUrls: string[] = [];

  globalThis.fetch = (async (input: RequestInfo | URL) => {
    const url = String(input);
    calledUrls.push(url);
    if (url.includes('supabase.co')) {
      return new Response(JSON.stringify({ code: 401, message: 'Invalid JWT' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' },
      });
    }
    return new Response(JSON.stringify({ title: 'Pengantar Akuntansi', sections: [] }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  }) as typeof fetch;

  try {
    const result = await postStudyApi<{ title: string }>(
      '/api/study/generate',
      { topic: 'Pengantar Akuntansi' },
      {
        supabaseUrl: 'https://demo-project.supabase.co',
        supabasePublishableKey: 'sb_publishable_demo_key',
      }
    );
    assert.equal(result.title, 'Pengantar Akuntansi');
    assert.deepEqual(calledUrls, [
      'https://demo-project.supabase.co/functions/v1/study-api/generate',
      '/api/study/generate',
    ]);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('postStudyApi aborts cleanly with friendly Indonesian timeout message when request hangs', async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = ((_input: RequestInfo | URL, init?: RequestInit) =>
    new Promise((_resolve, reject) => {
      init?.signal?.addEventListener('abort', () => {
        const err = new Error('The operation was aborted.');
        err.name = 'AbortError';
        reject(err);
      });
    })) as typeof fetch;

  try {
    await assert.rejects(
      () => postStudyApi('/api/study/generate', { topic: 'Biologi' }, {}, { timeoutMs: 25 }),
      (err: Error) => {
        assert.ok(err.message.includes('terlalu lama'));
        return true;
      }
    );
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('postStudyApi stops immediately without falling back when external AbortSignal is aborted', async () => {
  const originalFetch = globalThis.fetch;
  const calledUrls: string[] = [];
  const controller = new AbortController();

  globalThis.fetch = ((input: RequestInfo | URL, init?: RequestInit) => {
    calledUrls.push(String(input));
    return new Promise((_resolve, reject) => {
      init?.signal?.addEventListener('abort', () => {
        const err = new Error('The operation was aborted.');
        err.name = 'AbortError';
        reject(err);
      });
      setTimeout(() => controller.abort(), 10);
    });
  }) as typeof fetch;

  try {
    await assert.rejects(
      () =>
        postStudyApi(
          '/api/study/generate',
          { topic: 'Fisika' },
          {
            supabaseUrl: 'https://demo-project.supabase.co',
            supabasePublishableKey: 'sb_publishable_demo_key',
          },
          { signal: controller.signal, timeoutMs: 5000 }
        ),
      (err: Error) => err.name === 'AbortError'
    );
    assert.deepEqual(calledUrls, [
      'https://demo-project.supabase.co/functions/v1/study-api/generate',
    ]);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('postStudyApi turns raw TypeError network failure into calm Indonesian message', async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = (async () => {
    throw new TypeError('Failed to fetch');
  }) as typeof fetch;

  try {
    await assert.rejects(
      () => postStudyApi('/api/study/generate', { topic: 'Hukum' }, {}),
      (err: Error) => {
        assert.ok(err.message.includes('Gagal terhubung ke server AI'));
        return true;
      }
    );
  } finally {
    globalThis.fetch = originalFetch;
  }
});
