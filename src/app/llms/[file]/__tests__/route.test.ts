/**
 * @jest-environment node
 */
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { GET, generateStaticParams } from '../route';

jest.mock('@/lib/release/releases', () => {
  const { releases } = jest.requireActual('@/lib/release/releases');
  return {
    releases: {
      ...releases,
      blog: { ...releases.blog, 'white-label-salon-booking': false },
    },
  };
});

const OFF_URL =
  'https://www.jointhedaisy.com/en/resources/blog/business/white-label-salon-booking';

async function serve(
  file: string,
): Promise<{ status: number; type: string | null; text: string }> {
  const response = GET(new Request(`https://www.jointhedaisy.com/${file}`), {
    params: { file },
  });
  return {
    status: response.status,
    type: response.headers.get('content-type'),
    text: await response.text(),
  };
}

const original = (file: string) =>
  readFileSync(path.join(process.cwd(), 'public', file), 'utf8');

afterEach(() => {
  delete process.env.SHOW_UNRELEASED_CONTENT;
});

describe('/llms.txt and /llms-full.txt', () => {
  it('builds both files', () => {
    expect(generateStaticParams()).toEqual([
      { file: 'llms.txt' },
      { file: 'llms-full.txt' },
    ]);
  });

  it.each(['llms.txt', 'llms-full.txt'])(
    'serves %s as text without the lines about switched-off posts',
    async (file) => {
      expect(original(file)).toContain(OFF_URL);

      const { status, type, text } = await serve(file);
      expect(status).toBe(200);
      expect(type).toBe('text/plain; charset=utf-8');
      expect(text).not.toContain(OFF_URL);

      const dropped = original(file)
        .split('\n')
        .filter((line) => !text.split('\n').includes(line));
      expect(dropped.length).toBeGreaterThan(0);
      expect(dropped.every((line) => line.includes(OFF_URL))).toBe(true);
    },
  );

  it.each(['llms.txt', 'llms-full.txt'])(
    'serves %s unchanged on staging',
    async (file) => {
      process.env.SHOW_UNRELEASED_CONTENT = 'true';
      expect((await serve(file)).text).toBe(original(file));
    },
  );

  it('serves nothing else', async () => {
    expect((await serve('robots.txt')).status).toBe(404);
  });
});
