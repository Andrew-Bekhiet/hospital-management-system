import {
  applicationDefault,
  cert,
  getApps,
  initializeApp,
} from "firebase-admin/app";
import { getStorage } from "firebase-admin/storage";

export function createFirebaseStorage({
  bucketName,
  projectId,
  clientEmail,
  privateKey,
}) {
  if (!bucketName) {
    throw new Error(
      "FIREBASE_STORAGE_BUCKET environment variable is required.",
    );
  }

  const credentials = [projectId, clientEmail, privateKey];
  const hasCredentials = credentials.some(Boolean);
  if (hasCredentials && !credentials.every(Boolean)) {
    throw new Error(
      "FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, and FIREBASE_PRIVATE_KEY must be configured together.",
    );
  }

  const app =
    getApps().find((item) => item.name === "hms-storage") ??
    initializeApp(
      {
        credential: hasCredentials
          ? cert({
              projectId,
              clientEmail,
              privateKey: privateKey.replace(/\\n/g, "\n"),
            })
          : applicationDefault(),
        projectId: projectId || undefined,
        storageBucket: bucketName,
      },
      "hms-storage",
    );
  const bucket = getStorage(app).bucket(bucketName);

  return {
    async upload({ key, buffer }) {
      await bucket.file(key).save(buffer, {
        resumable: false,
        metadata: {
          cacheControl: "private, no-store",
          contentType: "application/pdf",
        },
        preconditionOpts: { ifGenerationMatch: 0 },
      });
    },

    async download(key) {
      const [buffer] = await bucket.file(key).download();
      return buffer;
    },

    async delete(key) {
      await bucket.file(key).delete({ ignoreNotFound: true });
    },
  };
}
