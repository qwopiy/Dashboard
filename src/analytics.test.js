import test from 'node:test';
import assert from 'node:assert/strict';
import { applyFilters, average, groupAverage, normalizeRows } from './analytics.js';

const sample = [
  { coffee_brand: 'A', city_location: 'Jakarta', store_format: 'Kiosk', primary_customer_segment: 'Student', daily_cups_sold: '100', outlet_operating_margin_estimate_pct: '20' },
  { coffee_brand: 'A', city_location: 'Bandung', store_format: 'Ruko', primary_customer_segment: 'Worker', daily_cups_sold: '200', outlet_operating_margin_estimate_pct: '' },
  { coffee_brand: 'B', city_location: 'Jakarta', store_format: 'Kiosk', primary_customer_segment: 'Student', daily_cups_sold: 'invalid', outlet_operating_margin_estimate_pct: '40' },
];

test('averages skip missing and invalid values instead of treating them as zero', () => {
  assert.equal(average(normalizeRows(sample), 'daily_cups_sold'), 150);
  assert.equal(average(normalizeRows(sample), 'outlet_operating_margin_estimate_pct'), 30);
});

test('filters intersect brand, city, format, and customer segment', () => {
  const rows = normalizeRows(sample);
  assert.deepEqual(
    applyFilters(rows, { brands: ['A'], city: 'Jakarta', format: 'Kiosk', segment: 'Student' }).map((row) => row.coffee_brand),
    ['A'],
  );
  assert.deepEqual(
    applyFilters(rows, { brands: ['A'], city: 'Jakarta', format: 'Ruko', segment: '' }),
    [],
  );
});

test('no selected brands returns no rows', () => {
  assert.deepEqual(
    applyFilters(normalizeRows(sample), { brands: [], city: '', format: '', segment: '' }),
    [],
  );
});

test('brand comparisons average each record metric rather than summing it', () => {
  const groups = groupAverage(normalizeRows(sample), 'coffee_brand', 'daily_cups_sold');
  assert.equal(groups.find((group) => group.name === 'A').value, 150);
  assert.equal(groups.find((group) => group.name === 'A').count, 2);
});
