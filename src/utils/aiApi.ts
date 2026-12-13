export const VERCEL_PROXY_ESTIMATE_URL = "https://macro-tracker-proxy.vercel.app/api/estimate";

export interface EstimateMealPayload {
  imageBase64?: string;
  mimeType?: string;
  grams?: number;
  notes?: string;
}

export interface EstimateMealResult {
  name?: string;
  kcal?: number;
  protein?: number;
  fat?: number;
  carbs?: number;
  notes?: string;
}

export interface EstimateLabelPayload {
  imageBase64: string;
  mimeType: string;
  notes?: string;
}

export interface EstimateLabelResult {
  name?: string;
  kcalPer100g?: number;
  proteinPer100g?: number;
  fatPer100g?: number;
  carbsPer100g?: number;
  notes?: string;
}

function getApiBase(): string {
  return (import.meta.env.VITE_API_BASE_URL || "").replace(/\/+$/, "");
}

function isStaticHosting(): boolean {
  if (typeof window === "undefined") return false;
  const host = window.location.hostname.toLowerCase();
  return host.endsWith(".github.io");
}

async function postJson<T>(url: string, payload: unknown): Promise<{ ok: boolean; status: number; data: T & { error?: string } }> {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = (await res.json().catch(() => ({}))) as T & { error?: string };
  return { ok: res.ok, status: res.status, data };
}

function formatProxyError(status: number, serverError?: string): Error {
  if (status === 429) {
    return new Error(serverError || "Rate limit reached — wait a moment and try again.");
  }
  return new Error(serverError || `Estimation failed (${status})`);
}

export async function estimateMealMacros(payload: EstimateMealPayload): Promise<EstimateMealResult> {
  const apiBase = getApiBase();

  if (apiBase) {
    const res = await postJson<EstimateMealResult>(`${apiBase}/api/estimate`, payload);
    if (!res.ok) throw formatProxyError(res.status, res.data.error);
    return res.data;
  }

  // On static hosts like GitHub Pages, call the Vercel proxy endpoint directly
  if (isStaticHosting()) {
    const res = await postJson<EstimateMealResult>(VERCEL_PROXY_ESTIMATE_URL, payload);
    if (!res.ok) throw formatProxyError(res.status, res.data.error);
    return res.data;
  }

  // Otherwise try same-origin backend first, and fall back to the Vercel proxy if unavailable
  const localRes = await postJson<EstimateMealResult>("/api/estimate", payload);
  if (localRes.ok) return localRes.data;

  if (localRes.status === 404 || localRes.status === 405 || localRes.status === 503) {
    const proxyRes = await postJson<EstimateMealResult>(VERCEL_PROXY_ESTIMATE_URL, payload);
    if (!proxyRes.ok) throw formatProxyError(proxyRes.status, proxyRes.data.error);
    return proxyRes.data;
  }

  throw formatProxyError(localRes.status, localRes.data.error);
}

export async function estimateNutritionLabel(payload: EstimateLabelPayload): Promise<EstimateLabelResult> {
  const apiBase = getApiBase();

  const callEstimateAsLabel = async (estimateUrl: string): Promise<EstimateLabelResult> => {
    const labelPromptNotes = [
      payload.notes ? `Ingredient: ${payload.notes}.` : "",
      "NUTRITION PANEL SCAN: Read the per 100g (or 100ml) column and return exact per-100g values for kcal, protein, fat, and carbs. If only per-serving is shown, scale to 100g. If energy is only in kJ, convert kJ / 4.184 to kcal.",
    ]
      .filter(Boolean)
      .join(" ");

    const res = await postJson<EstimateMealResult>(estimateUrl, {
      imageBase64: payload.imageBase64,
      mimeType: payload.mimeType,
      grams: 100,
      notes: labelPromptNotes,
    });

    if (!res.ok) throw formatProxyError(res.status, res.data.error);

    return {
      name: res.data.name,
      kcalPer100g: res.data.kcal,
      proteinPer100g: res.data.protein,
      fatPer100g: res.data.fat,
      carbsPer100g: res.data.carbs,
      notes: res.data.notes,
    };
  };

  if (apiBase) {
    const res = await postJson<EstimateLabelResult>(`${apiBase}/api/estimate-label`, payload);
    if (res.ok) return res.data;
    if (res.status === 404 || res.status === 405) {
      return callEstimateAsLabel(`${apiBase}/api/estimate`);
    }
    throw formatProxyError(res.status, res.data.error);
  }

  if (isStaticHosting()) {
    return callEstimateAsLabel(VERCEL_PROXY_ESTIMATE_URL);
  }

  const localRes = await postJson<EstimateLabelResult>("/api/estimate-label", payload);
  if (localRes.ok) return localRes.data;

  if (localRes.status === 404 || localRes.status === 405 || localRes.status === 503) {
    return callEstimateAsLabel(VERCEL_PROXY_ESTIMATE_URL);
  }

  throw formatProxyError(localRes.status, localRes.data.error);
}
