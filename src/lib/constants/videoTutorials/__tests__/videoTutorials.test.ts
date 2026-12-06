import { readFileSync } from 'fs';
import { join } from 'path';
import {
  answerSummary,
  clockDuration,
  getRelatedVideos,
  getVideoTutorial,
  getVideosByTopic,
  howToTitle,
  isoDuration,
  videoTopics,
  videoTutorials,
} from '..';

const YOUTUBE_ID = /^[A-Za-z0-9_-]{11}$/;
const EM_DASH = /—/;

describe('video tutorial data (generated from the Explainers repo)', () => {
  it('has videos, each with a unique page slug', () => {
    expect(videoTutorials.length).toBeGreaterThan(0);
    const slugs = videoTutorials.map((v) => v.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const slug of slugs) expect(slug).toMatch(/^[a-z0-9-]{1,120}$/);
  });

  it('links each video to its /watch key and a YouTube id: the folder name, plus -ipad for the iPad video', () => {
    for (const v of videoTutorials) {
      expect({ slug: v.slug, link: v.phone.link }).toEqual({
        slug: v.slug,
        link: v.slug,
      });
      expect(v.phone.videoId).toMatch(YOUTUBE_ID);
      if (v.tablet) {
        expect({ slug: v.slug, link: v.tablet.link }).toEqual({
          slug: v.slug,
          link: `${v.slug}-ipad`,
        });
        expect(v.tablet.videoId).toMatch(YOUTUBE_ID);
      }
    }
  });

  it('keeps the storyboard rules: a question, an answer line, at least one step and a closing line', () => {
    for (const v of videoTutorials) {
      expect({ slug: v.slug, question: v.question.endsWith('?') }).toEqual({
        slug: v.slug,
        question: true,
      });
      expect({
        slug: v.slug,
        answer: v.answer.startsWith('In The Daisy app, you can'),
      }).toEqual({ slug: v.slug, answer: true });
      expect({ slug: v.slug, steps: v.steps.length > 0 }).toEqual({
        slug: v.slug,
        steps: true,
      });
      expect({ slug: v.slug, done: v.done.includes('The Daisy app') }).toEqual({
        slug: v.slug,
        done: true,
      });
    }
  });

  it('has a transcript that is the narration in order: answer, why, steps, proof, closing line', () => {
    for (const v of videoTutorials) {
      const expected = [
        v.answer,
        ...v.why,
        ...v.steps.map((s) => s.say),
        ...(v.proof ? [v.proof] : []),
        v.done,
      ];
      expect({ slug: v.slug, transcript: v.transcript }).toEqual({
        slug: v.slug,
        transcript: expected,
      });
    }
  });

  it('has no em dashes in anything shown on the page', () => {
    for (const v of videoTutorials) {
      const shown = [
        v.title,
        v.question,
        ...v.transcript,
        ...v.steps.map((s) => s.caption),
        ...(v.tablet?.transcript ?? []),
      ];
      expect({
        slug: v.slug,
        emDash: shown.some((s) => EM_DASH.test(s)),
      }).toEqual({ slug: v.slug, emDash: false });
    }
  });

  it('puts every video in a topic that exists, and every topic has videos', () => {
    const topicSlugs = new Set(videoTopics.map((t) => t.slug));
    for (const v of videoTutorials) expect(topicSlugs.has(v.topic)).toBe(true);
    for (const g of getVideosByTopic())
      expect({ topic: g.topic.slug, videos: g.videos.length > 0 }).toEqual({
        topic: g.topic.slug,
        videos: true,
      });
  });

  it('dates every upload and gives it a length', () => {
    for (const v of videoTutorials) {
      expect(Number.isNaN(Date.parse(v.phone.publishedAt))).toBe(false);
      expect(v.phone.seconds).toBeGreaterThan(0);
    }
  });
});

describe('video tutorial helpers', () => {
  it('turns a title into a how-to heading', () => {
    expect(howToTitle('Filter your bookings by date and status')).toBe(
      'How to filter your bookings by date and status',
    );
    expect(howToTitle('Google Calendar sync')).toBe(
      'How to Google Calendar sync',
    );
  });

  it('drops the fixed opening of the answer line for a card', () => {
    expect(
      answerSummary(
        'In The Daisy app, you can book an appointment in a few taps.',
      ),
    ).toBe('Book an appointment in a few taps.');
    expect(answerSummary('Something else.')).toBe('Something else.');
  });

  it('formats lengths for structured data and for cards', () => {
    expect(isoDuration(45)).toBe('PT45S');
    expect(isoDuration(83)).toBe('PT1M23S');
    expect(isoDuration(120)).toBe('PT2M');
    expect(isoDuration(undefined)).toBeUndefined();
    expect(clockDuration(45)).toBe('0:45');
    expect(clockDuration(83)).toBe('1:23');
  });

  it('suggests other videos from the same topic, never the video itself', () => {
    const video = videoTutorials[0];
    const related = getRelatedVideos(video);
    expect(related.length).toBeGreaterThan(0);
    for (const r of related) {
      expect(r.topic).toBe(video.topic);
      expect(r.slug).not.toBe(video.slug);
    }
    expect(getVideoTutorial('no-such-video')).toBeUndefined();
  });
});

describe('llms-full.txt video tutorial list', () => {
  const text = readFileSync(
    join(process.cwd(), 'public/llms-full.txt'),
    'utf8',
  );
  const start = text.indexOf('<!-- video-tutorials:start');
  const end = text.indexOf('<!-- video-tutorials:end -->');
  const block = text.slice(start, end);

  it('lists every video once, with the heading the page uses and its answer line', () => {
    expect(start).toBeGreaterThan(-1);
    expect(end).toBeGreaterThan(start);
    for (const v of videoTutorials) {
      const line = `- [${howToTitle(v.title)}](https://www.jointhedaisy.com/en/resources/video-tutorials/${v.slug}): ${v.answer}`;
      expect({
        slug: v.slug,
        listed: block.split('\n').filter((l) => l === line).length,
      }).toEqual({ slug: v.slug, listed: 1 });
    }
  });
});
