// Fonction de test de P0 : elle ne lit aucune donnée et n'utilise aucun secret.
import { healthResponse } from '../_shared/health.ts';

Deno.serve((request: Request) => {
  const { status, body } = healthResponse(request.method);
  return Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
});
