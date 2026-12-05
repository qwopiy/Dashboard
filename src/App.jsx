import { useEffect, useMemo, useState } from 'react';
import Papa from 'papaparse';
import {
  Activity,
  ArrowDownUp,
  ArrowRight,
  BarChart3,
  ChevronDown,
  CircleHelp,
  Coffee,
  Download,
  FilterX,
  MapPin,
  Menu,
  Search,
  ShoppingBag,
  SlidersHorizontal,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  applyFilters,
  average,
  BRAND_COLORS,
  formatValue,
  groupAverage,
  groupCount,
  METRICS,
  normalizeRows,
  optionsFor,
  rankGroups,
  REQUIRED_COLUMNS,
  sampleRows,
  topLabel,
} from './analytics.js';

const NAV_ITEMS = [
  { id: 'overview', label: 'Market overview', icon: BarChart3, eyebrow: 'Ringkasan pasar' },
  { id: 'brands', label: 'Brand performance', icon: Coffee, eyebrow: 'Performa brand' },
  { id: 'customers', label: 'Customer analysis', icon: Users, eyebrow: 'Pelanggan & loyalitas' },
  { id: 'regional', label: 'Regional competition', icon: MapPin, eyebrow: 'Kompetisi wilayah' },
];

const PAGE_TITLES = {
  overview: ['Market overview', 'Lanskap persaingan coffee chain Indonesia'],
  brands: ['Brand performance', 'Bandingkan performa dan strategi setiap brand'],
  customers: ['Customer analysis', 'Pahami segmen, loyalitas, dan pemicu perpindahan'],
  regional: ['Regional competition', 'Lihat dinamika persaingan di setiap kota'],
};

const BRAND_ORDER = Object.keys(BRAND_COLORS);
const BRAND_AXIS_LABELS = {
  'Tomoro Coffee': 'Tomoro',
  'Kopi Kenangan': 'Kenangan',
  'Fore Coffee': 'Fore',
  'Point Coffee': 'Point',
  'Kopi Janji Jiwa': 'Janji Jiwa',
};
const TOOLTIP_STYLE = {
  border: '1px solid #ebe8e3',
  borderRadius: 12,
  boxShadow: '0 10px 30px rgba(48, 39, 29, .1)',
  fontSize: 12,
};

function MetricCard({ label, value, note, icon: Icon, tone = 'brown' }) {
  return (
    <article className="metric-card">
      <div className={`metric-icon ${tone}`}><Icon size={18} strokeWidth={1.8} /></div>
      <p className="metric-label">{label}</p>
      <p className="metric-value">{value}</p>
      <p className="metric-note">{note}</p>
    </article>
  );
}

function Panel({ title, subtitle, action, children, className = '' }) {
  return (
    <section className={`panel ${className}`}>
      <div className="panel-heading">
        <div>
          <h2>{title}</h2>
          {subtitle && <p>{subtitle}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

function ChartEmpty({ text = 'Tidak ada data untuk filter ini.' }) {
  return <div className="chart-empty">{text}</div>;
}

function ChartTooltip({ active, payload, label, valueFormat = 'number' }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="chart-tooltip">
      <strong>{label || payload[0]?.name}</strong>
      {payload.map((item) => (
        <div className="tooltip-line" key={item.dataKey || item.name}>
          <span className="tooltip-dot" style={{ background: item.color || item.payload?.fill }} />
          <span>{item.name}: {formatValue(item.value, valueFormat)}</span>
        </div>
      ))}
    </div>
  );
}

function BrandLegend({ brands }) {
  return (
    <div className="brand-legend">
      {brands.map((brand) => (
        <span key={brand}><i style={{ backgroundColor: BRAND_COLORS[brand] || '#8b7664' }} />{brand}</span>
      ))}
    </div>
  );
}

function Insight({ icon: Icon = Activity, label, headline, detail, color = 'green' }) {
  return (
    <article className={`insight-card ${color}`}>
      <div className="insight-icon"><Icon size={17} /></div>
      <div>
        <p>{label}</p>
        <strong>{headline}</strong>
        <span>{detail}</span>
      </div>
      <ArrowRight size={16} className="insight-arrow" />
    </article>
  );
}

function ComparisonChart({ rows, field, title, subtitle, format = 'number', compact = false, horizontal = false }) {
  const data = rankGroups(rows, 'coffee_brand', field, BRAND_ORDER).map((item) => ({
    ...item,
    fill: BRAND_COLORS[item.name],
  }));
  const chartHeight = horizontal ? Math.max(250, data.length * 52) : 255;
  return (
    <Panel title={title} subtitle={subtitle}>
      {data.length ? (
        <>
          <div className={horizontal ? 'chart-wrap horizontal-chart' : 'chart-wrap'}>
            <ResponsiveContainer width="100%" height={chartHeight}>
              <BarChart data={data} layout={horizontal ? 'vertical' : 'horizontal'} margin={{ top: 8, right: 12, bottom: 4, left: horizontal ? 14 : 0 }}>
                <CartesianGrid stroke="#f0eeea" vertical={false} />
                {horizontal ? (
                  <>
                    <XAxis type="number" tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: '#948d85' }} tickFormatter={(value) => formatValue(value, format, true)} />
                    <YAxis dataKey="name" type="category" width={105} tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: '#625b53' }} />
                  </>
                ) : (
                  <>
                    <XAxis dataKey="name" type="category" tickLine={false} axisLine={false} tick={{ fontSize: 10, fill: '#625b53' }} tickFormatter={(brand) => BRAND_AXIS_LABELS[brand] || brand} interval={0} />
                    <YAxis type="number" tickLine={false} axisLine={false} tick={{ fontSize: 10, fill: '#948d85' }} tickFormatter={(value) => formatValue(value, format, true)} />
                  </>
                )}
                <Tooltip content={<ChartTooltip valueFormat={format} />} />
                <Bar dataKey="value" name={title} radius={horizontal ? [0, 7, 7, 0] : [7, 7, 0, 0]} maxBarSize={38}>
                  {data.map((item) => <Cell key={item.name} fill={item.fill} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          {!horizontal && <BrandLegend brands={data.map((item) => item.name)} />}
          {compact && <p className="chart-footnote">Rata-rata per baris data; angka bukan total transaksi.</p>}
        </>
      ) : <ChartEmpty />}
    </Panel>
  );
}

function SortableTable({ rows, columns, searchPlaceholder, emptyText = 'Tidak ada baris yang cocok.' }) {
  const [sort, setSort] = useState({ key: columns[1]?.key, direction: 'desc' });
  const [search, setSearch] = useState('');
  const filtered = rows.filter((row) => (
    !search || columns.some((column) => String(row[column.key] ?? '').toLowerCase().includes(search.toLowerCase()))
  ));
  const sorted = [...filtered].sort((a, b) => {
    const left = a[sort.key];
    const right = b[sort.key];
    const result = typeof left === 'number' && typeof right === 'number'
      ? left - right
      : String(left ?? '').localeCompare(String(right ?? ''), 'id');
    return sort.direction === 'asc' ? result : -result;
  });
  const changeSort = (key) => setSort((current) => ({
    key,
    direction: current.key === key && current.direction === 'desc' ? 'asc' : 'desc',
  }));
  return (
    <div className="table-section">
      {searchPlaceholder && (
        <label className="table-search">
          <Search size={15} />
          <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder={searchPlaceholder} />
        </label>
      )}
      <div className="table-scroll">
        <table>
          <thead><tr>{columns.map((column) => (
            <th key={column.key}>
              <button onClick={() => changeSort(column.key)}>{column.label}<ArrowDownUp size={12} /></button>
            </th>
          ))}</tr></thead>
          <tbody>{sorted.map((row, index) => (
            <tr key={row.id || `${row.brand || row.city}-${row.format || index}`}>
              {columns.map((column) => <td key={column.key}>{column.render ? column.render(row) : row[column.key] ?? '—'}</td>)}
            </tr>
          ))}</tbody>
        </table>
        {!sorted.length && <ChartEmpty text={emptyText} />}
      </div>
      <p className="table-count">Menampilkan {sorted.length} dari {rows.length} baris</p>
    </div>
  );
}

function MarketOverview({ rows, allRows, brands }) {
  const salesLeader = topLabel(rows, 'coffee_brand', METRICS.sales.field);
  const revenueLeader = topLabel(rows, 'coffee_brand', METRICS.revenue.field);
  const marginLeader = topLabel(rows, 'coffee_brand', METRICS.margin.field);
  const discountLeader = topLabel(rows, 'coffee_brand', METRICS.discount.field);
  const cityData = groupCount(rows, 'city_location').slice(0, 12);
  const distribution = groupCount(rows, 'coffee_brand').map((item) => ({
    ...item,
    fill: BRAND_COLORS[item.name],
  }));
  const cities = new Set(rows.map((row) => row.city_location).filter(Boolean)).size;

  return (
    <>
      <div className="metric-grid">
        <MetricCard label="Total data terfilter" value={formatValue(rows.length)} note="Baris observasi pada dataset" icon={ShoppingBag} />
        <MetricCard label="Brand aktif" value={formatValue(new Set(rows.map((row) => row.coffee_brand)).size)} note="Brand setelah filter" icon={Coffee} tone="green" />
        <MetricCard label="Kota tercakup" value={formatValue(cities)} note="Kota setelah filter" icon={MapPin} tone="orange" />
        <MetricCard label="Rata-rata cup / hari" value={formatValue(average(rows, METRICS.sales.field))} note="Per baris observasi" icon={Activity} />
        <MetricCard label="Estimasi omzet harian" value={formatValue(average(rows, METRICS.revenue.field), 'currency', true)} note="Rata-rata estimasi per baris" icon={Wallet} tone="green" />
        <MetricCard label="Estimasi margin operasi" value={formatValue(average(rows, METRICS.margin.field), 'percent')} note="Rata-rata estimasi margin" icon={SlidersHorizontal} tone="orange" />
      </div>
      <div className="chart-grid three-up">
        <ComparisonChart rows={rows} field={METRICS.sales.field} title="Volume penjualan" subtitle="Rata-rata cup terjual per hari" />
        <ComparisonChart rows={rows} field={METRICS.revenue.field} title="Estimasi pendapatan" subtitle="Rata-rata estimasi omzet harian" format="currency" />
        <ComparisonChart rows={rows} field={METRICS.margin.field} title="Margin operasional" subtitle="Rata-rata estimasi margin" format="percent" />
      </div>
      <div className="chart-grid overview-lower">
        <Panel title="Sebaran observasi per kota" subtitle={`Kota dengan baris observasi terbanyak · ${cities} kota`}>
          {cityData.length ? (
            <div className="chart-wrap horizontal-chart">
              <ResponsiveContainer width="100%" height={Math.max(260, cityData.length * 36)}>
                <BarChart data={cityData} layout="vertical" margin={{ top: 3, right: 16, bottom: 3, left: 4 }}>
                  <CartesianGrid stroke="#f0eeea" vertical={false} />
                  <XAxis type="number" hide />
                  <YAxis dataKey="name" type="category" width={112} tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: '#625b53' }} />
                  <Tooltip content={<ChartTooltip />} />
                  <Bar dataKey="value" name="Baris observasi" fill="#9b7a5e" radius={[0, 6, 6, 0]} maxBarSize={22} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : <ChartEmpty />}
        </Panel>
        <Panel title="Komposisi data per brand" subtitle="Proporsi jumlah baris pada hasil filter">
          {distribution.length ? (
            <>
              <div className="donut-wrap">
                <ResponsiveContainer width="100%" height={240}>
                  <PieChart>
                    <Pie data={distribution} dataKey="value" nameKey="name" innerRadius={66} outerRadius={94} paddingAngle={3} stroke="none">
                      {distribution.map((item) => <Cell key={item.name} fill={item.fill} />)}
                    </Pie>
                    <Tooltip content={<ChartTooltip />} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="donut-center"><strong>{formatValue(rows.length)}</strong><span>baris data</span></div>
              </div>
              <BrandLegend brands={distribution.map((item) => item.name)} />
            </>
          ) : <ChartEmpty />}
        </Panel>
      </div>
      <Panel title="Temuan utama" subtitle="Peringkat dihitung ulang mengikuti filter yang aktif" className="insights-panel">
        <div className="insight-grid">
          <Insight icon={Activity} label="Volume penjualan rata-rata tertinggi" headline={salesLeader} detail={salesLeader === 'Belum cukup data' ? 'Belum ada data numerik.' : `${formatValue(rankGroups(rows, 'coffee_brand', METRICS.sales.field)[0]?.value)} cup / hari per observasi`} />
          <Insight icon={Wallet} label="Estimasi omzet rata-rata tertinggi" headline={revenueLeader} detail={revenueLeader === 'Belum cukup data' ? 'Belum ada data numerik.' : formatValue(rankGroups(rows, 'coffee_brand', METRICS.revenue.field)[0]?.value, 'currency', true)} color="brown" />
          <Insight icon={SlidersHorizontal} label="Margin operasional tertinggi" headline={marginLeader} detail={marginLeader === 'Belum cukup data' ? 'Belum ada data numerik.' : formatValue(rankGroups(rows, 'coffee_brand', METRICS.margin.field)[0]?.value, 'percent')} color="orange" />
          <Insight icon={Download} label="Rata-rata diskon tertinggi" headline={discountLeader} detail={discountLeader === 'Belum cukup data' ? 'Belum ada data numerik.' : formatValue(rankGroups(rows, 'coffee_brand', METRICS.discount.field)[0]?.value, 'percent')} color="green" />
        </div>
      </Panel>
      <p className="data-note">Dataset berisi {formatValue(allRows.length)} baris observasi unik (ID baris: <code>store_transaction_id</code>). Nilai cup, omzet, diskon, dan margin ditampilkan sebagai rata-rata per baris—bukan dijumlahkan sebagai transaksi atau total perusahaan.</p>
    </>
  );
}

function BrandPerformance({ rows, brands }) {
  const tableRows = groupAverage(rows, 'coffee_brand', METRICS.sales.field, brands).map((group) => {
    const brandRows = group.records;
    return {
      id: group.name,
      brand: group.name,
      sales: group.value,
      revenue: average(brandRows, METRICS.revenue.field),
      discount: average(brandRows, METRICS.discount.field),
      margin: average(brandRows, METRICS.margin.field),
      records: brandRows.length,
    };
  });
  const scatterData = sampleRows(rows.filter((row) => row.discount_voucher_pct !== null && row.daily_cups_sold !== null))
    .map((row) => ({ x: row.discount_voucher_pct, y: row.daily_cups_sold, brand: row.coffee_brand }));

  return (
    <>
      <div className="section-intro">
        <div><h2>Ringkasan performa brand</h2><p>Pilih brand melalui filter di atas untuk mengatur perbandingan.</p></div>
        <span className="soft-badge"><Coffee size={14} /> {brands.length} brand terpilih</span>
      </div>
      <div className="chart-grid two-up">
        <ComparisonChart rows={rows} field={METRICS.sales.field} title="Ranking volume penjualan" subtitle="Cup / hari, rata-rata per observasi" horizontal />
        <ComparisonChart rows={rows} field={METRICS.revenue.field} title="Ranking estimasi pendapatan" subtitle="Omzet harian rata-rata per observasi" format="currency" horizontal />
        <ComparisonChart rows={rows} field={METRICS.discount.field} title="Strategi diskon" subtitle="Rata-rata voucher diskon" format="percent" />
        <ComparisonChart rows={rows} field={METRICS.margin.field} title="Ranking margin operasional" subtitle="Rata-rata estimasi margin" format="percent" />
      </div>
      <Panel title="Diskon dan volume penjualan" subtitle="Setiap titik mewakili satu baris observasi; sampel dibatasi agar grafik tetap responsif.">
        {scatterData.length ? (
          <div className="chart-wrap">
            <ResponsiveContainer width="100%" height={300}>
              <ScatterChart margin={{ top: 12, right: 20, bottom: 4, left: 8 }}>
                <CartesianGrid stroke="#f0eeea" />
                <XAxis type="number" dataKey="x" name="Diskon" unit="%" tick={{ fontSize: 11, fill: '#827a72' }} tickLine={false} axisLine={false} />
                <YAxis type="number" dataKey="y" name="Cup / hari" tick={{ fontSize: 11, fill: '#827a72' }} tickLine={false} axisLine={false} />
                <Tooltip cursor={{ strokeDasharray: '3 3' }} content={({ active, payload }) => active && payload?.length ? (
                  <div className="chart-tooltip"><strong>{payload[0].payload.brand}</strong><div>Diskon: {formatValue(payload[0].payload.x, 'percent')}</div><div>Volume: {formatValue(payload[0].payload.y)} cup / hari</div></div>
                ) : null} />
                {brands.map((brand) => (
                  <Scatter key={brand} name={brand} data={scatterData.filter((point) => point.brand === brand)} fill={BRAND_COLORS[brand]} fillOpacity={0.55} />
                ))}
              </ScatterChart>
            </ResponsiveContainer>
          </div>
        ) : <ChartEmpty />}
      </Panel>
      <Panel title="Tabel performa" subtitle="Klik judul kolom untuk mengurutkan; cari berdasarkan nama brand." className="table-panel">
        <SortableTable
          rows={tableRows}
          searchPlaceholder="Cari brand..."
          columns={[
            { key: 'brand', label: 'Brand', render: (row) => <span className="brand-name"><i style={{ background: BRAND_COLORS[row.brand] }} />{row.brand}</span> },
            { key: 'sales', label: 'Avg. sales', render: (row) => formatValue(row.sales) },
            { key: 'revenue', label: 'Avg. revenue', render: (row) => formatValue(row.revenue, 'currency', true) },
            { key: 'discount', label: 'Avg. discount', render: (row) => formatValue(row.discount, 'percent') },
            { key: 'margin', label: 'Avg. margin', render: (row) => formatValue(row.margin, 'percent') },
            { key: 'records', label: 'Baris data', render: (row) => formatValue(row.records) },
          ]}
        />
      </Panel>
    </>
  );
}

function CustomerAnalysis({ rows, brands }) {
  const segments = groupCount(rows, 'primary_customer_segment');
  const loyalty = groupCount(rows, 'customer_brand_loyalty_tier');
  const drivers = groupCount(rows, 'primary_brand_switch_driver');
  const segmentByBrand = brands.map((brand) => {
    const brandRows = rows.filter((row) => row.coffee_brand === brand);
    const counts = groupCount(brandRows, 'primary_customer_segment');
    const result = { name: brand };
    for (const item of segments) result[item.name] = counts.find((count) => count.name === item.name)?.value || 0;
    return result;
  });
  const loyaltyByBrand = brands.map((brand) => {
    const brandRows = rows.filter((row) => row.coffee_brand === brand);
    const result = { name: brand };
    const countByTier = groupCount(brandRows, 'customer_brand_loyalty_tier');
    for (const tier of loyalty) {
      const count = countByTier.find((item) => item.name === tier.name)?.value || 0;
      result[tier.name] = brandRows.length ? (count / brandRows.length) * 100 : 0;
    }
    return result;
  });
  const topSegment = segments[0];
  const topDriver = drivers[0];
  const segmentShort = (value) => value?.replace(' & ', ' + ') || '—';

  return (
    <>
      <div className="customer-top">
        <Insight icon={Users} label="Segmen dominan" headline={segmentShort(topSegment?.name)} detail={`${formatValue(topSegment?.value)} baris observasi pada filter aktif`} />
        <Insight icon={ArrowRight} label="Pemicu perpindahan paling sering tercatat" headline={topDriver?.name?.replaceAll('-', ' ') || 'Belum cukup data'} detail={`${formatValue(topDriver?.value)} baris observasi`} color="orange" />
        <div className="loyalty-note"><CircleHelp size={17} /><div><strong>Tentang tier loyalitas</strong><span>Dataset menyediakan kategori tier, bukan skor atau rasio retensi. Grafik menunjukkan komposisi label yang tercatat—bukan ukuran loyalitas terukur.</span></div></div>
      </div>
      <div className="chart-grid two-up">
        <Panel title="Segmen pelanggan" subtitle="Jumlah baris berdasarkan segmen pelanggan utama">
          {segments.length ? (
            <div className="chart-wrap">
              <ResponsiveContainer width="100%" height={285}>
                <BarChart data={segments} margin={{ top: 8, right: 8, bottom: 35, left: 0 }}>
                  <CartesianGrid stroke="#f0eeea" vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#625b53' }} angle={-15} textAnchor="end" interval={0} tickLine={false} axisLine={false} />
                  <YAxis tick={{ fontSize: 10, fill: '#948d85' }} tickLine={false} axisLine={false} />
                  <Tooltip content={<ChartTooltip />} />
                  <Bar dataKey="value" name="Baris observasi" fill="#6e9a77" radius={[7, 7, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : <ChartEmpty />}
        </Panel>
        <Panel title="Karakteristik segmen per brand" subtitle="Jumlah baris menurut segmen utama (stacked)">
          {segmentByBrand.length && segments.length ? (
            <div className="chart-wrap">
              <ResponsiveContainer width="100%" height={285}>
                <BarChart data={segmentByBrand} margin={{ top: 8, right: 8, bottom: 35, left: 0 }}>
                  <CartesianGrid stroke="#f0eeea" vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#625b53' }} angle={-12} textAnchor="end" interval={0} tickLine={false} axisLine={false} />
                  <YAxis tick={{ fontSize: 10, fill: '#948d85' }} tickLine={false} axisLine={false} />
                  <Tooltip content={<ChartTooltip />} />
                  <Legend wrapperStyle={{ fontSize: 10 }} />
                  {segments.map((segment, index) => <Bar key={segment.name} dataKey={segment.name} stackId="segment" fill={['#6e9a77', '#d29a4a', '#8c6b59', '#8ca8a0', '#b2744c'][index % 5]} />)}
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : <ChartEmpty />}
        </Panel>
        <Panel title="Komposisi tier loyalitas" subtitle="Persentase baris per brand menurut tier yang tercatat">
          {loyaltyByBrand.length && loyalty.length ? (
            <div className="chart-wrap">
              <ResponsiveContainer width="100%" height={285}>
                <BarChart data={loyaltyByBrand} margin={{ top: 8, right: 8, bottom: 35, left: 0 }}>
                  <CartesianGrid stroke="#f0eeea" vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#625b53' }} angle={-12} textAnchor="end" interval={0} tickLine={false} axisLine={false} />
                  <YAxis domain={[0, 100]} unit="%" tick={{ fontSize: 10, fill: '#948d85' }} tickLine={false} axisLine={false} />
                  <Tooltip content={<ChartTooltip valueFormat="percent" />} />
                  <Legend wrapperStyle={{ fontSize: 10 }} />
                  {loyalty.map((tier, index) => <Bar key={tier.name} dataKey={tier.name} stackId="loyalty" fill={['#49765d', '#88a57e', '#d19a4b', '#a96f54'][index % 4]} />)}
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : <ChartEmpty />}
        </Panel>
        <Panel title="Alasan perpindahan brand" subtitle="Pemicu utama yang tercatat per baris observasi">
          {drivers.length ? (
            <div className="chart-wrap horizontal-chart">
              <ResponsiveContainer width="100%" height={Math.max(270, drivers.length * 54)}>
                <BarChart data={drivers} layout="vertical" margin={{ top: 4, right: 16, bottom: 4, left: 4 }}>
                  <CartesianGrid stroke="#f0eeea" vertical={false} />
                  <XAxis type="number" tick={{ fontSize: 10, fill: '#948d85' }} tickLine={false} axisLine={false} />
                  <YAxis type="category" dataKey="name" width={176} tick={{ fontSize: 10, fill: '#625b53' }} tickLine={false} axisLine={false} />
                  <Tooltip content={<ChartTooltip />} />
                  <Bar dataKey="value" name="Baris observasi" fill="#b2744c" radius={[0, 7, 7, 0]} maxBarSize={28} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : <ChartEmpty />}
        </Panel>
      </div>
      <p className="data-note">Kolom <code>primary_brand_switch_driver</code> menyatakan pemicu utama yang tercatat dalam observasi, bukan jumlah perpindahan aktual atau bukti churn.</p>
    </>
  );
}

function RegionalCompetition({ rows, brands }) {
  const [metric, setMetric] = useState('sales');
  const field = METRICS[metric].field;
  const cityNames = optionsFor(rows, 'city_location');
  const cityRows = cityNames.map((city) => {
    const cityRecords = rows.filter((row) => row.city_location === city);
    const result = { name: city };
    for (const brand of brands) {
      result[brand] = average(cityRecords.filter((row) => row.coffee_brand === brand), field);
    }
    return result;
  }).sort((a, b) => {
    const avgA = average(rows.filter((row) => row.city_location === a.name), field) ?? 0;
    const avgB = average(rows.filter((row) => row.city_location === b.name), field) ?? 0;
    return avgB - avgA;
  });
  const groupedRecords = new Map();
  for (const row of rows) {
    const key = `${row.city_location}\u0000${row.coffee_brand}`;
    if (!groupedRecords.has(key)) groupedRecords.set(key, []);
    groupedRecords.get(key).push(row);
  }
  const tableRows = Array.from(groupedRecords, ([key, records]) => ({
    id: key,
    city: records[0].city_location,
    brand: records[0].coffee_brand,
    observations: records.length,
    sales: average(records, METRICS.sales.field),
    revenue: average(records, METRICS.revenue.field),
    margin: average(records, METRICS.margin.field),
  }));
  const cityLeader = cityNames.length
    ? rankGroups(rows, 'coffee_brand', field, brands)[0]
    : null;

  return (
    <>
      <Panel title="Performa brand menurut kota" subtitle="Nilai rata-rata per baris observasi; gunakan filter kota di atas untuk mempersempit wilayah." action={(
        <div className="segmented-control">
          {Object.entries(METRICS).filter(([key]) => ['sales', 'revenue', 'margin'].includes(key)).map(([key, item]) => (
            <button key={key} className={metric === key ? 'active' : ''} onClick={() => setMetric(key)}>{key === 'sales' ? 'Cup' : key === 'revenue' ? 'Omzet' : 'Margin'}</button>
          ))}
        </div>
      )}>
        {cityRows.length && brands.length ? (
          <>
            <div className="chart-wrap regional-chart">
              <ResponsiveContainer width="100%" height={Math.max(330, cityRows.length * 44)}>
                <BarChart data={cityRows} layout="vertical" margin={{ top: 6, right: 14, bottom: 6, left: 10 }}>
                  <CartesianGrid stroke="#f0eeea" vertical={false} />
                  <XAxis type="number" tick={{ fontSize: 10, fill: '#948d85' }} tickFormatter={(value) => formatValue(value, METRICS[metric].format, true)} tickLine={false} axisLine={false} />
                  <YAxis type="category" dataKey="name" width={108} tick={{ fontSize: 10, fill: '#625b53' }} tickLine={false} axisLine={false} />
                  <Tooltip content={<ChartTooltip valueFormat={METRICS[metric].format} />} />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  {brands.map((brand) => <Bar key={brand} dataKey={brand} fill={BRAND_COLORS[brand]} radius={[0, 4, 4, 0]} maxBarSize={18} />)}
                </BarChart>
              </ResponsiveContainer>
            </div>
          </>
        ) : <ChartEmpty />}
      </Panel>
      {cityLeader && (
        <div className="regional-insight">
          <div className="regional-insight-icon"><MapPin size={18} /></div>
          <div><span>Brand dengan {METRICS[metric].label.toLowerCase()} tertinggi pada filter aktif</span><strong>{cityLeader.name}</strong></div>
          <p>{formatValue(cityLeader.value, METRICS[metric].format, metric === 'revenue')} · di antara {cityNames.length} kota terpilih</p>
        </div>
      )}
      <Panel title="Peringkat kota dan brand" subtitle="Rata-rata per kombinasi kota dan brand; angka observasi menunjukkan ukuran sampel.">
        <SortableTable
          rows={tableRows}
          searchPlaceholder="Cari kota atau brand..."
          columns={[
            { key: 'city', label: 'Kota' },
            { key: 'brand', label: 'Brand', render: (row) => <span className="brand-name"><i style={{ background: BRAND_COLORS[row.brand] }} />{row.brand}</span> },
            { key: 'observations', label: 'Baris data' },
            { key: 'sales', label: 'Cup / hari', render: (row) => formatValue(row.sales) },
            { key: 'revenue', label: 'Estimasi omzet', render: (row) => formatValue(row.revenue, 'currency', true) },
            { key: 'margin', label: 'Estimasi margin', render: (row) => formatValue(row.margin, 'percent') },
          ]}
        />
      </Panel>
      <p className="data-note">Kota dengan jumlah observasi yang lebih banyak dapat lebih dominan pada agregat. Bandingkan nilai rata-rata per brand/kota dan perhatikan jumlah baris setelah filter sebelum menarik kesimpulan.</p>
    </>
  );
}

function App() {
  const [allRows, setAllRows] = useState([]);
  const [loadError, setLoadError] = useState('');
  const [loading, setLoading] = useState(true);
  const [activePage, setActivePage] = useState('overview');
  const [filters, setFilters] = useState({ brands: [], city: '', format: '', segment: '' });
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    Papa.parse(new URL('/indonesia_coffee_chain_wars_enriched_2026.csv', window.location.origin).href, {
      download: true,
      header: true,
      skipEmptyLines: true,
      worker: true,
      complete: (result) => {
        const headers = result.meta.fields || [];
        const missing = REQUIRED_COLUMNS.filter((column) => !headers.includes(column));
        if (missing.length) {
          setLoadError(`Dataset tidak memiliki kolom wajib: ${missing.join(', ')}.`);
          setLoading(false);
          return;
        }
        const normalized = normalizeRows(result.data);
        if (!normalized.length) {
          setLoadError('Dataset berhasil dibaca, tetapi tidak memiliki baris observasi yang valid.');
        } else if (result.errors.length) {
          setLoadError(`CSV dibaca dengan ${result.errors.length} peringatan; baris yang valid tetap dimuat.`);
          setAllRows(normalized);
        } else {
          setAllRows(normalized);
        }
        setFilters((current) => ({ ...current, brands: optionsFor(normalized, 'coffee_brand') }));
        setLoading(false);
      },
      error: (error) => {
        setLoadError(`Dataset gagal dimuat: ${error.message}. Pastikan file tersedia di folder data/.`);
        setLoading(false);
      },
    });
  }, []);

  const availableBrands = useMemo(() => optionsFor(allRows, 'coffee_brand'), [allRows]);
  const selectedRows = useMemo(() => applyFilters(allRows, filters), [allRows, filters]);
  const selectedBrands = availableBrands.filter((brand) => filters.brands.includes(brand));
  const title = PAGE_TITLES[activePage];
  const activeItem = NAV_ITEMS.find((item) => item.id === activePage);

  const toggleBrand = (brand) => {
    setFilters((current) => ({
      ...current,
      brands: current.brands.includes(brand)
        ? current.brands.filter((item) => item !== brand)
        : [...current.brands, brand],
    }));
  };
  const resetFilters = () => setFilters({ brands: availableBrands, city: '', format: '', segment: '' });

  if (loading) {
    return <div className="full-state"><div className="loading-mark"><Coffee size={24} /></div><strong>Memuat data pasar...</strong><span>Membaca dataset coffee chain Indonesia</span></div>;
  }
  if (loadError && !allRows.length) {
    return <div className="full-state error-state"><div className="loading-mark"><CircleHelp size={24} /></div><strong>Dataset tidak dapat dimuat</strong><span>{loadError}</span><small>Pastikan <code>indonesia_coffee_chain_wars_enriched_2026.csv</code> ada di folder <code>data/</code>, lalu jalankan ulang aplikasi.</small></div>;
  }

  return (
    <div className="app-shell">
      {sidebarOpen && <button className="mobile-backdrop" aria-label="Tutup menu" onClick={() => setSidebarOpen(false)} />}
      <aside className={`sidebar ${sidebarOpen ? 'sidebar-open' : ''}`}>
        <div className="brand-lockup">
          <div className="brand-mark"><Coffee size={20} /></div>
          <div><strong>BREW<span>DATA</span></strong><small>MARKET INTELLIGENCE</small></div>
          <button className="sidebar-close" aria-label="Tutup navigasi" onClick={() => setSidebarOpen(false)}><X size={18} /></button>
        </div>
        <div className="workspace-pill"><span className="live-dot" /> Indonesia Coffee Market</div>
        <p className="nav-caption">ANALYTICS</p>
        <nav className="main-nav" aria-label="Halaman analitik">
          {NAV_ITEMS.map(({ id, label, icon: Icon, eyebrow }) => (
            <button key={id} className={`nav-item ${activePage === id ? 'selected' : ''}`} onClick={() => { setActivePage(id); setSidebarOpen(false); }}>
              <Icon size={18} strokeWidth={1.8} /><span>{label}</span>{activePage === id && <span className="nav-indicator" />}
              <span className="sr-only">{eyebrow}</span>
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="dataset-card"><div className="dataset-icon"><Download size={15} /></div><div><strong>Enriched dataset</strong><span>2026 · {formatValue(allRows.length)} baris</span></div><span className="status-dot" /></div>
          <div className="sidebar-user"><div className="avatar">BI</div><div><strong>Business Intelligence</strong><span>Market analyst</span></div><ChevronDown size={15} /></div>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <button className="mobile-menu" aria-label="Buka navigasi" onClick={() => setSidebarOpen(true)}><Menu size={20} /></button>
          <div className="breadcrumb"><span>Analytics</span><span className="breadcrumb-slash">/</span><strong>{activeItem?.label}</strong></div>
          <div className="topbar-right">
            <span className="dataset-status"><span className="live-dot" /> Dataset aktif</span>
            <div className="user-avatar">BI</div>
          </div>
        </header>

        <div className="page-content">
          <section className="page-heading">
            <div>
              <span className="eyebrow">{activeItem?.eyebrow}</span>
              <h1>{title[0]}</h1>
              <p>{title[1]}</p>
            </div>
            <div className="date-chip"><span className="date-chip-dot" /> Analisis berbasis dataset <strong>2026</strong></div>
          </section>

          <section className="filter-toolbar">
            <div className="filter-heading"><SlidersHorizontal size={16} /><span>Filter data</span><span className="filter-count">{selectedRows.length.toLocaleString('id-ID')} baris</span></div>
            <div className="filter-controls">
              <label className="select-control"><span>Kota</span><select value={filters.city} onChange={(event) => setFilters({ ...filters, city: event.target.value })}><option value="">Semua kota</option>{optionsFor(allRows, 'city_location').map((city) => <option key={city}>{city}</option>)}</select></label>
              <label className="select-control"><span>Format outlet</span><select value={filters.format} onChange={(event) => setFilters({ ...filters, format: event.target.value })}><option value="">Semua format</option>{optionsFor(allRows, 'store_format').map((format) => <option key={format}>{format}</option>)}</select></label>
              <label className="select-control"><span>Segmen</span><select value={filters.segment} onChange={(event) => setFilters({ ...filters, segment: event.target.value })}><option value="">Semua segmen</option>{optionsFor(allRows, 'primary_customer_segment').map((segment) => <option key={segment}>{segment}</option>)}</select></label>
              <button className="reset-button" onClick={resetFilters}><FilterX size={15} /> Reset</button>
            </div>
            <div className="brand-filter">
              <span className="brand-filter-label">Brand</span>
              <div className="brand-chips">{availableBrands.map((brand) => {
                const active = filters.brands.includes(brand);
                return <button key={brand} className={`brand-chip ${active ? 'active' : ''}`} onClick={() => toggleBrand(brand)} aria-pressed={active}><i style={{ background: BRAND_COLORS[brand] }} />{brand}</button>;
              })}</div>
            </div>
          </section>
          {loadError && <div className="warning-banner"><CircleHelp size={16} />{loadError}</div>}

          {activePage === 'overview' && <MarketOverview rows={selectedRows} allRows={allRows} brands={selectedBrands} />}
          {activePage === 'brands' && <BrandPerformance rows={selectedRows} brands={selectedBrands} />}
          {activePage === 'customers' && <CustomerAnalysis rows={selectedRows} brands={selectedBrands} />}
          {activePage === 'regional' && <RegionalCompetition rows={selectedRows} brands={selectedBrands} />}

          <footer className="page-footer"><span>BREWDATA · INDONESIA COFFEE MARKET</span><span>Seluruh metrik dihitung dari {formatValue(selectedRows.length)} baris observasi terfilter.</span></footer>
        </div>
      </main>
    </div>
  );
}

export default App;
