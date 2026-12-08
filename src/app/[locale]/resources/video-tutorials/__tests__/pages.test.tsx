import { render, screen } from '@testing-library/react';
import { getAll } from '@vercel/global-config';
import { redirect, notFound } from 'next/navigation';
import VideoTutorialsPage, { generateMetadata as hubMetadata } from '../page';
import VideoTutorialPage, {
  generateMetadata,
  generateStaticParams,
} from '../[slug]/page';
import {
  videoCourses,
  videoTutorials,
  howToTitle,
} from '@/lib/constants/videoTutorials';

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
const withTablet = videoTutorials.find((v) => v.tablet)!;
const phoneOnly = videoTutorials.find((v) => !v.tablet)!;

function jsonLd(container: HTMLElement): Record<string, unknown>[] {
  return Array.from(
    container.querySelectorAll('script[type="application/ld+json"]'),
  ).map((s) => JSON.parse(s.textContent ?? '{}'));
}

describe('/resources/video-tutorials/[slug]', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockGetAll.mockResolvedValue({});
  });

  it('has a page for every video and every onboarding course', () => {
    expect(generateStaticParams()).toHaveLength(
      videoTutorials.length + videoCourses.length,
    );
  });

  it('shows the question as a how-to heading, the answer, the steps and the full transcript', async () => {
    const { container } = render(
      await VideoTutorialPage({
        params: { locale: 'en', slug: phoneOnly.slug },
      }),
    );
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
      howToTitle(phoneOnly.title),
    );
    expect(
      container.querySelector('[data-geo-answer="true"]')?.textContent,
    ).toContain(phoneOnly.answer);
    for (const step of phoneOnly.steps)
      expect(screen.getAllByText(step.caption).length).toBeGreaterThan(0);
    const transcript = screen.getByRole('heading', {
      name: 'Transcript',
    }).parentElement!;
    for (const line of phoneOnly.transcript)
      expect(transcript).toHaveTextContent(line);
  });

  it('embeds the current upload from the link store, on the privacy-enhanced YouTube domain', async () => {
    mockGetAll.mockResolvedValue({ [phoneOnly.phone.link]: 'CurrentId_9' });
    const { container } = render(
      await VideoTutorialPage({
        params: { locale: 'en', slug: phoneOnly.slug },
      }),
    );
    const frames = container.querySelectorAll('iframe');
    expect(frames).toHaveLength(1);
    expect(frames[0].getAttribute('src')).toBe(
      'https://www.youtube-nocookie.com/embed/CurrentId_9?rel=0',
    );
    const video = jsonLd(container).find((s) => s['@type'] === 'VideoObject')!;
    expect(video.embedUrl).toBe(
      'https://www.youtube-nocookie.com/embed/CurrentId_9?rel=0',
    );
    expect(video.thumbnailUrl).toEqual([
      'https://i.ytimg.com/vi/CurrentId_9/hqdefault.jpg',
    ]);
  });

  it('puts the video before the title in the HTML, so a phone opens on it', async () => {
    const { container } = render(
      await VideoTutorialPage({
        params: { locale: 'en', slug: phoneOnly.slug },
      }),
    );
    const player = container.querySelector('iframe')!;
    const title = screen.getByRole('heading', { level: 1 });
    expect(
      title.compareDocumentPosition(player) & Node.DOCUMENT_POSITION_PRECEDING,
    ).toBeTruthy();
  });

  it('opens on the phone video on a phone, and on the iPad and desktop video on a bigger screen', async () => {
    const { container } = render(
      await VideoTutorialPage({
        params: { locale: 'en', slug: withTablet.slug },
      }),
    );
    const [phone, wide] = Array.from(container.querySelectorAll('iframe'));
    expect(phone.getAttribute('src')).toContain(withTablet.phone.videoId);
    expect(wide.getAttribute('src')).toContain(withTablet.tablet!.videoId);
    // A phone gets the HTML order: its video first, above the title.
    const title = screen.getByRole('heading', { level: 1 });
    expect(
      title.compareDocumentPosition(phone) & Node.DOCUMENT_POSITION_PRECEDING,
    ).toBeTruthy();
    // From 640px wide (iPads and computers) CSS puts the wide video at the top and the phone
    // video at the bottom. jsdom does no layout, so this checks the classes that do it.
    const phoneSection = phone.closest('section')!;
    const wideSection = wide.closest('section')!;
    expect(phoneSection.parentElement).toBe(wideSection.parentElement);
    expect(phoneSection.parentElement).toHaveClass('flex', 'flex-col');
    expect(wideSection).toHaveClass('sm:order-first');
    expect(phoneSection).toHaveClass('sm:order-last');
    // Both transcripts stay on the page.
    const transcript = screen.getByRole('heading', {
      name: 'Transcript',
    }).parentElement!;
    for (const line of [
      ...withTablet.transcript,
      ...withTablet.tablet!.transcript,
    ])
      expect(transcript).toHaveTextContent(line);
  });

  it('marks the page up as a video, a how-to and a breadcrumb, with the transcript in the video data', async () => {
    const { container } = render(
      await VideoTutorialPage({
        params: { locale: 'en', slug: phoneOnly.slug },
      }),
    );
    const types = jsonLd(container).map((s) => s['@type']);
    expect(types).toEqual(
      expect.arrayContaining(['VideoObject', 'HowTo', 'BreadcrumbList']),
    );
    const video = jsonLd(container).find((s) => s['@type'] === 'VideoObject')!;
    expect(video.transcript).toBe(phoneOnly.transcript.join(' '));
    expect(video.uploadDate).toBe(phoneOnly.phone.publishedAt);
    expect(video.url).toBe(
      `https://www.jointhedaisy.com/en/resources/video-tutorials/${phoneOnly.slug}`,
    );
  });

  it('adds the iPad and desktop video, loaded lazily, when there is one', async () => {
    const { container } = render(
      await VideoTutorialPage({
        params: { locale: 'en', slug: withTablet.slug },
      }),
    );
    const frames = container.querySelectorAll('iframe');
    expect(frames).toHaveLength(2);
    expect(frames[1].getAttribute('src')).toContain(withTablet.tablet!.videoId);
    expect(frames[1].getAttribute('loading')).toBe('lazy');
    expect(
      jsonLd(container).filter((s) => s['@type'] === 'VideoObject'),
    ).toHaveLength(2);
  });

  it('shows the permanent /watch link for sharing', async () => {
    render(
      await VideoTutorialPage({
        params: { locale: 'en', slug: phoneOnly.slug },
      }),
    );
    expect(
      screen.getByRole('link', {
        name: `jointhedaisy.com/watch/${phoneOnly.slug}`,
      }),
    ).toHaveAttribute(
      'href',
      `https://www.jointhedaisy.com/watch/${phoneOnly.slug}`,
    );
  });

  it('sends the Arabic address to the English page, because the videos are in English', async () => {
    await expect(
      VideoTutorialPage({ params: { locale: 'ar', slug: phoneOnly.slug } }),
    ).rejects.toThrow(
      `REDIRECT /en/resources/video-tutorials/${phoneOnly.slug}`,
    );
    expect(redirect).toHaveBeenCalled();
  });

  it('is Not found for a video that does not exist', async () => {
    await expect(
      VideoTutorialPage({ params: { locale: 'en', slug: 'no-such-video' } }),
    ).rejects.toThrow('NOT_FOUND');
    expect(notFound).toHaveBeenCalled();
  });

  it('has English-only alternates and a how-to title', async () => {
    const meta = await generateMetadata({ params: { slug: phoneOnly.slug } });
    expect(meta.title).toBe(
      `${howToTitle(phoneOnly.title)} | The Daisy app video`,
    );
    expect(String(meta.description).length).toBeLessThanOrEqual(160);
    expect(meta.alternates?.canonical).toBe(
      `https://www.jointhedaisy.com/en/resources/video-tutorials/${phoneOnly.slug}`,
    );
    expect(Object.keys(meta.alternates?.languages ?? {})).toEqual([
      'en',
      'x-default',
    ]);
  });
});

describe('/resources/video-tutorials', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockGetAll.mockResolvedValue({});
  });

  it('links to every video page, grouped by topic', async () => {
    const { container } = render(
      await VideoTutorialsPage({ params: { locale: 'en' } }),
    );
    for (const v of videoTutorials) {
      expect(
        container.querySelector(
          `a[href="/en/resources/video-tutorials/${v.slug}"]`,
        ),
      ).not.toBeNull();
    }
    const list = jsonLd(container).find((s) => s['@type'] === 'ItemList')!;
    expect(list.numberOfItems).toBe(
      videoTutorials.length + videoCourses.length,
    );
  });

  it('sends the Arabic address to the English page', async () => {
    await expect(
      VideoTutorialsPage({ params: { locale: 'ar' } }),
    ).rejects.toThrow('REDIRECT /en/resources/video-tutorials');
  });

  it('has English-only alternates', () => {
    const meta = hubMetadata();
    expect(meta.alternates?.canonical).toBe(
      'https://www.jointhedaisy.com/en/resources/video-tutorials',
    );
    expect(Object.keys(meta.alternates?.languages ?? {})).toEqual([
      'en',
      'x-default',
    ]);
  });
});
