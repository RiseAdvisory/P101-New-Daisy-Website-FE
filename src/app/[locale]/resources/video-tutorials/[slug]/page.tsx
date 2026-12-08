import { Metadata } from 'next';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { HowToSchema } from '@/components/seo/HowToSchema';
import { PageBreadcrumbSchema } from '@/components/seo/PageBreadcrumbSchema';
import { VideoObjectSchema } from '@/components/seo/VideoObjectSchema';
import {
  startFromQuery,
  VideoCoursePage,
} from '@/components/videoTutorials/VideoCoursePage';
import { VideoEmbed } from '@/components/videoTutorials/VideoEmbed';
import { VideoTutorialCard } from '@/components/videoTutorials/VideoTutorialCard';
import { englishOnlyAlternates } from '@/lib/utils/metadata';
import { currentUploads } from '@/lib/videoTutorials/currentUploads';
import {
  getRelatedVideos,
  getVideoCourse,
  getVideoTopic,
  getVideoTutorial,
  howToTitle,
  isoDuration,
  videoCourses,
  videoTutorialPath,
  videoTutorials,
  watchLink,
  youtubeEmbedUrl,
  youtubeThumbnail,
  VIDEO_TUTORIALS_LOCALE,
  VIDEO_TUTORIALS_PATH,
  type VideoCourse,
  type VideoTutorial,
} from '@/lib/constants/videoTutorials';

const BASE_URL = 'https://www.jointhedaisy.com';
const DESCRIPTION_LIMIT = 160;

/** The short videos, and the onboarding courses (one video per role, in chapters). */
export function generateStaticParams() {
  return [...videoCourses, ...videoTutorials].map((v) => ({ slug: v.slug }));
}

function pageTitle(video: VideoTutorial): string {
  return `${howToTitle(video.title)} | The Daisy app video`;
}

function pageDescription(video: VideoTutorial): string {
  const withVideo = `${video.answer} Watch the short video and follow the steps.`;
  return withVideo.length <= DESCRIPTION_LIMIT ? withVideo : video.answer;
}

function courseDescription(course: VideoCourse): string {
  const minutes = Math.max(1, Math.round((course.phone.seconds ?? 0) / 60));
  const withVideo = `${course.question} A ${minutes}-minute video in ${course.chapters.length} chapters, with the steps and a full transcript.`;
  return withVideo.length <= DESCRIPTION_LIMIT ? withVideo : course.question;
}

/** Shared by short videos and courses: the page's title, description and video thumbnail. */
async function videoMetadata(
  slug: string,
  title: string,
  description: string,
  upload: { link: string; videoId: string },
  alt: string,
): Promise<Metadata> {
  const url = `${BASE_URL}/en${videoTutorialPath(slug)}`;
  const thumbnail = youtubeThumbnail(
    (await currentUploads({ [upload.link]: upload.videoId }))[upload.link],
  );
  return {
    title,
    description,
    openGraph: {
      title,
      description,
      url,
      type: 'video.other',
      locale: 'en_US',
      images: [{ url: thumbnail, width: 480, height: 360, alt }],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [thumbnail],
    },
    alternates: englishOnlyAlternates(videoTutorialPath(slug)),
  };
}

export async function generateMetadata({
  params,
}: {
  params: { slug: string };
}): Promise<Metadata> {
  const course = getVideoCourse(params.slug);
  if (course) {
    return videoMetadata(
      course.slug,
      `${course.title} | The Daisy app video`,
      courseDescription(course),
      course.phone,
      course.title,
    );
  }
  const video = getVideoTutorial(params.slug);
  if (!video) return { title: 'Not Found' };
  return videoMetadata(
    video.slug,
    pageTitle(video),
    pageDescription(video),
    video.phone,
    howToTitle(video.title),
  );
}

export default async function VideoTutorialPage({
  params,
  searchParams = {},
}: {
  params: { locale: string; slug: string };
  searchParams?: { t?: string | string[] };
}) {
  const course = getVideoCourse(params.slug);
  if (course) {
    // The videos are in English only, so the Arabic address opens the English page.
    if (params.locale !== VIDEO_TUTORIALS_LOCALE) {
      redirect(`/${VIDEO_TUTORIALS_LOCALE}${videoTutorialPath(course.slug)}`);
    }
    // Called, not rendered as <VideoCoursePage />: both are async server components, and
    // returning the result keeps the page testable outside Next (as ShortVideoPage below).
    return VideoCoursePage({
      course,
      start: startFromQuery(searchParams.t, course.phone.seconds),
    });
  }
  return ShortVideoPage({ params });
}

async function ShortVideoPage({
  params,
}: {
  params: { locale: string; slug: string };
}) {
  const video = getVideoTutorial(params.slug);
  if (!video) notFound();
  // The videos are in English only, so the Arabic address opens the English page.
  if (params.locale !== VIDEO_TUTORIALS_LOCALE) {
    redirect(`/${VIDEO_TUTORIALS_LOCALE}${videoTutorialPath(video.slug)}`);
  }
  const locale = VIDEO_TUTORIALS_LOCALE;

  const topic = getVideoTopic(video.topic);
  const related = getRelatedVideos(video);
  const fallbacks: Record<string, string> = {
    [video.phone.link]: video.phone.videoId,
  };
  if (video.tablet) fallbacks[video.tablet.link] = video.tablet.videoId;
  for (const r of related) fallbacks[r.phone.link] = r.phone.videoId;
  const ids = await currentUploads(fallbacks);

  const heading = howToTitle(video.title);
  const phoneId = ids[video.phone.link];
  const tabletId = video.tablet ? ids[video.tablet.link] : undefined;
  const pageUrl = `${BASE_URL}/${locale}${videoTutorialPath(video.slug)}`;
  const intro = [video.answer, ...video.why].join(' ');
  /** The iPad and desktop version, with its current upload, when there is one. */
  const wide =
    video.tablet && tabletId
      ? { ...video.tablet, videoId: tabletId }
      : undefined;

  const titleBlock = (
    <div>
      <nav aria-label="Breadcrumb" className="mb-4 text-sm text-[#586968]">
        <Link
          href={`/${locale}${VIDEO_TUTORIALS_PATH}`}
          className="hover:text-primary"
        >
          Video tutorials
        </Link>
        {topic && (
          <>
            <span className="mx-2">/</span>
            <Link
              href={`/${locale}${VIDEO_TUTORIALS_PATH}#${topic.slug}`}
              className="hover:text-primary"
            >
              {topic.label}
            </Link>
          </>
        )}
      </nav>
      <h1 className="mb-4 text-3xl font-bold text-[#172524] lg:text-4xl">
        {heading}
      </h1>
      <p
        className="text-lg leading-relaxed text-[#455150]"
        data-geo-answer="true"
      >
        {intro}
      </p>
    </div>
  );

  const stepsBlock = (
    <div>
      <h2 className="mb-6 text-2xl font-bold text-[#172524]">Steps</h2>
      <ol className="space-y-4">
        {video.steps.map((step, index) => (
          <li
            key={index}
            className="rounded-2xl border border-[#E8E9E9] bg-white p-5 shadow-sm"
          >
            <div className="flex items-start gap-4">
              <span className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-primary text-sm font-bold text-white">
                {index + 1}
              </span>
              <div>
                <h3 className="text-lg font-bold text-[#172524]">
                  {step.caption}
                </h3>
                <p className="mt-1 text-[#455150]">{step.say}</p>
              </div>
            </div>
          </li>
        ))}
      </ol>
      {video.proof && (
        <div className="mt-6 rounded-2xl border border-primaryBtn/30 bg-primary/5 p-5">
          <h3 className="mb-1 text-lg font-bold text-[#172524]">
            How you know it worked
          </h3>
          <p className="text-[#455150]">{video.proof}</p>
        </div>
      )}
    </div>
  );

  // The narration, word for word. The iPad and desktop version says nearly the same, so its
  // transcript sits here too, folded, rather than beside its player, which is at the top of
  // the page on a bigger screen.
  const transcriptSection = (
    <section className="px-4 py-12">
      <div className="mx-auto max-w-5xl">
        <h2 className="mb-2 text-2xl font-bold text-[#172524]">Transcript</h2>
        <p className="mb-6 text-sm text-[#586968]">
          {wide
            ? 'What the phone video says, word for word.'
            : 'What the video says, word for word.'}
        </p>
        <div className="space-y-3 text-lg leading-relaxed text-[#455150]">
          {video.transcript.map((line, index) => (
            <p key={index}>{line}</p>
          ))}
        </div>
        {wide && (
          <details className="mt-6 rounded-lg border border-[#E8E9E9] bg-white">
            <summary className="cursor-pointer p-4 font-medium text-[#172524]">
              Transcript of the iPad and desktop video
            </summary>
            <div className="space-y-3 border-t border-[#E8E9E9] p-4 text-[#455150]">
              {wide.transcript.map((line, index) => (
                <p key={index}>{line}</p>
              ))}
            </div>
          </details>
        )}
      </div>
    </section>
  );

  return (
    <main className="min-h-screen bg-white" dir="ltr">
      <PageBreadcrumbSchema
        locale={locale}
        items={[
          { name: 'Video tutorials', url: VIDEO_TUTORIALS_PATH },
          { name: heading, url: videoTutorialPath(video.slug) },
        ]}
      />
      <VideoObjectSchema
        name={heading}
        description={intro}
        thumbnailUrl={youtubeThumbnail(phoneId)}
        uploadDate={video.phone.publishedAt}
        duration={isoDuration(video.phone.seconds)}
        embedUrl={youtubeEmbedUrl(phoneId)}
        url={pageUrl}
        transcript={video.transcript.join(' ')}
      />
      {wide && (
        <VideoObjectSchema
          name={`${heading} on iPad and desktop`}
          description={intro}
          thumbnailUrl={youtubeThumbnail(wide.videoId)}
          uploadDate={wide.publishedAt}
          duration={isoDuration(wide.seconds)}
          embedUrl={youtubeEmbedUrl(wide.videoId)}
          url={pageUrl}
          transcript={wide.transcript.join(' ')}
        />
      )}
      <HowToSchema
        title={heading}
        description={video.answer}
        steps={video.steps.map((s) => ({ name: s.caption, text: s.say }))}
      />

      {wide ? (
        // Two versions of the video: the page opens on the one that fits the screen. A phone
        // gets the HTML order (phone video, title, steps, transcript, wide video). From 640px
        // wide (iPads, upright too, and computers) CSS moves the wide video to the top and the
        // phone video to the bottom. Each player is in the HTML once and the server sends the
        // same page to every screen; only the order changes. Both are marked lazy, so the
        // browser loads the top one at once and may hold back the one lower down.
        <div className="flex flex-col">
          <section className="bg-[#F8F5F3] px-4 pt-6 sm:order-last sm:py-12">
            <figure className="mx-auto max-w-5xl sm:grid sm:grid-cols-[1fr_300px] sm:items-center sm:gap-10">
              <figcaption className="hidden sm:block">
                <span className="mb-2 block text-2xl font-bold text-[#172524]">
                  On a phone
                </span>
                <span className="block text-[#455150]">
                  On a smaller screen some buttons are in different places. This
                  version shows that layout.
                </span>
              </figcaption>
              <VideoEmbed
                videoId={phoneId}
                title={heading}
                orientation="portrait"
                lazy
              />
            </figure>
          </section>
          <section className="bg-[#F8F5F3] px-4 pb-12 pt-8 sm:pb-16 sm:pt-0">
            <div className="mx-auto max-w-5xl space-y-8">
              {titleBlock}
              {stepsBlock}
            </div>
          </section>
          {transcriptSection}
          <section className="bg-[#F8F5F3] px-4 py-12 sm:order-first sm:pb-8 sm:pt-16">
            <div className="mx-auto max-w-5xl">
              <h2 className="mb-2 text-2xl font-bold text-[#172524] sm:hidden">
                On iPad or a computer
              </h2>
              <p className="mb-6 text-[#455150] sm:hidden">
                On a bigger screen some buttons are in different places. This
                version shows that layout.
              </p>
              <VideoEmbed
                videoId={wide.videoId}
                title={`${heading} on iPad and desktop`}
                orientation="landscape"
                lazy
              />
            </div>
          </section>
        </div>
      ) : (
        <>
          {/* The video comes first, so a phone opens on it. On a wider screen it stays on the
              left, beside the title and the steps (CSS only, so the server sends one page for all). */}
          <section className="bg-[#F8F5F3] px-4 pb-12 pt-6 md:py-16">
            <div className="mx-auto grid max-w-5xl items-start gap-x-10 gap-y-8 md:grid-cols-[340px_1fr] md:grid-rows-[auto_1fr]">
              <div className="md:sticky md:top-32 md:row-span-2">
                <VideoEmbed
                  videoId={phoneId}
                  title={heading}
                  orientation="portrait"
                />
              </div>
              {titleBlock}
              {stepsBlock}
            </div>
          </section>
          {transcriptSection}
        </>
      )}

      {/* The permanent link the app and messages use */}
      <section className="px-4 py-10">
        <div className="mx-auto max-w-5xl">
          <h2 className="mb-2 text-xl font-bold text-[#172524]">
            Share this video
          </h2>
          <p className="text-[#455150]">
            This link always opens the latest version of the video:{' '}
            <a
              href={watchLink(video.phone.link)}
              className="break-all font-medium text-primary underline"
            >
              {watchLink(video.phone.link).replace('https://www.', '')}
            </a>
          </p>
        </div>
      </section>

      {related.length > 0 && (
        <section className="bg-[#F8F5F3] px-4 py-12">
          <div className="mx-auto max-w-5xl">
            <h2 className="mb-8 text-2xl font-bold text-[#172524]">
              More videos{topic ? ` about ${topic.label.toLowerCase()}` : ''}
            </h2>
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {related.map((r) => (
                <VideoTutorialCard
                  key={r.slug}
                  video={r}
                  videoId={ids[r.phone.link]}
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
            Download it and try each step yourself.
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
