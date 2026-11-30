import React from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { CatalogView } from '../../components/CatalogView';
import { ActivePage, activePageToPath } from '../../components/Header';
import { useStore } from '../../context/StoreContext';
import { Product } from '../../data/products';
import { getSiteOrigin, usePageSeo } from '../../utils/seo';

interface CatalogPageProps {
  categoryPage: 'women' | 'men' | 'bags' | 'shoes' | 'curated-drops';
}

const CATALOG_SEO: Record<
  CatalogPageProps['categoryPage'],
  { label: string; title: string; description: string; imageAlt: string }
> = {
  women: {
    label: 'Wanita',
    title: 'Koleksi Wanita Quiet Luxury — UrbanStore Indonesia',
    description:
      'Jelajahi dress, blazer linen Eropa, sutra Mulberry, dan kasmir wanita kurasi dengan Size Guide Anti-Zonk & garansi tukar size 30 hari.',
    imageAlt: 'Koleksi Fashion Wanita Quiet Luxury UrbanStore Indonesia',
  },
  men: {
    label: 'Pria',
    title: 'Koleksi Pria Minimalist Tailoring — UrbanStore Indonesia',
    description:
      'Koleksi kemeja linen, blazer santai, knitwear, dan celana tailored pria berestetika Quiet Luxury yang nyaman dipakai seharian.',
    imageAlt: 'Koleksi Fashion Pria Minimalist Tailoring UrbanStore Indonesia',
  },
  bags: {
    label: 'Tas',
    title: 'Tas Kulit Calfskin Kurasi — UrbanStore Indonesia',
    description:
      'Tas kulit calfskin struktural, tote bag, dan crossbody minimalis dengan hardware brass berkualitas dari UrbanStore Atelier.',
    imageAlt: 'Koleksi Tas Kulit Kurasi UrbanStore Indonesia',
  },
  shoes: {
    label: 'Sepatu',
    title: 'Sepatu & Loafers Blake-Stitched — UrbanStore Indonesia',
    description:
      'Sepatu kulit penny loafer, mule, dan court sneaker minimalis dengan konstruksi Blake-stitched yang ringan dan empuk seharian.',
    imageAlt: 'Koleksi Sepatu & Loafers Kurasi UrbanStore Indonesia',
  },
  'curated-drops': {
    label: 'Curated Drops',
    title: 'Curated Drops Vol. 01 · Katalog Lengkap — UrbanStore Indonesia',
    description:
      'Rilisan kapsul terbatas pria, wanita, tas kulit, dan sepatu pilihan UrbanStore Indonesia. Gratis ongkir min. Rp 500.000.',
    imageAlt: 'Curated Drops Vol. 01 UrbanStore Indonesia',
  },
};

export const CatalogPage: React.FC<CatalogPageProps> = ({ categoryPage }) => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const searchQuery = searchParams.get('q') || '';
  const seoMeta = CATALOG_SEO[categoryPage];
  const origin = getSiteOrigin();
  const path = `/${categoryPage}`;

  usePageSeo({
    title: searchQuery ? `Cari "${searchQuery}" · ${seoMeta.label} — UrbanStore` : seoMeta.title,
    description: seoMeta.description,
    path,
    imageAlt: seoMeta.imageAlt,
    noindex: Boolean(searchQuery.trim()),
    jsonLd: [
      {
        '@context': 'https://schema.org',
        '@type': 'CollectionPage',
        name: seoMeta.title,
        description: seoMeta.description,
        url: `${origin}${path}`,
      },
      {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: `${origin}/` },
          { '@type': 'ListItem', position: 2, name: seoMeta.label, item: `${origin}${path}` },
        ],
      },
    ],
  });

  const { products, addToBag, toggleWishlist, wishlistIds, setSizeGuideOpen, showToast } = useStore();

  const handleNavigate = (page: ActivePage) => {
    navigate(activePageToPath(page));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectProduct = (product: Product) => {
    navigate(`/product/${product.id}`);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleClearSearch = () => {
    const next = new URLSearchParams(searchParams);
    next.delete('q');
    setSearchParams(next, { replace: true });
  };

  return (
    <CatalogView
      products={products}
      activePage={categoryPage}
      onNavigate={handleNavigate}
      onSelectProduct={handleSelectProduct}
      onAddToBag={addToBag}
      onToggleWishlist={toggleWishlist}
      wishlistIds={wishlistIds}
      onOpenSizeGuide={() => setSizeGuideOpen(true)}
      searchQuery={searchQuery}
      onClearSearch={handleClearSearch}
      onShowToast={showToast}
    />
  );
};
