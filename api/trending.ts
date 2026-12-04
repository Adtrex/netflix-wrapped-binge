import { route } from './_tmdb';

export const config = { runtime: 'edge' };

export default function handler(req: Request) {
  return route(req);
}
