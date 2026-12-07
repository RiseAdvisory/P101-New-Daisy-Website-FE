import { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { ResourceListingHero } from '@/components/resources/ResourceListingHero';
import { PageBreadcrumbSchema } from '@/components/seo/PageBreadcrumbSchema';
import {
  VideoCourseCard,
  VideoTutorialCard,
} from '@/components/videoTutorials/VideoTutorialCard';
import { englishOnlyAlternates } from '@/lib/utils/metadata';
import { currentUploads } from '@/lib/videoTutorials/currentUploads';
import {
  courseTopic,
  getVideosByTopic,
  howToTitle,
  videoCourses,
  videoTutorialPath,
  videoTutorials,
  VIDEO_TUTORIALS_LOCALE,
  VIDEO_TUTORIALS_PATH,
} from '@/lib/constants/videoTutorials';

const BASE_URL = 'https://www.jointhedaisy.com';
const TITLE = 'Video Tutorials for The Daisy App | The Daisy';
const DESCRIPTION =
  'Short how-to videos for The Daisy app for business. Each one shows a single task, with the steps written out and a full transcript.';

export function generateMetadata(): Metadata {
  return {
    title: TITLE,
    description: DESCRIPTION,
    openGraph: {
      title: TITLE,
      description: DESCRIPTION,
      url: `${BASE_URL}/en${VIDEO_TUTORIALS_PATH}`,
      type: 'website',
      locale: 'en_US',
      images: [
        {
          url: '/images/og/og-default.jpg',
          width: 1200,
          height: 630,
          alt: 'The Daisy video tutorials',
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: TITLE,
      description: DESCRIPTION,
      images: ['/images/og/og-default.jpg'],
    },
    alternates: englishOnlyAlternates(VIDEO_TUTORIALS_PATH),
  };
}

export default async function VideoTutorialsPage({
  params,
}: {
  params: { locale: string };
}) {
  // The videos are in English only, so the Arabic address opens the English page.
  if (params.locale !== VIDEO_TUTORIALS_LOCALE)
    redirect(`/${VIDEO_TUTORIALS_LOCALE}${VIDEO_TUTORIALS_PATH}`);
  const locale = VIDEO_TUTORIALS_LOCALE;

  const ids = await currentUploads(
    Object.fromEntries(
      [...videoCourses, ...videoTutorials].map((v) => [
        v.phone.link,
        v.phone.videoId,
      ]),
    ),
  );
  const groups = getVideosByTopic().filter((g) => g.videos.length > 0);
  // The onboarding courses (one video per role) come first, under "Getting started".
  const chips = [
    ...(videoCourses.length
      ? [
          {
            slug: courseTopic.slug,
            label: courseTopic.label,
            count: videoCourses.length,
          },
        ]
      : []),
    ...groups.map(({ topic, videos }) => ({
      slug: topic.slug,
      label: topic.label,
      count: videos.length,
    })),
  ];
  const listed = [
    ...videoCourses.map((c) => ({ name: c.title, slug: c.slug })),
    ...groups
      .flatMap((g) => g.videos)
      .map((v) => ({ name: howToTitle(v.title), slug: v.slug })),
  ];

  const itemList = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: 'Video tutorials for The Daisy app',
    numberOfItems: listed.length,
    itemListElement: listed.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      url: `${BASE_URL}/${locale}${videoTutorialPath(item.slug)}`,
    })),
  };

  return (
    <div className="w-full" dir="ltr">
      <PageBreadcrumbSchema
        locale={locale}
        items={[
          { name: 'Tutorials', url: '/resources/tutorials' },
          { name: 'Video tutorials', url: VIDEO_TUTORIALS_PATH },
        ]}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(itemList) }}
      />

      <ResourceListingHero
        locale={locale}
        eyebrow="Resources / Video tutorials"
        title="Video tutorials for The Daisy app"
        description="Short videos of The Daisy app for business, one task each, like booking an appointment or checking out a client. Every video has its steps written out and a full transcript."
        secondaryDescription={`${listed.length} videos, recorded in the app itself and re-recorded when the app changes.`}
      />

      <div className="bg-[#F8F5F3] px-4 pb-20 md:px-16">
        <nav
          aria-label="Video topics"
          className="mx-auto flex max-w-6xl flex-wrap justify-center gap-3 pb-6"
        >
          {chips.map((chip) => (
            <a
              key={chip.slug}
              href={`#${chip.slug}`}
              className="rounded-full border border-[#E8E9E9] bg-white px-4 py-2 text-sm font-medium text-[#455150] transition-colors hover:border-primary/20 hover:bg-primary/5 hover:text-primary"
            >
              {chip.label} ({chip.count})
            </a>
          ))}
        </nav>

        {videoCourses.length > 0 && (
          <section
            id={courseTopic.slug}
            className="mx-auto mb-16 max-w-6xl scroll-mt-28"
          >
            <h2 className="pb-3 pt-8 text-center text-3xl font-bold text-[#172524] md:text-4xl">
              {courseTopic.label}
            </h2>
            {courseTopic.description && (
              <p className="mx-auto mb-10 max-w-3xl text-center text-[#455150]">
                {courseTopic.description}
              </p>
            )}
            <div className="flex flex-wrap justify-center gap-6">
              {videoCourses.map((course) => (
                <div
                  key={course.slug}
                  className="w-full sm:w-[calc(50%-0.75rem)] lg:w-[calc(25%-1.125rem)]"
                >
                  <VideoCourseCard
                    video={course}
                    videoId={ids[course.phone.link]}
                    locale={locale}
                  />
                </div>
              ))}
            </div>
          </section>
        )}

        {groups.map(({ topic, videos }) => (
          <section
            key={topic.slug}
            id={topic.slug}
            className="mx-auto mb-16 max-w-6xl scroll-mt-28"
          >
            <h2 className="pb-3 pt-8 text-center text-3xl font-bold text-[#172524] md:text-4xl">
              {topic.label}
            </h2>
            <p className="mx-auto mb-10 max-w-3xl text-center text-[#455150]">
              {topic.description}
            </p>
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {videos.map((video) => (
                <VideoTutorialCard
                  key={video.slug}
                  video={video}
                  videoId={ids[video.phone.link]}
                  locale={locale}
                />
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
