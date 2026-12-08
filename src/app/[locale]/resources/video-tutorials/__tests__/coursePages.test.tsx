import { fireEvent, render, screen, within } from '@testing-library/react';
import { getAll } from '@vercel/global-config';
import VideoTutorialsPage from '../page';
import VideoTutorialPage, {
  generateMetadata,
  generateStaticParams,
} from '../[slug]/page';
import { startFromQuery } from '@/components/videoTutorials/VideoCoursePage';
import {
  getVideoCourse,
  type VideoCourse,
} from '@/lib/constants/videoTutorials';
import sitemap from '@/app/sitemap';

// The site's data as the sync script writes it from the test fixture: the receptionist course
// (with a made-up published block), the unpublished staff course and two short videos.
jest.mock(
  '@/lib/constants/videoTutorials/videoTutorials.json',
  () =>
    jest
      .requireActual('@/lib/constants/videoTutorials/__fixtures__/syncFixture')
      .syncFixture().data,
);
jest.mock('@vercel/global-config', () => ({ getAll: jest.fn() }));
jest.mock('next/navigation', () => ({
  redirect: jest.fn((url: string) => {
    throw new Error(`REDIRECT ${url}`);
  }),
  notFound: jest.fn(() => {
    throw new Error('NOT_FOUND');
  }),
}));

const mockGetAll = getAll as jest.Mock;
const SLUG = 'onboarding-receptionist';
const PAGE = `https://www.jointhedaisy.com/en/resources/video-tutorials/${SLUG}`;
const course = getVideoCourse(SLUG) as VideoCourse;

function jsonLd(container: HTMLElement): Record<string, any>[] {
  return Array.from(
    container.querySelectorAll('script[type="application/ld+json"]'),
  ).map((s) => JSON.parse(s.textContent ?? '{}'));
}

async function renderCourse(t?: string) {
  return render(
    await VideoTutorialPage({
      params: { locale: 'en', slug: SLUG },
      searchParams: t ? { t } : {},
    }),
  );
}

function chapterList() {
  return within(
    screen.getByRole('heading', { name: 'Chapters' }).parentElement!,
  );
}

describe('/resources/video-tutorials/onboarding-<role>', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockGetAll.mockResolvedValue({});
  });

  it('has a page for the published course only', () => {
    const slugs = generateStaticParams().map((p) => p.slug);
    expect(slugs).toContain(SLUG);
    expect(slugs).not.toContain('onboarding-staff');
  });

  it('shows the title, the question and the length', async () => {
    await renderCourse();
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
      'Get started as a receptionist',
    );
    expect(
      screen.getByText(
        'How do I get started as a receptionist in The Daisy app?',
      ),
    ).toBeInTheDocument();
    expect(screen.getByText(/Length 8:37/)).toHaveTextContent('19 chapters');
  });

  it('puts the video before the title in the HTML, so a phone opens on it', async () => {
    const { container } = await renderCourse();
    const player = container.querySelector('iframe')!;
    const title = screen.getByRole('heading', { level: 1 });
    expect(
      title.compareDocumentPosition(player) & Node.DOCUMENT_POSITION_PRECEDING,
    ).toBeTruthy();
  });

  it('lists every chapter with its start as m:ss, in order', async () => {
    await renderCourse();
    const titles = chapterList()
      .getAllByRole('heading', { level: 3 })
      .map((h) => h.textContent);
    expect(titles).toHaveLength(19);
    expect(titles[0]).toBe('Play from 0:00Welcome');
    expect(titles[1]).toBe('Play from 0:15Get around the app');
    expect(titles[4]).toBe('Play from 1:49Choose your footer tabs');
    expect(titles[18]).toBe("Play from 8:24What's next");
  });

  it('plays the video from a chapter when it is tapped', async () => {
    mockGetAll.mockResolvedValue({ [SLUG]: 'LiveCourse1' });
    const { container } = await renderCourse();
    const player = container.querySelector('iframe')!;
    expect(player.getAttribute('src')).toBe(
      'https://www.youtube-nocookie.com/embed/LiveCourse1?rel=0',
    );
    const chapter = chapterList().getByRole('link', {
      name: 'Play from 3:54 Book an appointment',
    });
    // Without JavaScript the link opens the page at that second.
    expect(chapter).toHaveAttribute('href', '?t=234#course-player');
    fireEvent.click(chapter);
    expect(player.getAttribute('src')).toBe(
      'https://www.youtube-nocookie.com/embed/LiveCourse1?rel=0&start=234&autoplay=1',
    );
  });

  it('starts the player at ?t=, so a chapter link works without JavaScript', async () => {
    const { container } = await renderCourse('377');
    expect(container.querySelector('iframe')!.getAttribute('src')).toBe(
      'https://www.youtube-nocookie.com/embed/FixtureRcp1?rel=0&start=377',
    );
    expect(startFromQuery('64s', 517)).toBe(64);
    expect(startFromQuery('0', 517)).toBeUndefined();
    expect(startFromQuery('9999', 517)).toBeUndefined();
    expect(startFromQuery('1e3', 517)).toBeUndefined();
    expect(startFromQuery(undefined, 517)).toBeUndefined();
  });

  it("shows each chapter's steps, without the opening line that repeats its title", async () => {
    await renderCourse();
    const book = chapterList()
      .getByRole('link', { name: 'Play from 3:54 Book an appointment' })
      .closest('li')!;
    const steps = within(book)
      .getAllByRole('listitem')
      .map((li) => li.textContent);
    expect(steps).toEqual([
      'Tap + then New Appointment',
      'Select your client',
      'Choose the service',
      'Specialist, date & time',
      'Tap Confirm & Close',
    ]);
  });

  it("links a chapter that reuses a short video to that video's page", async () => {
    await renderCourse();
    const links = chapterList().getAllByRole('link', {
      name: /^Watch this step on its own/,
    });
    expect(links.map((l) => l.getAttribute('href'))).toEqual([
      '/en/resources/video-tutorials/go-to-another-day-on-your-calendar',
      '/en/resources/video-tutorials/create-an-appointment',
    ]);
    // The screen reader text names the short video (jsdom adds a space before the colon).
    expect(links[1]).toHaveAccessibleName(
      /^Watch this step on its own ?: How to create an appointment$/,
    );
    // add-a-new-client is reused too, but has no page in the fixture, so its chapter has no link.
    const addClient = chapterList()
      .getByRole('link', { name: 'Play from 4:21 Add a new client' })
      .closest('li')!;
    expect(within(addClient).queryByText(/Watch this step/)).toBeNull();
  });

  it('shows the transcript word for word', async () => {
    await renderCourse();
    const transcript = screen.getByRole('heading', {
      name: 'Transcript',
    }).parentElement!;
    // One paragraph per chapter, after "What the video says, word for word."
    const paragraphs = Array.from(transcript.querySelectorAll('p'))
      .slice(1)
      .map((p) => p.textContent);
    expect(paragraphs).toEqual(
      course.chapters.map((ch) => ch.steps.map((s) => s.say).join(' ')),
    );
    expect(paragraphs.join(' ')).toBe(course.transcript.join(' '));
  });

  it('shows the permanent /watch link for sharing', async () => {
    await renderCourse();
    expect(
      screen.getByRole('link', {
        name: 'jointhedaisy.com/watch/onboarding-receptionist',
      }),
    ).toHaveAttribute(
      'href',
      'https://www.jointhedaisy.com/watch/onboarding-receptionist',
    );
  });

  it('marks the page up as a video with its transcript and a clip per chapter', async () => {
    const { container } = await renderCourse();
    const video = jsonLd(container).find((s) => s['@type'] === 'VideoObject')!;
    expect(video.name).toBe('Get started as a receptionist');
    expect(video.duration).toBe('PT8M37S');
    expect(video.transcript).toBe(course.transcript.join(' '));
    expect(video.hasPart).toHaveLength(19);
    expect(video.hasPart[1]).toEqual({
      '@type': 'Clip',
      name: 'Get around the app',
      startOffset: 15,
      endOffset: 42,
      url: `${PAGE}?t=15`,
    });
    expect(video.hasPart[18].endOffset).toBe(517);
    expect(jsonLd(container).some((s) => s['@type'] === 'BreadcrumbList')).toBe(
      true,
    );
  });

  it("takes its title and description from the course's title and question", async () => {
    const meta = await generateMetadata({ params: { slug: SLUG } });
    expect(meta.title).toBe(
      'Get started as a receptionist | The Daisy app video',
    );
    expect(meta.description).toBe(
      'How do I get started as a receptionist in The Daisy app? A 9-minute video in 19 chapters, with the steps and a full transcript.',
    );
    expect(meta.alternates?.canonical).toBe(PAGE);
    expect(Object.keys(meta.alternates?.languages ?? {})).toEqual([
      'en',
      'x-default',
    ]);
  });

  it('sends the Arabic address to the English page', async () => {
    await expect(
      VideoTutorialPage({ params: { locale: 'ar', slug: SLUG } }),
    ).rejects.toThrow(`REDIRECT /en/resources/video-tutorials/${SLUG}`);
  });

  it('has no page for the unpublished course', async () => {
    await expect(
      VideoTutorialPage({ params: { locale: 'en', slug: 'onboarding-staff' } }),
    ).rejects.toThrow('NOT_FOUND');
  });

  it('is in the sitemap, English only', async () => {
    const entries = await sitemap();
    const entry = entries.find((e) => e.url === PAGE)!;
    expect(entry).toBeDefined();
    expect(entry.lastModified).toBe(course.phone.publishedAt);
    expect(entry.alternates?.languages).toEqual({ en: PAGE });
    expect(entries.some((e) => e.url.endsWith('/onboarding-staff'))).toBe(
      false,
    );
  });
});

describe('/resources/video-tutorials with a published course', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockGetAll.mockResolvedValue({});
  });

  it('opens with Getting started: one card per published course, before the topics', async () => {
    const { container } = render(
      await VideoTutorialsPage({ params: { locale: 'en' } }),
    );
    const sections = Array.from(container.querySelectorAll('section[id]'));
    expect(sections.map((s) => s.id)).toEqual([
      'getting-started',
      'appointments-and-calendar',
    ]);
    const cards = within(sections[0] as HTMLElement).getAllByRole('link');
    expect(cards.map((c) => c.getAttribute('href'))).toEqual([
      `/en/resources/video-tutorials/${SLUG}`,
    ]);
    expect(cards[0]).toHaveTextContent('Get started as a receptionist');
    expect(cards[0]).toHaveTextContent('19 chapters');
    expect(cards[0]).toHaveTextContent('8:37');
  });

  it('shows Getting started once, with its course count, and no empty topic', async () => {
    const { container } = render(
      await VideoTutorialsPage({ params: { locale: 'en' } }),
    );
    const chips = within(
      screen.getByRole('navigation', { name: 'Video topics' }),
    )
      .getAllByRole('link')
      .map((a) => a.textContent);
    expect(chips).toEqual([
      'Getting started (1)',
      'Appointments and calendar (2)',
    ]);
    expect(
      screen.getAllByRole('heading', { name: 'Getting started' }),
    ).toHaveLength(1);
    for (const section of Array.from(container.querySelectorAll('section[id]')))
      expect(section.querySelectorAll('a').length).toBeGreaterThan(0);
    expect(container.querySelector('a[href$="/onboarding-staff"]')).toBeNull();
  });

  it("lists the course first in the page's ItemList", async () => {
    const { container } = render(
      await VideoTutorialsPage({ params: { locale: 'en' } }),
    );
    const list = jsonLd(container).find((s) => s['@type'] === 'ItemList')!;
    expect(list.numberOfItems).toBe(3);
    expect(list.itemListElement[0]).toEqual({
      '@type': 'ListItem',
      position: 1,
      name: 'Get started as a receptionist',
      url: PAGE,
    });
  });
});
