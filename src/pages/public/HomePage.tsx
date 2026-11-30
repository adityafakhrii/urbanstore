import React from 'react';
import { useNavigate } from 'react-router-dom';
import { HomeView } from '../../components/HomeView';
import { ActivePage, activePageToPath } from '../../components/Header';
import { useStore } from '../../context/StoreContext';
import { Product } from '../../data/products';
import { SITE_CONFIG, getSiteOrigin, usePageSeo } from '../../utils/seo';

export const HomePage: React.FC = () => {
  const navigate = useNavigate();
  const { products, addToBag, toggleWishlist, wishlistIds, setSizeGuideOpen } = useStore();
  const origin = getSiteOrigin();

  usePageSeo({
    title: SITE_CONFIG.defaultTitle,
    description: SITE_CONFIG.defaultDescription,
    path: '/',
    jsonLd: [
      {
        '@context': 'https://schema.org',
        '@type': 'OnlineStore',
        name: SITE_CONFIG.siteName,
        url: origin,
        logo: `${origin}/images/urbanstore-logo.jpg`,
        image: `${origin}${SITE_CONFIG.defaultOgImage}`,
        description: SITE_CONFIG.defaultDescription,
      },
      {
        '@context': 'https://schema.org',
        '@type': 'WebSite',
        name: SITE_CONFIG.siteName,
        url: origin,
        potentialAction: {
          '@type': 'SearchAction',
          target: `${origin}/curated-drops?q={search_term_string}`,
          'query-input': 'required name=search_term_string',
        },
      },
    ],
  });

  const handleNavigate = (page: ActivePage) => {
    navigate(activePageToPath(page));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectProduct = (product: Product) => {
    navigate(`/product/${product.id}`);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <HomeView
      products={products}
      onNavigate={handleNavigate}
      onSelectProduct={handleSelectProduct}
      onAddToBag={addToBag}
      onToggleWishlist={toggleWishlist}
      wishlistIds={wishlistIds}
      onOpenSizeGuide={() => setSizeGuideOpen(true)}
    />
  );
};
