// netlify/functions/auth-me.ts
import type { Handler } from '@netlify/functions';
import { jsonResponse } from './_firebase';
import { authenticateRequest } from './_auth';

export const handler: Handler = async (event) => {
  if (event.httpMethod === 'OPTIONS') return jsonResponse(200, {});

  try {
    const auth = await authenticateRequest(event.headers as Record<string, string>);
    if (!auth) {
      return jsonResponse(401, { error: 'Sessão inválida ou expirada. Faça login novamente.' });
    }
    return jsonResponse(200, { user: auth.user });
  } catch (error: any) {
    console.error('Erro em /auth/me:', error);
    return jsonResponse(500, { error: 'Erro interno no servidor.', detail: error?.message || String(error) });
  }
};
