# Find It First

Mobile-first university lost-and-found frontend built with React, Vite, and Tailwind CSS.

## Local development

1. Copy `.env.example` to `.env.local` and set the API URL and Cognito user-pool values.
2. Run `npm ci`.
3. Run `npm run dev`.

The app reads `VITE_API_URL`, `VITE_USER_POOL_ID`, and `VITE_USER_POOL_CLIENT_ID` from `import.meta.env`. Vite variables are public configuration; never put secrets in them.

## AWS Amplify Hosting

Set these three environment variables in the Amplify app's build settings:

- `VITE_API_URL`
- `VITE_USER_POOL_ID`
- `VITE_USER_POOL_CLIENT_ID`

`amplify.yml` installs dependencies with `npm ci`, runs `npm run build`, and publishes `dist`.

Add this SPA rewrite rule in Amplify Hosting:

| Source | Target | Type |
| --- | --- | --- |
| `</^[^.]+$|\.(?!(css|gif|ico|jpg|js|png|txt|svg|woff|woff2|ttf|map|json|webp)$)([^.]+$)/>` | `/index.html` | `200 (Rewrite)` |

## API behavior

Browsing is public. Reporting items, claiming items, and viewing personal activity require a Cognito session. Card listings from the backend are displayed as returned (masked); card photos and descriptions are not requested or shown.
