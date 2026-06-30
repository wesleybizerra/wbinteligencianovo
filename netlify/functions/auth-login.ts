// netlify/functions/auth-login.ts
import type { Handler } from '@netlify/functions';
import { getDb, jsonResponse, generateId, generateToken } from './_firebase';
import { collection, query, where, getDocs, doc, setDoc } from 'firebase/firestore';

export const handler: Handler = async (event) => {
  if (event.httpMethod === 'OPTIONS') return jsonResponse(200, {});
  if (event.httpMethod !== 'POST') return jsonResponse(405, { error: 'Método não permitido' });

  try {
    const { identifier, password } = JSON.parse(event.body || '{}');

    if (!identifier || !password) {
      return jsonResponse(400, { error: 'Preencha o Usuário/Email e a Senha.' });
    }

    const target = identifier.trim().toLowerCase();
    const db = getDb();
    const usersRef = collection(db, 'users');

    const emailQuery = await getDocs(query(usersRef, where('email', '==', target)));
    const usernameQuery = !emailQuery.empty ? null : await getDocs(query(usersRef, where('username_lower', '==', target)));

    let userDoc = !emailQuery.empty ? emailQuery.docs[0] : (usernameQuery && !usernameQuery.empty ? usernameQuery.docs[0] : null);
    let userData = userDoc?.data();
    let userId = userDoc?.id;

    // Auto-recuperação da conta admin principal
    if (!userDoc && (target === 'wesleybizerra@hotmail.com' || target === 'wesleybizerra')) {
      userId = generateId('admin');
      userData = {
        id: userId,
        username: 'wesleybizerra',
        username_lower: 'wesleybizerra',
        email: 'wesleybizerra@hotmail.com',
        passwordHash: password,
        credits: 99999,
        createdAt: new Date().toISOString(),
      };
      await setDoc(doc(db, 'users', userId), userData);
    }

    if (!userData || userData.passwordHash !== password) {
      return jsonResponse(400, { error: 'Usuário/Email ou senha incorretos.' });
    }

    const token = generateToken();
    await setDoc(doc(db, 'sessions', token), {
      userId,
      createdAt: new Date().toISOString(),
    });

    return jsonResponse(200, {
      token,
      user: {
        id: userId,
        username: userData.username,
        email: userData.email,
        credits: userData.credits,
      },
    });
  } catch (error: any) {
    console.error('Erro no login:', error);
    return jsonResponse(500, { error: 'Erro interno no servidor durante o login.', detail: error?.message || String(error) });
  }
};
