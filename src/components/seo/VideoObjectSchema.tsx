interface VideoObjectSchemaProps {
  name: string;
  description: string;
  thumbnailUrl: string;
  uploadDate: string;
  embedUrl: string;
  /** The page the video plays on. */
  url: string;
  /** ISO 8601, e.g. PT45S. */
  duration?: string;
  /** The narration, word for word. */
  transcript?: string;
  inLanguage?: string;
}

/**
 * schema.org VideoObject for a page whose main content is a video, so search
 * engines and answer engines can list the video, its length and its transcript.
 */
export function VideoObjectSchema({
  name,
  description,
  thumbnailUrl,
  uploadDate,
  embedUrl,
  url,
  duration,
  transcript,
  inLanguage = 'en',
}: VideoObjectSchemaProps) {
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'VideoObject',
    name,
    description,
    thumbnailUrl: [thumbnailUrl],
    uploadDate,
    ...(duration ? { duration } : {}),
    embedUrl,
    url,
    inLanguage,
    ...(transcript ? { transcript } : {}),
    publisher: {
      '@type': 'Organization',
      name: 'The Daisy',
      url: 'https://www.jointhedaisy.com',
      logo: {
        '@type': 'ImageObject',
        url: 'https://www.jointhedaisy.com/icon-512.png',
      },
    },
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
    />
  );
}
