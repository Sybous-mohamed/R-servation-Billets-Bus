
const API_URL = "http://localhost:8000";

// Eviter les requêtes GET identiques simultanées.
const pendingGetRequests = new Map();

export async function api(path, method = "GET", body = null) {
  const normalizedMethod = method.toUpperCase();

  if (normalizedMethod === "GET" && body === null) {
    if (pendingGetRequests.has(path)) {
      return pendingGetRequests.get(path);
    }

    const request = sendRequest(path, normalizedMethod, body);

    pendingGetRequests.set(path, request);

    try {
      return await request;
    } finally {
      pendingGetRequests.delete(path);
    }
  }

  return sendRequest(path, normalizedMethod, body);
}

async function sendRequest(path, method = "GET", body = null) {
  const headers = {
    Accept: "application/json",
  };

  const isFormData =
    typeof FormData !== "undefined" &&
    body instanceof FormData;

  // Initialiser la protection CSRF pour les requêtes
  // qui modifient les données.
  if (!["GET", "HEAD", "OPTIONS"].includes(method)) {
    let csrfResponse;

    try {
      csrfResponse = await fetch(
        `${API_URL}/sanctum/csrf-cookie`,
        {
          credentials: "include",
        }
      );
    } catch {
      throw new Error(
        "Connexion au serveur impossible."
      );
    }

    if (!csrfResponse.ok) {
      throw new Error(
        "Impossible d'initialiser la session."
      );
    }

    const cookie = document.cookie
      .split("; ")
      .find((item) =>
        item.startsWith("XSRF-TOKEN=")
      );

    if (!cookie) {
      throw new Error("Token CSRF introuvable.");
    }

    headers["X-XSRF-TOKEN"] =
      decodeURIComponent(
        cookie.substring("XSRF-TOKEN=".length)
      );
  }

  // Pour FormData, le navigateur définit lui-même
  // le Content-Type avec le bon boundary.
  if (body !== null && !isFormData) {
    headers["Content-Type"] = "application/json";
  }

  let response;

  try {
    response = await fetch(`${API_URL}${path}`, {
      method,
      credentials: "include",
      headers,
      body:
        body === null
          ? undefined
          : isFormData
            ? body
            : JSON.stringify(body),
    });
  } catch {
    throw new Error(
      "Connexion au serveur impossible."
    );
  }

  const result = await response
    .json()
    .catch(() => ({}));

  if (!response.ok) {
    const firstValidationError = result.errors
      ? Object.values(result.errors).flat()[0]
      : null;

    const error = new Error(
      firstValidationError ||
      result.message ||
      `Erreur HTTP ${response.status}`
    );

    error.status = response.status;

    throw error;
  }

  return result;
}

// Compatible avec les réponses Laravel existantes.
export function getUserFromResponse(result) {
  return (
    result.user ??
    result.data?.user ??
    result.data ??
    result
  );
}
