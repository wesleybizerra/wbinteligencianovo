// netlify/functions/admin-users.ts
import type { Handler } from '@netlify/functions';
import { getDb, jsonResponse } from './_firebase';
import { authenticateRequest, isAdminEmail } from './_auth';
import { collection, getDocs } from 'firebase/firestore';

export const handler: Handler = async (event) => {
  if (event.httpMethod === 'OPTIONS') return jsonResponse(200, {});

  try {
    const auth = await authenticateRequest(event.headers as Record<string, string>);
    if (!auth) return jsonResponse(401, { error: 'Sessão inválida ou expirada.' });
    if (!isAdminEmail(auth.user.email)) {
      return jsonResponse(403, { error: 'Acesso restrito ao Administrador do sistema.' });
    }

    const db = getDb();
    const snap = await getDocs(collection(db, 'users'));
    const userList = snap.docs.map(d => {
      const data = d.data();
      return {
        id: d.id,
        username: data.username,
        email: data.email,
        credits: data.credits,
        createdAt: data.createdAt,
      };
    });

    return jsonResponse(200, { users: userList });
  } catch (error: any) {
    console.error('Erro ao listar usuários:', error);
    return jsonResponse(500, { error: 'Erro interno no servidor ao listar usuários.', detail: error?.message || String(error) });
  }
};
