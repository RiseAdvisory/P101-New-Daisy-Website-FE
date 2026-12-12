import 'server-only';
import sanitizeHtml from 'sanitize-html';

/**
 * Cleans a blog post body before it goes into the page as HTML, on the server.
 *
 * Only the markup articles use gets through: headings, paragraphs, lists,
 * emphasis, tables and links. Links keep only `href`, and only to our own
 * pages or to https, mailto: and tel: addresses. Scripts, frames, inline event
 * handlers, styles and javascript: or data: links are dropped.
 *
 * sanitize-html parses with htmlparser2, without a DOM, so it loads in tens of
 * milliseconds (DOMPurify on the server needs jsdom, almost a second). Bodies
 * don't change while the site runs, so each one is cleaned once per server
 * instance and then reused, up to MAX_CACHED_BODIES of them (the site has about
 * 240 bodies; past the cap the oldest entry goes).
 */
export const BODY_ALLOWLIST: sanitizeHtml.IOptions = {
  allowedTags: [
    'h2',
    'h3',
    'h4',
    'p',
    'br',
    'hr',
    'ul',
    'ol',
    'li',
    'strong',
    'em',
    'b',
    'i',
    'blockquote',
    'code',
    'a',
    'table',
    'caption',
    'thead',
    'tbody',
    'tfoot',
    'tr',
    'th',
    'td',
  ],
  allowedAttributes: {
    a: ['href', 'title'],
    th: ['colspan', 'rowspan', 'scope'],
    td: ['colspan', 'rowspan'],
  },
  // Link policy:
  // - An href with a scheme must use one of these. sanitize-html reads the scheme the way a
  //   browser does (case, entities, whitespace and control characters), so every
  //   javascript:, vbscript: and data: form is dropped.
  // - An href without a scheme (a site path like /en/pricing, a #section anchor) is kept:
  //   those are the links articles use most.
  // - //host links (protocol-relative) are dropped.
  // - No target or rel: links open in the same tab, so there's no tabnabbing to guard
  //   against. Allowing target="_blank" later would need rel="noopener noreferrer" with it.
  allowedSchemes: ['https', 'mailto', 'tel'],
  allowedSchemesAppliedToAttributes: ['href'],
  allowProtocolRelative: false,
  disallowedTagsMode: 'discard',
};

export const MAX_CACHED_BODIES = 600;

const cleaned = new Map<string, string>();

export function sanitizeBody(html: string): string {
  let clean = cleaned.get(html);
  if (clean === undefined) {
    clean = sanitizeHtml(html, BODY_ALLOWLIST);
    cleaned.set(html, clean);
    // A Map keeps insertion order, so its first key is the oldest entry.
    if (cleaned.size > MAX_CACHED_BODIES) {
      cleaned.delete(cleaned.keys().next().value as string);
    }
  }
  return clean;
}

/** How many cleaned bodies are kept, for the tests. */
export function cachedBodyCount(): number {
  return cleaned.size;
}
