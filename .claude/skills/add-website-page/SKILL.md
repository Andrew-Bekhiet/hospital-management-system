---
name: add-website-page
description: Add a page to the staff website in website/. Use when building any new website screen or backend call from the website.
---

# Add a website page

Read `documentation/standards/website.md` first; this skill is the order of work.

1. **API function.** In `js/<feature>-api.js`, import `api` and export one named function per backend call, e.g. `export const listAppointments = (status) => api.get(\`/appointments/?status=${status}\`)`. Add the matching `mock/<method>_<path>.json` with fictional data shaped like the API contract.
2. **Page.** `pages/<page>.html` copying the head and top bar from `pages/dashboard.html`, markup only, one `<script type="module" src="../js/<page>.js">`.
3. **Script.** `js/<page>.js` starts with `requireRole(...)` for the allowed roles, loads data through the API function, renders with `createElement`/`textContent`, and shows errors in a `role="alert"` element.
4. **Style.** Page-specific CSS in its own file using `var(--token)` values from `css/style.css`.
5. **Check.** From `website/`: `npm run format`, `npm run lint`, then `npm start` and walk the page with mocks on, and again with `useMocks: false` once the endpoint exists.
