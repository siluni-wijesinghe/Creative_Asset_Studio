export const API_URL = "http://localhost:5000";
const AI_REQUEST_TIMEOUT_MS = 60_000;
const CLIENT_TIMEOUT_MESSAGE = "The AI took too long to respond. Please try again.";
const GEMINI_BUSY_MESSAGE = "Gemini is busy right now. Wait a minute and try again.";

async function fetchJson(url, options, timeoutMs) {
  const controller = timeoutMs === undefined ? null : new AbortController();
  const timeoutId = controller
    ? setTimeout(() => controller.abort(), timeoutMs)
    : null;

  try {
    const response = await fetch(url, {
      ...options,
      ...(controller ? { signal: controller.signal } : {}),
    });
    let data;
    try {
      data = await response.json();
    } catch (error) {
      if (controller?.signal.aborted) {
        throw error;
      }
      data = {};
    }
    return { response, data };
  } catch {
    if (controller?.signal.aborted) {
      throw new Error(CLIENT_TIMEOUT_MESSAGE);
    }
    throw new Error("Could not reach the server. Is it running?");
  } finally {
    if (timeoutId !== null) {
      clearTimeout(timeoutId);
    }
  }
}

function throwAiResponseError(response, data, fallbackMessage) {
  if (response.status === 429 || data?.code === "quota_exceeded") {
    const retryAfterSeconds = data?.retryAfterSeconds;
    let retryEstimate = "";
    if (
      typeof retryAfterSeconds === "number" &&
      Number.isFinite(retryAfterSeconds) &&
      retryAfterSeconds >= 0
    ) {
      if (retryAfterSeconds >= 3600) {
        const hours = Math.round(retryAfterSeconds / 3600);
        retryEstimate = ` (about ${hours} ${hours === 1 ? "hour" : "hours"})`;
      } else {
        const minutes = retryAfterSeconds === 0
          ? 0
          : Math.max(1, Math.round(retryAfterSeconds / 60));
        retryEstimate = ` (about ${minutes} ${minutes === 1 ? "minute" : "minutes"})`;
      }
    }
    throw new Error(
      `The AI daily limit has been reached. Try again later.${retryEstimate}`,
    );
  }

  const message = typeof data?.error === "string" && data.error
    ? data.error
    : fallbackMessage;
  if (
    response.status === 503 ||
    /gemini.{0,40}busy|busy.{0,40}gemini/i.test(message)
  ) {
    throw new Error(GEMINI_BUSY_MESSAGE);
  }
  if (message === CLIENT_TIMEOUT_MESSAGE) {
    throw new Error("The AI request failed. Please try again.");
  }
  throw new Error(message);
}

// Sends JSON to the server. Returns the answer, or throws an Error
// with a message that is safe to show.
async function postJson(path, body, timeoutMs) {
  const { response, data } = await fetchJson(
    `${API_URL}${path}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    },
    timeoutMs,
  );
  if (!response.ok) {
    throwAiResponseError(response, data, "The AI request failed. Please try again.");
  }
  return data;
}

// Sends the photo and the optional product info. Returns the analysis.
export async function analyzeProduct(imageFile, productInfo) {
  const formData = new FormData();
  formData.append("image", imageFile);
  formData.append("productInfo", JSON.stringify(productInfo));

  const { response, data } = await fetchJson(
    `${API_URL}/api/ai/analyze`,
    { method: "POST", body: formData },
    AI_REQUEST_TIMEOUT_MS,
  );
  if (!response.ok) {
    throwAiResponseError(response, data, "The AI analysis failed. Please try again.");
  }
  return data.analysis;
}

// field: "all", "short", "ecommerce" or "oneLine".
// Returns { short: { text, warnings }, ... } for the fields that were written.
export async function generateDescription({ analysis, productInfo, tone, field, previous }) {
  const data = await postJson(
    "/api/ai/description",
    { analysis, productInfo, tone, field, previous },
    AI_REQUEST_TIMEOUT_MS,
  );
  return data.items;
}

// Returns { text, warnings }
export async function generateAltText({ analysis, previous }) {
  const data = await postJson("/api/ai/alt-text", { analysis, previous }, AI_REQUEST_TIMEOUT_MS);
  return data.item;
}
// platform: "instagram", "facebook" or "linkedin".
// Returns { text, warnings, maxChars }.
export async function generateCaption({ analysis, productInfo, platform, tone, includeHashtags, previous }) {
  const data = await postJson(
    "/api/ai/caption",
    {
      analysis,
      productInfo,
      platform,
      tone,
      includeHashtags,
      previous,
    },
    AI_REQUEST_TIMEOUT_MS,
  );
  return data.item;
}
// field: "all", "seoTitle", "metaDescription", "keywords" or "filenameSuggestion".
// Returns { seoTitle: { text, warnings, maxChars }, ... } for the fields written.
export async function generateSeo({ analysis, productInfo, field, previous }) {
  const data = await postJson(
    "/api/ai/seo",
    { analysis, productInfo, field, previous },
    AI_REQUEST_TIMEOUT_MS,
  );
  return data.items;
}
// Not AI: asks the server for the final file names (one per platform).
// platforms is optional: a list of platform ids. Returns [{ id, platform, filename }].
export async function previewNames({ brand, product, assetType, version, platforms }) {
  const data = await postJson("/api/naming/preview", { brand, product, assetType, version, platforms });
  return data.names;
}