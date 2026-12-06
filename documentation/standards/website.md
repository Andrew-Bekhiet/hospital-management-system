# Website standard

Extends `clean-code.md`. ESLint and Prettier enforce formatting and the size limits; `npm run lint` must pass.

## Structure

- `pages/*.html`: one page per screen; markup only, no inline `<script>` or `style=""`.
- `js/<page>.js`: one ES module per page, loaded with `<script type="module">`.
- `js/api.js`: the only place that calls `fetch`. Add a function there rather than calling `fetch` in a page.
- `js/auth.js`: login, logout, current user, `requireRole(...)` at the top of every protected page.
- `css/style.css` holds the design tokens (CSS custom properties). Other stylesheets use `var(--token)`, never raw colors.
- `mock/<method>_<path>.json`: mock responses while `config.useMocks` is true.

## Rules

- Build DOM with `textContent` / `createElement`, never `innerHTML` with API data (XSS).
- Every protected page calls `requireRole` with the roles allowed to see it. The backend still enforces permissions; this only redirects.
- Show the API's error message to the user; never swallow a rejected promise.
- Forms use real `<label>`s and native validation attributes (`required`, `type="email"`).
