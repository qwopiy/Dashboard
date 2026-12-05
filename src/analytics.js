export const BRAND_COLORS = {
  'Tomoro Coffee': '#b2744c',
  'Kopi Kenangan': '#3f765e',
  'Fore Coffee': '#6e9a77',
  'Point Coffee': '#d29a4a',
  'Kopi Janji Jiwa': '#8c6b59',
};

export const METRICS = {
  sales: { label: 'Rata-rata cup / hari', field: 'daily_cups_sold', format: 'number' },
  revenue: { label: 'Rata-rata estimasi omzet / hari', field: 'daily_revenue_estimate_idr', format: 'currency' },
  discount: { label: 'Rata-rata voucher diskon', field: 'discount_voucher_pct', format: 'percent' },
  margin: { label: 'Rata-rata estimasi margin', field: 'outlet_operating_margin_estimate_pct', format: 'percent' },
};

export const REQUIRED_COLUMNS = [
  'coffee_brand',
  'city_location',
  'store_format',
  'primary_customer_segment',
  'daily_cups_sold',
  'daily_revenue_estimate_idr',
  'discount_voucher_pct',
  'outlet_operating_margin_estimate_pct',
];

export function toNumber(value) {
  if (value === null || value === undefined || String(value).trim() === '') return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

export function normalizeRows(rows) {
  return rows
    .filter((row) => row.coffee_brand && row.city_location)
    .map((row, index) => {
      const normalized = { ...row, _rowId: row.store_transaction_id || `row-${index}` };
      for (const { field } of Object.values(METRICS)) {
        normalized[field] = toNumber(row[field]);
      }
      return normalized;
    });
}

export function applyFilters(rows, filters) {
  return rows.filter((row) => (
    filters.brands.includes(row.coffee_brand)
    && (!filters.city || row.city_location === filters.city)
    && (!filters.format || row.store_format === filters.format)
    && (!filters.segment || row.primary_customer_segment === filters.segment)
  ));
}

export function average(rows, field) {
  let total = 0;
  let count = 0;
  for (const row of rows) {
    const value = toNumber(row[field]);
    if (value === null) continue;
    total += value;
    count += 1;
  }
  return count ? total / count : null;
}

export function groupAverage(rows, groupField, valueField, groups) {
  const allowed = groups ? new Set(groups) : null;
  const buckets = new Map();
  for (const row of rows) {
    const group = row[groupField];
    if (!group || (allowed && !allowed.has(group))) continue;
    if (!buckets.has(group)) buckets.set(group, []);
    buckets.get(group).push(row);
  }
  return Array.from(buckets, ([name, records]) => ({
    name,
    value: average(records, valueField),
    count: records.length,
    records,
  }));
}

export function groupCount(rows, field) {
  const counts = new Map();
  for (const row of rows) {
    const value = row[field];
    if (value) counts.set(value, (counts.get(value) || 0) + 1);
  }
  return Array.from(counts, ([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value);
}

export function rankGroups(rows, groupField, valueField, groups) {
  return groupAverage(rows, groupField, valueField, groups)
    .filter((item) => item.value !== null)
    .sort((a, b) => b.value - a.value);
}

export function optionsFor(rows, field) {
  return Array.from(new Set(rows.map((row) => row[field]).filter(Boolean)))
    .sort((a, b) => a.localeCompare(b, 'id'));
}

export function sampleRows(rows, limit = 900) {
  if (rows.length <= limit) return rows;
  const step = (rows.length - 1) / (limit - 1);
  return Array.from({ length: limit }, (_, index) => rows[Math.round(index * step)]);
}

export function formatValue(value, format = 'number', compact = false) {
  if (value === null || value === undefined || !Number.isFinite(value)) return '—';
  if (format === 'percent') {
    return `${new Intl.NumberFormat('id-ID', { maximumFractionDigits: 1 }).format(value)}%`;
  }
  if (format === 'currency') {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      maximumFractionDigits: 0,
      notation: compact ? 'compact' : 'standard',
    }).format(value);
  }
  return new Intl.NumberFormat('id-ID', {
    maximumFractionDigits: 0,
    notation: compact ? 'compact' : 'standard',
  }).format(value);
}

export function topLabel(rows, groupField, valueField) {
  return rankGroups(rows, groupField, valueField)[0]?.name || 'Belum cukup data';
}
