import { render } from '@testing-library/react';
import { FaqPersonaClient } from '../FaqPersonaClient';
import { MyUserTypeProvider } from '@/app/MyContext';
import { faqPageData } from '@/lib/constants/pages/faqPageData';
import { t } from '@/lib/constants/i18n';

jest.mock('next/navigation', () => ({
  usePathname: () => '/en/faq/business',
  useRouter: () => ({ push: jest.fn() }),
}));

describe('FAQ page headings', () => {
  it("has one h1, the page's own headline, with the sign-up banner below it as an h2", () => {
    const { container } = render(
      <MyUserTypeProvider>
        <FaqPersonaClient persona="business" />
      </MyUserTypeProvider>,
    );
    const h1s = container.querySelectorAll('h1');
    expect(h1s).toHaveLength(1);
    expect(h1s[0]).toHaveTextContent(
      t(faqPageData, 'en').business.heroSubtitle,
    );
    expect(
      Array.from(container.querySelectorAll('h2')).some((h) =>
        /Try The Daisy Free/.test(h.textContent ?? ''),
      ),
    ).toBe(true);
  });
});
