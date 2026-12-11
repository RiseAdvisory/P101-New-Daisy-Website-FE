import { I18nContent } from '@/lib/constants/i18n';

/**
 * Blog hero data (formerly from hero-resources-blogposts endpoint)
 */
export const blogHeroData: I18nContent<{
  title: string;
  subtitle: string;
  description?: string;
  breadcrumbs?: string;
}> = {
  en: {
    title: 'Blog Posts',
    subtitle:
      'Insights, tips, and stories from the world of beauty and wellness',
    description:
      'Stay up to date with the latest trends, expert advice, and platform updates.',
    breadcrumbs: 'Resources > Blog Posts',
  },
  ar: {
    title: 'مقالات المدونة',
    subtitle: 'رؤى ونصائح وقصص من عالم الجمال والعافية',
    description:
      'ابقَ على اطلاع بأحدث الاتجاهات ونصائح الخبراء وتحديثات المنصة.',
    breadcrumbs: 'الموارد > مقالات المدونة',
  },
};

/**
 * CTA data (formerly from legal-downloads endpoint)
 */
export const blogCTAData: I18nContent<{
  textCreate: string;
  textDownload: string;
  titleSimilar: string;
}> = {
  en: {
    textCreate:
      'Try The Daisy Free for 14 Days. No Commitment, No Card Required',
    textDownload: 'Download the app and start your free trial today.',
    titleSimilar: 'Other Topics That May Interest You',
  },
  ar: {
    textCreate: 'جرّب ديزي مجانًا لمدة 14 يومًا. من دون التزام أو بطاقة.',
    textDownload: 'حمّل التطبيق وابدأ تجربتك المجانية اليوم.',
    titleSimilar: 'مواضيع أخرى قد تهمك',
  },
};
