'use client';
import { useMemo } from 'react';
import { AboutPosts } from '@/components/blogPage/blogPosts/AboutPosts';
import { CreatePerfect } from '@/components/blogPage/blogPosts/CreatePerfect';
import { HeroBlogPage } from '@/components/blogPage/blogPosts/HeroBlogId';
import { SimilarTopics } from '@/components/blogPage/blogPosts/SimilarTopics';
import { usePostStore } from '@/store/post';
import { redirect, usePathname } from 'next/navigation';
import { blogCTAData } from '@/lib/constants/blog/blogPageCopy';
import { t } from '@/lib/constants/i18n';
import { getLocaleFromPathname } from '@/lib/utils/locale';
import type { BlogPostCard, UserType } from '@/lib/api/blog';

export const LegalClient = ({
  similarPosts,
}: {
  /** Cards for the "similar topics" list, from getSimilarTopicPosts. */
  similarPosts: Record<UserType, BlogPostCard[]>;
}) => {
  const { post } = usePostStore();
  const fullPathname = usePathname();
  const locale = useMemo(
    () => getLocaleFromPathname(fullPathname),
    [fullPathname],
  );

  const isEmpty = (obj: Record<string, unknown>) => {
    return JSON.stringify(obj) === '{}';
  };

  if (isEmpty(post)) redirect('/resources/blog-post');

  const ctaData = t(blogCTAData, locale);

  return (
    <div className="w-full">
      <HeroBlogPage />
      <AboutPosts />
      <CreatePerfect
        textDownload={ctaData.textDownload}
        textCreate={ctaData.textCreate}
      />
      <SimilarTopics titleSimilar={ctaData.titleSimilar} posts={similarPosts} />
    </div>
  );
};
