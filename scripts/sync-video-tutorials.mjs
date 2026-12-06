#!/usr/bin/env node
/**
 * Copies the released explainer videos from the Explainers repo
 * (RiseAdvisory/Daisy-System-Explainers) into the website's video tutorial data.
 *
 *   node scripts/sync-video-tutorials.mjs --explainers ../Daisy-System-Explainers
 *
 * For every storyboard under videos/ whose phone video is published, it writes the
 * title, question, narration (the transcript), step captions, topic and YouTube
 * upload to src/lib/constants/videoTutorials/videoTutorials.json. The narration is
 * copied word for word: it is what the video says, so it is never rewritten here.
 *
 * The YouTube id written here is only a fallback. Pages ask the explainer link store
 * (the same Vercel Global Config the /watch links use) for the current upload,
 * because the toolkit makes an old upload private when it replaces a video.
 *
 * Run it again after the Explainers repo releases or re-records videos.
 */
import { execFileSync } from 'node:child_process';
import {
  existsSync,
  readdirSync,
  readFileSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as prettier from 'prettier';
import { parse } from 'yaml';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, 'src/lib/constants/videoTutorials/videoTutorials.json');
const TOPIC_PREFIX = 'The Daisy app for business: ';
const YOUTUBE_ID = /^[A-Za-z0-9_-]{11}$/;
const SLUG = /^[a-z0-9-]{1,120}$/;

function argValue(name, fallback) {
  const i = process.argv.indexOf(name);
  return i > -1 && process.argv[i + 1] ? process.argv[i + 1] : fallback;
}

const explainersDir = resolve(
  argValue('--explainers', join(ROOT, '../Daisy-System-Explainers')),
);
if (!existsSync(join(explainersDir, 'youtube.yaml'))) {
  console.error(
    `No Explainers repo at ${explainersDir} (youtube.yaml is missing). Pass --explainers <path>.`,
  );
  process.exit(1);
}

const LLMS_FULL = join(ROOT, 'public/llms-full.txt');
const LLMS_START =
  '<!-- video-tutorials:start (written by scripts/sync-video-tutorials.mjs) -->';
const LLMS_END = '<!-- video-tutorials:end -->';
const SITE = 'https://www.jointhedaisy.com/en/resources/video-tutorials';

const readYaml = (file) => parse(readFileSync(file, 'utf8'));

/** Same rule as howToTitle in src/lib/constants/videoTutorials (a test keeps the two in step). */
function howToTitle(title) {
  const common =
    /^[A-Z][a-z]/.test(title) &&
    !/^(Daisy|Google|Instagram|WhatsApp)\b/.test(title);
  return `How to ${common ? title.charAt(0).toLowerCase() + title.slice(1) : title}`;
}

/** The video tutorial list in llms-full.txt, between its markers: one line per video, by topic. */
function writeLlmsFull({ topics: used, videos: list }) {
  const text = readFileSync(LLMS_FULL, 'utf8');
  const start = text.indexOf(LLMS_START);
  const end = text.indexOf(LLMS_END);
  if (start === -1 || end === -1 || end < start) {
    throw new Error(
      `public/llms-full.txt has no video tutorial markers (${LLMS_START} ... ${LLMS_END})`,
    );
  }
  const lines = [LLMS_START, ''];
  for (const topic of used) {
    lines.push(`### ${topic.label}`);
    for (const v of list.filter((x) => x.topic === topic.slug)) {
      lines.push(`- [${howToTitle(v.title)}](${SITE}/${v.slug}): ${v.answer}`);
    }
    lines.push('');
  }
  lines.push(LLMS_END);
  writeFileSync(
    LLMS_FULL,
    text.slice(0, start) + lines.join('\n') + text.slice(end + LLMS_END.length),
  );
}
const en = (value) =>
  value && typeof value === 'object' ? String(value.en ?? '').trim() : '';

function git(...args) {
  try {
    return execFileSync('git', ['-C', explainersDir, ...args], {
      encoding: 'utf8',
    }).trim();
  } catch {
    return '';
  }
}

function storyboards(dir) {
  const found = [];
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) found.push(...storyboards(path));
    else if (name === 'storyboard.yaml') found.push(path);
  }
  return found;
}

function slugify(text) {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

/**
 * The published upload of one device's video, or undefined while it has none. Its /watch link is the
 * folder name, plus -ipad for the tablet video; releases from before 19 October 2026 did not record it.
 */
function upload(videoYaml, expectedLink) {
  if (!existsSync(videoYaml)) return undefined;
  const doc = readYaml(videoYaml) ?? {};
  const published = doc.published ?? {};
  if (!YOUTUBE_ID.test(published.video_id ?? '')) return undefined;
  const take = (doc.versions ?? []).find((v) => v.take === published.take);
  const link = published.link
    ? String(published.link).split('/watch/')[1] ?? ''
    : expectedLink;
  if (link !== expectedLink || !SLUG.test(link)) {
    throw new Error(
      `${videoYaml}: its /watch link is "${link}", expected "${expectedLink}"`,
    );
  }
  return {
    videoId: published.video_id,
    link,
    publishedAt: new Date(published.published_at).toISOString(),
    seconds: take?.seconds ? Math.round(take.seconds) : undefined,
  };
}

/** One device's beats: the tablet video reads a beat's `tablet` override where it has one. */
function beats(steps, device) {
  return steps.map((step) => {
    const override = device === 'tablet' ? step.tablet ?? {} : {};
    return {
      kind: step.kind,
      caption: en(override.caption) || en(step.caption),
      say: en(override.say) || en(step.say),
    };
  });
}

function script(steps) {
  return {
    answer: steps.find((s) => s.kind === 'answer')?.say ?? '',
    why: steps.filter((s) => s.kind === 'why').map((s) => s.say),
    steps: steps
      .filter((s) => s.kind === 'how')
      .map((s) => ({ caption: s.caption, say: s.say })),
    proof: steps.find((s) => s.kind === 'proof')?.say ?? null,
    done: steps.find((s) => s.kind === 'done')?.say ?? '',
    transcript: steps.map((s) => s.say),
  };
}

const youtube = readYaml(join(explainersDir, 'youtube.yaml'));
const topics = (youtube.topics ?? []).map((topic, index) => {
  const label = String(topic.title).startsWith(TOPIC_PREFIX)
    ? String(topic.title).slice(TOPIC_PREFIX.length)
    : String(topic.title);
  return {
    slug: slugify(label),
    label,
    description: String(topic.description ?? '').trim(),
    order: index,
    sections: topic.sections ?? [],
    videos: topic.videos ?? [],
  };
});

/** The topic a video is listed under, or the one naming the longest section that holds it (the toolkit's rule). */
function topicOf(slug, section) {
  const listed = topics.find((t) => t.videos.includes(slug));
  if (listed) return listed;
  return topics
    .flatMap((t) => t.sections.map((s) => ({ t, s })))
    .filter(({ s }) => section === s || section.startsWith(`${s}/`))
    .sort((a, b) => b.s.length - a.s.length)[0]?.t;
}

const videos = [];
const skipped = [];
for (const file of storyboards(join(explainersDir, 'videos'))) {
  const dir = dirname(file);
  const slug = dir.split(sep).pop();
  const section = relative(join(explainersDir, 'videos'), dirname(dir))
    .split(sep)
    .join('/');
  const phone = upload(join(dir, 'video.yaml'), slug);
  if (!phone) {
    skipped.push(slug);
    continue;
  }
  const board = readYaml(file);
  const topic = topicOf(slug, section);
  if (!topic)
    throw new Error(
      `${slug}: no topic in youtube.yaml lists it or its section ${section}`,
    );
  const tabletUpload = upload(
    join(dir, 'tablet', 'video.yaml'),
    `${slug}-ipad`,
  );
  const position = topic.videos.indexOf(slug);
  videos.push({
    slug,
    title: en(board.title),
    question: en(board.question),
    topic: topic.slug,
    order: topic.order * 1000 + (position > -1 ? position : 999),
    phone,
    ...script(beats(board.steps ?? [], 'phone')),
    tablet: tabletUpload
      ? {
          ...tabletUpload,
          transcript: script(beats(board.steps ?? [], 'tablet')).transcript,
        }
      : null,
  });
}

videos.sort((a, b) => a.order - b.order || a.title.localeCompare(b.title));
const usedTopics = new Set(videos.map((v) => v.topic));

const data = {
  source: {
    repo: 'RiseAdvisory/Daisy-System-Explainers',
    commit: git('rev-parse', 'HEAD'),
  },
  topics: topics
    .filter((t) => usedTopics.has(t.slug))
    .map(({ slug, label, description }) => ({ slug, label, description })),
  videos: videos.map(({ order, ...video }) => video),
};

// Formatted with the repo's Prettier settings, as the pre-commit hook would format it.
const prettierOptions = {
  ...(await prettier.resolveConfig(OUT)),
  filepath: OUT,
};
writeFileSync(
  OUT,
  await prettier.format(JSON.stringify(data), prettierOptions),
);
writeLlmsFull(data);
console.log(
  `Wrote ${data.videos.length} videos in ${data.topics.length} topics ` +
    `(${data.videos.filter((v) => v.tablet).length} with an iPad version) to ${relative(ROOT, OUT)}.`,
);
if (skipped.length)
  console.log(`Not published yet, left out: ${skipped.sort().join(', ')}`);
