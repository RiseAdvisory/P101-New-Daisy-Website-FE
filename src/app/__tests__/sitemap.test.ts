jest.mock('@/lib/api/blog', () => ({
  getAllBlogSlugs: jest.fn(async () => []),
}));

import sitemap from '../sitemap';
import { getGlossarySitemapData } from '@/lib/constants/glossary/glossaryData';

describe('sitemap()', () => {
  it('emits the refreshed lastModified for the salon-management-software glossary entries (en + ar)', async () => {
    const entries = await sitemap();
    const matches = entries.filter((e) =>
      e.url.endsWith('/glossary/salon-management-software'),
    );
    expect(matches).toHaveLength(2); // en + ar
    for (const entry of matches) {
      expect(entry.lastModified).toBe('2026-10-19T00:00:00.000Z');
    }
  });

  it('emits the refreshed lastModified for the salon-management-software pillar (en + ar)', async () => {
    const entries = await sitemap();
    const matches = entries.filter(
      (e) =>
        e.url.endsWith('/en/salon-management-software') ||
        e.url.endsWith('/ar/salon-management-software'),
    );
    expect(matches).toHaveLength(2);
    for (const entry of matches) {
      expect(entry.lastModified).toBe('2026-10-10T00:00:00.000Z');
    }
  });

  it('falls back to the default content date for glossary pages without a per-entry lastUpdated', async () => {
    const entries = await sitemap();
    // Every glossary entry is dated today, so check the rule on any undated
    // entry that is added later, and on the undated glossary index.
    for (const { slug, lastUpdated } of getGlossarySitemapData()) {
      if (lastUpdated) continue;
      const entry = entries.find((e) => e.url.endsWith(`/en/glossary/${slug}`));
      expect(entry?.lastModified).toBe('2026-03-17T00:00:00.000Z');
    }
    const index = entries.find((e) => e.url === 'https://www.jointhedaisy.com/en/glossary');
    expect(index?.lastModified).toBe('2026-03-17T00:00:00.000Z');
  });

  it('still includes hreflang alternates for the refreshed URLs', async () => {
    const entries = await sitemap();
    const en = entries.find(
      (e) => e.url === 'https://www.jointhedaisy.com/en/glossary/salon-management-software',
    );
    expect(en).toBeDefined();
    expect(en?.alternates?.languages).toEqual({
      en: 'https://www.jointhedaisy.com/en/glossary/salon-management-software',
      ar: 'https://www.jointhedaisy.com/ar/glossary/salon-management-software',
    });
  });
});

describe('sitemap() — ROUTE_LAST_UPDATED per-route overrides', () => {
  it.each([
    '/business',
    '/professional',
    '/get-the-app',
  ])(
    '%s emits the per-route override date instead of the bucket fallback',
    async (route) => {
      const entries = await sitemap();
      const matches = entries.filter(
        (e) =>
          e.url === `https://www.jointhedaisy.com/en${route}` ||
          e.url === `https://www.jointhedaisy.com/ar${route}`,
      );
      expect(matches).toHaveLength(2); // en + ar
      for (const entry of matches) {
        // Must NOT be the legacy hardcoded constant.
        expect(entry.lastModified).not.toBe('2026-03-17T00:00:00.000Z');
        // Must be a valid ISO 8601 date string.
        expect(typeof entry.lastModified).toBe('string');
        expect(entry.lastModified).toMatch(
          /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/,
        );
        // Must parse to a real Date.
        expect(Number.isNaN(new Date(entry.lastModified as string).valueOf())).toBe(
          false,
        );
      }
    },
  );

  it('routes NOT listed in ROUTE_LAST_UPDATED still emit the legacy bucket fallback', async () => {
    const entries = await sitemap();
    // /about has no override and uses STATIC_CONTENT_DATE.
    const about = entries.find(
      (e) => e.url === 'https://www.jointhedaisy.com/en/about',
    );
    expect(about).toBeDefined();
    expect(about?.lastModified).toBe('2026-03-17T00:00:00.000Z');
  });

  it('legal pages still use the LEGAL_DATE fallback', async () => {
    const entries = await sitemap();
    const privacy = entries.find(
      (e) => e.url === 'https://www.jointhedaisy.com/en/privacy-policy',
    );
    expect(privacy).toBeDefined();
    expect(privacy?.lastModified).toBe('2026-01-01T00:00:00.000Z');
  });

  it('routes with per-entry data (glossary/pillars) keep their data-layer dates and are NOT touched by the route map', async () => {
    const entries = await sitemap();
    // Salon-management-software glossary entry was bumped to 2026-10-19 when its payment-processing wording was standardised.
    const glossary = entries.find(
      (e) =>
        e.url === 'https://www.jointhedaisy.com/en/glossary/salon-management-software',
    );
    expect(glossary?.lastModified).toBe('2026-10-19T00:00:00.000Z');
    // Pillar version of same slug also uses its own per-pillar date.
    const pillar = entries.find(
      (e) => e.url === 'https://www.jointhedaisy.com/en/salon-management-software',
    );
    expect(pillar?.lastModified).toBe('2026-10-10T00:00:00.000Z');
  });
});

describe('sitemap() — dates follow the content', () => {
  const { getAllBlogSlugs } = jest.requireMock('@/lib/api/blog') as {
    getAllBlogSlugs: jest.Mock;
  };
  const { COMPARISON_LAST_UPDATED } = jest.requireActual(
    '@/lib/constants/competitors/comparisonLastUpdated',
  ) as typeof import('@/lib/constants/competitors/comparisonLastUpdated');
  const { RELEASE_NOTES } = jest.requireActual(
    '@/lib/constants/updates/releaseNotes',
  ) as typeof import('@/lib/constants/updates/releaseNotes');

  const at = (entries: Awaited<ReturnType<typeof sitemap>>, path: string) =>
    entries.filter(
      (e) =>
        e.url === `https://www.jointhedaisy.com/en${path}` ||
        e.url === `https://www.jointhedaisy.com/ar${path}`,
    );

  it('gives every comparison and alternatives page the date shown on the page', async () => {
    const entries = await sitemap();
    for (const [key, date] of Object.entries(COMPARISON_LAST_UPDATED)) {
      const matches = at(entries, `/${key}`);
      expect({ key, count: matches.length }).toEqual({ key, count: 2 });
      for (const e of matches) {
        expect({ key, lastModified: e.lastModified }).toEqual({ key, lastModified: `${date}T00:00:00.000Z` });
      }
    }
  });

  it('dates a blog post by its later revision when it has one', async () => {
    getAllBlogSlugs.mockResolvedValueOnce([
      { userType: 'business', slug: 'revised', locale: 'en', publishedAt: '2026-04-01T05:00:00.000Z', updatedAt: '2026-09-01T05:00:00.000Z' },
      { userType: 'business', slug: 'untouched', locale: 'en', publishedAt: '2026-04-01T05:00:00.000Z', updatedAt: '2026-04-01T05:00:00.000Z' },
    ]);
    const entries = await sitemap();
    expect(at(entries, '/resources/blog/business/revised')[0].lastModified).toBe('2026-09-01T05:00:00.000Z');
    expect(at(entries, '/resources/blog/business/untouched')[0].lastModified).toBe('2026-04-01T05:00:00.000Z');
  });

  it('moves a blog listing forward when a post is added to it', async () => {
    getAllBlogSlugs.mockResolvedValueOnce([
      { userType: 'business', slug: 'new-post', locale: 'en', publishedAt: '2026-10-04T08:00:00.000Z' },
      { userType: 'professional', slug: 'older-post', locale: 'en', publishedAt: '2026-04-11T05:00:00.000Z' },
    ]);
    const entries = await sitemap();
    expect(at(entries, '/resources/blog-post')[0].lastModified).toBe('2026-10-04T08:00:00.000Z');
    expect(at(entries, '/resources/blog-post/business')[0].lastModified).toBe('2026-10-04T08:00:00.000Z');
    expect(at(entries, '/resources/blog-post/professional')[0].lastModified).toBe('2026-04-11T05:00:00.000Z');
    // No customer posts: the listing keeps the bucket date.
    expect(at(entries, '/resources/blog-post/customer')[0].lastModified).toBe('2026-03-17T00:00:00.000Z');
  });

  it('dates the updates page by its newest visible release note', async () => {
    const newest = RELEASE_NOTES.filter((n) => !n.maintenanceOnly)
      .map((n) => n.date)
      .sort()
      .pop();
    const entries = await sitemap();
    for (const e of at(entries, '/resources/updates')) {
      expect(e.lastModified).toBe(`${newest}T00:00:00.000Z`);
    }
  });
});

describe('sitemap() — 22 November 2026 competitor corrections', () => {
  it('leaves out compare pages that have no competitor record', async () => {
    const entries = await sitemap();
    expect(entries.filter((e) => e.url.includes('/compare/daisy-vs-toast'))).toEqual([]);
  });

  it('dates the hubs and the corrected solutions pages to the correction', async () => {
    const entries = await sitemap();
    for (const route of ['/compare', '/alternative', '/solutions/barbershop-software', '/solutions/med-spa-software']) {
      const matches = entries.filter((e) => e.url.endsWith(`/en${route}`) || e.url.endsWith(`/ar${route}`));
      expect({ route, count: matches.length }).toEqual({ route, count: 2 });
      for (const entry of matches) {
        expect({ route, lastModified: entry.lastModified }).toEqual({ route, lastModified: '2026-11-22T00:00:00.000Z' });
      }
    }
  });
});

describe('sitemap() — video tutorials', () => {
  const { videoTutorials } = jest.requireActual(
    '@/lib/constants/videoTutorials',
  ) as typeof import('@/lib/constants/videoTutorials');

  it('lists the hub and every video page, in English only', async () => {
    const entries = await sitemap();
    const pages = entries.filter((e) => e.url.includes('/resources/video-tutorials'));
    expect(pages).toHaveLength(videoTutorials.length + 1);
    for (const page of pages) {
      expect(page.url.startsWith('https://www.jointhedaisy.com/en/')).toBe(true);
      expect(Object.keys(page.alternates?.languages ?? {})).toEqual(['en']);
    }
  });

  it("dates each video page to its video's latest upload", async () => {
    const entries = await sitemap();
    for (const v of videoTutorials) {
      const entry = entries.find((e) => e.url === `https://www.jointhedaisy.com/en/resources/video-tutorials/${v.slug}`);
      const expected = [v.phone.publishedAt, v.tablet?.publishedAt].filter(Boolean).sort().pop();
      expect({ slug: v.slug, lastModified: entry?.lastModified }).toEqual({ slug: v.slug, lastModified: expected });
    }
  });
});
