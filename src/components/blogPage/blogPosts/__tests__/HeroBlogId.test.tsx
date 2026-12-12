import { render, screen } from '@testing-library/react';
import { HeroBlogPage } from '../HeroBlogId';
import { usePostStore } from '@/store/post';
import type { BlogPostAttributes } from '@/lib/api/blog';

jest.mock('next/navigation', () => ({
  usePathname: () => '/en/resources/blog/business/test-post',
}));

/** Attributes as the blog post page passes them: a post without its body. */
const attributes: BlogPostAttributes = {
  title: 'How to fill empty slots',
  slug: 'test-post',
  description: 'A test post',
  createdAt: '2026-01-15T10:00:00.000Z',
  updatedAt: '2026-01-15T10:00:00.000Z',
  publishedAt: '2026-01-15T10:00:00.000Z',
  locale: 'en',
  user: {
    data: {
      id: 1,
      attributes: { name: 'Julian Moreau', date: '2026-01-15', time: '6' },
    },
  },
};

describe('HeroBlogPage', () => {
  beforeEach(() => usePostStore.setState({ post: {} }));

  it('renders the title, author and date from the post it is given, with the store empty', () => {
    render(<HeroBlogPage post={attributes} />);
    expect(
      screen.getByRole('heading', {
        level: 1,
        name: 'How to fill empty slots',
      }),
    ).toBeInTheDocument();
    expect(screen.getByText('Julian Moreau')).toBeInTheDocument();
    expect(screen.getByText(/15 January 2026/)).toBeInTheDocument();
  });

  it('prefers the post it is given over the store', () => {
    usePostStore.setState({ post: { ...attributes, title: 'Stale title' } });
    render(<HeroBlogPage post={attributes} />);
    expect(
      screen.getByRole('heading', {
        level: 1,
        name: 'How to fill empty slots',
      }),
    ).toBeInTheDocument();
  });

  it('still reads the store when no post is given (the old /resources/legal route)', () => {
    usePostStore.setState({ post: { ...attributes, title: 'From the store' } });
    render(<HeroBlogPage />);
    expect(
      screen.getByRole('heading', { level: 1, name: 'From the store' }),
    ).toBeInTheDocument();
  });
});
