import { SITE_DESCRIPTION, SITE_NAME, SITE_URL } from '@/lib/site';
import { CARD_FEES } from '@/lib/marketing-content';

export const ORG_ID = `${SITE_URL}/#organization`;
export const APP_ID = `${SITE_URL}/#software`;

export function organization() {
  return { '@type': 'Organization', '@id': ORG_ID, name: SITE_NAME, url: SITE_URL + '/', areaServed: { '@type': 'Country', name: 'New Zealand' } };
}
export function website() {
  return { '@type': 'WebSite', '@id': `${SITE_URL}/#website`, name: SITE_NAME, url: SITE_URL + '/', inLanguage: 'en-NZ', publisher: { '@id': ORG_ID } };
}
export function software(extra: Record<string, unknown> = {}) {
  return {
    '@type': 'SoftwareApplication', '@id': APP_ID, name: SITE_NAME, url: SITE_URL + '/', applicationCategory: 'BusinessApplication', applicationSubCategory: 'Salon booking software', operatingSystem: 'Web',
    description: SITE_DESCRIPTION, publisher: { '@id': ORG_ID },
    featureList: ['Team calendar', 'Online booking page', 'Email reminders', 'Waitlist', 'Gift cards, packages and memberships', 'Checkout and sales', 'Reports and payroll', 'CSV import of clients, services and appointments'],
    offers: [
      { '@type': 'Offer', name: 'Solo', price: '24', priceCurrency: 'NZD', description: '$24 + GST a month for one stylist. Every feature included. ' + CARD_FEES, priceSpecification: { '@type': 'UnitPriceSpecification', price: '24', priceCurrency: 'NZD', unitText: 'MONTH', valueAddedTaxIncluded: false } },
      { '@type': 'Offer', name: 'Team of 2 or more', price: '19', priceCurrency: 'NZD', description: '$19 + GST per stylist a month for teams of two or more. Every feature included. ' + CARD_FEES, priceSpecification: { '@type': 'UnitPriceSpecification', price: '19', priceCurrency: 'NZD', unitText: 'MONTH', valueAddedTaxIncluded: false, referenceQuantity: { '@type': 'QuantitativeValue', value: 1, unitText: 'stylist' } } },
    ],
    ...extra,
  };
}
export function graph(...nodes: object[]) { return { '@context': 'https://schema.org', '@graph': nodes }; }
