import React from 'react';
import { SITE_CONFIG, usePageSeo } from '../../utils/seo';

export const TermsOfServicePage: React.FC = () => {
  usePageSeo({
    title: `Terms of Service — ${SITE_CONFIG.siteName}`,
    description:
      'Syarat dan ketentuan layanan berbelanja, pembayaran, pengiriman, dan penukaran ukuran di UrbanStore Indonesia.',
    path: '/terms-of-service',
  });

  return (
    <div className="max-w-4xl mx-auto px-margin-mobile lg:px-margin py-12 sm:py-16 space-y-8">
      <div className="border-b border-border-ecru pb-6 space-y-2">
        <span className="font-label-uppercase text-[10px] uppercase tracking-widest text-secondary block">
          LEGAL · URBANSTORE INDONESIA
        </span>
        <h1 className="font-headline-lg text-3xl sm:text-4xl text-primary tracking-tight">
          Terms of Service
        </h1>
        <p className="font-body-sm text-xs text-text-muted">
          Terakhir diperbarui: November 2026
        </p>
      </div>

      <div className="bg-surface-card border border-border-ecru rounded-2xl p-6 sm:p-8 space-y-6 font-body-md text-sm text-on-surface-variant leading-relaxed">
        <section className="space-y-2">
          <h2 className="font-headline-sm text-lg text-primary">1. Ketentuan Umum</h2>
          <p>
            Dengan mengakses situs UrbanStore Indonesia dan melakukan pemesanan, kamu setuju untuk mematuhi syarat dan ketentuan yang berlaku. Pengguna diwajibkan masuk menggunakan akun Google yang aktif sebelum menambahkan barang ke keranjang atau melakukan checkout.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-headline-sm text-lg text-primary">2. Harga, Stok &amp; Pembayaran</h2>
          <p>
            Seluruh harga produk ditampilkan dalam Rupiah (IDR). Stok produk dicadangkan saat pesanan dibuat dan pembayaran diselesaikan melalui halaman resmi Mayar.id dalam batas waktu yang ditentukan.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-headline-sm text-lg text-primary">3. Pengiriman &amp; Pengambilan</h2>
          <p>
            Pengiriman diproses sesuai layanan kurir yang dipilih saat checkout (Reguler, Same-Day, Instant, atau Ambil di Tempat). Nomor resi pengiriman akan diperbarui pada halaman detail pesanan setelah paket diserahkan ke ekspedisi.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-headline-sm text-lg text-primary">4. Garansi Tukar Ukuran 30 Hari</h2>
          <p>
            Pelanggan berhak mengajukan penukaran ukuran dalam waktu 30 hari kalender setelah pesanan diterima, selama produk masih dalam kondisi asli, belum dicuci, dan tag terpasang lengkap. Hubungi tim kami di{' '}
            <span className="text-primary font-medium">support@urbanstore.my.id</span> untuk bantuan penukaran.
          </p>
        </section>
      </div>
    </div>
  );
};
