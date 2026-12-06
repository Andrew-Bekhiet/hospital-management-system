import { currentUser, logout, requireRole } from "./auth.js";

requireRole("administrator", "receptionist", "doctor", "lab_technician");

document.querySelector("#user-name").textContent = currentUser()?.name ?? "";
document.querySelector("#logout").addEventListener("click", logout);
