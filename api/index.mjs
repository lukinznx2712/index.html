import { authApi } from '../server/auth.mjs';
export const config = { maxDuration: 60 };
export default async function handler(req, res) {
  const url = new URL(req.url, 'https://chicnelos.vercel.app');
  const route = req.query?.route || url.searchParams.get('route');
  const pathname = typeof route === 'string' ? `/api/${route}` : url.pathname;
  await authApi(req, res, pathname);
}
