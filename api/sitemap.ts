import type { ApiRequest, ApiResponse } from './_lib/mayar.js';
import { getSupabaseAdminClient } from './_lib/mayar.js';
import { escapeHtml, getCanonicalSiteOrigin } from './_lib/seo.js';

const STATIC_PUBLIC_PATHS: { path: string; changefreq: string; priority: string }[] = [
  { path: '/', changefreq: 'daily', priority: '1.0' },
  { path: '/koleksi', changefreq: 'daily', priority: '0.9' },
  { path: '/curated-drops', changefreq: 'daily', priority: '0.9' },
  { path: '/women', changefreq: 'weekly', priority: '0.8' },
  { path: '/men', changefreq: 'weekly', priority: '0.8' },
  { path: '/bags', changefreq: 'weekly', priority: '0.8' },
  { path: '/shoes', changefreq: 'weekly', priority: '0.8' },
  { path: '/about', changefreq: 'monthly', priority: '0.6' },
  { path: '/privacy-policy', changefreq: 'yearly', priority: '0.4' },
  { path: '/terms-of-service', changefreq: 'yearly', priority: '0.4' },
];

export default async function handler(req: ApiRequest, res: ApiResponse) {
  const origin = getCanonicalSiteOrigin(req.headers);
  const todayIso = new Date().toISOString().split('T')[0];

  const urlNodes: string[] = STATIC_PUBLIC_PATHS.map(
    (entry) => `  <url>
    <loc>${escapeHtml(`${origin}${entry.path}`)}</loc>
    <lastmod>${todayIso}</lastmod>
    <changefreq>${entry.changefreq}</changefreq>
    <priority>${entry.priority}</priority>
  </url>`
  );

  const { client: supabaseAdmin } = getSupabaseAdminClient();
  if (supabaseAdmin) {
    const { data: products } = await supabaseAdmin
      .from('products')
      .select('id, name, image, updated_at')
      .eq('is_active', true)
      .order('sort_order', { ascending: true });

    if (Array.isArray(products)) {
      for (const p of products) {
        const prod = p as { id: string; name?: string; image?: string; updated_at?: string };
        const loc = `${origin}/product/${encodeURIComponent(prod.id)}`;
        const lastmod = prod.updated_at ? String(prod.updated_at).split('T')[0] : todayIso;
        const imgUrl = prod.image
          ? /^https?:\/\//i.test(prod.image)
            ? prod.image
            : `${origin}${prod.image.startsWith('/') ? prod.image : `/${prod.image}`}`
          : '';
        const imageBlock = imgUrl
          ? `\n    <image:image>\n      <image:loc>${escapeHtml(imgUrl)}</image:loc>${
              prod.name ? `\n      <image:title>${escapeHtml(prod.name)}</image:title>` : ''
            }\n    </image:image>`
          : '';

        urlNodes.push(`  <url>
    <loc>${escapeHtml(loc)}</loc>
    <lastmod>${escapeHtml(lastmod)}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.8</priority>${imageBlock}
  </url>`);
      }
    }
  }

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${urlNodes.join('\n')}
</urlset>`;

  res.statusCode = 200;
  res.setHeader('Content-Type', 'application/xml; charset=utf-8');
  res.setHeader('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=86400');
  res.end(xml);
}
