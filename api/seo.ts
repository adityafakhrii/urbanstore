import type { ApiRequest, ApiResponse } from './_lib/mayar.js';
import { getQueryParam, getSupabaseAdminClient } from './_lib/mayar.js';
import {
  BRAND_SEO,
  STATIC_ROUTE_SEO,
  escapeHtml,
  formatRupiahServer,
  getCanonicalSiteOrigin,
  isNoindexPath,
} from './_lib/seo.js';

interface SeoProductRow {
  id: string;
  sku: string;
  name: string;
  price: number;
  subtitle: string;
  description: string;
  category: string;
  subcategory: string;
  fabric_type: string;
  image: string;
  alt: string;
  in_stock: boolean;
}

function resolveAbsoluteImage(imagePath: string, origin: string): string {
  const trimmed = (imagePath || '').trim();
  if (!trimmed) return `${origin}${BRAND_SEO.ogImagePath}`;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `${origin}${trimmed.startsWith('/') ? trimmed : `/${trimmed}`}`;
}

function guessMimeType(url: string): string {
  const clean = url.split('?')[0].toLowerCase();
  if (clean.endsWith('.png')) return 'image/png';
  if (clean.endsWith('.webp')) return 'image/webp';
  if (clean.endsWith('.svg')) return 'image/svg+xml';
  return 'image/jpeg';
}

function renderSeoHtml(params: {
  origin: string;
  canonicalUrl: string;
  title: string;
  description: string;
  imageUrl: string;
  imageAlt: string;
  imageWidth?: string;
  imageHeight?: string;
  imageType?: string;
  ogType: 'website' | 'product';
  noindex: boolean;
  product?: SeoProductRow | null;
  jsonLd: Record<string, unknown>[];
}): string {
  const eTitle = escapeHtml(params.title);
  const eDesc = escapeHtml(params.description);
  const eCanonical = escapeHtml(params.canonicalUrl);
  const eImage = escapeHtml(params.imageUrl);
  const eImageAlt = escapeHtml(params.imageAlt);
  const eSiteName = escapeHtml(BRAND_SEO.siteName);
  const robotsContent = params.noindex
    ? 'noindex, nofollow'
    : 'index, follow, max-image-preview:large, max-snippet:-1';

  const productMetaTags =
    params.ogType === 'product' && params.product
      ? `
    <meta property="product:price:amount" content="${escapeHtml(String(params.product.price))}" />
    <meta property="product:price:currency" content="IDR" />
    <meta property="product:availability" content="${params.product.in_stock ? 'in stock' : 'out of stock'}" />
    <meta property="product:brand" content="${eSiteName}" />
    <meta property="product:retailer_item_id" content="${escapeHtml(params.product.sku)}" />`
      : '';

  const imageDimensionTags =
    params.imageWidth && params.imageHeight
      ? `
    <meta property="og:image:width" content="${escapeHtml(params.imageWidth)}" />
    <meta property="og:image:height" content="${escapeHtml(params.imageHeight)}" />`
      : '';

  const jsonLdScript =
    params.jsonLd.length > 0
      ? `<script type="application/ld+json">${JSON.stringify(params.jsonLd).replace(/</g, '\\u003c')}</script>`
      : '';

  return `<!doctype html>
<html lang="id">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${eTitle}</title>
    <meta name="description" content="${eDesc}" />
    <meta name="robots" content="${robotsContent}" />
    <meta name="theme-color" content="#1C1C19" />
    <meta name="application-name" content="${eSiteName}" />
    <link rel="canonical" href="${eCanonical}" />
    <link rel="icon" type="image/jpeg" href="${escapeHtml(params.origin + BRAND_SEO.logoPath)}" />

    <!-- Open Graph -->
    <meta property="og:site_name" content="${eSiteName}" />
    <meta property="og:locale" content="${BRAND_SEO.locale}" />
    <meta property="og:type" content="${params.ogType}" />
    <meta property="og:title" content="${eTitle}" />
    <meta property="og:description" content="${eDesc}" />
    <meta property="og:url" content="${eCanonical}" />
    <meta property="og:image" content="${eImage}" />
    <meta property="og:image:secure_url" content="${eImage}" />
    <meta property="og:image:type" content="${escapeHtml(params.imageType || guessMimeType(params.imageUrl))}" />
    <meta property="og:image:alt" content="${eImageAlt}" />${imageDimensionTags}${productMetaTags}

    <!-- Twitter Card -->
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${eTitle}" />
    <meta name="twitter:description" content="${eDesc}" />
    <meta name="twitter:image" content="${eImage}" />
    <meta name="twitter:image:alt" content="${eImageAlt}" />
    <meta name="twitter:url" content="${eCanonical}" />

    ${jsonLdScript}
  </head>
  <body>
    <main>
      <h1>${eTitle}</h1>
      <p>${eDesc}</p>
      <p><a href="${eCanonical}">Buka di ${eSiteName}</a></p>
    </main>
  </body>
</html>`;
}

export default async function handler(req: ApiRequest, res: ApiResponse) {
  const origin = getCanonicalSiteOrigin(req.headers);
  const rawPath = getQueryParam(req, 'path') || '/';
  const pathname = rawPath.startsWith('/') ? rawPath.split('?')[0] : `/${rawPath.split('?')[0]}`;
  const canonicalUrl = `${origin}${pathname === '/' ? '/' : pathname.replace(/\/+$/, '')}`;

  const defaultJsonLd: Record<string, unknown>[] = [
    {
      '@context': 'https://schema.org',
      '@type': 'OnlineStore',
      name: BRAND_SEO.siteName,
      url: origin,
      logo: `${origin}${BRAND_SEO.logoPath}`,
      image: `${origin}${BRAND_SEO.ogImagePath}`,
      description: BRAND_SEO.defaultDescription,
    },
    {
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: BRAND_SEO.siteName,
      url: origin,
      potentialAction: {
        '@type': 'SearchAction',
        target: `${origin}/curated-drops?q={search_term_string}`,
        'query-input': 'required name=search_term_string',
      },
    },
  ];

  // Dynamic Product Detail SEO & OG
  const productMatch = pathname.match(/^\/product\/([^/]+)\/?$/i);
  if (productMatch) {
    const productId = decodeURIComponent(productMatch[1]);
    const { client: supabaseAdmin } = getSupabaseAdminClient();
    let product: SeoProductRow | null = null;

    if (supabaseAdmin) {
      const { data } = await supabaseAdmin
        .from('products')
        .select('id, sku, name, price, subtitle, description, category, subcategory, fabric_type, image, alt, in_stock')
        .eq('id', productId)
        .eq('is_active', true)
        .maybeSingle();
      if (data) product = data as SeoProductRow;
    }

    if (product) {
      const title = `${product.name} (${formatRupiahServer(product.price)}) — ${BRAND_SEO.shortName}`;
      const rawDesc = `${product.subtitle} · ${product.fabric_type}. ${product.description}`.trim();
      const description = rawDesc.length > 158 ? `${rawDesc.slice(0, 155)}...` : rawDesc;
      const imageUrl = resolveAbsoluteImage(product.image, origin);
      const imageAlt = product.alt || `${product.name} — ${BRAND_SEO.siteName}`;

      const productJsonLd: Record<string, unknown>[] = [
        {
          '@context': 'https://schema.org',
          '@type': 'Product',
          name: product.name,
          sku: product.sku,
          image: [imageUrl],
          description: product.description || product.subtitle,
          material: product.fabric_type,
          category: product.subcategory,
          brand: { '@type': 'Brand', name: BRAND_SEO.siteName },
          offers: {
            '@type': 'Offer',
            url: canonicalUrl,
            priceCurrency: 'IDR',
            price: product.price,
            availability: product.in_stock
              ? 'https://schema.org/InStock'
              : 'https://schema.org/OutOfStock',
            itemCondition: 'https://schema.org/NewCondition',
          },
        },
        {
          '@context': 'https://schema.org',
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Home', item: `${origin}/` },
            {
              '@type': 'ListItem',
              position: 2,
              name: product.subcategory,
              item: `${origin}/${product.category === 'accessories' ? 'curated-drops' : product.category}`,
            },
            { '@type': 'ListItem', position: 3, name: product.name, item: canonicalUrl },
          ],
        },
      ];

      res.statusCode = 200;
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      res.setHeader('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=3600');
      res.end(
        renderSeoHtml({
          origin,
          canonicalUrl,
          title,
          description,
          imageUrl,
          imageAlt,
          ogType: 'product',
          noindex: false,
          product,
          jsonLd: productJsonLd,
        })
      );
      return;
    }
  }

  const staticRoute = STATIC_ROUTE_SEO[pathname === '/' ? '/' : pathname.replace(/\/+$/, '')];
  const noindex = isNoindexPath(pathname);
  const title = staticRoute?.title || BRAND_SEO.defaultTitle;
  const description = staticRoute?.description || BRAND_SEO.defaultDescription;
  const imageRel = staticRoute?.image || BRAND_SEO.ogImagePath;
  const imageUrl = resolveAbsoluteImage(imageRel, origin);
  const imageAlt = staticRoute?.imageAlt || BRAND_SEO.ogImageAlt;
  const isDefaultBanner = imageRel === BRAND_SEO.ogImagePath;

  res.statusCode = 200;
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader(
    'Cache-Control',
    noindex ? 'no-store' : 'public, s-maxage=3600, stale-while-revalidate=86400'
  );
  res.end(
    renderSeoHtml({
      origin,
      canonicalUrl,
      title,
      description,
      imageUrl,
      imageAlt,
      imageWidth: isDefaultBanner ? BRAND_SEO.ogImageWidth : undefined,
      imageHeight: isDefaultBanner ? BRAND_SEO.ogImageHeight : undefined,
      imageType: isDefaultBanner ? BRAND_SEO.ogImageType : undefined,
      ogType: 'website',
      noindex,
      jsonLd: noindex ? [] : defaultJsonLd,
    })
  );
}
