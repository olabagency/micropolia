export type HealthResponse = { status: number; body: Record<string, string> };

/** Logique de la fonction `health`, testable sans déploiement. */
export function healthResponse(method: string): HealthResponse {
  if (method !== 'GET') {
    return { status: 405, body: { error: 'method_not_allowed' } };
  }
  return { status: 200, body: { status: 'ok', service: 'micropolia' } };
}
