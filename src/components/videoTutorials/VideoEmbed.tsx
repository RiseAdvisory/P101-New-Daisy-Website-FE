import { youtubeEmbedUrl } from '@/lib/constants/videoTutorials';

interface VideoEmbedProps {
  videoId: string;
  title: string;
  /** Phone videos are filmed upright (9:16); iPad and desktop videos are wide (16:9). */
  orientation: 'portrait' | 'landscape';
  /**
   * Load the player only when it scrolls near the screen. Leave off for the page's main video,
   * unless which video comes first depends on the screen size.
   */
  lazy?: boolean;
  /** The player's id, so chapter links can play it from a chapter (see ChapterLink). */
  id?: string;
  /** Where to start, in seconds. */
  start?: number;
}

/**
 * A YouTube player in the server-rendered HTML, so crawlers find the video on the
 * page. It uses YouTube's privacy-enhanced domain, which sets no cookies until
 * the visitor presses play.
 */
export function VideoEmbed({
  videoId,
  title,
  orientation,
  lazy = false,
  id,
  start,
}: VideoEmbedProps) {
  // A player is never taller than the screen below the fixed header, so the whole video and
  // its controls show: an upright one on a phone and when it is pinned beside a long list on
  // a short laptop screen (9rem leaves room for the header), a wide one at the top of the page
  // on a short laptop screen or a phone held sideways (12rem also leaves the page's top
  // padding). Browsers without svh units use the full width.
  const frame =
    orientation === 'portrait'
      ? 'mx-auto aspect-[9/16] w-full max-w-[340px] supports-[height:100svh]:max-w-[min(340px,calc((100svh_-_9rem)*9/16))]'
      : 'mx-auto aspect-video w-full supports-[height:100svh]:max-w-[calc((100svh_-_12rem)*16/9)]';
  return (
    <div
      className={`${frame} overflow-hidden rounded-2xl bg-[#172524] shadow-sm`}
    >
      <iframe
        id={id}
        src={youtubeEmbedUrl(videoId, { start })}
        title={title}
        className="h-full w-full scroll-mt-32"
        loading={lazy ? 'lazy' : undefined}
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
        referrerPolicy="strict-origin-when-cross-origin"
        allowFullScreen
      />
    </div>
  );
}
