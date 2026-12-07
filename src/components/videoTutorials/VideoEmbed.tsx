import { youtubeEmbedUrl } from '@/lib/constants/videoTutorials';

interface VideoEmbedProps {
  videoId: string;
  title: string;
  /** Phone videos are filmed upright (9:16); iPad and desktop videos are wide (16:9). */
  orientation: 'portrait' | 'landscape';
  /** Load the player only when it scrolls near the screen. Leave off for the page's main video. */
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
  const frame =
    orientation === 'portrait'
      ? 'mx-auto aspect-[9/16] w-full max-w-[340px]'
      : 'aspect-video w-full';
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
