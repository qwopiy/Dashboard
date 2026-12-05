# Indonesia Coffee Chain Wars — BI Dashboard

Dashboard analitik interaktif untuk membandingkan Tomoro Coffee, Kopi Kenangan, Fore Coffee, Point Coffee, dan Kopi Janji Jiwa berdasarkan dataset enriched 2026.

## Menjalankan project

Persyaratan: Node.js 18+ dan npm.

```bash
npm install
npm run dev
```

Buka URL yang ditampilkan Vite. File dataset harus tetap berada di:

```text
data/indonesia_coffee_chain_wars_enriched_2026.csv
```

Jalankan pemeriksaan agregasi dan build produksi:

```bash
npm test
npm run build
```

Build menyalin CSV dari folder `data/` ke output agar dashboard tetap dapat memuat dataset ketika dipublikasikan.

## Struktur data dan definisi metrik

CSV dibaca di browser menggunakan Papa Parse. Pemeriksaan awal menemukan 13.000 baris, 13.000 `store_transaction_id` unik, lima brand, dan 16 kota. Satu baris diperlakukan sebagai **observasi dataset**; ID unik tidak dengan sendirinya membuktikan bahwa setiap baris adalah transaksi atau outlet. Dashboard menyebutnya baris/observasi, bukan jumlah transaksi.

| Metrik | Kolom sumber | Agregasi |
| --- | --- | --- |
| Volume penjualan | `daily_cups_sold` | Rata-rata per baris |
| Estimasi omzet harian | `daily_revenue_estimate_idr` | Rata-rata per baris |
| Diskon voucher | `discount_voucher_pct` | Rata-rata persentase per baris |
| Estimasi margin operasi | `outlet_operating_margin_estimate_pct` | Rata-rata persentase per baris |
| Segmen pelanggan | `primary_customer_segment` | Jumlah baris per label |
| Tier loyalitas | `customer_brand_loyalty_tier` | Distribusi label; bukan skor/retensi |
| Pemicu perpindahan | `primary_brand_switch_driver` | Jumlah baris per pemicu tercatat |

Nilai kosong atau numerik tidak valid dikecualikan dari rata-rata. Filter brand, kota, format outlet, dan segmen pelanggan diterapkan konsisten pada metrik, grafik, tabel, dan insight. Analisis hubungan diskon-volume memakai kolom diskon dan cup yang tersedia; titik disampel secara merata jika jumlah observasi melebihi 900 agar grafik responsif.

## Teknologi

React, Vite, Tailwind CSS, Recharts, Lucide React, dan Papa Parse. Dashboard memiliki empat halaman analitik, filter global, grafik tooltip interaktif, tabel pencarian/pengurutan, serta layout responsif.
