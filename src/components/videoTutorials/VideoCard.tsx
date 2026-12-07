import Link from 'next/link';
import {
  clockDuration,
  youtubeThumbnail,
} from '@/lib/constants/videoTutorials';

interface VideoCardProps {
  href: string;
  /** The current upload's id, so the thumbnail is never a private (replaced) video's. */
  videoId: string;
  title: string;
  summary: string;
  seconds?: number;
  /** A short line above the summary, such as the number of chapters. */
  detail?: string;
}

/** A card linking to one video's page: its thumbnail and length, title and a line about it. */
export function VideoCard({
  href,
  videoId,
  title,
  summary,
  seconds,
  detail,
}: VideoCardProps) {
  const duration = clockDuration(seconds);
  return (
    <Link
      href={href}
      className="group flex h-full flex-col overflow-hidden rounded-2xl border border-[#E8E9E9] bg-white shadow-sm transition-shadow hover:shadow-md"
    >
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#172524]">
        {/* A plain img: YouTube thumbnails are already sized, and next/image would need a remote host allowed. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={youtubeThumbnail(videoId)}
          alt=""
          width={480}
          height={360}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
        />
        {duration && (
          <span className="absolute bottom-2 right-2 rounded bg-black/75 px-1.5 py-0.5 text-xs font-semibold text-white">
            {duration}
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col p-5">
        <h3 className="text-base font-bold text-[#172524] group-hover:text-primary">
          {title}
        </h3>
        {detail && (
          <p className="mt-1 text-xs font-semibold uppercase tracking-wide text-primary">
            {detail}
          </p>
        )}
        <p className="mt-2 text-sm leading-6 text-[#455150]">{summary}</p>
      </div>
    </Link>
  );
}
