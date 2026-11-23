# Find It First — Project Instructions

## Project

- Find It First is a mobile-first lost-and-found web app for one university, serverless on AWS.
- `find-it-first-backend` is a separate AWS SAM project with Node.js 22 Lambdas. Do not edit it unless explicitly asked.
- `find-it-first-web` is the React + Vite + Tailwind frontend, written in JavaScript.

## Design

- Use only black (`#000`) and white (`#fff`); use `#595959` for secondary text and `#e5e5e5` only for dividers and image placeholders.
- Do not add accent colors, gradients, shadows, emojis, illustrations, or rounded corners. Use sharp corners, 1px black borders, and an 8px spacing grid.
- Use Anton uppercase for very large, tightly led headlines; use Inter at 16px for body text.
- Motion is limited to 150ms fades, with no motion when `prefers-reduced-motion` is enabled.
- Meet WCAG AA contrast. Use semantic buttons, links, and inputs with labels, visible focus outlines, and a minimum 44px tap target.
- Ask before adding anything that breaks the black-and-white design rule.

## Data and API

- Categories: `PHONES`, `BAGS`, `KEYS`, `CARDS`, `CLOTHING`, `OTHER`. Types: `FOUND`, `LOST`. Item statuses: `OPEN`, `CLAIMED`, `RETURNED`. Claim statuses: `PENDING`, `APPROVED`, `REJECTED`.
- Public endpoints: `GET /items?type=&category=` (maximum 100 items) and `GET /items/{id}`.
- Signed-in endpoints use the Cognito ID token in the `Authorization` header: `POST /uploads` with `{contentType}`, `POST /items`, `POST /items/{id}/claims` with `{answer}`, `GET /me`, `POST /claims/{claimId}/decision` with `{decision: APPROVE|REJECT}`, and `POST /items/{id}/returned`.
- There is no search endpoint. Search, location, and date filters run in the browser.
- Found `CARDS` items from real data are masked: they have no photo or description. Never ask users to photograph cards, and ask for the category before asking for a photo. The local demo may show an explicitly marked, sanitized stock image only; never use it for real item data, uploads, or card descriptions.
- Before uploading a photo, compress it in the browser to under 600 KB; this also removes location metadata. Then call `POST /uploads`, send a multipart form POST to its returned URL with every returned field first and the file last as `file`, and use the returned key as `photoKey` in `POST /items`.
- Reveal a claimant's or finder's email only after a claim is approved.

## Code and configuration

- Read configuration from `import.meta.env`: `VITE_API_URL`, `VITE_USER_POOL_ID`, and `VITE_USER_POOL_CLIENT_ID`.
- `VITE_` variables are public. Never put secrets, keys, or passwords in them or in any file.
- Keep API calls in `src/api` and components small. Do not add libraries without asking.
- Handle loading, empty, and error states on every screen.

## Working rules

- Explain each command in one simple sentence and keep answers short.
- Never run `aws`, `sam`, or `git` commands unless explicitly asked. Never touch files outside the folder currently being worked in.
- If something fails, explain the error plainly and suggest one fix at a time.
