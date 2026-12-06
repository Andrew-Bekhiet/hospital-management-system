import { config } from "./config.js";

const TOKEN_KEY = "hms.accessToken";

export class ApiError extends Error {
  constructor(message, status, details) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (token) => localStorage.setItem(TOKEN_KEY, token),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

async function mockRequest(method, path) {
  const file = `${method.toLowerCase()}${path.replaceAll("/", "_")}.json`;
  const response = await fetch(new URL(`../mock/${file}`, import.meta.url));
  if (!response.ok) {
    throw new ApiError(
      `No mock for ${method} ${path} (expected mock/${file})`,
      404,
    );
  }
  return response.json();
}

async function request(method, path, body) {
  if (config.useMocks) return mockRequest(method, path);

  const headers = { "Content-Type": "application/json" };
  const token = tokenStore.get();
  if (token) headers.Authorization = `Bearer ${token}`;

  const response = await fetch(`${config.apiBaseUrl}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const payload = response.status === 204 ? null : await response.json();

  if (!response.ok) {
    throw new ApiError(
      payload?.message ?? response.statusText,
      response.status,
      payload,
    );
  }
  return payload;
}

export const api = {
  get: (path) => request("GET", path),
  post: (path, body) => request("POST", path, body),
  patch: (path, body) => request("PATCH", path, body),
  delete: (path) => request("DELETE", path),
};
