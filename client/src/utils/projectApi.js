import { API_URL } from "./aiApi";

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
