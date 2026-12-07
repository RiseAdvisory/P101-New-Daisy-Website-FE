/**
 * @jest-environment node
 */
import { readFileSync } from 'fs';
import { join } from 'path';
import { parse } from 'yaml';
import type { VideoCourse, VideoTopic } from '..';
import { FIXTURE_EXPLAINERS, syncFixture } from '../__fixtures__/syncFixture';

const COURSES = join(FIXTURE_EXPLAINERS, 'courses');
const RECEPTIONIST = join(COURSES, 'onboarding-receptionist');
const readYaml = (file: string) => parse(readFileSync(file, 'utf8'));

/** A chapter's storyboard as the Explainers repo reads it: its own, or the basics one it points to. */
function chapterBoard(folder: string) {
  const own = readYaml(join(RECEPTIONIST, folder, 'storyboard.yaml'));
  return own.basics
    ? {
        ...readYaml(join(COURSES, 'basics', own.basics, 'storyboard.yaml')),
        ...own,
      }
    : own;
}

describe('scripts/sync-video-tutorials.mjs: onboarding courses', () => {
  const { data, stdout, llmsFull } = syncFixture();
  const courses: VideoCourse[] = data.courses;
  const receptionist = courses.find(
    (c) => c.slug === 'onboarding-receptionist',
  )!;
  const courseYaml = readYaml(join(RECEPTIONIST, 'course.yaml'));
  const videoYaml = readYaml(join(RECEPTIONIST, 'video.yaml'));

  it('writes a published course with its role, title, question and upload', () => {
    expect(receptionist).toBeDefined();
    expect(receptionist.role).toBe('receptionist');
    expect(receptionist.title).toBe('Get started as a receptionist');
    expect(receptionist.question).toBe(
      'How do I get started as a receptionist in The Daisy app?',
    );
    expect(receptionist.phone).toEqual({
      videoId: 'FixtureRcp1',
      link: 'onboarding-receptionist',
      publishedAt: '2026-12-08T07:00:00.000Z',
      seconds: 517,
    });
  });

  it('writes the chapters in course.yaml order, each with its start in the published take', () => {
    const take = videoYaml.versions.find(
      (v: { take: string }) => v.take === videoYaml.published.take,
    );
    expect(receptionist.chapters.map((c) => c.slug)).toEqual(
      courseYaml.chapters,
    );
    expect(receptionist.chapters.map((c) => c.start)).toEqual(
      take.chapters.map((c: { start: number }) => c.start),
    );
    expect(receptionist.chapters.map((c) => c.title).slice(0, 3)).toEqual([
      'Welcome',
      'Get around the app',
      'Move between days and views',
    ]);
  });

  it('takes a basics chapter (only "basics: <slug>") from courses/basics', () => {
    const getAround = receptionist.chapters.find(
      (c) => c.slug === 'receptionist-get-around',
    )!;
    const basics = readYaml(join(COURSES, 'basics/get-around/storyboard.yaml'));
    expect(getAround.title).toBe(basics.chapter.en);
    expect(getAround.steps.map((s) => s.say)).toEqual(
      basics.steps.map((s: { say: { en: string } }) => s.say.en),
    );
  });

  it('copies the transcript word for word: every say line of every chapter, in order', () => {
    const expected = courseYaml.chapters.flatMap((folder: string) =>
      chapterBoard(folder).steps.map((s: { say: { en: string } }) => s.say.en),
    );
    expect(receptionist.transcript).toEqual(expected);
    expect(receptionist.transcript).toHaveLength(94);
    expect(receptionist.transcript).toContain(
      'Tap the plus button, then New Appointment.',
    );
    for (const chapter of receptionist.chapters) {
      expect(chapter.steps.map((s) => s.caption)).toEqual(
        chapterBoard(chapter.slug).steps.map(
          (s: { caption: { en: string } }) => s.caption.en,
        ),
      );
    }
  });

  it('names the short video a chapter reuses only when that video has a page', () => {
    const reuses = Object.fromEntries(
      receptionist.chapters.map((c) => [c.slug, c.reuses]),
    );
    // Reused directly, and published in the fixture.
    expect(reuses['receptionist-book-an-appointment']).toBe(
      'create-an-appointment',
    );
    // Reused through its basics chapter, and published in the fixture.
    expect(reuses['receptionist-move-between-days-and-views']).toBe(
      'go-to-another-day-on-your-calendar',
    );
    // Reuses add-a-new-client, which the fixture does not publish.
    expect(reuses['receptionist-add-a-new-client']).toBeNull();
    // Reuses nothing.
    expect(reuses['receptionist-welcome']).toBeNull();
  });

  it('leaves out a course with no published block, and says so', () => {
    expect(courses.map((c) => c.slug)).toEqual(['onboarding-receptionist']);
    expect(stdout).toMatch(/Not published yet, left out:.*onboarding-staff/);
  });

  it('keeps "Getting started" out of the topic list, and names it as the courses\' heading', () => {
    const topics: VideoTopic[] = data.topics;
    expect(topics.map((t) => t.slug)).toEqual(['appointments-and-calendar']);
    expect(data.courseTopic.label).toBe('Getting started');
    expect(data.courseTopic.slug).toBe('getting-started');
  });

  it('lists the course first in the llms-full.txt video list', () => {
    const block = llmsFull.slice(
      llmsFull.indexOf('<!-- video-tutorials:start'),
      llmsFull.indexOf('<!-- video-tutorials:end -->'),
    );
    const lines = block.split('\n').filter((l) => l.startsWith('#'));
    expect(lines[0]).toBe('### Getting started');
    expect(block).toContain(
      `- [Get started as a receptionist](https://www.jointhedaisy.com/en/resources/video-tutorials/onboarding-receptionist): ${receptionist.answer}`,
    );
  });
});
