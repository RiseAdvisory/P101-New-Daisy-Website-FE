import { readFileSync } from 'node:fs';
import path from 'node:path';
import { dropHiddenLines } from '@/lib/release';

/**
 * Serves public/llms.txt and public/llms-full.txt (next.config.mjs rewrites
 * /llms.txt and /llms-full.txt here) without the lines that link to content
 * switched off in src/lib/release/releases.ts. Built once, at build time.
 */

const FILES = ['llms.txt', 'llms-full.txt'];

export const dynamic = 'force-static';
export const dynamicParams = false;

export function generateStaticParams() {
  return FILES.map((file) => ({ file }));
}

export function GET(
  _request: Request,
  { params }: { params: { file: string } },
) {
  if (!FILES.includes(params.file))
    return new Response('Not found', { status: 404 });

  const text = readFileSync(
    path.join(process.cwd(), 'public', params.file),
    'utf8',
  );
  return new Response(dropHiddenLines(text), {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
}
