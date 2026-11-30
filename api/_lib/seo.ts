export const BRAND_SEO = {
  siteName: 'UrbanStore Indonesia',
  shortName: 'UrbanStore',
  defaultOrigin: 'https://www.urbanstore.my.id',
  defaultTitle: 'UrbanStore Indonesia — Curated Editorial Fashion & Quiet Luxury',
  defaultDescription:
    'Online store fashion pria dan wanita kurasi dengan estetika Quiet Luxury, panduan ukuran visual Anti-Zonk, garansi tukar size 30 hari, dan checkout sat-set via Mayar.id.',
  ogImagePath: '/images/og-banner.jpg',
  ogImageWidth: '1200',
  ogImageHeight: '630',
  ogImageType: 'image/jpeg',
  ogImageAlt: 'UrbanStore Indonesia — Curated Editorial Fashion & Quiet Luxury Lookbook',
  logoPath: '/images/urbanstore-logo.jpg',
  locale: 'id_ID',
} as const;

export interface StaticRouteSeo {
  title: string;
  description: string;
  image?: string;
  imageAlt?: string;
  noindex?: boolean;
}

export const STATIC_ROUTE_SEO: Record<string, StaticRouteSeo> = {
  '/': {
    title: BRAND_SEO.defaultTitle,
    description: BRAND_SEO.defaultDescription,
    image: BRAND_SEO.ogImagePath,
    imageAlt: BRAND_SEO.ogImageAlt,
  },
  '/koleksi': {
    title: 'Semua Koleksi Kurasi — UrbanStore Indonesia',
    description:
      'Jelajahi seluruh koleksi kurasi pria, wanita, tas kulit, dan sepatu pilihan UrbanStore Indonesia. Gratis ongkir min. Rp 500.000.',
    image: BRAND_SEO.ogImagePath,
    imageAlt: 'Koleksi Kurasi UrbanStore Indonesia',
  },
  '/women': {
    title: 'Koleksi Wanita Quiet Luxury — UrbanStore Indonesia',
    description:
      'Jelajahi dress, blazer linen Eropa, sutra Mulberry, dan kasmir wanita kurasi dengan Size Guide Anti-Zonk & garansi tukar size 30 hari.',
    image: BRAND_SEO.ogImagePath,
    imageAlt: 'Koleksi Fashion Wanita Quiet Luxury UrbanStore Indonesia',
  },
  '/men': {
    title: 'Koleksi Pria Minimalist Tailoring — UrbanStore Indonesia',
    description:
      'Koleksi kemeja linen, blazer santai, knitwear, dan celana tailored pria berestetika Quiet Luxury yang nyaman dipakai seharian.',
    image: BRAND_SEO.ogImagePath,
    imageAlt: 'Koleksi Fashion Pria Minimalist Tailoring UrbanStore Indonesia',
  },
  '/bags': {
    title: 'Tas Kulit Calfskin Kurasi — UrbanStore Indonesia',
    description:
      'Tas kulit calfskin struktural, tote bag, dan crossbody minimalis dengan hardware brass berkualitas dari UrbanStore Atelier.',
    image: BRAND_SEO.ogImagePath,
    imageAlt: 'Koleksi Tas Kulit Kurasi UrbanStore Indonesia',
  },
  '/shoes': {
    title: 'Sepatu & Loafers Blake-Stitched — UrbanStore Indonesia',
    description:
      'Sepatu kulit penny loafer, mule, dan court sneaker minimalis dengan konstruksi Blake-stitched yang ringan dan empuk seharian.',
    image: BRAND_SEO.ogImagePath,
    imageAlt: 'Koleksi Sepatu & Loafers Kurasi UrbanStore Indonesia',
  },
  '/curated-drops': {
    title: 'Curated Drops Vol. 01 · Katalog Lengkap — UrbanStore Indonesia',
    description:
      'Rilisan kapsul terbatas pria, wanita, tas kulit, dan sepatu pilihan UrbanStore Indonesia. Gratis ongkir min. Rp 500.000.',
    image: BRAND_SEO.ogImagePath,
    imageAlt: 'Curated Drops Vol. 01 UrbanStore Indonesia',
  },
  '/about': {
    title: 'Tentang Atelier & Manifesto Anti-Zonk — UrbanStore Indonesia',
    description:
      'Kenali filosofi Arsitektur Busana Tropis Modern UrbanStore Indonesia, transparansi serat alami, dan janji garansi tukar size 30 hari.',
    image: '/images/hero-lineup.jpg',
    imageAlt: 'UrbanStore Editorial Atelier Lookbook Lineup',
  },
  '/privacy-policy': {
    title: 'Privacy Policy — UrbanStore Indonesia',
    description:
      'Kebijakan privasi UrbanStore Indonesia mengenai pengumpulan, penggunaan, dan perlindungan data pribadi pelanggan.',
    image: BRAND_SEO.ogImagePath,
    imageAlt: BRAND_SEO.ogImageAlt,
  },
  '/terms-of-service': {
    title: 'Terms of Service — UrbanStore Indonesia',
    description:
      'Syarat dan ketentuan layanan berbelanja, pembayaran, pengiriman, dan penukaran ukuran di UrbanStore Indonesia.',
    image: BRAND_SEO.ogImagePath,
    imageAlt: BRAND_SEO.ogImageAlt,
  },
  '/cart': {
    title: 'Keranjang Belanja — UrbanStore Indonesia',
    description: 'Ringkasan item pilihan di keranjang belanja UrbanStore Indonesia.',
    noindex: true,
  },
  '/wishlist': {
    title: 'Wishlist Favorit — UrbanStore Indonesia',
    description: 'Daftar outfit favorit tersimpan di UrbanStore Indonesia.',
    noindex: true,
  },
  '/checkout': {
    title: 'Checkout & Pengiriman — UrbanStore Indonesia',
    description: 'Halaman checkout dan pembayaran otomatis Mayar.id UrbanStore Indonesia.',
    noindex: true,
  },
  '/login': {
    title: 'Masuk Akun Member — UrbanStore Indonesia',
    description: 'Masuk dengan Google ke akun member UrbanStore Indonesia.',
    noindex: true,
  },
  '/register': {
    title: 'Daftar Akun Member — UrbanStore Indonesia',
    description: 'Daftar dengan Google sebagai member UrbanStore Indonesia.',
    noindex: true,
  },
};

export function isNoindexPath(pathname: string): boolean {
  const clean = pathname.split('?')[0].toLowerCase();
  if (STATIC_ROUTE_SEO[clean]?.noindex) return true;
  return (
    clean.startsWith('/admin') ||
    clean.startsWith('/account') ||
    clean.startsWith('/orders/') ||
    clean.startsWith('/auth/') ||
    clean === '/checkout' ||
    clean === '/cart' ||
    clean === '/wishlist' ||
    clean === '/login' ||
    clean === '/register'
  );
}

export function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function formatRupiahServer(amount: number): string {
  const num = Math.max(0, Math.round(Number(amount) || 0));
  return `Rp ${num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.')}`;
}

function getAllowedSeoHosts(): Set<string> {
  const hosts = new Set<string>(['www.urbanstore.my.id', 'urbanstore.my.id']);
  const envCandidates = [
    process.env.APP_URL,
    process.env.VITE_APP_URL,
    process.env.VERCEL_PROJECT_PRODUCTION_URL,
    process.env.VERCEL_URL,
    ...(process.env.ALLOWED_ORIGINS ? process.env.ALLOWED_ORIGINS.split(',') : []),
  ];

  for (const raw of envCandidates) {
    if (!raw) continue;
    const trimmed = raw.trim();
    if (!trimmed || trimmed === 'MY_APP_URL' || trimmed.includes('urbanstore-vcb.vercel.app')) {
      continue;
    }
    try {
      const parsed = new URL(/^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`);
      if (parsed.hostname) hosts.add(parsed.hostname.toLowerCase());
    } catch {
      // Ignore malformed origin env value
    }
  }

  return hosts;
}

export function getCanonicalSiteOrigin(headers?: Record<string, string | string[] | undefined>): string {
  const allowedHosts = getAllowedSeoHosts();

  if (headers) {
    const forwardedHost = headers['x-forwarded-host'];
    const rawHost =
      (Array.isArray(forwardedHost) ? forwardedHost[0] : forwardedHost) || headers.host;
    if (typeof rawHost === 'string') {
      const host = rawHost.split(',')[0].trim().toLowerCase().replace(/:\d+$/, '');
      if (allowedHosts.has(host)) {
        return `https://${host}`;
      }
    }
  }

  const configured = (process.env.APP_URL || process.env.VITE_APP_URL || '').trim();
  if (
    configured &&
    configured !== 'MY_APP_URL' &&
    !configured.includes('urbanstore-vcb.vercel.app')
  ) {
    const withProto = /^https?:\/\//i.test(configured) ? configured : `https://${configured}`;
    return withProto.replace(/\/+$/, '');
  }

  return BRAND_SEO.defaultOrigin;
}
