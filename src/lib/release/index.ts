import 'server-only';
import { blogPostsByUserType } from '@/lib/constants/blog/blogData';
import { releases } from './releases';

/**
 * Reads the release switches in ./releases.ts. Server only: the table names
 * content that isn't out yet, so it must never reach the browser.
 */

export type ReleaseKind = keyof typeof releases;

/**
 * Whether this build shows switched-off content: true on staging, previews
 * and `next dev`, never on the public site. next.config.mjs decides it once
 * per build.
 */
export function showsUnreleased(): boolean {
  return process.env.SHOW_UNRELEASED_CONTENT === 'true';
}

/** Whether the switch for this item is on. Items missing from the table are off. */
export function isReleased(kind: ReleaseKind, key: string): boolean {
  const switches: Record<string, boolean> = releases[kind];
  return (
    Object.prototype.hasOwnProperty.call(switches, key) &&
    switches[key] === true
  );
}

/** Whether this build shows the item. */
export function isShown(kind: ReleaseKind, key: string): boolean {
  return showsUnreleased() || isReleased(kind, key);
}

const SITE_ORIGIN = /^https?:\/\/(?:www\.)?jointhedaisy\.com(?=[/?#]|$)/i;
const BLOG_POST_PATH =
  /^\/resources\/blog\/(?:customer|business|professional)\/([^/]+)\/?$/;

/**
 * Whether a link points at content this build hides. Takes site paths or
 * absolute URLs on our domain, with or without a locale; any other link is
 * never hidden.
 */
export function isHiddenLink(href: string): boolean {
  if (showsUnreleased()) return false;

  const onSite = href.trim().replace(SITE_ORIGIN, '') || '/';
  // Another site, a mailto: link, a #fragment and the like.
  if (!onSite.startsWith('/')) return false;
  const path = onSite
    .replace(/[?#].*$/, '')
    .replace(/^\/(?:en|ar)(?=\/|$)/, '');

  const blogPost = BLOG_POST_PATH.exec(path);
  if (blogPost) {
    const slug = safeDecode(blogPost[1]);
    // A link to a post that doesn't exist is a broken link, not a release question.
    return isBlogPost(slug) && !isReleased('blog', slug);
  }

  return false;
}

let blogSlugs: Set<string> | undefined;

function isBlogPost(slug: string): boolean {
  blogSlugs ??= new Set(
    Object.values(blogPostsByUserType)
      .flat()
      .map((post) => post.attributes.slug),
  );
  return blogSlugs.has(slug);
}

function safeDecode(segment: string): string {
  try {
    return decodeURIComponent(segment);
  } catch {
    return segment;
  }
}

const ANCHOR = /<a\b[^>]*?\shref\s*=\s*(["'])(.*?)\1[^>]*>([\s\S]*?)<\/a\s*>/gi;

/**
 * Turns links to hidden content into plain text, so a live page can link to
 * something before it's released and the link appears once it is.
 */
export function unlinkHidden(html: string): string {
  if (showsUnreleased()) return html;
  return html.replace(ANCHOR, (anchor, _quote, href: string, text: string) =>
    isHiddenLink(href) ? text : anchor,
  );
}

/** unlinkHidden applied to every string inside a content object. */
export function unlinkHiddenDeep<T>(value: T): T {
  if (showsUnreleased()) return value;
  if (typeof value === 'string') return unlinkHidden(value) as T;
  if (Array.isArray(value))
    return value.map((item) => unlinkHiddenDeep(item)) as T;
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [key, unlinkHiddenDeep(item)]),
    ) as T;
  }
  return value;
}

const LINK_IN_TEXT =
  /https?:\/\/(?:www\.)?jointhedaisy\.com[^\s)\]>"'<]*|\]\((\/[^)\s]+)\)/gi;

/**
 * Leaves out every line that links to hidden content. For the llms files,
 * which keep one entry per line.
 */
export function dropHiddenLines(text: string): string {
  if (showsUnreleased()) return text;
  return text
    .split('\n')
    .filter((line) =>
      Array.from(line.matchAll(LINK_IN_TEXT)).every(
        (match) => !isHiddenLink(match[1] ?? match[0]),
      ),
    )
    .join('\n');
}
