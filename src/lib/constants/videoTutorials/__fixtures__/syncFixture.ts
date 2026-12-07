import { execFileSync } from 'child_process';
import { copyFileSync, mkdtempSync, readFileSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';

/**
 * A cut-down Explainers repo for the tests: the receptionist onboarding course (with a made-up
 * published block), the unpublished staff course, the shared basics chapters and two short videos.
 * See README.md beside it.
 */
export const FIXTURE_EXPLAINERS = join(__dirname, 'explainers');

let result: { data: any; stdout: string; llmsFull: string } | undefined;

/**
 * Runs scripts/sync-video-tutorials.mjs on the fixture, writing to a temporary folder (never the
 * website's own files), and returns what it wrote. The script runs once per test file.
 */
export function syncFixture() {
  if (result) return result;
  const dir = mkdtempSync(join(tmpdir(), 'video-tutorials-'));
  const out = join(dir, 'videoTutorials.json');
  const llmsFull = join(dir, 'llms-full.txt');
  copyFileSync(join(process.cwd(), 'public/llms-full.txt'), llmsFull);
  const stdout = execFileSync(
    process.execPath,
    [
      join(process.cwd(), 'scripts/sync-video-tutorials.mjs'),
      '--explainers',
      FIXTURE_EXPLAINERS,
      '--out',
      out,
      '--llms-full',
      llmsFull,
    ],
    { encoding: 'utf8' },
  );
  result = {
    data: JSON.parse(readFileSync(out, 'utf8')),
    stdout,
    llmsFull: readFileSync(llmsFull, 'utf8'),
  };
  return result;
}
