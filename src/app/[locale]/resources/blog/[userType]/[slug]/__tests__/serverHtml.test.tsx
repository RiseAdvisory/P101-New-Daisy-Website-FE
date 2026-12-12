/**
 * @jest-environment node
 */
import { renderToString } from 'react-dom/server';
import BlogPostPage from '../page';
import { MyUserTypeProvider } from '@/app/MyContext';
import { businessBlogPosts } from '@/lib/constants/blog/blogData';
import { getAuthorBio } from '@/lib/constants/blog/authorData';

/**
 * What the server sends for a blog post, before any JavaScript runs: that is
 * all a crawler that doesn't run JavaScript (most AI ones) ever sees.
 * renderToString runs no effects, as on the server.
 */

let mockPath = '/en/resources/blog/business/x';
jest.mock('next/navigation', () => ({
  usePathname: () => mockPath,
  useRouter: () => ({ push: jest.fn() }),
  notFound: jest.fn(() => {
    throw new Error('NOT_FOUND');
  }),
}));

const SLUG = 'salon-email-marketing-templates';
const source = (locale: string) =>
  businessBlogPosts.find(
    (p) => p.attributes.slug === SLUG && p.attributes.locale === locale,
  )!.attributes;

/** The first paragraph of the body, as text. */
const firstParagraph = (html: string) =>
  /<p\b[^>]*>([\s\S]*?)<\/p>/
    .exec(html)![1]
    .replace(/<[^>]+>/g, '')
    .slice(0, 60);

async function serverHtml(locale: string) {
  mockPath = `/${locale}/resources/blog/business/${SLUG}`;
  // Inside the provider the [locale] layout puts around every page.
  const page = await BlogPostPage({
    params: { locale, userType: 'business', slug: SLUG },
  });
  return renderToString(<MyUserTypeProvider>{page}</MyUserTypeProvider>);
}

/** The visible text: structured data in <script> tags doesn't count. */
const text = (html: string) =>
  html
    .replace(/<script[\s\S]*?<\/script>/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/\s+/g, ' ');

describe.each(['en', 'ar'])('a blog post in the server HTML (%s)', (locale) => {
  it('has the title as its one h1', async () => {
    const html = await serverHtml(locale);
    const h1s = Array.from(html.matchAll(/<h1[^>]*>([\s\S]*?)<\/h1>/g));
    expect(h1s).toHaveLength(1);
    expect(text(h1s[0][1]).trim()).toBe(source(locale).title);
  });

  it('has the whole body inside an <article>', async () => {
    const html = await serverHtml(locale);
    expect(html).toMatch(/<article class="blog-content">/);
    const body = source(locale).aboutPosts!;
    expect(text(html)).toContain(text(firstParagraph(body)).trim());
    // The last paragraph too, so it isn't cut short.
    const last = Array.from(
      body.matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/g),
    ).pop()![1];
    expect(text(html)).toContain(text(last).trim().slice(0, 60).trim());
  });

  it('names the author', async () => {
    const html = await serverHtml(locale);
    const author = getAuthorBio(
      source(locale).user?.data?.attributes?.name ?? '',
      locale,
    );
    expect(author).toBeTruthy();
    expect(text(html)).toContain(author!.name);
  });
});
