import type { Language, TransactionType } from './constants.js';

/**
 * Single source of truth for the built-in category tree.
 * - `key` is stable and language independent (stored in the database).
 * - Labels live here, so API (seed, CSV import) and web share them. No separate i18n files needed.
 * - Child keys are "<parent>.<child>" because names such as "interests" exist under two parents.
 */
export interface CategoryDef {
  key: string;
  type: TransactionType;
  label: Record<Language, string>;
  children: { key: string; label: Record<Language, string> }[];
}

type Row = [slug: string, en: string, de: string];

function group(
  key: string,
  type: TransactionType,
  en: string,
  de: string,
  rows: Row[],
): CategoryDef {
  return {
    key,
    type,
    label: { en, de },
    children: rows.map(([slug, e, d]) => ({ key: `${key}.${slug}`, label: { en: e, de: d } })),
  };
}

export const CATEGORY_TREE: CategoryDef[] = [
  group('communication', 'EXPENSE', 'Communication', 'Kommunikation', [
    ['broadcasting_fees', 'Broadcasting Fees', 'Rundfunkgebühren'],
    ['cellular', 'Cellular', 'Mobilfunk'],
    ['domain_and_hosting', 'Domain & Hosting', 'Domain und Hosting'],
    ['dsl', 'DSL', 'DSL'],
  ]),
  group('education_and_job', 'EXPENSE', 'Education & Job', 'Bildung und Beruf', [
    ['coaching', 'Coaching', 'Coaching'],
    ['office_material', 'Office Material', 'Büromaterial'],
    ['school', 'School', 'Schule'],
    ['tuition_fees', 'Tuition Fees', 'Studiengebühren'],
    ['work_union', 'Work Union', 'Gewerkschaft'],
  ]),
  group('finance', 'EXPENSE', 'Finance', 'Finanzen', [
    ['account_management_fees', 'Account Management Fees', 'Kontoführungsgebühren'],
    ['child_support', 'Child Support', 'Unterhalt'],
    ['donation', 'Donation', 'Spende'],
    ['foreign_currency_charges', 'Foreign Currency Charges', 'Fremdwährungsgebühren'],
    ['insurance', 'Insurance', 'Versicherung'],
    ['interests', 'Interests', 'Zinsen'],
    ['investments', 'Investments', 'Investitionen'],
    ['public_authorities', 'Public Authorities', 'Behörden'],
    ['taxes_and_levies', 'Taxes & Levies', 'Steuern und Abgaben'],
  ]),
  group('food_and_drinks', 'EXPENSE', 'Food & Drinks', 'Essen und Trinken', [
    ['bakery_cafe', 'Bakery / Café', 'Bäckerei / Café'],
    ['bar', 'Bar', 'Bar'],
    ['butcher', 'Butcher', 'Metzgerei'],
    ['fast_food', 'Fast Food', 'Fast Food'],
    ['groceries', 'Groceries', 'Lebensmittel'],
    ['liquor_store', 'Liquor Store', 'Spirituosenladen'],
    ['restaurant', 'Restaurant', 'Restaurant'],
  ]),
  group('health', 'EXPENSE', 'Health', 'Gesundheit', [
    ['dentist', 'Dentist', 'Zahnarzt'],
    ['gym', 'Gym', 'Fitnessstudio'],
    ['hairdresser', 'Hairdresser', 'Friseur'],
    ['doctors_visit_hospital', "Doctor's Visit / Hospital", 'Arztbesuch / Krankenhaus'],
    ['optometry', 'Optometry', 'Optiker'],
    ['pharmacy', 'Pharmacy', 'Apotheke'],
    ['swimming_pool', 'Swimming Pool', 'Schwimmbad'],
  ]),
  group('income', 'INCOME', 'Income', 'Einkommen', [
    ['child_allowance', 'Child Allowance', 'Kindergeld'],
    ['deposit', 'Deposit', 'Einzahlung'],
    ['dividends', 'Dividends', 'Dividenden'],
    ['interests', 'Interests', 'Zinsen'],
    ['investment_gains', 'Investment Gains', 'Kapitalerträge'],
    ['parental_allowance', 'Parental Allowance', 'Elterngeld'],
    ['pension', 'Pension', 'Rente'],
    ['reimbursement', 'Reimbursement', 'Rückerstattung'],
    ['rental_income', 'Rental Income', 'Mieteinnahmen'],
    ['salary', 'Salary', 'Gehalt'],
    ['self_employed_income', 'Self-Employed Income', 'Einkommen aus Selbstständigkeit'],
    ['sick_pay', 'Sick Pay', 'Krankengeld'],
    ['unemployment_benefit', 'Unemployment Benefit', 'Arbeitslosengeld'],
  ]),
  group('leisure', 'EXPENSE', 'Leisure', 'Freizeit', [
    ['arts_and_culture', 'Arts & Culture', 'Kunst und Kultur'],
    ['cinema', 'Cinema', 'Kino'],
    ['newspaper_and_magazines', 'Newspaper & Magazines', 'Zeitungen und Magazine'],
    ['sports', 'Sports', 'Sport'],
    ['sports_club', 'Sports Club', 'Sportverein'],
    ['streaming', 'Streaming', 'Streaming'],
  ]),
  group('living_and_household', 'EXPENSE', 'Living & Household', 'Wohnen und Haushalt', [
    ['craft_services', 'Craft Services', 'Handwerksleistungen'],
    ['diy_and_garden', 'DIY & Garden', 'Heimwerken und Garten'],
    ['electricity', 'Electricity', 'Strom'],
    [
      'furnishings_and_household_goods',
      'Furnishings & Household Goods',
      'Möbel und Haushaltswaren',
    ],
    ['gas', 'Gas', 'Gas'],
    ['heating_oil', 'Heating Oil', 'Heizöl'],
    ['housekeeping_services', 'Housekeeping Services', 'Haushaltsdienste'],
    ['incidental_housing_costs', 'Incidental Housing Costs', 'Nebenkosten'],
    ['rent', 'Rent', 'Miete'],
    ['retirement_home', 'Retirement Home', 'Pflegeheim'],
    ['waste_charges', 'Waste Charges', 'Abfallgebühren'],
    ['water', 'Water', 'Wasser'],
  ]),
  group('mobility', 'EXPENSE', 'Mobility', 'Mobilität', [
    ['bicycle', 'Bicycle', 'Fahrrad'],
    ['car_service_and_parts', 'Car Service & Parts', 'Auto-Service und Teile'],
    ['ferry', 'Ferry', 'Fähre'],
    ['flights', 'Flights', 'Flüge'],
    ['fuel', 'Fuel', 'Kraftstoff'],
    ['intercity_bus', 'Intercity Bus', 'Fernbus'],
    ['parking', 'Parking', 'Parken'],
    ['public_transportation', 'Public Transportation', 'Öffentlicher Nahverkehr'],
    ['ridesharing', 'Ridesharing', 'Mitfahrgelegenheiten'],
    ['sharing_offers', 'Sharing Offers', 'Sharing-Angebote'],
    ['taxi_uber', 'Taxi / Uber', 'Taxi / Uber'],
    ['traffic_fines', 'Traffic Fines', 'Verkehrsstrafen'],
    ['train', 'Train', 'Zug'],
  ]),
  group('shopping', 'EXPENSE', 'Shopping', 'Einkauf', [
    ['accessories_and_jewellery', 'Accessories & Jewellery', 'Accessoires und Schmuck'],
    ['books', 'Books', 'Bücher'],
    ['clothing', 'Clothing', 'Kleidung'],
    ['drugstore', 'Drugstore', 'Drogerie'],
    ['electronics', 'Electronics', 'Elektronik'],
    ['flowers_and_plants', 'Flowers & Plants', 'Blumen und Pflanzen'],
    ['gifts', 'Gifts', 'Geschenke'],
    ['toys', 'Toys', 'Spielzeug'],
  ]),
  group('transfer', 'TRANSFER', 'Transfer', 'Transfer', [['internal', 'Internal', 'Intern']]),
  group('vacation', 'EXPENSE', 'Vacation', 'Urlaub', [
    ['hotel_and_accommodation', 'Hotel & Accommodation', 'Hotel und Unterkunft'],
    ['car_rental', 'Car Rental', 'Mietwagen'],
  ]),
];

const LABELS = new Map<string, Record<Language, string>>();
for (const parent of CATEGORY_TREE) {
  LABELS.set(parent.key, parent.label);
  for (const child of parent.children) LABELS.set(child.key, child.label);
}

/** Localized label for a category key. Falls back to the key itself for unknown/custom keys. */
export function categoryLabel(key: string, language: Language): string {
  return LABELS.get(key)?.[language] ?? key;
}

/**
 * Resolves a category by its English or German label (case-insensitive), as found in CSV files
 * written by the legacy app (English names) or by hand. Pass the parent label to disambiguate
 * names that exist twice ("Interests").
 */
export function findCategoryKey(childLabel: string, parentLabel?: string): string | null {
  const norm = (v: string) => v.trim().toLowerCase();
  const child = norm(childLabel);
  const parent = parentLabel ? norm(parentLabel) : null;

  for (const p of CATEGORY_TREE) {
    const parentMatches =
      parent === null || p.label.en.toLowerCase() === parent || p.label.de.toLowerCase() === parent;
    if (!parentMatches) continue;
    for (const c of p.children) {
      if (c.label.en.toLowerCase() === child || c.label.de.toLowerCase() === child) return c.key;
    }
  }
  return null;
}
