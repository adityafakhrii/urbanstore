# PRODUCT REQUIREMENTS DOCUMENT (PRD)

## UrbanStore — Curated Fashion, Clear Fit, Fast Checkout

| Informasi | Detail |
| ----- | ----- |
| Produk | UrbanStore Web App (https://www.urbanstore.my.id) |
| Dokumen | Product Requirements Document |
| Versi | 2.0 (Production Sync: Google OAuth Popup, Mayar.id Direct Redirect, Dynamic Nav, AI Stylist & Admin Suite) |
| Status | Aktif — Selaras dengan Implementasi Production |
| Target platform | Responsive web app (mobile-first, React + Vite + Vercel Serverless + Supabase) |
| Target pengguna | Gen Z & Young Millennials, usia 18–30 tahun |
| Bahasa utama | Bahasa Indonesia santai / editorial modern (komunikatif, jujur, tanpa jargon teknis) |

---

## 1. Ringkasan Produk

UrbanStore adalah online store fashion pria dan wanita kurasi yang membantu pengguna menemukan outfit *aesthetic*, *timeless*, dan sesuai budget tanpa harus menggulir ribuan katalog acak. UrbanStore mengutamakan kurasi ketat, transparansi bahan dan ukuran, panduan size visual *Anti-Zonk*, serta alur checkout mobile yang ringkas dan pembayaran otomatis lewat Mayar.id.

Pengalaman produk dibangun dengan pendekatan **mobile-first, fast, clear, and curated**, memadukan estetika editorial *Quiet Luxury* dengan komunikasi yang ramah, ringkas, dan bebas istilah teknis di sisi pelanggan.

### Product vision
Menjadi destinasi fashion kurasi andalan untuk mengeksplorasi outfit, memastikan ukuran pas tanpa ragu, dan menyelesaikan pembayaran secara instan dan aman.

### Value proposition
**Style dapet. Fit anti-zonk. Checkout no drama.**

---

## 2. Latar Belakang dan Problem Statement

### Masalah pengguna
1. **Katalog Bikin Pusing**: Toko online umum penuh dengan produk acak dan navigasi berantakan (*visual clutter*).
2. **Takut Size Zonk**: Belanja pakaian online sering ragu karena tabel ukuran hanya deretan angka tanpa panduan fitting yang jelas.
3. **Checkout Berbelit**: Terlalu banyak langkah dan informasi teknis pembayaran yang membingungkan memperbesar *cart abandonment*.
4. **Trust Issue Soal Bahan**: Informasi bahan dan ketersediaan stok per ukuran sering tidak sinkron atau tidak transparan.

### Peluang produk
Menyajikan e-commerce fashion dengan tampilan tenang dan terstruktur (*warm editorial aesthetic*), navigasi dinamis sesuai koleksi aktif, asisten stylist AI, dan pembayaran otomatis sekali klik ke Mayar.id.

---

## 3. Tujuan Produk dan Success Metrics

| Goal | Hasil yang diharapkan | Metrik keberhasilan |
| ----- | ----- | ----- |
| G1. Discovery gampang | Pengguna menemukan outfit target tanpa ribet scroll | >= 70% pengguna menemukan produk dalam <= 60 detik |
| G2. Fit akurat anti-zonk | Pengguna yakin memilih ukuran lewat Visual Size Guide & stok riil | >= 85% memilih size tanpa ragu & retur size < 5% |
| G3. Checkout sat-set | Checkout dan pembayaran otomatis Mayar.id lancar tanpa drama | Median checkout <= 90 detik; konversi pembayaran tinggi |

---

## 4. Target Pengguna dan Persona

### Primary audience
Gen Z dan Young Millennials (18–30 tahun) yang mengutamakan tampilan minimalis/*capsule wardrobe*, berbelanja lewat smartphone, dan menyukai alur yang cepat serta jelas.

### Persona utama — "The Quick Stylist"
- **Vibe:** Santai, suka *mix-and-match* outfit *clean* dan *editorial*.
- **Kebiasaan belanja:** Berbelanja dari HP, membutuhkan kepastian ukuran, status stok riil per ukuran, dan pembayaran instan tanpa upload bukti manual.

---

## 5. Prinsip Produk

1. **Curated & Dinamis**: Koleksi terkurasi rapi dan menu kategori di navigasi otomatis menyesuaikan kategori produk aktif di database.
2. **Protected Cart, Smooth Auth**: Pengunjung dapat menjelajah bebas, namun wajib masuk akun Google lewat popup sebelum menambah barang ke keranjang atau checkout.
3. **Ukuran Anti-Zonk**: Panduan size visual interaktif tersedia dengan stok riil per kombinasi warna dan ukuran.
4. **Direct Payment & Clean Copy**: Tidak ada halaman order perantara sebelum bayar dan tidak ada jargon teknis (`Ref Invoice`, `TX ID`, `Gateway`) di halaman pelanggan.
5. **Direct PDF Export**: Seluruh kebutuhan bukti pesanan dan laporan penjualan diunduh langsung menjadi file `.pdf` tanpa memunculkan dialog cetak browser.

---

## 6. Arsitektur & Scope Produk (End-to-End)

### 6.1 Navigasi, Header & Autentikasi Popup (Google OAuth)
- **Top Announcement Bar**: Pengumuman gratis ongkir min. Rp 500.000 & garansi tukar size 30 hari (klik membuka Visual Size Guide), serta indikator `ID · IDR`.
- **Minimal Header Dinamis (Opsi 1)**:
  - Navigasi utama ringkas: `Home`, `Koleksi` (dropdown dinamis berisi `Semua Koleksi` + daftar kategori dan jumlah produk dari database, mendukung rute `/koleksi` & `/koleksi/:categorySlug` serta rute warisan `/women`, `/men`, `/bags`, `/shoes`, `/curated-drops`), `Tentang` (`/about`), dan `Admin` (khusus admin).
  - Search bar real-time, Wishlist (`/wishlist`), Shopping Bag (`/cart`), Riwayat Pesanan (`/account/orders`), dan akses Akun.
- **State Tombol Masuk vs User Login di Navbar**:
  - **Belum Login**: Navbar hanya menampilkan tombol `Masuk` tanpa foto avatar.
  - **Sudah Login**: Navbar menampilkan foto profil Google dan nama pengguna yang sedang login, mengarah ke `/account`.
- **Popup Login Google (Tanpa Halaman Login Terpisah)**:
  - Seluruh aksi masuk (klik `Masuk`, tambah ke keranjang saat belum login, akses rute terproteksi `/cart`, `/checkout`, `/account`, maupun `/admin/*`) membuka popup modal `LoginModal` berisi tombol `Lanjutkan dengan Google` tanpa berpindah ke halaman login terpisah.
  - Autentikasi menggunakan **Google OAuth** dengan RBAC otomatis (`customer` & `admin`) melalui `/auth/callback`, lengkap dengan `redirect` ke halaman sebelumnya setelah login.
- **Pengaturan Akun (`/account`)**: Edit nama, WhatsApp, alamat default, tombol ganti akun Google, dan ringkasan singkat keamanan login Google.

### 6.2 Storefront, Katalog & AI Stylist Widget
- **Editorial Homepage (`/`)**:
  - Hero banner serif editorial dengan aset lookbook resolusi tinggi dan logo lettermark US.
  - Quick category bubbles, lookbook grid (*Racun Minggu Ini*), best seller tabs dinamis (termasuk tab kustom), dan trust pillars.
- **Katalog Dinamis (`/koleksi`, `/koleksi/:categorySlug`)**:
  - Filter subkategori, ukuran, palet warna, bahan, rentang harga, ready stock, pencarian (`?q=`), sorting, dan paginasi.
  - Kartu produk konsisten dengan sudut membulat (`rounded-2xl`), tombol wishlist, dan quick add ke keranjang.
- **Product Detail Page (`/product/:productId`)**:
  - Galeri foto multi-angle, color swatch, pemilih ukuran dengan status stok riil per varian dari `product_variants`, Visual Fit Meter, accordion informasi produk, dan rekomendasi pasangan produk.
- **Customer AI Stylist & CS Floating Widget**:
  - Chat asisten AI server-side (`/api/ai/chat`) dengan kuota 5 chat per 24 jam, countdown reset live, penyimpanan riwayat per sesi, dan mini product card yang dapat diklik ke halaman produk.
- **Halaman Legal & Footer Bersih**:
  - Footer menampilkan info brand, tautan koleksi/bantuan, serta halaman khusus **Privacy Policy** (`/privacy-policy`) dan **Terms of Service** (`/terms-of-service`).
  - Fitur Newsletter / VIP Subscribers serta badge metode pembayaran statis pada footer telah dihapus.

### 6.3 Keranjang (Auth-Protected), Checkout & Pembayaran Mayar.id
- **Shopping Bag (`/cart`) — Wajib Login**:
  - Penambahan item (`addToBag`) dibatasi hanya untuk pengguna yang sudah login; guest otomatis diarahkan ke popup login. Rute `/cart` dan `/checkout` dijaga oleh `ProtectedRoute`.
  - Ringkasan item per varian dengan kontrol jumlah, hapus item, progress bar gratis ongkir (min. Rp 500.000), dan tanpa hitung ongkir di cart.
- **Structured Checkout (`/checkout`)**:
  - **(1) Data Penerima**: Nama lengkap, email, no. WhatsApp aktif (auto-fill dari profil).
  - **(2) Layanan Pengiriman (Sebelum Alamat)**: Pilihan ringkas `Ambil di Tempat` (gratis ongkir), `Reguler (2-4 Hari)`, `Same-Day`, dan `Instant (2-3 Jam)`. Memilih `Ambil di Tempat` otomatis menyembunyikan form alamat pengiriman.
  - **(3) Alamat Pengiriman**: Provinsi, Kota/Kabupaten, Kecamatan, Kode Pos, Alamat Lengkap, Catatan.
  - **(4) Metode Pembayaran Ringkas**: Keterangan singkat bahwa pembayaran aman diarahkan otomatis ke halaman `mayar.id`.
  - Input kode promo tervalidasi server (`validatePromoInDb`) dan ringkasan biaya transparan.
- **Direct Redirect Mayar.id & Detail Pesanan (`/orders/:orderNumber/payment`)**:
  - Mengklik `Bayar Sekarang` menyimpan order secara atomik (mengunci stok varian), langsung membuat tautan pembayaran Mayar.id lewat `/api/mayar/create-payment`, dan mengarahkan browser **langsung ke halaman pembayaran Mayar.id** (tanpa transit halaman order perantara).
  - Setelah pembayaran selesai, Mayar mengarahkan pengguna kembali ke `/orders/:orderNumber/payment?mayar_return=1`. Halaman otomatis mengonfirmasi status pembayaran ke `/api/mayar/check-status` (ditambah sinkronisasi webhook `/api/mayar/webhook` dan pengembalian stok atomik jika kedaluwarsa 60 menit / dibatalkan).
  - Tampilan Detail Pesanan menampilkan ringkasan produk, total biaya, status bayar, dan info pengiriman dengan bahasa non-teknis tanpa istilah `Ref Invoice`, `TX ID`, atau `Gateway`.

### 6.4 Direct PDF Export (Tanpa Print Browser)
- Seluruh fitur cetak browser (`window.print()`, ikon print, teks Cetak, class `print:*`) telah dihapus.
- **Download PDF Bukti Pesanan (`invoicePdf.ts`)**: Tombol `Download PDF` pada Detail Pesanan, Riwayat Pesanan (`/account/orders`), Preview Invoice (`/orders/:orderNumber/invoice`), dan Manajemen Order Admin langsung mengunduh file PDF A4 via `jsPDF` + `jspdf-autotable`.
- **Download PDF Laporan Penjualan (`reportPdf.ts`)**: Mengunduh file PDF laporan penjualan A4 terstruktur (header, metadata, ringkasan keuangan, kategori & wilayah, produk terlaris, analisa bisnis terstruktur, rincian transaksi tanpa pemotongan nomor order, dan footer halaman).

### 6.5 Admin Atelier Console (`/admin/*`, Dijaga RBAC `AdminRoute`)
- **Dashboard (`/admin/dashboard`)**: KPI omzet lunas, status pesanan, produk & varian stok kritis, promo aktif, dan order terbaru.
- **Manajemen Order (`/admin/orders`)**: Tampilan kartu pesanan 2 kolom yang disederhanakan (item pesanan + alamat ringkas di kiri; status pesanan, ekspedisi & no. resi khusus non-pickup, tombol `Simpan Status`, `Cek Pembayaran`, dan `Download PDF` langsung di kanan), tanpa kotak UUID teknis Mayar maupun form resi untuk Ambil di Tempat.
- **Laporan Penjualan (`/admin/reports`)**: Filter periode & cakupan status, metrik omzet, kontribusi kategori & wilayah, slow-moving stock, export CSV, export PDF A4, dan **Analisa Bisnis AI** (`/api/ai/admin`) dengan arsip insight tersimpan.
- **Produk & Inventory (`/admin/products`, `/admin/products/new`, `/admin/products/:productId/edit`)**:
  - Tabel produk ringkas dengan aksi `Edit` dan `Hapus` (tanpa tombol `Update` inline), serta kontrol stok per varian.
  - **Form Tambah & Edit Produk Unified**:
    - Seluruh dropdown (`Kategori`, `Subkategori`, `Bahan`, `Skala Fit`, `Bestseller Tab`) mendukung tambah opsi kustom dengan tekan `Enter` (tersimpan persisten di dropdown dan didukung migrasi SQL `010_flexible_product_attributes.sql`).
    - Satu tombol `Upload Foto Produk` multi-file (auto-compress WebP maks 5 MB, tanpa input URL manual), preview grid, dan **drag-and-drop reordering** (foto #1 otomatis menjadi foto utama).
    - **Nama Warna** diisi manual + **Color Picker langsung (Hex)** tanpa warna template preset.
    - **Ukuran & Stok dipisah per baris** agar admin dapat mengisi stok awal tiap ukuran sejak awal (saat Edit, memuat stok riil dari `product_variants` dan menyinkronkannya saat simpan).
    - Deskripsi produk dibantu fitur **Generate Deskripsi AI** (`/api/ai/admin`).
    - Field non-esensial (`Subtitle Singkat`, `Badge (Opsional)`, default `DROP BARU`, `Fit Note`, `Fabric Details`, `Care Instructions`) dihapus dari form.
- **Manajemen Promo (`/admin/promos`)** & **Pengaturan Akun Admin (`/admin/account`)**.

### 6.6 SEO, Branding & Keamanan Produksi (P0)
- **SEO & Social Sharing**: Banner OG `1200x630` (`/images/og-banner.jpg`), endpoint crawler `/api/seo` (di-rewrite via `vercel.json` untuk WhatsApp/Facebook/Twitter/Bot), dynamic XML sitemap (`/api/sitemap`), `robots.txt`, serta JSON-LD (`OnlineStore`, `WebSite`, `Product`, `CollectionPage`, `BreadcrumbList`) pada domain `https://www.urbanstore.my.id`.
- **Security Hardening**: API key Gemini (`CS_GEMINI_API_KEY`, `ADMIN_GEMINI_API_KEY`) dan Mayar (`MAYAR_API_KEY`, `MAYAR_WEBHOOK_TOKEN`) terisolasi di Vercel Serverless Functions; authorization order & RLS database + storage bucket hardening (`009_security_hardening_p0.sql`); security headers (`HSTS`, `CSP`, `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`) pada `vercel.json`.

---

## 7. UI/UX & Visual Direction

### 7.1 Color System (Warm Neutral Palette)

| Token Name | Hex Code | Penggunaan |
| ----- | ----- | ----- |
| **Background / Surface** | `#FCF9F4` | Background utama seluruh web (Warm Alabaster) |
| **Surface Card / Input** | `#FFFFFF` | Kontainer form, modal, kartu produk, dan tabel |
| **Surface Sand** | `#F5F2EB` | Ringkasan order, banner info, section sekunder |
| **Top Announcement** | `#FCEAE6` | Bar pengumuman atas (Soft Blush) |
| **Primary Ink** | `#000000` / `#1C1C19` | Teks utama, headline, dan tombol aksi primer |
| **Secondary Accent** | `#855224` | Eyebrow label, aksen editorial terracotta |
| **Muted Text** | `#6B665F` | Teks sekunder, label minor, metadata |
| **Border Ecru** | `#E6E1D8` | Garis tepi kartu, form control, dan pembatas |
| **Stock Accent** | `#2D5A3D` | Indikator stok tersedia & pembayaran lunas |

### 7.2 Shape & Typography
- **Corner Radius Konsisten**: `rounded-2xl` untuk kartu, modal, dan section panel; `rounded-xl` untuk tombol aksi, thumbnail, dan input; `rounded-full` untuk pill filter, badge status, tombol icon, dan tombol Masuk.
- **Headings / Hero**: Editorial Serif (*Playfair Display*).
- **Body / UI Controls**: Clean Sans-Serif (*Inter*).

---

## 8. Acceptance Criteria Checklist (Status Implementasi)

- [x] Autentikasi Google OAuth RBAC melalui popup modal tanpa halaman login terpisah; navbar menampilkan tombol Masuk (tanpa foto) untuk guest dan foto + nama user saat login.
- [x] Pembatasan keranjang & checkout untuk user terautentikasi (`addToBag` blokir guest dan buka popup login; `ProtectedRoute` menjaga `/cart` dan `/checkout`).
- [x] Navigasi header Opsi 1 dengan dropdown `Koleksi` dinamis mengikuti kategori aktif di database (`/koleksi` dan `/koleksi/:categorySlug`).
- [x] Checkout langsung mengarahkan browser ke halaman pembayaran Mayar.id setelah order dibuat; layanan pengiriman ringkas sebelum alamat; halaman detail order bersih tanpa istilah teknis.
- [x] Seluruh unduhan PDF (bukti pesanan dan laporan penjualan) mengunduh file `.pdf` langsung via jsPDF tanpa dialog print browser.
- [x] Halaman `/privacy-policy` dan `/terms-of-service` tersedia dengan tautan di footer bersih (tanpa newsletter/subscriber maupun badge pembayaran).
- [x] Form produk Admin (Tambah & Edit) mendukung dropdown creatable (tekan Enter), upload multi-foto WebP + drag-and-drop reorder, color picker langsung, dan stok terpisah per ukuran; daftar order admin disederhanakan menjadi 2 kolom bersih.
- [x] SEO OG Meta, dynamic sitemap, security hardening P0, dan AI Stylist + Admin AI berjalan melalui endpoint serverless.

---

**End of Document — UrbanStore PRD v2.0**
