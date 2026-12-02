import { m } from '#lib/paraglide/messages.js';

// Labels are getters so they resolve with the locale at render time, not at module load.

export const FOOTER_EXPLORE = [
  {
    get label() {
      return m.components_regular_footer_product_listing();
    }
  },
  {
    get label() {
      return m.components_regular_footer_my_profile();
    }
  },
  {
    get label() {
      return m.components_regular_footer_category_listing();
    }
  }
];

/**
 * Built-in links of the footer's terms block. The storefront shows them until the superadmin sets
 * the block's title and links on the help page. Returns point to the public returns policy.
 */
export const FOOTER_TERMS_DEFAULT = [
  {
    get label() {
      return m.components_regular_footer_returns();
    },
    href: '/help/returns-exchanges'
  },
  {
    get label() {
      return m.storefront_nav_privacy();
    },
    href: '/privacy-policy'
  },
  {
    get label() {
      return m.storefront_nav_purchase_protection();
    },
    href: '/help/purchase-protection'
  },
  {
    get label() {
      return m.storefront_nav_help();
    },
    href: '/help'
  }
];


/** Footer legal line in the active locale. Call it at render time. */
export function footerLegal(brand: string): string {
  return m.components_regular_footer_legal({ year: new Date().getFullYear(), brand });
}
