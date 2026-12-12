/**
 * A blog post's body, rendered on the server, so the HTML the site sends holds
 * the whole article. Crawlers that don't run JavaScript (most AI ones) read it
 * as it is.
 *
 * The bodies are files in this repo, not user input, so the page doesn't run
 * them through DOMPurify on every request. A test checks instead that DOMPurify
 * would leave every body unchanged (src/lib/constants/blog/__tests__).
 */
export function ArticleBody({ html }: { html: string }) {
  return (
    <div className="px-4 md:px-[280px] py-10 md:py-16">
      <article
        className="blog-content"
        dangerouslySetInnerHTML={{ __html: html }}
      />
    </div>
  );
}
