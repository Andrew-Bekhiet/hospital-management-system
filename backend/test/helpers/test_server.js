import { createApp } from "../../src/app.js";
import { createSeededFakeDb } from "./fake_db.js";

export async function startTestServer({ authProvider, lilyService } = {}) {
  const db = createSeededFakeDb();
  const app = createApp({ db, authProvider, lilyService });
  const server = await new Promise((resolve) => {
    const instance = app.listen(0, "127.0.0.1", () => resolve(instance));
  });
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}/api/v1`;
  const rootUrl = `http://127.0.0.1:${port}`;

  async function request(path, { method = "GET", token, body } = {}) {
    const headers = {};
    if (token) headers.Authorization = `Bearer ${token}`;
    if (body !== undefined) headers["Content-Type"] = "application/json";

    const response = await fetch(`${baseUrl}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const text = await response.text();
    const json = text ? JSON.parse(text) : null;
    return { status: response.status, body: json };
  }

  return {
    db,
    baseUrl,
    rootUrl,
    request,
    close: () => new Promise((resolve) => server.close(resolve)),
  };
}
