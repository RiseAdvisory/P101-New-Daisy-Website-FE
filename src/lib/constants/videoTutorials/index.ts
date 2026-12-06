import data from './videoTutorials.json';

/**
 * Video tutorials for The Daisy app: one page per released explainer video.
 *
 * videoTutorials.json is generated from the Explainers repo by
 * `node scripts/sync-video-tutorials.mjs --explainers <path>`; do not edit it by
 * hand. Its narration is the video's own script, word for word, so the
 * transcripts on the site always match what the video says.
 *
 * The pages are English only until Arabic versions of the videos exist.
 */

export interface VideoUpload {
  /** Fallback YouTube id. Pages ask the link store for the current one (see currentUploads). */
  videoId: string;
  /** The key of its permanent jointhedaisy.com/watch/<link> link. */
  link: string;
  publishedAt: string;
  seconds?: number;
}

export interface VideoTutorial {
  slug: string;
  title: string;
  question: string;
  topic: string;
  phone: VideoUpload;
  answer: string;
  why: string[];
  steps: { caption: string; say: string }[];
  proof: string | null;
  done: string;
  transcript: string[];
  tablet: (VideoUpload & { transcript: string[] }) | null;
}

export interface VideoTopic {
  slug: string;
  label: string;
  description: string;
}

export const VIDEO_TUTORIALS_PATH = '/resources/video-tutorials';
export const VIDEO_TUTORIALS_LOCALE = 'en';

export const videoTutorials: VideoTutorial[] = data.videos as VideoTutorial[];
export const videoTopics: VideoTopic[] = data.topics;
export const videoTutorialsSource = data.source;

export function getVideoTutorial(slug: string): VideoTutorial | undefined {
  return videoTutorials.find((v) => v.slug === slug);
}

export function getVideoTopic(slug: string): VideoTopic | undefined {
  return videoTopics.find((t) => t.slug === slug);
}

export function getVideosByTopic(): {
  topic: VideoTopic;
  videos: VideoTutorial[];
}[] {
  return videoTopics.map((topic) => ({
    topic,
    videos: videoTutorials.filter((v) => v.topic === topic.slug),
  }));
}

/** Up to `limit` other videos from the same topic: the ones after it first, as a business learns the app. */
export function getRelatedVideos(
  video: VideoTutorial,
  limit = 4,
): VideoTutorial[] {
  const sameTopic = videoTutorials.filter((v) => v.topic === video.topic);
  const at = sameTopic.findIndex((v) => v.slug === video.slug);
  return [...sameTopic.slice(at + 1), ...sameTopic.slice(0, at)].slice(
    0,
    limit,
  );
}

/** "Filter your bookings" becomes "How to filter your bookings". Names like "Google" keep their capital. */
export function howToTitle(title: string): string {
  const startsWithCommonWord =
    /^[A-Z][a-z]/.test(title) &&
    !/^(Daisy|Google|Instagram|WhatsApp)\b/.test(title);
  return `How to ${startsWithCommonWord ? title.charAt(0).toLowerCase() + title.slice(1) : title}`;
}

/** The answer line without its fixed opening, for a card: "In The Daisy app, you can book..." becomes "Book...". */
export function answerSummary(answer: string): string {
  const rest = answer.replace(/^In The Daisy app,\s+you can\s+/, '');
  return rest === answer
    ? answer
    : rest.charAt(0).toUpperCase() + rest.slice(1);
}

export function videoTutorialPath(slug: string): string {
  return `${VIDEO_TUTORIALS_PATH}/${slug}`;
}

/** ISO 8601 duration for structured data, e.g. 45 seconds is PT45S and 83 is PT1M23S. */
export function isoDuration(seconds?: number): string | undefined {
  if (!seconds || seconds <= 0) return undefined;
  const m = Math.floor(seconds / 60);
  const s = Math.round(seconds % 60);
  return `PT${m ? `${m}M` : ''}${s ? `${s}S` : ''}`;
}

/** "0:45" for a video card. */
export function clockDuration(seconds?: number): string | undefined {
  if (!seconds || seconds <= 0) return undefined;
  const s = Math.round(seconds);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

export function youtubeThumbnail(videoId: string): string {
  return `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;
}

export function youtubeEmbedUrl(videoId: string): string {
  return `https://www.youtube-nocookie.com/embed/${videoId}?rel=0`;
}

export function youtubeWatchUrl(videoId: string): string {
  return `https://www.youtube.com/watch?v=${videoId}`;
}

/** The permanent link the app and messages use; it always opens the current upload. */
export function watchLink(link: string): string {
  return `https://www.jointhedaisy.com/watch/${link}`;
}
