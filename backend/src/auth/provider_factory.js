import { createDevAuthProvider } from "./dev_provider.js";
import { createFirebaseAuthProvider } from "./firebase_provider.js";

export function createAuthProvider(config) {
  if (config.authMode === "firebase") {
    return createFirebaseAuthProvider(config.firebase);
  }
  return createDevAuthProvider({ password: config.devAuthPassword });
}
