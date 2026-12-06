import { homePageFor, login } from "./auth.js";

const form = document.querySelector("#login-form");
const error = document.querySelector("#login-error");

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  error.hidden = true;
  const data = new FormData(form);
  try {
    await login(data.get("email"), data.get("password"));
    window.location.href = homePageFor();
  } catch (e) {
    error.textContent = e.message;
    error.hidden = false;
  }
});
