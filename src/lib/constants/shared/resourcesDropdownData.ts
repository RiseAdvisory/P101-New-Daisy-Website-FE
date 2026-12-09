import { I18nContent } from '../i18n';

export interface ResourceItem {
  nav: string;
  title: string;
  description: string;
}

export interface ResourcesDropdownContent {
  title: string;
  /** The menu's two columns, each read from top to bottom. */
  columns: [ResourceItem[], ResourceItem[]];
}

export type ResourcesDropdownPageType =
  | 'customer'
  | 'business'
  | 'professional';

export type ResourcesDropdownData = Record<
  ResourcesDropdownPageType,
  I18nContent<ResourcesDropdownContent>
>;

const en = {
  blog: {
    nav: '/resources/blog-post',
    title: 'Blog posts',
    description: 'Find cool stories and ideas',
  },
  updates: {
    nav: '/resources/updates',
    title: 'Updates',
    description: 'Latest features and improvements',
  },
  tutorials: {
    nav: '/resources/tutorials',
    title: 'Tutorials & Guides',
    description: 'Step-by-step guides to get the most from Daisy',
  },
  videoTutorials: {
    nav: '/resources/video-tutorials',
    title: 'Video tutorials',
    description: 'Watch how to use the Daisy app',
  },
  testimonials: {
    nav: '/resources/testimonials',
    title: 'Customer testimonials',
    description: 'Real stories from happy customers',
  },
} satisfies Record<string, ResourceItem>;

// No video tutorials in Arabic yet: the videos are English only.
const ar = {
  blog: {
    nav: '/resources/blog-post',
    title: 'مقالات المدونة',
    description: 'اكتشف قصصًا وأفكارًا مميزة',
  },
  updates: {
    nav: '/resources/updates',
    title: 'التحديثات',
    description: 'أحدث الميزات والتحسينات',
  },
  tutorials: {
    nav: '/resources/tutorials',
    title: 'الدروس والأدلة',
    description: 'أدلة خطوة بخطوة للاستفادة القصوى من ديزي',
  },
  testimonials: {
    nav: '/resources/testimonials',
    title: 'شهادات العملاء',
    description: 'قصص حقيقية من عملاء سعداء',
  },
} satisfies Record<string, ResourceItem>;

export const resourcesDropdownData: ResourcesDropdownData = {
  // The customer menu has no video tutorials: the videos show the business side of the app.
  customer: {
    en: {
      title: 'CUSTOMER',
      columns: [[en.blog, en.updates, en.tutorials], [en.testimonials]],
    },
    ar: {
      title: 'العملاء',
      columns: [[ar.blog, ar.updates, ar.tutorials], [ar.testimonials]],
    },
  },

  business: {
    en: {
      title: 'BUSINESS',
      columns: [
        [en.blog, en.updates, en.tutorials, en.videoTutorials],
        [en.testimonials],
      ],
    },
    ar: {
      title: 'الأعمال',
      columns: [[ar.blog, ar.updates, ar.tutorials], [ar.testimonials]],
    },
  },

  professional: {
    en: {
      title: 'PROFESSIONAL',
      columns: [
        [en.blog, en.updates, en.tutorials, en.videoTutorials],
        [en.testimonials],
      ],
    },
    ar: {
      title: 'المحترفون',
      columns: [[ar.blog, ar.updates, ar.tutorials], [ar.testimonials]],
    },
  },
};
