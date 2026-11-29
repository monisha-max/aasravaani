/**
 * Where the app is served from. Empty for `npm start` / `npm run dev`; "/aasravaani" for the static
 * GitHub Pages demo, which lives under the repository's path. Every absolute URL the app requests
 * (form images, the form PDFs, the API routes) goes through `withBase`, so both builds use the same code.
 */
export const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

export const withBase = (path: string) => `${BASE_PATH}${path}`;
