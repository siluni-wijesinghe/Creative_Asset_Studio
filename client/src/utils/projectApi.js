import { API_URL } from "./config";

async function responseData(response, fallbackMessage) {
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || data.message || fallbackMessage);
  }
  return data;
}

async function request(path, options, fallbackMessage) {
  let response;
  try {
    response = await fetch(`${API_URL}${path}`, options);
  } catch {
    throw new Error("Could not reach the server.");
  }
  return responseData(response, fallbackMessage);
}

export async function fetchProject(id) {
  let response;
  try {
    response = await fetch(`${API_URL}/api/projects/${encodeURIComponent(id)}`);
  } catch {
    throw new Error("Could not reach the server.");
  }

  if (response.status === 404) return null;
  if (!response.ok) throw new Error("Could not load project.");

  try {
    return await response.json();
  } catch {
    throw new Error("Could not load project.");
  }
}

export async function fetchSourceImageFile(id, originalName) {
  let response;
  try {
    response = await fetch(
      `${API_URL}/api/projects/${encodeURIComponent(id)}/source-image`
    );
  } catch {
    throw new Error("Could not reach the server.");
  }

  if (!response.ok) throw new Error("Could not load project photo.");

  let blob;
  try {
    blob = await response.blob();
  } catch {
    throw new Error("Could not load project photo.");
  }

  const name = originalName || (blob.type === "image/png" ? "photo.png" : "photo.jpg");
  return new File([blob], name, { type: blob.type });
}

async function safeRequest(path, options, failureMessage) {
  let response;
  try {
    response = await fetch(`${API_URL}${path}`, options);
  } catch {
    throw new Error("Could not reach the server.");
  }
  if (!response.ok) {
    throw new Error(failureMessage);
  }
  if (response.status === 204) {
    return null;
  }
  try {
    return await response.json();
  } catch {
    throw new Error(failureMessage);
  }
}

export function listProjects() {
  return safeRequest("/api/projects", undefined, "Could not load projects.");
}

export function renameProject(id, name) {
  return safeRequest(
    `/api/projects/${encodeURIComponent(id)}`,
    {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name }),
    },
    "Could not rename project."
  );
}

export function deleteProject(id) {
  return safeRequest(
    `/api/projects/${encodeURIComponent(id)}`,
    { method: "DELETE" },
    "Could not delete project."
  );
}

export function createProject(name) {
  return request(
    "/api/projects",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name }),
    },
    "Could not create project."
  );
}

export function uploadSourceImage(projectId, file) {
  const formData = new FormData();
  formData.append("image", file);
  return request(
    `/api/projects/${encodeURIComponent(projectId)}/source-image`,
    { method: "POST", body: formData },
    "Could not upload source image."
  );
}

export function saveAiState(projectId, ai) {
  return request(
    `/api/projects/${encodeURIComponent(projectId)}/state`,
    {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(ai),
    },
    "Could not save project."
  );
}
