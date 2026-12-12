/**
 * @jest-environment jsdom
 */
import { blogPostsByUserType } from '../blogData';
import {
  cachedBodyCount,
  MAX_CACHED_BODIES,
  sanitizeBody,
} from '@/lib/blog/sanitizeBody';

/**
 * Blog post bodies go into the page as HTML, cleaned on the server by
 * sanitizeBody. These checks make sure the cleaning never changes a real
 * article (so its allowlist covers everything articles use) and that it does
 * remove anything unsafe.
 */

/** The HTML as the browser writes it back out, to compare like with like. */
function asTheBrowserWritesIt(html: string): string {
  const div = window.document.createElement('div');
  div.innerHTML = html;
  return div.innerHTML;
}

const posts = Object.entries(blogPostsByUserType).flatMap(([userType, list]) =>
  list.map((post) => ({
    name: `${userType}/${post.attributes.slug} (${post.attributes.locale})`,
    html: post.attributes.aboutPosts ?? '',
  })),
);

describe('blog post bodies', () => {
  it('covers every post', () => {
    expect(posts.length).toBeGreaterThan(0);
    expect(posts.every(({ html }) => html.length > 0)).toBe(true);
  });

  it('come through the cleaning unchanged, so no article loses anything', () => {
    const changed = posts
      .filter(
        ({ html }) =>
          asTheBrowserWritesIt(sanitizeBody(html)) !==
          asTheBrowserWritesIt(html),
      )
      .map(({ name }) => name);
    expect(changed).toEqual([]);
  });

  it('hold no scripts, frames, inline event handlers or javascript: links', () => {
    const unsafe =
      /<\s*(script|iframe|object|embed|frame)\b|\son[a-z]+\s*=|javascript:/i;
    const found = posts
      .filter(({ html }) => unsafe.test(html))
      .map(({ name }) => name);
    expect(found).toEqual([]);
  });
});

describe('sanitizeBody', () => {
  it.each([
    ['a script', '<p>Hi<script>alert(1)</script></p>', '<p>Hi</p>'],
    ['an inline event handler', '<p onclick="steal()">Hi</p>', '<p>Hi</p>'],
    [
      'a frame',
      '<p>Hi</p><iframe src="https://evil.test"></iframe>',
      '<p>Hi</p>',
    ],
    ['a javascript: link', '<a href="javascript:alert(1)">x</a>', '<a>x</a>'],
    [
      'a data: link',
      '<a href="data:text/html,<script>alert(1)</script>">x</a>',
      '<a>x</a>',
    ],
    ['a protocol-relative link', '<a href="//evil.test">x</a>', '<a>x</a>'],
    ['a style attribute', '<p style="background:url(x)">Hi</p>', '<p>Hi</p>'],
    ['an image', '<p><img src="x" onerror="steal()">Hi</p>', '<p>Hi</p>'],
  ])('removes %s', (_name, html, clean) => {
    expect(sanitizeBody(html)).toBe(clean);
  });

  it(`keeps at most ${MAX_CACHED_BODIES} cleaned bodies, dropping the oldest`, () => {
    for (let i = 0; i < MAX_CACHED_BODIES + 50; i++)
      sanitizeBody(`<p>${i}</p>`);
    expect(cachedBodyCount()).toBe(MAX_CACHED_BODIES);
    // The newest is still kept and returned the same.
    const newest = `<p>${MAX_CACHED_BODIES + 49}</p>`;
    expect(sanitizeBody(newest)).toBe(newest);
    expect(cachedBodyCount()).toBe(MAX_CACHED_BODIES);
  });

  it.each([
    ['a site path', '/en/salon-marketing-strategies'],
    ['a site path with a query and an anchor', '/en/pricing?plan=pro#compare'],
    ['an anchor on the same page', '#section'],
    ['an https address', 'https://www.example.com/x'],
    ['a mailto: address', 'mailto:hello@example.com'],
  ])('keeps a link to %s', (_name, href) => {
    const html = `<p><a href="${href}">x</a></p>`;
    expect(sanitizeBody(html)).toBe(html);
  });

  it.each([
    ['mixed case', 'JaVaScRiPt:alert(1)'],
    ['a leading space and a tab inside', ' java\tscript:alert(1)'],
    ['an encoded letter', '&#x6A;avascript:alert(1)'],
    ['vbscript:', 'vbscript:msgbox(1)'],
    ['plain http', 'http://example.com'],
  ])('drops a link written with %s', (_name, href) => {
    expect(sanitizeBody(`<a href="${href}">x</a>`)).toBe('<a>x</a>');
  });

  it('drops target and rel, so links open in the same tab', () => {
    expect(
      sanitizeBody(
        '<a href="https://example.com" target="_blank" rel="opener">x</a>',
      ),
    ).toBe('<a href="https://example.com">x</a>');
  });

  it('keeps links to our own pages and to https addresses', () => {
    const html =
      '<p><a href="/en/salon-marketing-strategies">guide</a> and <a href="https://www.example.com/x">source</a></p>';
    expect(sanitizeBody(html)).toBe(html);
  });
});
