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
 * instance and then reused.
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
  allowedSchemes: ['https', 'mailto', 'tel'],
  allowedSchemesAppliedToAttributes: ['href'],
  allowProtocolRelative: false,
  disallowedTagsMode: 'discard',
};

const cleaned = new Map<string, string>();

export function sanitizeBody(html: string): string {
  let clean = cleaned.get(html);
  if (clean === undefined) {
    clean = sanitizeHtml(html, BODY_ALLOWLIST);
    cleaned.set(html, clean);
  }
  return clean;
}
