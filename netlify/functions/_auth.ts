// netlify/functions/_auth.ts
import { getDb } from './_firebase';
import { doc, getDoc } from 'firebase/firestore';

export interface SessionUser {
  id: string;
  username: string;
  email: string;
  credits: number;
}

export async function authenticateRequest(
  headers: Record<string, string | undefined>
): Promise<{ user: SessionUser; token: string } | null> {
  const token =
    headers['x-session-token'] ||
    headers['X-Session-Token'] ||
    (headers['authorization'] || headers['Authorization'] || '').replace('Bearer ', '');

  if (!token) return null;

  const db = getDb();
  const sessionSnap = await getDoc(doc(db, 'sessions', token));
  if (!sessionSnap.exists()) return null;

  const userId = sessionSnap.data()?.userId;
  if (!userId) return null;

  const userSnap = await getDoc(doc(db, 'users', userId));
  if (!userSnap.exists()) return null;

  const data = userSnap.data();
  return {
    token,
    user: {
      id: userId,
      username: data.username,
      email: data.email,
      credits: data.credits,
    },
  };
}

export function isAdminEmail(email: string): boolean {
  return email === 'wesleybizerra@hotmail.com' || email === 'wesleybizerra1@gmail.com';
}
