import DOMPurify from 'dompurify';
import { blogPostsByUserType } from '../blogData';

/**
 * Blog post bodies go into the page as HTML, on the server, without running
 * DOMPurify on every request (it would load jsdom, almost a second per new
 * server instance). They are files in this repo, not user input; this test
 * keeps them to what DOMPurify would let through unchanged, so a <script>, an
 * onclick or an <iframe> in a body fails here instead of reaching the site.
 */
describe('blog post bodies', () => {
  /** The HTML as the browser would write it back out, to compare like with like. */
  const asTheBrowserWritesIt = (html: string) => {
    const div = document.createElement('div');
    div.innerHTML = html;
    return div.innerHTML;
  };

  const posts = Object.entries(blogPostsByUserType).flatMap(
    ([userType, list]) =>
      list.map((post) => ({
        name: `${userType}/${post.attributes.slug} (${post.attributes.locale})`,
        html: post.attributes.aboutPosts ?? '',
      })),
  );

  it('covers every post', () => {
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

  it('would be caught if they held a script', () => {
    const html = '<p>Hi<script>alert(1)</script></p>';
    expect(DOMPurify.sanitize(html)).not.toBe(asTheBrowserWritesIt(html));
  });
});
