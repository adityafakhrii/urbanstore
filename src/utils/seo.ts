import { useEffect } from 'react';

export const SITE_CONFIG = {
  siteName: 'UrbanStore Indonesia',
  shortName: 'UrbanStore',
  defaultUrl: 'https://urbanstore-vcb.vercel.app',
  defaultTitle: 'UrbanStore Indonesia — Curated Editorial Fashion & Quiet Luxury',
  defaultDescription:
    'Online store fashion pria dan wanita kurasi dengan estetika Quiet Luxury, panduan ukuran visual Anti-Zonk, garansi tukar size 30 hari, dan checkout sat-set via Mayar.id.',
  defaultOgImage: '/images/og-banner.jpg',
  defaultOgImageWidth: '1200',
  defaultOgImageHeight: '630',
  defaultOgImageType: 'image/jpeg',
  defaultOgImageAlt:
    'UrbanStore Indonesia — Curated Editorial Fashion & Quiet Luxury Lookbook',
  locale: 'id_ID',
  themeColor: '#1C1C19',
} as const;

export interface PageSeoOptions {
  title: string;
  description: string;
  path: string;
  image?: string;
  imageAlt?: string;
  type?: 'website' | 'product' | 'article';
  noindex?: boolean;
  productMeta?: {
    priceAmount: number;
    currency?: string;
    availability?: 'in stock' | 'out of stock';
    brand?: string;
    sku?: string;
  };
  jsonLd?: Record<string, unknown> | Record<string, unknown>[];
}

export function getSiteOrigin(): string {
  if (typeof window !== 'undefined' && window.location?.origin) {
    return window.location.origin.replace(/\/+$/, '');
  }
  const configured = (import.meta.env.VITE_APP_URL || '').trim().replace(/\/+$/, '');
  if (configured && configured !== 'MY_APP_URL') {
    return configured;
  }
  return SITE_CONFIG.defaultUrl;
}

export function toAbsoluteUrl(pathOrUrl: string, origin = getSiteOrigin()): string {
  const trimmed = (pathOrUrl || '').trim();
  if (!trimmed) return `${origin}${SITE_CONFIG.defaultOgImage}`;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  const normalizedPath = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
  return `${origin}${normalizedPath}`;
}

function upsertMetaTag(attr: 'name' | 'property', key: string, content: string): void {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function removeMetaTag(attr: 'name' | 'property', key: string): void {
  const el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (el) el.remove();
}

function upsertCanonical(href: string): void {
  let el = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', 'canonical');
    document.head.appendChild(el);
  }
  el.setAttribute('href', href);
}

const DYNAMIC_JSONLD_ID = 'urbanstore-dynamic-jsonld';

function upsertDynamicJsonLd(data?: Record<string, unknown> | Record<string, unknown>[]): void {
  const existing = document.getElementById(DYNAMIC_JSONLD_ID);
  if (!data) {
    if (existing) existing.remove();
    return;
  }

  const script = existing || document.createElement('script');
  script.id = DYNAMIC_JSONLD_ID;
  script.setAttribute('type', 'application/ld+json');
  script.textContent = JSON.stringify(data).replace(/</g, '\\u003c');
  if (!existing) {
    document.head.appendChild(script);
  }
}

export function usePageSeo(options: PageSeoOptions): void {
  const {
    title,
    description,
    path,
    image,
    imageAlt,
    type = 'website',
    noindex = false,
    productMeta,
    jsonLd,
  } = options;

  const jsonLdSerialized = jsonLd ? JSON.stringify(jsonLd) : '';
  const productPrice = productMeta?.priceAmount;
  const productAvail = productMeta?.availability;
  const productCurrency = productMeta?.currency || 'IDR';
  const productBrand = productMeta?.brand || SITE_CONFIG.siteName;
  const productSku = productMeta?.sku || '';

  useEffect(() => {
    const origin = getSiteOrigin();
    const normalizedPath = path.startsWith('/') ? path : `/${path}`;
    const canonicalUrl = `${origin}${normalizedPath}`;
    const resolvedImage = toAbsoluteUrl(image || SITE_CONFIG.defaultOgImage, origin);
    const resolvedAlt = imageAlt || title || SITE_CONFIG.defaultOgImageAlt;
    const isDefaultOg = !image || image === SITE_CONFIG.defaultOgImage;

    document.title = title;
    upsertCanonical(canonicalUrl);

    upsertMetaTag('name', 'description', description);
    upsertMetaTag(
      'name',
      'robots',
      noindex ? 'noindex, nofollow' : 'index, follow, max-image-preview:large, max-snippet:-1'
    );

    // Open Graph
    upsertMetaTag('property', 'og:site_name', SITE_CONFIG.siteName);
    upsertMetaTag('property', 'og:locale', SITE_CONFIG.locale);
    upsertMetaTag('property', 'og:type', type);
    upsertMetaTag('property', 'og:title', title);
    upsertMetaTag('property', 'og:description', description);
    upsertMetaTag('property', 'og:url', canonicalUrl);
    upsertMetaTag('property', 'og:image', resolvedImage);
    upsertMetaTag('property', 'og:image:secure_url', resolvedImage);
    upsertMetaTag('property', 'og:image:alt', resolvedAlt);
    if (isDefaultOg) {
      upsertMetaTag('property', 'og:image:type', SITE_CONFIG.defaultOgImageType);
      upsertMetaTag('property', 'og:image:width', SITE_CONFIG.defaultOgImageWidth);
      upsertMetaTag('property', 'og:image:height', SITE_CONFIG.defaultOgImageHeight);
    } else {
      removeMetaTag('property', 'og:image:type');
      removeMetaTag('property', 'og:image:width');
      removeMetaTag('property', 'og:image:height');
    }

    // Product OG tags when on PDP
    if (type === 'product' && typeof productPrice === 'number') {
      upsertMetaTag('property', 'product:price:amount', String(productPrice));
      upsertMetaTag('property', 'product:price:currency', productCurrency);
      if (productAvail) {
        upsertMetaTag('property', 'product:availability', productAvail);
      }
      upsertMetaTag('property', 'product:brand', productBrand);
      if (productSku) {
        upsertMetaTag('property', 'product:retailer_item_id', productSku);
      }
    } else {
      removeMetaTag('property', 'product:price:amount');
      removeMetaTag('property', 'product:price:currency');
      removeMetaTag('property', 'product:availability');
      removeMetaTag('property', 'product:brand');
      removeMetaTag('property', 'product:retailer_item_id');
    }

    // Twitter Card
    upsertMetaTag('name', 'twitter:card', 'summary_large_image');
    upsertMetaTag('name', 'twitter:title', title);
    upsertMetaTag('name', 'twitter:description', description);
    upsertMetaTag('name', 'twitter:image', resolvedImage);
    upsertMetaTag('name', 'twitter:image:alt', resolvedAlt);
    upsertMetaTag('name', 'twitter:url', canonicalUrl);

    upsertDynamicJsonLd(jsonLdSerialized ? (JSON.parse(jsonLdSerialized) as Record<string, unknown>) : undefined);
  }, [
    title,
    description,
    path,
    image,
    imageAlt,
    type,
    noindex,
    productPrice,
    productAvail,
    productCurrency,
    productBrand,
    productSku,
    jsonLdSerialized,
  ]);
}
