import React from 'react';
import { Link } from 'react-router-dom';
import { SITE_CONFIG, usePageSeo } from '../../utils/seo';

export const PrivacyPolicyPage: React.FC = () => {
  usePageSeo({
    title: `Privacy Policy — ${SITE_CONFIG.siteName}`,
    description:
      'Kebijakan privasi UrbanStore Indonesia mengenai pengumpulan, penggunaan, dan perlindungan data pribadi pelanggan.',
    path: '/privacy-policy',
  });

  return (
    <div className="max-w-4xl mx-auto px-margin-mobile lg:px-margin py-12 sm:py-16 space-y-8">
      <div className="border-b border-border-ecru pb-6 space-y-2">
        <span className="font-label-uppercase text-[10px] uppercase tracking-widest text-secondary block">
          LEGAL · URBANSTORE INDONESIA
        </span>
        <h1 className="font-headline-lg text-3xl sm:text-4xl text-primary tracking-tight">
          Privacy Policy
        </h1>
        <p className="font-body-sm text-xs text-text-muted">
          Terakhir diperbarui: November 2026
        </p>
      </div>

      <div className="bg-surface-card border border-border-ecru rounded-2xl p-6 sm:p-8 space-y-6 font-body-md text-sm text-on-surface-variant leading-relaxed">
        <section className="space-y-2">
          <h2 className="font-headline-sm text-lg text-primary">1. Data yang Kami Kumpulkan</h2>
          <p>
            Saat kamu masuk menggunakan akun Google atau melakukan pembelian di UrbanStore Indonesia, kami mengumpulkan informasi akun (nama, alamat email, foto profil), nomor WhatsApp, serta alamat pengiriman yang kamu berikan saat checkout.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-headline-sm text-lg text-primary">2. Penggunaan Informasi</h2>
          <p>
            Data pribadi digunakan khusus untuk memproses pesanan, verifikasi transaksi melalui Mayar.id, pengiriman paket, layanan penukaran ukuran (30 hari), dan dukungan pelanggan. Kami tidak menjual atau menyewakan data pribadimu kepada pihak ketiga.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-headline-sm text-lg text-primary">3. Keamanan &amp; Penyimpanan</h2>
          <p>
            Autentikasi akun dikelola secara aman melalui Google OAuth, sementara data pesanan dan profil tersimpan dengan kontrol akses terenkripsi. Detail pembayaran sensitif diproses langsung oleh sistem Mayar.id sesuai standar keamanan industri.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-headline-sm text-lg text-primary">4. Hak Pengguna &amp; Kontak</h2>
          <p>
            Kamu dapat memperbarui data profil dan alamat kapan saja melalui halaman{' '}
            <Link to="/account" className="text-primary underline">
              Pengaturan Akun
            </Link>
            . Untuk pertanyaan terkait privasi atau penghapusan data, hubungi tim kami melalui{' '}
            <span className="text-primary font-medium">support@urbanstore.my.id</span>.
          </p>
        </section>
      </div>
    </div>
  );
};
