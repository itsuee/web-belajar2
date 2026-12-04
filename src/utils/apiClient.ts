export interface StudyApiTransportConfig {
  supabaseUrl?: string;
  supabasePublishableKey?: string;
}

function getEnvTransportConfig(): StudyApiTransportConfig {
  const metaEnv = (import.meta as { env?: Record<string, string | undefined> }).env;
  return {
    supabaseUrl: metaEnv?.VITE_SUPABASE_URL?.trim(),
    supabasePublishableKey: metaEnv?.VITE_SUPABASE_PUBLISHABLE_KEY?.trim(),
  };
}

export function resolveSupabaseEdgeEndpoint(
  localPath: string,
  config: StudyApiTransportConfig = getEnvTransportConfig()
): { url: string; headers: Record<string, string> } | null {
  const baseUrl = config.supabaseUrl?.replace(/\/+$/, '');
  const publishableKey = config.supabasePublishableKey?.trim();
  if (!baseUrl || !publishableKey) {
    return null;
  }

  let parsedBase: URL;
  try {
    parsedBase = new URL(baseUrl);
  } catch {
    return null;
  }
  if (parsedBase.protocol !== 'https:' && parsedBase.hostname !== 'localhost') {
    return null;
  }

  const route = localPath.replace(/^\/api\/study\/?/, '').replace(/^\/+/, '');
  if (!route) return null;

  return {
    url: `${parsedBase.origin}/functions/v1/study-api/${route}`,
    headers: {
      'Content-Type': 'application/json',
      apikey: publishableKey,
      Authorization: `Bearer ${publishableKey}`,
    },
  };
}

function isSupabaseStarterTemplate(parsed: unknown): boolean {
  if (!parsed || typeof parsed !== 'object') return false;
  const record = parsed as Record<string, unknown>;
  const hasStudyPayload =
    'title' in record ||
    'finalAnswer' in record ||
    'analogyText' in record ||
    'simplifiedExplanation' in record ||
    'supportiveFeedback' in record ||
    'clearerLogic' in record ||
    'reply' in record ||
    'flashcards' in record ||
    'quiz' in record ||
    'videoId' in record ||
    'error' in record;
  return (
    !hasStudyPayload &&
    typeof record.message === 'string' &&
    record.message.startsWith('Hello ')
  );
}

async function parseApiResponse<T>(res: Response): Promise<T> {
  const rawText = await res.text();
  let parsed: (T & { error?: string }) | null = null;

  if (rawText) {
    try {
      parsed = JSON.parse(rawText) as T & { error?: string };
    } catch {
      parsed = null;
    }
  }

  if (!res.ok) {
    if (parsed?.error) {
      throw new Error(parsed.error);
    }
    if (res.status === 502 || res.status === 503 || res.status === 504) {
      throw new Error(
        'Server AI sedang sibuk atau masih bersiap sebentar. Tunggu beberapa detik lalu klik "Coba Lagi" ya.'
      );
    }
    throw new Error(
      'Maaf, server belum merespons dalam format yang diharapkan. Coba ulangi sebentar lagi ya.'
    );
  }

  if (!parsed) {
    throw new Error(
      'Layanan AI belum aktif di pratinjau ini atau sedang mengalami gangguan sementara.'
    );
  }

  return parsed;
}

export interface PostStudyApiOptions {
  signal?: AbortSignal;
  timeoutMs?: number;
}

const DEFAULT_API_TIMEOUT_MS = 65_000;

function createAbortError(): Error {
  const err = new Error('Permintaan dibatalkan.');
  err.name = 'AbortError';
  return err;
}

function isAbortLikeError(err: unknown): boolean {
  return (
    err instanceof Error &&
    (err.name === 'AbortError' || err.message.includes('aborted'))
  );
}

async function fetchWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs: number,
  externalSignal?: AbortSignal
): Promise<Response> {
  if (externalSignal?.aborted) {
    throw createAbortError();
  }

  const controller = new AbortController();
  let timedOut = false;

  const onExternalAbort = () => {
    controller.abort();
  };
  externalSignal?.addEventListener('abort', onExternalAbort, { once: true });

  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, Math.max(1, timeoutMs));

  try {
    return await fetch(url, {
      ...init,
      signal: controller.signal,
    });
  } catch (err) {
    if (externalSignal?.aborted) {
      throw createAbortError();
    }
    if (timedOut || isAbortLikeError(err)) {
      throw new Error(
        'Koneksi ke server AI terlalu lama. Coba klik "Coba Lagi" sebentar lagi ya.'
      );
    }
    throw err;
  } finally {
    clearTimeout(timer);
    externalSignal?.removeEventListener('abort', onExternalAbort);
  }
}

export async function postStudyApi<T>(
  url: string,
  payload: unknown,
  configOverride?: StudyApiTransportConfig,
  options?: PostStudyApiOptions
): Promise<T> {
  const timeoutMs = options?.timeoutMs ?? DEFAULT_API_TIMEOUT_MS;
  const externalSignal = options?.signal;
  const supabaseTarget = resolveSupabaseEdgeEndpoint(url, configOverride);

  if (supabaseTarget) {
    try {
      const supabaseRes = await fetchWithTimeout(
        supabaseTarget.url,
        {
          method: 'POST',
          headers: supabaseTarget.headers,
          body: JSON.stringify(payload),
        },
        timeoutMs,
        externalSignal
      );

      const rawText = await supabaseRes.text();
      let parsed: (T & { error?: string }) | null = null;
      if (rawText) {
        try {
          parsed = JSON.parse(rawText) as T & { error?: string };
        } catch {
          parsed = null;
        }
      }

      const shouldFallbackToSameOrigin =
        supabaseRes.status === 404 ||
        supabaseRes.status === 401 ||
        supabaseRes.status === 403 ||
        isSupabaseStarterTemplate(parsed) ||
        (!supabaseRes.ok && !parsed?.error);

      if (!shouldFallbackToSameOrigin) {
        if (!supabaseRes.ok) {
          if (parsed?.error) {
            throw new Error(parsed.error);
          }
          if (
            supabaseRes.status === 502 ||
            supabaseRes.status === 503 ||
            supabaseRes.status === 504
          ) {
            throw new Error(
              'Server AI sedang sibuk atau masih bersiap sebentar. Tunggu beberapa detik lalu klik "Coba Lagi" ya.'
            );
          }
          throw new Error(
            'Maaf, server belum merespons dalam format yang diharapkan. Coba ulangi sebentar lagi ya.'
          );
        }
        if (parsed) {
          return parsed;
        }
      }
    } catch (err) {
      if (externalSignal?.aborted || (err instanceof Error && err.name === 'AbortError')) {
        throw createAbortError();
      }
      // Only rethrow intentional server-side study error messages;
      // network/CORS/timeout/gateway errors fall back to same-origin /api/study/*.
      if (
        err instanceof Error &&
        !err.message.includes('fetch') &&
        !err.message.includes('Fetch') &&
        !err.message.includes('NetworkError') &&
        !err.message.includes('Load failed') &&
        !err.message.includes('terlalu lama') &&
        !(err instanceof TypeError)
      ) {
        throw err;
      }
    }
  }

  try {
    const res = await fetchWithTimeout(
      url,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      },
      timeoutMs,
      externalSignal
    );

    return await parseApiResponse<T>(res);
  } catch (err) {
    if (externalSignal?.aborted || (err instanceof Error && err.name === 'AbortError')) {
      throw createAbortError();
    }
    if (
      err instanceof TypeError ||
      (err instanceof Error &&
        (err.message.includes('Failed to fetch') ||
          err.message.includes('NetworkError') ||
          err.message.includes('Load failed')))
    ) {
      throw new Error(
        'Gagal terhubung ke server AI. Periksa koneksi internetmu lalu klik "Coba Lagi" ya.'
      );
    }
    throw err;
  }
}
