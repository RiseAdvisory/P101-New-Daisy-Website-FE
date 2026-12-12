import { blogPostsByUserType } from '@/lib/constants/blog/blogData';
import {
  dropHiddenLines,
  isHiddenLink,
  isReleased,
  isShown,
  unlinkHidden,
  unlinkHiddenDeep,
} from '..';

// One real post switched off; the rest of the table as it is.
jest.mock('../releases', () => {
  const { releases } = jest.requireActual('../releases');
  return {
    releases: {
      ...releases,
      blog: {
        ...releases.blog,
        'ai-scheduling-saves-salon-owners-time': false,
      },
    },
  };
});

const OFF = 'ai-scheduling-saves-salon-owners-time';
const RELEASED = 'white-label-salon-booking';
const MISSING = 'post-that-is-not-in-the-table';
const { releases } = jest.requireActual(
  '../releases',
) as typeof import('../releases');

afterEach(() => {
  delete process.env.SHOW_UNRELEASED_CONTENT;
});

function asStaging() {
  process.env.SHOW_UNRELEASED_CONTENT = 'true';
}

describe('the release table', () => {
  const slugs = new Set(
    Object.values(blogPostsByUserType)
      .flat()
      .map((p) => p.attributes.slug),
  );

  it('has a switch for every blog post, so each one is a decision', () => {
    const missing = Array.from(slugs).filter(
      (slug) => !(slug in releases.blog),
    );
    expect(missing).toEqual([]);
  });

  it('only has switches for blog posts that exist', () => {
    const stale = Object.keys(releases.blog).filter((slug) => !slugs.has(slug));
    expect(stale).toEqual([]);
  });
});

describe('isReleased / isShown', () => {
  it('follows the switch', () => {
    expect(isReleased('blog', RELEASED)).toBe(true);
    expect(isShown('blog', RELEASED)).toBe(true);
    expect(isReleased('blog', OFF)).toBe(false);
    expect(isShown('blog', OFF)).toBe(false);
  });

  it('counts an item missing from the table as switched off', () => {
    expect(isReleased('blog', MISSING)).toBe(false);
    expect(isShown('blog', MISSING)).toBe(false);
  });

  it('ignores properties every object has', () => {
    expect(isReleased('blog', 'constructor')).toBe(false);
    expect(isReleased('blog', 'toString')).toBe(false);
  });

  it('shows everything on staging, but still reports the switch', () => {
    asStaging();
    expect(isShown('blog', OFF)).toBe(true);
    expect(isShown('blog', MISSING)).toBe(true);
    expect(isReleased('blog', OFF)).toBe(false);
  });
});

describe('isHiddenLink', () => {
  it.each([
    `/en/resources/blog/business/${OFF}`,
    `/ar/resources/blog/professional/${OFF}`,
    `/resources/blog/business/${OFF}`,
    `/en/resources/blog/business/${OFF}/`,
    `/en/resources/blog/business/${OFF}?ref=x#part`,
    `https://www.jointhedaisy.com/en/resources/blog/business/${OFF}`,
    `https://jointhedaisy.com/resources/blog/business/${OFF}`,
  ])('hides %s', (href) => {
    expect(isHiddenLink(href)).toBe(true);
  });

  it.each([
    `/en/resources/blog/business/${RELEASED}`,
    `https://www.jointhedaisy.com/en/resources/blog/business/${RELEASED}`,
    '/en/resources/blog-post',
    '/en/resources/blog/business',
    `https://example.com/en/resources/blog/business/${OFF}`,
    `//example.com/resources/blog/business/${OFF}`,
    // Not a post at all: a broken link, which the switch leaves alone.
    `/en/resources/blog/business/${MISSING}`,
    '#faq',
    'mailto:hello@example.com',
    '',
  ])('keeps %s', (href) => {
    expect(isHiddenLink(href)).toBe(false);
  });

  it('hides nothing on staging', () => {
    asStaging();
    expect(isHiddenLink(`/en/resources/blog/business/${OFF}`)).toBe(false);
  });
});

describe('unlinkHidden', () => {
  const hidden = `<a class="link" href="/en/resources/blog/business/${OFF}" target="_blank">our <strong>new</strong> guide</a>`;
  const live = `<a href='/en/resources/blog/business/${RELEASED}'>white-label booking</a>`;

  it('turns links to hidden posts into their text and leaves other links alone', () => {
    expect(unlinkHidden(`<p>Read ${hidden} and ${live}.</p>`)).toBe(
      `<p>Read our <strong>new</strong> guide and ${live}.</p>`,
    );
  });

  it('changes nothing on staging', () => {
    asStaging();
    expect(unlinkHidden(hidden)).toBe(hidden);
  });

  it('works through nested content', () => {
    const content = {
      intro: hidden,
      sections: [{ body: live, order: 1 }],
      draft: false,
    };
    expect(unlinkHiddenDeep(content)).toEqual({
      intro: 'our <strong>new</strong> guide',
      sections: [{ body: live, order: 1 }],
      draft: false,
    });
  });
});

describe('dropHiddenLines', () => {
  const text = [
    '# The Daisy',
    `- [New guide](https://www.jointhedaisy.com/en/resources/blog/business/${OFF}): soon`,
    `- [White-label](https://www.jointhedaisy.com/en/resources/blog/business/${RELEASED}): live`,
    `- https://www.jointhedaisy.com/en/resources/blog/business/${OFF}`,
    `- [Relative](/en/resources/blog/business/${OFF})`,
    '- [Pricing](https://www.jointhedaisy.com/en/pricing/business)',
  ].join('\n');

  it('leaves out every line that links to a hidden post', () => {
    expect(dropHiddenLines(text)).toBe(
      [
        '# The Daisy',
        `- [White-label](https://www.jointhedaisy.com/en/resources/blog/business/${RELEASED}): live`,
        '- [Pricing](https://www.jointhedaisy.com/en/pricing/business)',
      ].join('\n'),
    );
  });

  it('keeps every line on staging', () => {
    asStaging();
    expect(dropHiddenLines(text)).toBe(text);
  });
});

describe('links to blog posts', () => {
  // Places whose links to blog posts go through the release switch: post
  // bodies (getBlogPostBySlug), pillar pages (PillarPageTemplate) and the
  // tutorials catalog (getTutorialArticles).
  const COVERED = [
    'src/lib/constants/blog/articles/',
    'src/lib/constants/pillars/',
    'src/lib/constants/tutorials/',
    'src/lib/release/',
  ];

  it('appear only where the release switch can hide them', () => {
    const fs = jest.requireActual('fs') as typeof import('fs');
    const path = jest.requireActual('path') as typeof import('path');
    const root = path.join(process.cwd(), 'src');
    const slugs = new Set(Object.keys(releases.blog));

    const files: string[] = [];
    const walk = (dir: string) => {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) {
          if (entry.name !== '__tests__' && entry.name !== '__fixtures__')
            walk(full);
        } else if (/\.tsx?$/.test(entry.name)) {
          files.push(full);
        }
      }
    };
    walk(root);

    const uncovered = files
      .map((file) => path.relative(process.cwd(), file))
      .filter((file) => !COVERED.some((dir) => file.startsWith(dir)))
      .flatMap((file) =>
        Array.from(
          fs
            .readFileSync(path.join(process.cwd(), file), 'utf8')
            .matchAll(
              /\/resources\/blog\/(?:customer|business|professional)\/([a-z0-9-]+)/g,
            ),
        )
          .filter((match) => slugs.has(match[1]))
          .map((match) => `${file}: ${match[0]}`),
      );

    // A link listed here stays live on the public site even when its post is
    // switched off. Filter it with isShown or isHiddenLink from src/lib/release.
    expect(uncovered).toEqual([]);
  });

  it('point at posts that exist, under the right persona', () => {
    const fs = jest.requireActual('fs') as typeof import('fs');
    const path = jest.requireActual('path') as typeof import('path');
    const posts = new Set(
      Object.entries(blogPostsByUserType).flatMap(([userType, list]) =>
        list.map((post) => `${userType}/${post.attributes.slug}`),
      ),
    );

    const files: string[] = [
      path.join(process.cwd(), 'public', 'llms.txt'),
      path.join(process.cwd(), 'public', 'llms-full.txt'),
    ];
    const walk = (dir: string) => {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) {
          if (entry.name !== '__tests__' && entry.name !== '__fixtures__')
            walk(full);
        } else if (/\.tsx?$/.test(entry.name)) {
          files.push(full);
        }
      }
    };
    walk(path.join(process.cwd(), 'src'));

    const broken = files.flatMap((file) =>
      Array.from(
        fs
          .readFileSync(file, 'utf8')
          // Up to the end of the URL, so a slug with stray words in it counts.
          .matchAll(
            /\/resources\/blog\/((?:customer|business|professional)\/[^"'`\s)<>#?/\]]+)/g,
          ),
      )
        .filter((match) => !match[1].includes('${'))
        .filter((match) => !posts.has(match[1]))
        .map((match) => `${path.relative(process.cwd(), file)}: ${match[0]}`),
    );

    // Pillar guides live at /<locale>/<slug>, not under /resources/blog/.
    expect([...new Set(broken)]).toEqual([]);
  });
});
