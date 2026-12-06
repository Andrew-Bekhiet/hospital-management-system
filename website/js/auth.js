import { api, tokenStore } from "./api.js";

const USER_KEY = "hms.user";

export async function login(email, password) {
  const { access_token: token, user } = await api.post("/auth/login", {
    email,
    password,
  });
  tokenStore.set(token);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
  return user;
}

export function logout() {
  tokenStore.clear();
  localStorage.removeItem(USER_KEY);
  window.location.href = "login.html";
}

export function currentUser() {
  const raw = localStorage.getItem(USER_KEY);
  return raw ? JSON.parse(raw) : null;
}

// Point each role at its own page as those pages are built.
export function homePageFor() {
  return "dashboard.html";
}

export function requireRole(...roles) {
  const user = currentUser();
  if (!user || !roles.includes(user.role)) {
    window.location.href = "login.html";
  }
  return user;
}
