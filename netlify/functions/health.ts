// netlify/functions/health.ts
import type { Handler } from '@netlify/functions';
import { jsonResponse } from './_firebase';

export const handler: Handler = async () => {
  return jsonResponse(200, { status: 'ok', time: new Date().toISOString() });
};
