import { render } from '@testing-library/react';
import BlogPostContent from '../BlogPostContent';
import type { BlogPost, BlogPostAttributes } from '@/lib/api/blog';

// Mock dependencies
jest.mock('@/store/post', () => ({
  usePostStore: () => ({
    handlePost: jest.fn(),
    setHandleId: jest.fn(),
  }),
}));

jest.mock('@/store/currentPath', () => ({
  useChoosePath: () => ({
    choosePathStrapi: jest.fn(),
    chooseBreadcrumb: jest.fn(),
    choosePatnName: jest.fn(),
  }),
}));

jest.mock('next/navigation', () => ({
  usePathname: jest.fn(() => '/en/resources/blog'),
}));

// Mock components
jest.mock('@/components/blogPage/blogPosts/HeroBlogId', () => ({
  HeroBlogPage: ({ post }: { post?: BlogPostAttributes }) => (
    <div data-testid="hero-blog-page">{post?.title}</div>
  ),
}));

jest.mock('@/components/blogPage/blogPosts/AboutAuthor', () => ({
  AboutAuthor: ({ post }: { post?: BlogPostAttributes }) => (
    <div data-testid="about-author">{post?.title}</div>
  ),
}));

jest.mock('@/components/blogPage/blogPosts/CreatePerfect', () => ({
  CreatePerfect: ({ textDownload, textCreate }: any) => (
    <div data-testid="create-perfect">
      <span data-testid="text-download">{textDownload}</span>
      <span data-testid="text-create">{textCreate}</span>
    </div>
  ),
}));

jest.mock('@/components/blogPage/blogPosts/SimilarTopics', () => ({
  SimilarTopics: ({ titleSimilar }: any) => (
    <div data-testid="similar-topics">
      <span data-testid="title-similar">{titleSimilar}</span>
    </div>
  ),
}));

describe('BlogPostContent', () => {
  const mockPost: BlogPost = {
    id: 1,
    attributes: {
      title: 'Test Blog Post',
      slug: 'test-blog-post',
      description: 'Test description',
      publishedAt: '2026-01-15T10:00:00.000Z',
      updatedAt: '2026-01-16T10:00:00.000Z',
      locale: 'en',
    },
  };

  const noSimilarPosts = { customer: [], business: [], professional: [] };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should render all child components', () => {
    const { getByTestId } = render(
      <BlogPostContent
        post={mockPost}
        userType="customer"
        similarPosts={noSimilarPosts}
      >
        <div data-testid="article-body">Body</div>
      </BlogPostContent>,
    );

    expect(getByTestId('hero-blog-page')).toBeInTheDocument();
    expect(getByTestId('article-body')).toBeInTheDocument();
    expect(getByTestId('about-author')).toBeInTheDocument();
    expect(getByTestId('create-perfect')).toBeInTheDocument();
    expect(getByTestId('similar-topics')).toBeInTheDocument();
  });

  it('hands the post to the hero and the author box as props, so the server renders them', () => {
    const { getByTestId } = render(
      <BlogPostContent
        post={mockPost}
        userType="customer"
        similarPosts={noSimilarPosts}
      >
        <div data-testid="article-body">Body</div>
      </BlogPostContent>,
    );

    expect(getByTestId('hero-blog-page')).toHaveTextContent('Test Blog Post');
    expect(getByTestId('about-author')).toHaveTextContent('Test Blog Post');
  });

  it('should display CTA text from local data', () => {
    const { getByTestId } = render(
      <BlogPostContent
        post={mockPost}
        userType="customer"
        similarPosts={noSimilarPosts}
      >
        <div data-testid="article-body">Body</div>
      </BlogPostContent>,
    );

    expect(getByTestId('text-download')).toHaveTextContent(
      'Download the app and start your free trial today.',
    );
    expect(getByTestId('text-create')).toHaveTextContent(
      'Try The Daisy Free for 14 Days. No Commitment, No Card Required',
    );
    expect(getByTestId('title-similar')).toHaveTextContent(
      'Other Topics That May Interest You',
    );
  });

  it('should handle business user type', () => {
    const { getByTestId } = render(
      <BlogPostContent
        post={mockPost}
        userType="business"
        similarPosts={noSimilarPosts}
      >
        <div data-testid="article-body">Body</div>
      </BlogPostContent>,
    );

    expect(getByTestId('hero-blog-page')).toBeInTheDocument();
  });

  it('should handle professional user type', () => {
    const { getByTestId } = render(
      <BlogPostContent
        post={mockPost}
        userType="professional"
        similarPosts={noSimilarPosts}
      >
        <div data-testid="article-body">Body</div>
      </BlogPostContent>,
    );

    expect(getByTestId('hero-blog-page')).toBeInTheDocument();
  });
});
