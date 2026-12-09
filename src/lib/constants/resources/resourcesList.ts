import type { StaticImageData } from 'next/image';
import Blog from '../../../assets/images/Resources/blog-posts-resource.png';
import Testimonials from '../../../assets/images/Resources/testimonials-resource.png';
import Tutorials from '../../../assets/images/Resources/tutorials-guides-resource-hub.png';
import Updates from '../../../assets/images/Resources/platform-updates-resource.png';

/**
 * The picture beside the Resources menu, by the link it belongs to. Looked up by link rather
 * than by position, because the order of the items differs between the menus.
 */
export const resourcesDropDownImages: Record<string, StaticImageData> = {
  '/resources/blog-post': Blog,
  '/resources/tutorials': Tutorials,
  '/resources/video-tutorials': Tutorials,
  '/resources/testimonials': Testimonials,
  '/resources/updates': Updates,
};

/** Shown when no item is hovered. */
export const resourcesDropDownDefaultImage = Updates;
