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

export async function postStudyApi<T>(
  url: string,
  payload: unknown,
  configOverride?: StudyApiTransportConfig
): Promise<T> {
  const supabaseTarget = resolveSupabaseEdgeEndpoint(url, configOverride);

  if (supabaseTarget) {
    try {
      const supabaseRes = await fetch(supabaseTarget.url, {
        method: 'POST',
        headers: supabaseTarget.headers,
        body: JSON.stringify(payload),
      });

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
      // Only rethrow intentional server-side study error messages;
      // network/CORS/gateway errors fall back to same-origin /api/study/*.
      if (
        err instanceof Error &&
        !err.message.includes('fetch') &&
        !err.message.includes('Fetch') &&
        !err.message.includes('NetworkError') &&
        !err.message.includes('Load failed') &&
        !(err instanceof TypeError)
      ) {
        throw err;
      }
    }
  }

  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  return parseApiResponse<T>(res);
}
