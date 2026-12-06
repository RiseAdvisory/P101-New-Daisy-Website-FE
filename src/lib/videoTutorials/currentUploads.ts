import { getAll } from '@vercel/global-config';

const YOUTUBE_ID = /^[A-Za-z0-9_-]{11}$/;

/**
 * The current YouTube upload for each /watch link, from the explainer link store
 * (the Vercel Global Config the /watch/<video> redirect reads).
 *
 * When the Explainers toolkit re-records a video it uploads the new take and
 * makes the old upload private, so an id stored in the site's data stops playing.
 * Each link falls back to its stored id when the store is unreachable or has no
 * valid id for it, so a page always renders.
 */
export async function currentUploads(
  fallbacks: Record<string, string>,
): Promise<Record<string, string>> {
  const links = Object.keys(fallbacks);
  let live: Record<string, unknown> = {};
  if (links.length > 0) {
    try {
      live = (await getAll(links)) ?? {};
    } catch {
      live = {};
    }
  }
  return Object.fromEntries(
    links.map((link) => {
      const id = live[link];
      return [
        link,
        typeof id === 'string' && YOUTUBE_ID.test(id) ? id : fallbacks[link],
      ];
    }),
  );
}
