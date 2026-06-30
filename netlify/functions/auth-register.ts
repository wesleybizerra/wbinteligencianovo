// netlify/functions/auth-register.ts
import type { Handler } from '@netlify/functions';
import { getDb, jsonResponse, generateId, generateToken } from './_firebase';
import { collection, query, where, getDocs, doc, setDoc, updateDoc, increment } from 'firebase/firestore';

export const handler: Handler = async (event) => {
  if (event.httpMethod === 'OPTIONS') return jsonResponse(200, {});
  if (event.httpMethod !== 'POST') return jsonResponse(405, { error: 'Método não permitido' });

  try {
    const { username, email, password, referredBy } = JSON.parse(event.body || '{}');

    if (!username || !email || !password) {
      return jsonResponse(400, { error: 'Preencha todos os campos: Usuário, Email e Senha.' });
    }
    if (password.length > 20) {
      return jsonResponse(400, { error: 'A senha deve conter no máximo 20 caracteres.' });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const normalizedUsername = username.trim();
    const db = getDb();
    const usersRef = collection(db, 'users');

    const emailQuery = await getDocs(query(usersRef, where('email', '==', normalizedEmail)));
    if (!emailQuery.empty) {
      return jsonResponse(400, { error: 'Este email já está cadastrado.' });
    }

    const usernameQuery = await getDocs(query(usersRef, where('username_lower', '==', normalizedUsername.toLowerCase())));
    if (!usernameQuery.empty) {
      return jsonResponse(400, { error: 'Este nome de usuário já está em uso.' });
    }

    let referralSuccessMessage = '';
    if (referredBy && typeof referredBy === 'string') {
      const cleanRef = referredBy.trim().toLowerCase();
      if (cleanRef && cleanRef !== 'null' && cleanRef !== 'undefined') {
        const refByEmail = await getDocs(query(usersRef, where('email', '==', cleanRef)));
        const refByUsername = await getDocs(query(usersRef, where('username_lower', '==', cleanRef)));
        const referrerDoc = !refByEmail.empty ? refByEmail.docs[0] : (!refByUsername.empty ? refByUsername.docs[0] : null);

        if (referrerDoc && referrerDoc.data().username?.toLowerCase() !== normalizedUsername.toLowerCase()) {
          await updateDoc(doc(db, 'users', referrerDoc.id), { credits: increment(20) });
          referralSuccessMessage = `Você foi indicado por ${referrerDoc.data().username}! Ele ganhou 20 créditos.`;
        }
      }
    }

    const newUserId = generateId('user');
    const newUser = {
      id: newUserId,
      username: normalizedUsername,
      username_lower: normalizedUsername.toLowerCase(),
      email: normalizedEmail,
      passwordHash: password,
      credits: 300,
      createdAt: new Date().toISOString(),
    };

    await setDoc(doc(db, 'users', newUserId), newUser);

    const token = generateToken();
    await setDoc(doc(db, 'sessions', token), {
      userId: newUserId,
      createdAt: new Date().toISOString(),
    });

    return jsonResponse(200, {
      token,
      user: {
        id: newUser.id,
        username: newUser.username,
        email: newUser.email,
        credits: newUser.credits,
      },
      message: referralSuccessMessage,
    });
  } catch (error: any) {
    console.error('Erro no registro:', error);
    return jsonResponse(500, { error: 'Erro interno no servidor durante o cadastro.', detail: error?.message || String(error) });
  }
};
