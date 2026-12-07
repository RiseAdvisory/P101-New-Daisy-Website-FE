import Link from 'next/link';
import { PageBreadcrumbSchema } from '@/components/seo/PageBreadcrumbSchema';
import { VideoObjectSchema } from '@/components/seo/VideoObjectSchema';
import { currentUploads } from '@/lib/videoTutorials/currentUploads';
import {
  chapterCaptions,
  chapterSecond,
  chapterTime,
  clockDuration,
  courseTopic,
  getVideoTutorial,
  howToTitle,
  isoDuration,
  videoCourses,
  videoTutorialPath,
  watchLink,
  youtubeEmbedUrl,
  youtubeThumbnail,
  VIDEO_TUTORIALS_LOCALE,
  VIDEO_TUTORIALS_PATH,
  type VideoCourse,
} from '@/lib/constants/videoTutorials';
import { ChapterLink } from './ChapterLink';
import { VideoEmbed } from './VideoEmbed';
import { VideoCourseCard } from './VideoTutorialCard';

const BASE_URL = 'https://www.jointhedaisy.com';
const PLAYER_ID = 'course-player';

/**
 * The second to start the player at, from the page's ?t= (chapter links and search results use it):
 * whole seconds, optionally followed by "s", inside the video. Anything else starts at the beginning.
 */
export function startFromQuery(
  t: string | string[] | undefined,
  seconds?: number,
): number | undefined {
  const value = Array.isArray(t) ? t[0] : t;
  if (!value || !/^\d{1,5}s?$/.test(value)) return undefined;
  const second = parseInt(value, 10);
  return second > 0 && (!seconds || second < seconds) ? second : undefined;
}

interface VideoCoursePageProps {
  course: VideoCourse;
  /** Where to start the player, in seconds (from ?t=). */
  start?: number;
}

/** The page for an onboarding course: one video for a role, played from any chapter. */
export async function VideoCoursePage({ course, start }: VideoCoursePageProps) {
  const locale = VIDEO_TUTORIALS_LOCALE;
  const others = videoCourses.filter((c) => c.slug !== course.slug);
  const ids = await currentUploads(
    Object.fromEntries(
      [course, ...others].map((c) => [c.phone.link, c.phone.videoId]),
    ),
  );
  const videoId = ids[course.phone.link];
  const pageUrl = `${BASE_URL}/${locale}${videoTutorialPath(course.slug)}`;
  const seconds = course.phone.seconds;
  const length = clockDuration(seconds);
  const chapterCount = course.chapters.length;

  const clips = course.chapters.map((chapter, index) => {
    const next = course.chapters[index + 1];
    return {
      name: chapter.title,
      startOffset: chapterSecond(chapter.start),
      endOffset: next ? chapterSecond(next.start) : Math.ceil(seconds ?? 0),
      url: `${pageUrl}?t=${chapterSecond(chapter.start)}`,
    };
  });

  return (
    <main className="min-h-screen bg-white" dir="ltr">
      <PageBreadcrumbSchema
        locale={locale}
        items={[
          { name: 'Video tutorials', url: VIDEO_TUTORIALS_PATH },
          { name: course.title, url: videoTutorialPath(course.slug) },
        ]}
      />
      <VideoObjectSchema
        name={course.title}
        description={course.answer || course.question}
        thumbnailUrl={youtubeThumbnail(videoId)}
        uploadDate={course.phone.publishedAt}
        duration={isoDuration(seconds)}
        embedUrl={youtubeEmbedUrl(videoId)}
        url={pageUrl}
        transcript={course.transcript.join(' ')}
        clips={clips}
      />

      {/* The video comes first, so a phone opens on it. On a wider screen it stays on the
          left, beside the title and the chapters (CSS only, so the server sends one page for all). */}
      <section className="bg-[#F8F5F3] px-4 pb-12 pt-6 md:py-16">
        <div className="mx-auto grid max-w-5xl items-start gap-x-10 gap-y-8 md:grid-cols-[340px_1fr] md:grid-rows-[auto_1fr]">
          {/* Stays in view while the chapter list scrolls, below the fixed header */}
          <div className="md:sticky md:top-32 md:row-span-2">
            <VideoEmbed
              id={PLAYER_ID}
              videoId={videoId}
              title={course.title}
              orientation="portrait"
              start={start}
            />
          </div>
          <div>
            <nav
              aria-label="Breadcrumb"
              className="mb-4 text-sm text-[#586968]"
            >
              <Link
                href={`/${locale}${VIDEO_TUTORIALS_PATH}`}
                className="hover:text-primary"
              >
                Video tutorials
              </Link>
              <span className="mx-2">/</span>
              <Link
                href={`/${locale}${VIDEO_TUTORIALS_PATH}#${courseTopic.slug}`}
                className="hover:text-primary"
              >
                {courseTopic.label}
              </Link>
            </nav>
            <h1 className="mb-4 text-3xl font-bold text-[#172524] lg:text-4xl">
              {course.title}
            </h1>
            <p className="mb-3 text-xl font-semibold text-[#172524]">
              {course.question}
            </p>
            {course.answer && (
              <p
                className="text-lg leading-relaxed text-[#455150]"
                data-geo-answer="true"
              >
                {course.answer}
              </p>
            )}
            <p className="mt-4 text-sm font-medium text-[#586968]">
              {length && (
                <>
                  Length {length}
                  <span className="mx-2" aria-hidden="true">
                    ·
                  </span>
                </>
              )}
              {chapterCount} chapters
            </p>
          </div>
          <div>
            <h2 className="mb-2 text-2xl font-bold text-[#172524]">Chapters</h2>
            <p className="mb-6 text-[#455150]">
              Tap a chapter to play the video from that point.
            </p>
            <ol className="divide-y divide-[#E8E9E9] rounded-2xl border border-[#E8E9E9] bg-white shadow-sm">
              {course.chapters.map((chapter) => {
                const second = chapterSecond(chapter.start);
                const captions = chapterCaptions(chapter);
                const shortVideo = chapter.reuses
                  ? getVideoTutorial(chapter.reuses)
                  : undefined;
                return (
                  <li key={chapter.slug} className="p-5">
                    <h3 className="text-lg font-bold text-[#172524]">
                      <ChapterLink
                        playerId={PLAYER_ID}
                        embedUrl={youtubeEmbedUrl(videoId, {
                          start: second,
                          autoplay: true,
                        })}
                        second={second}
                        className="group flex items-baseline gap-3 hover:text-primary"
                      >
                        <span className="w-14 shrink-0 rounded-full bg-[#2e4342]/10 py-0.5 text-center text-sm font-semibold tabular-nums text-[#2e4342] transition-colors group-hover:bg-[#2e4342] group-hover:text-white">
                          <span className="sr-only">Play from </span>
                          {chapterTime(chapter.start)}
                        </span>
                        <span>{chapter.title}</span>
                      </ChapterLink>
                    </h3>
                    {captions.length > 0 && (
                      <ul className="mt-2 list-disc space-y-1 pl-[5.25rem] text-[#455150] marker:text-[#B5BCBB]">
                        {captions.map((caption, index) => (
                          <li key={index}>{caption}</li>
                        ))}
                      </ul>
                    )}
                    {shortVideo && (
                      <Link
                        href={`/${locale}${videoTutorialPath(shortVideo.slug)}`}
                        className="ml-[4.25rem] mt-3 inline-block text-sm font-medium text-primary underline"
                      >
                        Watch this step on its own
                        <span className="sr-only">
                          : {howToTitle(shortVideo.title)}
                        </span>
                      </Link>
                    )}
                  </li>
                );
              })}
            </ol>
          </div>
        </div>
      </section>

      {/* The narration, word for word, chapter by chapter */}
      <section className="px-4 py-12">
        <div className="mx-auto max-w-5xl">
          <h2 className="mb-2 text-2xl font-bold text-[#172524]">Transcript</h2>
          <p className="mb-6 text-sm text-[#586968]">
            What the video says, word for word.
          </p>
          <div className="space-y-6">
            {course.chapters.map((chapter) => (
              <div key={chapter.slug}>
                <h3 className="mb-1 text-base font-bold text-[#172524]">
                  <span className="mr-2 tabular-nums text-[#586968]">
                    {chapterTime(chapter.start)}
                  </span>
                  {chapter.title}
                </h3>
                {/* One paragraph per chapter: its lines in order, word for word */}
                <p className="max-w-3xl text-lg leading-relaxed text-[#455150]">
                  {chapter.steps.map((step) => step.say).join(' ')}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* The permanent link the app and messages use */}
      <section className="bg-[#F8F5F3] px-4 py-10">
        <div className="mx-auto max-w-5xl">
          <h2 className="mb-2 text-xl font-bold text-[#172524]">
            Share this video
          </h2>
          <p className="text-[#455150]">
            This link always opens the latest version of the video:{' '}
            <a
              href={watchLink(course.phone.link)}
              className="break-all font-medium text-primary underline"
            >
              {watchLink(course.phone.link).replace('https://www.', '')}
            </a>
          </p>
        </div>
      </section>

      {others.length > 0 && (
        <section className="px-4 py-12">
          <div className="mx-auto max-w-5xl">
            <h2 className="mb-8 text-2xl font-bold text-[#172524]">
              {courseTopic.label} in another role
            </h2>
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {others.map((other) => (
                <VideoCourseCard
                  key={other.slug}
                  video={other}
                  videoId={ids[other.phone.link]}
                  locale={locale}
                />
              ))}
            </div>
          </div>
        </section>
      )}

      <section className="bg-primary px-4 py-12">
        <div className="mx-auto max-w-4xl text-center">
          <h2 className="mb-4 text-2xl font-bold text-white">
            Don&apos;t have The Daisy app yet?
          </h2>
          <p className="mb-6 text-white/80">
            Download it and follow along with the video.
          </p>
          <Link
            href={`/${locale}/get-the-app`}
            className="inline-block rounded-full bg-white px-8 py-3 font-semibold text-primary transition-colors hover:bg-white/90"
          >
            Get the app
          </Link>
        </div>
      </section>
    </main>
  );
}
