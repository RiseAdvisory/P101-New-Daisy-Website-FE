/**
 * @jest-environment jsdom
 */
import createDOMPurify from 'dompurify';
import { blogPostsByUserType } from '../blogData';

/**
 * Blog post bodies go into the page as HTML, on the server, without running
 * DOMPurify on every request (it would load jsdom, almost a second per new
 * server instance). They are files in this repo, not user input. This test
 * keeps them to markup DOMPurify would let through unchanged, and to no
 * scripts, frames or inline event handlers, so unsafe markup in a body fails
 * here instead of reaching the site.
 */

// Bound to this test's window, so the check doesn't depend on any global set-up.
const DOMPurify = createDOMPurify(window);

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
    expect(DOMPurify.isSupported).toBe(true);
    expect(posts.length).toBeGreaterThan(200);
  });

  it('are left unchanged by DOMPurify, so they are safe to put in the page as they are', () => {
    const changed = posts
      .filter(
        ({ html }) => DOMPurify.sanitize(html) !== asTheBrowserWritesIt(html),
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

  it('would be caught by these checks if they held a script', () => {
    const html = '<p onclick="steal()">Hi<script>alert(1)</script></p>';
    expect(DOMPurify.sanitize(html)).not.toBe(asTheBrowserWritesIt(html));
  });
});
