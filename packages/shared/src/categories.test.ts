import { describe, expect, it } from 'vitest';
import { CATEGORY_TREE, categoryLabel, findCategoryKey } from './categories.js';

describe('category tree', () => {
  it('has globally unique keys', () => {
    const keys = CATEGORY_TREE.flatMap((p) => [p.key, ...p.children.map((c) => c.key)]);
    expect(new Set(keys).size).toBe(keys.length);
  });

  it('labels in both languages', () => {
    expect(categoryLabel('food_and_drinks.groceries', 'de')).toBe('Lebensmittel');
    expect(categoryLabel('food_and_drinks.groceries', 'en')).toBe('Groceries');
    expect(categoryLabel('unknown.key', 'en')).toBe('unknown.key');
  });

  it('resolves legacy CSV names, using the parent to disambiguate', () => {
    expect(findCategoryKey('Groceries', 'Food & Drinks')).toBe('food_and_drinks.groceries');
    expect(findCategoryKey('Interests', 'Income')).toBe('income.interests');
    expect(findCategoryKey('Interests', 'Finance')).toBe('finance.interests');
    expect(findCategoryKey('Lebensmittel')).toBe('food_and_drinks.groceries');
    expect(findCategoryKey('Nope')).toBeNull();
  });
});
