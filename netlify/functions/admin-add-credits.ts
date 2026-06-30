// netlify/functions/admin-add-credits.ts
import type { Handler } from '@netlify/functions';
import { getDb, jsonResponse } from './_firebase';
import { authenticateRequest, isAdminEmail } from './_auth';
import { doc, getDoc, updateDoc, increment } from 'firebase/firestore';

export const handler: Handler = async (event) => {
  if (event.httpMethod === 'OPTIONS') return jsonResponse(200, {});
  if (event.httpMethod !== 'POST') return jsonResponse(405, { error: 'Método não permitido' });

  try {
    const auth = await authenticateRequest(event.headers as Record<string, string>);
    if (!auth) return jsonResponse(401, { error: 'Sessão inválida ou expirada.' });
    if (!isAdminEmail(auth.user.email)) {
      return jsonResponse(403, { error: 'Acesso restrito ao Administrador do sistema.' });
    }

    const { targetUserId, amount } = JSON.parse(event.body || '{}');
    if (!targetUserId || typeof amount !== 'number' || amount === 0) {
      return jsonResponse(400, { error: 'Dados inválidos para alteração de créditos.' });
    }

    const db = getDb();
    const targetRef = doc(db, 'users', targetUserId);
    const targetSnap = await getDoc(targetRef);
    if (!targetSnap.exists()) return jsonResponse(404, { error: 'Usuário alvo não encontrado.' });

    await updateDoc(targetRef, { credits: increment(amount) });
    const updatedSnap = await getDoc(targetRef);
    const updatedData = updatedSnap.data()!;

    return jsonResponse(200, {
      success: true,
      message: `${amount > 0 ? 'Adicionados' : 'Removidos'} ${Math.abs(amount)} créditos ${amount > 0 ? 'para' : 'de'} ${updatedData.username}.`,
      updatedUser: {
        id: targetUserId,
        username: updatedData.username,
        credits: updatedData.credits,
      },
    });
  } catch (error: any) {
    console.error('Erro ao alterar créditos:', error);
    return jsonResponse(500, { error: 'Erro interno no servidor ao alterar créditos.', detail: error?.message || String(error) });
  }
};
