// netlify/functions/auth-logout.ts
import type { Handler } from '@netlify/functions';
import { getDb, jsonResponse } from './_firebase';
import { authenticateRequest } from './_auth';
import { doc, deleteDoc } from 'firebase/firestore';

export const handler: Handler = async (event) => {
  if (event.httpMethod === 'OPTIONS') return jsonResponse(200, {});

  try {
    const auth = await authenticateRequest(event.headers as Record<string, string>);
    if (!auth) {
      return jsonResponse(401, { error: 'Sessão não informada.' });
    }

    const db = getDb();
    await deleteDoc(doc(db, 'sessions', auth.token));

    return jsonResponse(200, { success: true });
  } catch (error: any) {
    console.error('Erro no logout:', error);
    return jsonResponse(500, { error: 'Erro interno no servidor durante o logout.', detail: error?.message || String(error) });
  }
};
