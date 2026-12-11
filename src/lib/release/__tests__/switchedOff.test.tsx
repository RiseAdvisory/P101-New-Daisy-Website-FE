import { render } from '@testing-library/react';
import {
  getAllBlogPosts,
  getAllBlogSlugs,
  getBlogPostBySlug,
  getSimilarTopicPosts,
} from '@/lib/api/blog';
import { businessBlogPosts } from '@/lib/constants/blog/blogData';
import { getTutorialArticles } from '@/lib/constants/tutorials/getTutorialArticles';
import { getPillarPage } from '@/lib/constants/pillars';
import { ClusterArticleGrid } from '@/components/pillarPage/ClusterArticleGrid';
import { PillarPageTemplate } from '@/components/pillarPage/PillarPageTemplate';
import { unlinkHiddenDeep } from '..';
import sitemap from '@/app/sitemap';

/**
 * Two real posts switched off. The public site must act as if they don't
 * exist; staging must show them.
 */
jest.mock('../releases', () => {
  const { releases } = jest.requireActual('../releases');
  return {
    releases: {
      ...releases,
      blog: {
        ...releases.blog,
        // In the tutorials catalog, and pillar pages link to it.
        'ai-scheduling-saves-salon-owners-time': false,
        // Other posts link to it.
        'salon-software-switching-checklist-migration': false,
      },
    },
  };
});

const OFF = 'ai-scheduling-saves-salon-owners-time';
const LINKED_OFF = 'salon-software-switching-checklist-migration';
const LIVE = 'white-label-salon-booking';

afterEach(() => {
  delete process.env.SHOW_UNRELEASED_CONTENT;
});

const slugsOf = (posts: { attributes: { slug: string } }[]) =>
  posts.map((p) => p.attributes.slug);

describe('on the public site, a switched-off post', () => {
  it.each(['en', 'ar'])('is missing from the %s listing', async (locale) => {
    const slugs = slugsOf(await getAllBlogPosts('business', locale));
    expect(slugs).not.toContain(OFF);
    expect(slugs).toContain(LIVE);
  });

  it.each(['en', 'ar'])('has no %s page', async (locale) => {
    expect(await getBlogPostBySlug('business', OFF, locale)).toBeNull();
    expect(await getBlogPostBySlug('business', LIVE, locale)).not.toBeNull();
  });

  it('gets no static page and no sitemap entry', async () => {
    const slugs = (await getAllBlogSlugs()).map((s) => s.slug);
    expect(slugs).not.toContain(OFF);

    const urls = (await sitemap()).map((e) => e.url);
    expect(urls.filter((u) => u.includes(OFF))).toEqual([]);
    expect(
      urls.some((u) => u.endsWith(`/resources/blog/business/${LIVE}`)),
    ).toBe(true);
  });

  it('is missing from the similar-topics cards, which carry no post bodies', async () => {
    const cards = await getSimilarTopicPosts('en');
    expect(slugsOf(cards.business)).not.toContain(OFF);
    expect(slugsOf(cards.business)).toContain(LIVE);
    expect(cards.business.every((c) => !('aboutPosts' in c.attributes))).toBe(
      true,
    );
  });

  it('is missing from the tutorials', () => {
    const slugs = getTutorialArticles('business', 'en').flatMap((c) =>
      c.articles.map((a) => a.slug),
    );
    expect(slugs).not.toContain(OFF);
    expect(slugs.length).toBeGreaterThan(0);
  });

  it('is missing from pillar pages: no link in the text or "Related reading", no article card', async () => {
    const pillar = getPillarPage('ai-salon-software', 'en')!;
    expect(JSON.stringify(pillar)).toContain(`/resources/blog/business/${OFF}`);

    // The template hands this data to every part of the page, schema included.
    const page = PillarPageTemplate({ data: pillar, locale: 'en' });
    const sections = JSON.stringify(page, (key, value) =>
      key === '_owner' ? undefined : value,
    );
    expect(sections).not.toContain(`/resources/blog/business/${OFF}`);
    // Links to released posts stay.
    expect(sections).toContain(
      '/en/resources/blog/business/5-ways-ai-transform-beauty-business-2026',
    );

    const grid = await ClusterArticleGrid({
      articles: pillar.clusterArticles,
      locale: 'en',
    });
    const { container } = render(grid!);
    const hrefs = Array.from(container.querySelectorAll('a')).map((a) =>
      a.getAttribute('href'),
    );
    expect(hrefs.some((h) => h?.includes(OFF))).toBe(false);
    expect(hrefs.length).toBeGreaterThan(0);
  });

  it('is not linked from released posts', async () => {
    const linking = businessBlogPosts.find(
      (p) =>
        p.attributes.locale === 'en' &&
        p.attributes.slug !== LINKED_OFF &&
        p.attributes.slug !== OFF &&
        p.attributes.aboutPosts?.includes(
          `/resources/blog/business/${LINKED_OFF}`,
        ),
    );
    expect(linking).toBeDefined();

    const post = await getBlogPostBySlug(
      'business',
      linking!.attributes.slug,
      'en',
    );
    expect(post!.attributes.aboutPosts).not.toContain(
      `/resources/blog/business/${LINKED_OFF}`,
    );
    // The rest of the body is untouched.
    expect(post!.attributes.aboutPosts!.length).toBeGreaterThan(
      linking!.attributes.aboutPosts!.length * 0.9,
    );
  });
});

describe('on staging, a switched-off post', () => {
  beforeEach(() => {
    process.env.SHOW_UNRELEASED_CONTENT = 'true';
  });

  it('shows everywhere, as if it were released', async () => {
    expect(slugsOf(await getAllBlogPosts('business', 'en'))).toContain(OFF);
    expect(await getBlogPostBySlug('business', OFF, 'en')).not.toBeNull();
    expect((await getAllBlogSlugs()).map((s) => s.slug)).toContain(OFF);
    expect(slugsOf((await getSimilarTopicPosts('en')).business)).toContain(OFF);
    expect(
      getTutorialArticles('business', 'en').flatMap((c) =>
        c.articles.map((a) => a.slug),
      ),
    ).toContain(OFF);
  });

  it('keeps links to it', async () => {
    const pillar = getPillarPage('ai-salon-software', 'en')!;
    expect(unlinkHiddenDeep(pillar)).toEqual(pillar);
  });
});
