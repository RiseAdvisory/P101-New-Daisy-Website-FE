import { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { ResourceListingHero } from '@/components/resources/ResourceListingHero';
import { PageBreadcrumbSchema } from '@/components/seo/PageBreadcrumbSchema';
import { VideoTutorialCard } from '@/components/videoTutorials/VideoTutorialCard';
import { englishOnlyAlternates } from '@/lib/utils/metadata';
import { currentUploads } from '@/lib/videoTutorials/currentUploads';
import {
  getVideosByTopic,
  howToTitle,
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
      videoTutorials.map((v) => [v.phone.link, v.phone.videoId]),
    ),
  );
  const groups = getVideosByTopic().filter((g) => g.videos.length > 0);

  const itemList = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: 'Video tutorials for The Daisy app',
    numberOfItems: videoTutorials.length,
    itemListElement: groups
      .flatMap((g) => g.videos)
      .map((video, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        name: howToTitle(video.title),
        url: `${BASE_URL}/${locale}${videoTutorialPath(video.slug)}`,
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
        secondaryDescription={`${videoTutorials.length} videos, recorded in the app itself and re-recorded when the app changes.`}
      />

      <div className="bg-[#F8F5F3] px-4 pb-20 md:px-16">
        <nav
          aria-label="Video topics"
          className="mx-auto flex max-w-6xl flex-wrap justify-center gap-3 pb-6"
        >
          {groups.map(({ topic, videos }) => (
            <a
              key={topic.slug}
              href={`#${topic.slug}`}
              className="rounded-full border border-[#E8E9E9] bg-white px-4 py-2 text-sm font-medium text-[#455150] transition-colors hover:border-primary/20 hover:bg-primary/5 hover:text-primary"
            >
              {topic.label} ({videos.length})
            </a>
          ))}
        </nav>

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
