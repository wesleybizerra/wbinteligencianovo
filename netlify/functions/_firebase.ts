// netlify/functions/_firebase.ts
// Inicializa o Firebase client SDK (não Admin) — funciona em qualquer ambiente
// serverless sem precisar de credenciais de Service Account.

import { initializeApp, getApps, getApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';
import config from '../../firebase-applet-config.json';

let firestoreInstance: ReturnType<typeof getFirestore> | null = null;

export function getDb() {
  if (firestoreInstance) return firestoreInstance;

  const app = getApps().length === 0
    ? initializeApp({
        apiKey: config.apiKey,
        authDomain: config.authDomain,
        projectId: config.projectId,
        storageBucket: config.storageBucket,
        messagingSenderId: config.messagingSenderId,
        appId: config.appId,
      })
    : getApp();

  firestoreInstance = getFirestore(app, config.firestoreDatabaseId || '(default)');
  return firestoreInstance;
}

export function jsonResponse(statusCode: number, body: any) {
  return {
    statusCode,
    headers: {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Headers': 'Content-Type, x-session-token, Authorization',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    },
    body: JSON.stringify(body),
  };
}

export function generateId(prefix: string): string {
  return `${prefix}_${Math.random().toString(36).substring(2, 11)}`;
}

export function generateToken(): string {
  return 'token_' + Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
}

// =====================================================================
// PROTEÇÃO PERMANENTE DE CONTAS
// Nenhuma conta de usuário cadastrada neste site pode ser apagada.
// Esta função existe como trava de segurança em código: qualquer
// tentativa futura de remover um usuário (acidental ou não) deve
// chamar esta função, que sempre bloqueia a operação.
// As regras do Firestore (firestore.rules) também bloqueiam
// `delete` na coleção `users` no nível do banco de dados.
// =====================================================================
export function forbidUserDeletion(): never {
  throw new Error(
    'Operação bloqueada: contas de usuário são permanentes e nunca podem ser excluídas neste sistema.'
  );
}
