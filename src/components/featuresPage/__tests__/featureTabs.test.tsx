import { fireEvent, render, screen } from '@testing-library/react';
import { ColumnTabsDesktop } from '../ColumnTabsDesktop';
import { TabsFeaturesProfessional } from '../TabsFeaturesPage';
import type { FeatureListItem } from '@/types/strapi';

jest.mock('next/navigation', () => ({
  usePathname: () => '/en/features/business',
}));

const card = (id: number, title: string): FeatureListItem =>
  ({
    id,
    attributes: {
      sortId: id,
      title,
      description: `${title} description`,
      picture: { data: [{ attributes: { url: `/images/${id}.webp` } }] },
      stylePicture: {},
      mobilePicture: { data: null },
      mobileStylePicture: {},
    },
  }) as unknown as FeatureListItem;

const cards = [
  card(1, 'First card'),
  card(2, 'Second card'),
  card(3, 'Third card'),
];
const leaf = { src: '/leaf.png', width: 10, height: 10 };

describe.each([
  ['the side-by-side tabs', TabsFeaturesProfessional],
  ['the wide tabs', ColumnTabsDesktop],
])('%s on the features page', (_name, Component) => {
  const renderTabs = () =>
    render(
      <Component
        itemsList={null}
        styleLeaf=""
        bgImage={leaf}
        title="Section"
        description="Section description"
        dataList={cards}
        idFeatures="section"
      />,
    );

  const panelOf = (alt: string) =>
    screen.getByAltText(alt).closest('[role="tabpanel"]') as HTMLElement;

  it("puts every card's image on the page before any card is chosen, so the browser can load them early", () => {
    renderTabs();
    for (const { attributes } of cards) {
      const image = screen.getByAltText(attributes.title);
      // Lazy: the browser fetches them as the section nears the screen, not all at page load.
      expect(image).toHaveAttribute('loading', 'lazy');
    }
  });

  it("shows only the chosen card's image, and hides the others without display: none", () => {
    renderTabs();
    expect(panelOf('First card')).toHaveAttribute('data-state', 'active');
    for (const alt of ['Second card', 'Third card']) {
      const panel = panelOf(alt);
      expect(panel).toHaveAttribute('data-state', 'inactive');
      // visibility: hidden, which still lets lazy images load (display: none would not).
      expect(panel).toHaveClass('data-[state=inactive]:invisible');
      expect(panel).not.toHaveAttribute('hidden');
    }
  });

  it('keeps the images on the page when another card is chosen', () => {
    renderTabs();
    fireEvent.mouseDown(screen.getByRole('tab', { name: /Second card/ }), {
      button: 0,
    });
    expect(panelOf('Second card')).toHaveAttribute('data-state', 'active');
    expect(panelOf('First card')).toHaveAttribute('data-state', 'inactive');
    expect(screen.getAllByRole('tabpanel', { hidden: true })).toHaveLength(3);
  });
});
