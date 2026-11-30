import React from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ProductDetailView } from '../../components/ProductDetailView';
import { ActivePage, activePageToPath } from '../../components/Header';
import { useStore } from '../../context/StoreContext';
import { Product } from '../../data/products';
import { SITE_CONFIG, getSiteOrigin, toAbsoluteUrl, usePageSeo } from '../../utils/seo';

export const ProductDetailPage: React.FC = () => {
  const { productId } = useParams<{ productId: string }>();
  const navigate = useNavigate();
  const { products, catalogLoaded, addToBag, toggleWishlist, wishlistIds, setSizeGuideOpen } = useStore();

  const product = products.find((p) => p.id === productId);
  const origin = getSiteOrigin();
  const pagePath = `/product/${encodeURIComponent(productId || '')}`;

  const rawProductDesc = product
    ? `${product.subtitle} · ${product.fabricType}. ${product.description}`.trim()
    : 'Detail produk kurasi UrbanStore Indonesia.';
  const clippedDesc =
    rawProductDesc.length > 158 ? `${rawProductDesc.slice(0, 155)}...` : rawProductDesc;

  usePageSeo(
    product
      ? {
          title: `${product.name} (${product.priceFormatted}) — UrbanStore`,
          description: clippedDesc,
          path: pagePath,
          image: product.image,
          imageAlt: product.alt || `${product.name} — ${SITE_CONFIG.siteName}`,
          type: 'product',
          productMeta: {
            priceAmount: product.price,
            currency: 'IDR',
            availability: product.inStock ? 'in stock' : 'out of stock',
            brand: SITE_CONFIG.siteName,
            sku: product.sku,
          },
          jsonLd: [
            {
              '@context': 'https://schema.org',
              '@type': 'Product',
              name: product.name,
              sku: product.sku,
              image: (product.gallery.length > 0 ? product.gallery : [product.image]).map((img) =>
                toAbsoluteUrl(img, origin)
              ),
              description: product.description || product.subtitle,
              material: product.fabricType,
              category: product.subcategory,
              brand: { '@type': 'Brand', name: SITE_CONFIG.siteName },
              offers: {
                '@type': 'Offer',
                url: `${origin}${pagePath}`,
                priceCurrency: 'IDR',
                price: product.price,
                availability: product.inStock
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
                { '@type': 'ListItem', position: 3, name: product.name, item: `${origin}${pagePath}` },
              ],
            },
          ],
        }
      : {
          title: catalogLoaded
            ? 'Produk Tidak Ditemukan — UrbanStore Indonesia'
            : 'Memuat Produk — UrbanStore Indonesia',
          description: SITE_CONFIG.defaultDescription,
          path: pagePath,
          noindex: catalogLoaded,
        }
  );

  if (!catalogLoaded) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center px-4">
        <div className="text-center space-y-2">
          <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="font-label-uppercase text-[11px] uppercase tracking-widest text-secondary">
            Memuat detail outfit...
          </p>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center px-4">
        <div className="text-center max-w-md">
          <p className="font-label-uppercase text-[11px] uppercase tracking-widest text-text-muted mb-2">
            Produk Tidak Ditemukan
          </p>
          <h1 className="font-headline-sm text-headline-sm text-primary mb-3">Outfit Tidak Tersedia</h1>
          <p className="font-body-sm text-text-muted mb-6">
            Outfit yang kamu cari mungkin sudah dihapus atau tautannya berubah.
          </p>
          <Link
            to="/curated-drops"
            className="inline-block px-6 py-3 rounded-xl bg-primary text-on-primary font-label-uppercase text-label-uppercase uppercase tracking-wider"
          >
            Lihat Semua Koleksi
          </Link>
        </div>
      </div>
    );
  }

  const handleNavigate = (page: ActivePage) => {
    navigate(activePageToPath(page));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectProduct = (selected: Product) => {
    navigate(`/product/${selected.id}`);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleBuyNow = (selected: Product, size: string, colorName?: string) => {
    if (addToBag(selected, size, colorName)) {
      navigate('/checkout');
    }
  };

  return (
    <ProductDetailView
      product={product}
      products={products}
      onNavigate={handleNavigate}
      onSelectProduct={handleSelectProduct}
      onAddToBag={addToBag}
      onBuyNow={handleBuyNow}
      onToggleWishlist={toggleWishlist}
      wishlistIds={wishlistIds}
      onOpenSizeGuide={() => setSizeGuideOpen(true)}
    />
  );
};
