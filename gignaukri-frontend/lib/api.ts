/**
 * Browser requests use same-origin `/backend-api/*`; Next.js rewrites proxy to BACKEND_URL/api/*.
 * Set BACKEND_URL in env (see next.config.ts). Avoids CORS and hardcoded localhost in the client.
 */
export const BACKEND_API_PREFIX = "/backend-api";

export function backendApi(...segments: string[]): string {
  const path = segments
    .flatMap((s) => s.split("/"))
    .filter(Boolean)
    .join("/");
  return `${BACKEND_API_PREFIX}/${path}`;
}
