import { sanitizeBody } from '@/lib/blog/sanitizeBody';

/**
 * A blog post's body, rendered on the server, so the HTML the site sends holds
 * the whole article. Crawlers that don't run JavaScript (most AI ones) read it
 * as it is. The body is cleaned with an allowlist first (sanitizeBody).
 */
export function ArticleBody({ html }: { html: string }) {
  return (
    <div className="px-4 md:px-[280px] py-10 md:py-16">
      <article
        className="blog-content"
        dangerouslySetInnerHTML={{ __html: sanitizeBody(html) }}
      />
    </div>
  );
}
