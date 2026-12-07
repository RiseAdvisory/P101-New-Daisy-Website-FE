import {
  answerSummary,
  courseSummary,
  howToTitle,
  videoTutorialPath,
  type VideoCourse,
  type VideoTutorial,
} from '@/lib/constants/videoTutorials';
import { VideoCard } from './VideoCard';

interface CardProps<T> {
  video: T;
  /** The current upload's id, so the thumbnail is never a private (replaced) video's. */
  videoId: string;
  locale: string;
}

/** A card for a short video: one task, titled "How to...". */
export function VideoTutorialCard({
  video,
  videoId,
  locale,
}: CardProps<VideoTutorial>) {
  return (
    <VideoCard
      href={`/${locale}${videoTutorialPath(video.slug)}`}
      videoId={videoId}
      title={howToTitle(video.title)}
      summary={answerSummary(video.answer)}
      seconds={video.phone.seconds}
    />
  );
}

/** A card for an onboarding course: one video for a role, in chapters. */
export function VideoCourseCard({
  video,
  videoId,
  locale,
}: CardProps<VideoCourse>) {
  return (
    <VideoCard
      href={`/${locale}${videoTutorialPath(video.slug)}`}
      videoId={videoId}
      title={video.title}
      detail={`${video.chapters.length} chapters`}
      summary={courseSummary(video)}
      seconds={video.phone.seconds}
    />
  );
}
