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

      // If Edge Function is not yet deployed on Supabase (404 NOT_FOUND),
      // transparently fall back to the same-origin /api/study/* backend.
      if (supabaseRes.status !== 404) {
        return await parseApiResponse<T>(supabaseRes);
      }
    } catch (err) {
      if (err instanceof Error && !err.message.includes('Failed to fetch')) {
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
