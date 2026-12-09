import { createApp } from "../../src/app.js";
import { createSeededFakeDb } from "./fake_db.js";

export async function startTestServer() {
  const db = createSeededFakeDb();
  const files = new Map();
  const storage = {
    async upload({ key, buffer }) {
      files.set(key, Buffer.from(buffer));
    },
    async download(key) {
      const buffer = files.get(key);
      if (!buffer) throw new Error(`Missing fake storage object: ${key}`);
      return Buffer.from(buffer);
    },
    async delete(key) {
      files.delete(key);
    },
  };
  const app = createApp({ db, storage });
  const server = await new Promise((resolve) => {
    const instance = app.listen(0, "127.0.0.1", () => resolve(instance));
  });
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}/api/v1`;
  const rootUrl = `http://127.0.0.1:${port}`;

  async function request(path, { method = "GET", token, body } = {}) {
    const headers = {};
    const isFormData = body instanceof FormData;
    if (token) headers.Authorization = `Bearer ${token}`;
    if (body !== undefined && !isFormData) {
      headers["Content-Type"] = "application/json";
    }

    const response = await fetch(`${baseUrl}${path}`, {
      method,
      headers,
      body:
        body === undefined
          ? undefined
          : isFormData
            ? body
            : JSON.stringify(body),
    });
    const text = await response.text();
    const json = text ? JSON.parse(text) : null;
    return { status: response.status, body: json };
  }

  return {
    db,
    storage,
    baseUrl,
    rootUrl,
    request,
    close: () => new Promise((resolve) => server.close(resolve)),
  };
}
