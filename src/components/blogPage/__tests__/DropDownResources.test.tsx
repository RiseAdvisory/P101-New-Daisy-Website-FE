import { render, screen, fireEvent, within } from '@testing-library/react';
import { DropdownResources } from '../DropDownResources';
import { usePathname } from 'next/navigation';
import { resourcesDropdownData } from '@/lib/constants/shared/resourcesDropdownData';
import { resourcesDropDownImages } from '@/lib/constants/resources/resourcesList';

// Mock next/navigation
jest.mock('next/navigation', () => ({
  usePathname: jest.fn(() => '/en/business'),
}));

// Mock next/link
jest.mock('next/link', () => {
  return function MockLink({
    children,
    href,
    onClick,
    className,
  }: {
    children: React.ReactNode;
    href: string;
    onClick?: () => void;
    className?: string;
  }) {
    return (
      <a href={href} onClick={onClick} className={className}>
        {children}
      </a>
    );
  };
});

// Mock next/image
jest.mock('next/image', () => ({
  __esModule: true,
  default: (props: any) => {
    // eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text
    return <img {...props} />;
  },
}));

// usePathname mock is already set above

// Mock Zustand current page store
jest.mock('@/store/currentPage', () => ({
  useChangePage: jest.fn(() => ({ page: 'business' })),
}));

// Mock localStorage
const localStorageMock = (() => {
  let store: Record<string, string> = {};
  return {
    getItem: (key: string) => store[key] || null,
    setItem: (key: string, value: string) => {
      store[key] = value;
    },
    clear: () => {
      store = {};
    },
  };
})();
Object.defineProperty(window, 'localStorage', { value: localStorageMock });

describe('DropdownResources', () => {
  const mockSetOpenBlog = jest.fn();
  const mockSetActive = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
    localStorageMock.clear();
    localStorageMock.setItem('activePage', '/business');
    localStorageMock.setItem('lang', 'en');
    document.documentElement.setAttribute('dir', 'ltr');
  });

  describe('LTR Mode (English)', () => {
    beforeEach(() => {
      (usePathname as jest.Mock).mockReturnValue('/en/business');
    });

    it('should render dropdown when openBlog is true', () => {
      render(
        <DropdownResources
          openBlog={true}
          setOpenBlog={mockSetOpenBlog}
          setActive={mockSetActive}
        />,
      );

      expect(screen.getByText('BUSINESS')).toBeInTheDocument();
    });

    it('keeps the dropdown markup in the DOM when closed (visually hidden, but link graph intact)', () => {
      const { container } = render(
        <DropdownResources
          openBlog={false}
          setOpenBlog={mockSetOpenBlog}
          setActive={mockSetActive}
        />,
      );

      // Dropdown content is still rendered so crawlers see all the
      // /resources/* links even when the menu hasn't been opened.
      expect(screen.getByText('BUSINESS')).toBeInTheDocument();

      // Visibility is gated by CSS + ARIA, not by conditional rendering.
      const wrapper = container.firstElementChild as HTMLElement;
      expect(wrapper.getAttribute('aria-hidden')).toBe('true');
      expect(wrapper.className).toContain('md:opacity-0');
      expect(wrapper.className).toContain('md:pointer-events-none');
    });

    it('marks the dropdown wrapper as visible+interactive when openBlog is true', () => {
      const { container } = render(
        <DropdownResources
          openBlog={true}
          setOpenBlog={mockSetOpenBlog}
          setActive={mockSetActive}
        />,
      );
      const wrapper = container.firstElementChild as HTMLElement;
      expect(wrapper.getAttribute('aria-hidden')).toBe('false');
      expect(wrapper.className).toContain('md:opacity-100');
      expect(wrapper.className).toContain('md:pointer-events-auto');
    });

    it('should display all menu items with correct text alignment', () => {
      render(
        <DropdownResources
          openBlog={true}
          setOpenBlog={mockSetOpenBlog}
          setActive={mockSetActive}
        />,
      );

      expect(screen.getByText('Blog posts')).toBeInTheDocument();
      expect(screen.getByText('Tutorials & Guides')).toBeInTheDocument();
      expect(screen.getByText('Customer testimonials')).toBeInTheDocument();
      expect(screen.getByText('Updates')).toBeInTheDocument();

      // Check for left padding in LTR mode
      const linkElement = screen.getByText('Blog posts').closest('a');
      expect(linkElement).toHaveClass('ltr:pl-4');
    });

    it('should have correct positioning classes for LTR', () => {
      const { container } = render(
        <DropdownResources
          openBlog={true}
          setOpenBlog={mockSetOpenBlog}
          setActive={mockSetActive}
        />,
      );

      const dropdown = container.querySelector('.fixed');
      expect(dropdown).toHaveClass('left-0');
      expect(dropdown).toHaveClass('rtl:left-auto');
      expect(dropdown).toHaveClass('rtl:right-0');
    });

    it('should close dropdown when clicking outside', () => {
      render(
        <DropdownResources
          openBlog={true}
          setOpenBlog={mockSetOpenBlog}
          setActive={mockSetActive}
        />,
      );

      // Click outside the dropdown
      fireEvent.mouseDown(document.body);

      expect(mockSetOpenBlog).toHaveBeenCalledWith(false);
    });

    it('should call setOpenBlog when clicking a menu item', () => {
      render(
        <DropdownResources
          openBlog={true}
          setOpenBlog={mockSetOpenBlog}
          setActive={mockSetActive}
        />,
      );

      fireEvent.click(screen.getByText('Blog posts'));

      expect(mockSetOpenBlog).toHaveBeenCalledWith(false);
    });

    it('should render image element before content element in LTR', () => {
      const { container } = render(
        <DropdownResources
          openBlog={true}
          setOpenBlog={mockSetOpenBlog}
          setActive={mockSetActive}
        />,
      );

      const flexContainer = container.querySelector('.flex.ltr\\:flex-row');
      const firstChild = flexContainer?.firstChild as HTMLElement;

      // In LTR, image should be first child
      expect(firstChild).toHaveClass('max-w-[420px]');
    });
  });

  describe('RTL Mode (Arabic)', () => {
    beforeEach(() => {
      (usePathname as jest.Mock).mockReturnValue('/ar/business');
      localStorageMock.setItem('lang', 'ar');
      document.documentElement.setAttribute('dir', 'rtl');
    });

    it('should render dropdown in RTL mode with Arabic content', () => {
      render(
        <DropdownResources
          openBlog={true}
          setOpenBlog={mockSetOpenBlog}
          setActive={mockSetActive}
        />,
      );

      expect(screen.getByText('الأعمال')).toBeInTheDocument();
    });

    it('should display all menu items in Arabic with correct text alignment', () => {
      render(
        <DropdownResources
          openBlog={true}
          setOpenBlog={mockSetOpenBlog}
          setActive={mockSetActive}
        />,
      );

      expect(screen.getByText('مقالات المدونة')).toBeInTheDocument();
      expect(screen.getByText('الدروس والأدلة')).toBeInTheDocument();
      expect(screen.getByText('شهادات العملاء')).toBeInTheDocument();
      expect(screen.getByText('التحديثات')).toBeInTheDocument();

      // Check for right padding in RTL mode
      const linkElement = screen.getByText('مقالات المدونة').closest('a');
      expect(linkElement).toHaveClass('rtl:pr-4');
    });

    it('should have rtl:text-right class for heading in RTL mode', () => {
      render(
        <DropdownResources
          openBlog={true}
          setOpenBlog={mockSetOpenBlog}
          setActive={mockSetActive}
        />,
      );

      const heading = screen.getByText('الأعمال');
      expect(heading).toHaveClass('rtl:text-right');
    });

    it('should render content element before image element in RTL', () => {
      const { container } = render(
        <DropdownResources
          openBlog={true}
          setOpenBlog={mockSetOpenBlog}
          setActive={mockSetActive}
        />,
      );

      const flexContainer = container.querySelector('.flex.ltr\\:flex-row');
      // In RTL (lang=ar), component renders contentElement first, then imageElement
      const firstChild = flexContainer?.firstChild as HTMLElement;
      expect(firstChild).toHaveClass('flex-1');
    });

    it('should apply flex-row-reverse in RTL mode', () => {
      const { container } = render(
        <DropdownResources
          openBlog={true}
          setOpenBlog={mockSetOpenBlog}
          setActive={mockSetActive}
        />,
      );

      const flexContainer = container.querySelector('.flex');
      expect(flexContainer).toHaveClass('rtl:flex-row-reverse');
    });
  });

  describe('Hover Behavior', () => {
    beforeEach(() => {
      (usePathname as jest.Mock).mockReturnValue('/en/business');
    });

    it('should have hover styles on menu items', () => {
      render(
        <DropdownResources
          openBlog={true}
          setOpenBlog={mockSetOpenBlog}
          setActive={mockSetActive}
        />,
      );

      const listItem = screen.getByText('Blog posts').closest('li');
      expect(listItem).toHaveClass('hover:bg-[#E8E9E9]');
      expect(listItem).toHaveClass('hover:outline-gray-300');
      expect(listItem).toHaveClass('hover:outline');
    });
  });

  describe('Video tutorials', () => {
    beforeEach(() => {
      (usePathname as jest.Mock).mockReturnValue('/en/business');
    });

    it('links to the video tutorials from the business menu', () => {
      render(
        <DropdownResources
          openBlog={true}
          setOpenBlog={mockSetOpenBlog}
          setActive={mockSetActive}
        />,
      );
      expect(screen.getByText('Video tutorials').closest('a')).toHaveAttribute(
        'href',
        '/en/resources/video-tutorials',
      );
    });

    it('links to them from the professional menu too, but not the customer one', () => {
      // The videos show the business side of the app, which customers do not use.
      const navs = (persona: 'customer' | 'business' | 'professional') =>
        resourcesDropdownData[persona].en.columns.flat().map((i) => i.nav);
      expect(navs('professional')).toContain('/resources/video-tutorials');
      expect(navs('customer')).not.toContain('/resources/video-tutorials');
    });

    it('has a picture for every item in every menu', () => {
      for (const persona of Object.values(resourcesDropdownData))
        for (const content of Object.values(persona))
          for (const item of content.columns.flat())
            expect(resourcesDropDownImages[item.nav]).toBeDefined();
    });
  });

  describe('Columns', () => {
    const columnTitles = () =>
      screen.getAllByRole('list').map((list) =>
        within(list)
          .getAllByRole('heading', { level: 3 })
          .map((h) => h.textContent),
      );

    it('lists Blog posts, Updates and Customer testimonials first, then Tutorials & Guides and Video tutorials', () => {
      (usePathname as jest.Mock).mockReturnValue('/en/business');
      render(
        <DropdownResources
          openBlog={true}
          setOpenBlog={mockSetOpenBlog}
          setActive={mockSetActive}
        />,
      );
      expect(columnTitles()).toEqual([
        ['Blog posts', 'Updates', 'Customer testimonials'],
        ['Tutorials & Guides', 'Video tutorials'],
      ]);
    });

    it('uses the same order in every menu, without the videos where there are none', () => {
      for (const persona of Object.values(resourcesDropdownData))
        for (const content of Object.values(persona)) {
          const navs = content.columns.map((column) =>
            column.map((i) => i.nav),
          );
          expect(navs[0]).toEqual([
            '/resources/blog-post',
            '/resources/updates',
            '/resources/testimonials',
          ]);
          expect(navs[1][0]).toBe('/resources/tutorials');
        }
    });
  });

  describe('Page Type Selection', () => {
    it('should show customer resources when activePage is /customer', () => {
      (usePathname as jest.Mock).mockReturnValue('/en/customer');
      localStorageMock.setItem('activePage', '/customer');

      render(
        <DropdownResources
          openBlog={true}
          setOpenBlog={mockSetOpenBlog}
          setActive={mockSetActive}
        />,
      );

      expect(screen.getByText('CUSTOMER')).toBeInTheDocument();
    });

    it('should show professional resources when activePage is /professional', () => {
      (usePathname as jest.Mock).mockReturnValue('/en/professional');
      localStorageMock.setItem('activePage', '/professional');

      render(
        <DropdownResources
          openBlog={true}
          setOpenBlog={mockSetOpenBlog}
          setActive={mockSetActive}
        />,
      );

      expect(screen.getByText('PROFESSIONAL')).toBeInTheDocument();
    });
  });
});
