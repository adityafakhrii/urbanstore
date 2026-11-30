import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { BRAND_ASSETS, PRODUCT_CATEGORIES } from '../data/products';
import { handleImageError } from '../utils/storage';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';

export type ActivePage = string;

export function activePageToPath(page: ActivePage): string {
  switch (page) {
    case 'home':
      return '/';
    case 'admin':
      return '/admin/dashboard';
    case 'checkout':
      return '/checkout';
    case 'pdp':
    case 'all':
    case 'curated-drops':
      return '/koleksi';
    case 'women':
    case 'men':
    case 'bags':
    case 'shoes':
      return `/koleksi/${page}`;
    default:
      return `/koleksi/${encodeURIComponent(page)}`;
  }
}

const CATALOG_PATHS = ['/koleksi', '/women', '/men', '/bags', '/shoes', '/curated-drops'];

export const Header: React.FC = () => {
  const { user, profile, isAdmin, openLoginModal } = useAuth();
  const { products, totalCartCount, wishlistIds, setSizeGuideOpen } = useStore();
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [collectionMenuOpen, setCollectionMenuOpen] = useState(false);
  const [currencyNotice, setCurrencyNotice] = useState(false);
  const [searchInput, setSearchInput] = useState(() => searchParams.get('q') || '');
  const currencyRef = useRef<HTMLDivElement>(null);
  const collectionRef = useRef<HTMLDivElement>(null);

  const dynamicCategories = useMemo(() => {
    const counts = new Map<string, number>();
    products.forEach((p) => {
      const cat = (p.category || '').trim();
      if (cat) counts.set(cat, (counts.get(cat) || 0) + 1);
    });
    const labelMap = new Map(PRODUCT_CATEGORIES.map((c) => [c.value.toLowerCase(), c.label]));
    return Array.from(counts.entries()).map(([value, count]) => ({
      value,
      label: labelMap.get(value.toLowerCase()) || value,
      count,
      path: `/koleksi/${encodeURIComponent(value)}`,
    }));
  }, [products]);

  const isCollectionActive =
    location.pathname.startsWith('/koleksi') ||
    ['/women', '/men', '/bags', '/shoes', '/curated-drops'].includes(location.pathname);

  useEffect(() => {
    setSearchInput(searchParams.get('q') || '');
  }, [searchParams]);

  useEffect(() => {
    setCollectionMenuOpen(false);
    setMobileMenuOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    if (!currencyNotice && !collectionMenuOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (currencyRef.current && !currencyRef.current.contains(e.target as Node)) {
        setCurrencyNotice(false);
      }
      if (collectionRef.current && !collectionRef.current.contains(e.target as Node)) {
        setCollectionMenuOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setCurrencyNotice(false);
        setCollectionMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [currencyNotice, collectionMenuOpen]);

  const applySearch = (rawQuery: string) => {
    setSearchInput(rawQuery);
    const trimmed = rawQuery.trim();
    const isOnCatalog =
      location.pathname.startsWith('/koleksi') || CATALOG_PATHS.includes(location.pathname);
    const targetBase = isOnCatalog ? location.pathname : '/koleksi';
    if (trimmed) {
      navigate(`${targetBase}?q=${encodeURIComponent(trimmed)}`);
    } else if (isOnCatalog) {
      navigate(location.pathname);
    }
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    applySearch(searchInput);
    setMobileMenuOpen(false);
  };

  const formattedCartCount = totalCartCount < 10 ? `0${totalCartCount}` : `${totalCartCount}`;
  const userAvatarSrc =
    (user?.user_metadata?.avatar_url as string) ||
    (user?.user_metadata?.picture as string) ||
    BRAND_ASSETS.avatar;
  const userDisplayName =
    profile?.full_name ||
    (user?.user_metadata?.full_name as string) ||
    (user?.user_metadata?.name as string) ||
    user?.email?.split('@')[0] ||
    'Akun';

  return (
    <header className="sticky top-0 w-full z-50">
      {/* Top Announcement Bar */}
      <div className="w-full bg-[#FCEAE6] border-b border-border-ecru py-1.5 px-margin-mobile lg:px-margin">
        <div className="max-w-[1440px] mx-auto flex items-center justify-between text-on-surface">
          <div className="hidden md:block w-28"></div>
          <button
            type="button"
            onClick={() => setSizeGuideOpen(true)}
            className="flex-1 text-center font-label-uppercase text-[11px] tracking-widest text-on-surface cursor-pointer hover:text-secondary transition-colors"
          >
            GRATIS ONGKIR MIN. 500RB — SALAH SIZE? TUKER AJA DALEM 30 HARI
          </button>
          <div className="relative" ref={currencyRef}>
            <button
              type="button"
              onClick={() => setCurrencyNotice((prev) => !prev)}
              className="flex items-center justify-end space-x-1 font-label-uppercase text-[11px] cursor-pointer hover:text-secondary transition-colors"
            >
              <span className="tracking-wider">ID · IDR</span>
              <span className="material-symbols-outlined text-[14px]">expand_more</span>
            </button>
            {currencyNotice && (
              <div className="absolute right-0 mt-2 w-56 bg-surface-card border border-border-ecru rounded-2xl p-3.5 shadow-md z-50 text-left">
                <span className="font-label-uppercase text-[10px] uppercase tracking-wider text-secondary block mb-1">
                  LOKASI &amp; MATA UANG
                </span>
                <p className="font-body-sm text-[12px] text-text-muted">
                  Harga sudah termasuk pajak dalam Rupiah (IDR). Pengiriman instan tersedia untuk area Jabodetabek &amp; seluruh Indonesia.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Main Navigation Bar */}
      <div className="h-16 sm:h-[72px] bg-background/95 backdrop-blur-md border-b border-border-ecru shadow-[0_1px_8px_rgba(0,0,0,0.02)]">
        <div className="max-w-[1440px] h-full mx-auto px-margin-mobile lg:px-margin flex items-center justify-between gap-gutter">
          {/* Mobile Hamburger + Desktop Nav */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label="Toggle Menu"
              className="xl:hidden p-1.5 rounded-xl text-on-surface hover:text-secondary transition-colors"
            >
              <span className="material-symbols-outlined text-[22px]">
                {mobileMenuOpen ? 'close' : 'menu'}
              </span>
            </button>

            <nav className="hidden xl:flex items-center space-x-6 shrink-0">
              <Link
                to="/"
                className={`font-label-uppercase text-label-uppercase uppercase transition-all pb-1 whitespace-nowrap shrink-0 ${
                  location.pathname === '/'
                    ? 'text-primary font-semibold border-b border-primary'
                    : 'text-on-surface-variant hover:text-primary'
                }`}
              >
                Home
              </Link>

              <div className="relative" ref={collectionRef}>
                <button
                  type="button"
                  aria-haspopup="menu"
                  aria-expanded={collectionMenuOpen}
                  onClick={() => setCollectionMenuOpen((prev) => !prev)}
                  className={`inline-flex items-center gap-1 font-label-uppercase text-label-uppercase uppercase transition-all pb-1 whitespace-nowrap shrink-0 cursor-pointer ${
                    isCollectionActive
                      ? 'text-primary font-semibold border-b border-primary'
                      : 'text-on-surface-variant hover:text-primary'
                  }`}
                >
                  <span>Koleksi</span>
                  <span
                    className={`material-symbols-outlined text-[15px] transition-transform duration-200 ${
                      collectionMenuOpen ? 'rotate-180' : ''
                    }`}
                  >
                    expand_more
                  </span>
                </button>

                {collectionMenuOpen && (
                  <div
                    role="menu"
                    className="absolute left-0 mt-2.5 w-60 bg-surface-card border border-border-ecru rounded-2xl shadow-xl py-2 z-50 animate-fade-in"
                  >
                    <Link
                      to="/koleksi"
                      role="menuitem"
                      onClick={() => setCollectionMenuOpen(false)}
                      className={`flex items-center justify-between px-4 py-2.5 text-xs transition-colors ${
                        location.pathname === '/koleksi' || location.pathname === '/curated-drops'
                          ? 'bg-surface-sand font-semibold text-primary'
                          : 'text-primary hover:bg-surface-container-low'
                      }`}
                    >
                      <span>Semua Koleksi</span>
                      <span className="text-[11px] text-text-muted">{products.length}</span>
                    </Link>

                    {dynamicCategories.length > 0 && (
                      <div className="my-1.5 border-t border-border-ecru" />
                    )}

                    {dynamicCategories.map((cat) => {
                      const activeCat =
                        location.pathname === cat.path || location.pathname === `/${cat.value}`;
                      return (
                        <Link
                          key={cat.value}
                          to={cat.path}
                          role="menuitem"
                          onClick={() => setCollectionMenuOpen(false)}
                          className={`flex items-center justify-between px-4 py-2 text-xs transition-colors ${
                            activeCat
                              ? 'bg-surface-sand font-semibold text-primary'
                              : 'text-on-surface-variant hover:text-primary hover:bg-surface-container-low'
                          }`}
                        >
                          <span>{cat.label}</span>
                          <span className="text-[11px] text-text-muted">{cat.count}</span>
                        </Link>
                      );
                    })}
                  </div>
                )}
              </div>

              <Link
                to="/about"
                className={`font-label-uppercase text-label-uppercase uppercase transition-all pb-1 whitespace-nowrap shrink-0 ${
                  location.pathname === '/about'
                    ? 'text-primary font-semibold border-b border-primary'
                    : 'text-on-surface-variant hover:text-primary'
                }`}
              >
                Tentang
              </Link>

              {isAdmin && (
                <Link
                  to="/admin/dashboard"
                  className={`font-label-uppercase text-label-uppercase uppercase transition-all pb-1 whitespace-nowrap shrink-0 ${
                    location.pathname.startsWith('/admin')
                      ? 'text-secondary font-semibold border-b border-secondary'
                      : 'text-secondary hover:text-primary'
                  }`}
                >
                  Admin
                </Link>
              )}
            </nav>
          </div>

          {/* Center Brand Logo */}
          <div className="flex items-center justify-center shrink-0">
            <Link to="/" className="flex items-center gap-2.5 group">
              <img
                alt="UrbanStore US Lettermark Logo"
                className="h-9 w-9 rounded-xl object-cover border border-border-ecru shadow-xs group-hover:scale-105 transition-transform"
                onError={handleImageError}
                src={BRAND_ASSETS.logo}
              />
              <span className="font-headline-sm text-headline-sm tracking-tight text-primary hidden sm:inline-block whitespace-nowrap">
                UrbanStore
              </span>
            </Link>
          </div>

          {/* Right Controls: Search, Wishlist, Cart, Orders, Account */}
          <div className="flex items-center justify-end gap-space-md shrink-0">
            <form
              onSubmit={handleSearchSubmit}
              className="hidden md:flex items-center bg-surface-card border border-border-ecru rounded-full px-3 py-1.5 w-44 lg:w-56 focus-within:border-primary transition-colors"
            >
              <span className="material-symbols-outlined text-[18px] text-text-muted mr-2">search</span>
              <input
                value={searchInput}
                onChange={(e) => applySearch(e.target.value)}
                className="bg-transparent w-full text-body-sm font-body-sm text-on-surface placeholder:text-text-muted focus:outline-none"
                placeholder="Cari racun outfit..."
                type="text"
              />
              {searchInput && (
                <button
                  type="button"
                  onClick={() => applySearch('')}
                  className="text-text-muted hover:text-primary ml-1 cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[14px]">close</span>
                </button>
              )}
            </form>

            <div className="flex items-center gap-space-sm">
              <Link
                to="/wishlist"
                aria-label="Wishlist"
                className="p-1.5 text-on-surface hover:text-secondary transition-colors relative"
              >
                <span className="material-symbols-outlined text-[22px]">favorite</span>
                {wishlistIds.length > 0 && (
                  <span className="absolute top-0.5 right-0 bg-secondary text-on-secondary font-label-uppercase text-[9px] w-4 h-4 rounded-full flex items-center justify-center font-bold">
                    {wishlistIds.length}
                  </span>
                )}
              </Link>

              <Link
                to="/cart"
                aria-label="Keranjang Belanja"
                className="p-1.5 text-on-surface hover:text-secondary transition-colors relative"
              >
                <span className="material-symbols-outlined text-[22px]">shopping_bag</span>
                <span className="absolute top-0.5 right-0 bg-primary text-on-primary font-label-uppercase text-[9px] w-4 h-4 rounded-full flex items-center justify-center font-bold">
                  {formattedCartCount}
                </span>
              </Link>

              <Link
                to="/account/orders"
                title="Riwayat Pesanan Kamu"
                aria-label="Riwayat Pesanan"
                className="p-1.5 text-on-surface hover:text-secondary transition-colors"
              >
                <span className="material-symbols-outlined text-[22px]">receipt_long</span>
              </Link>

              {user ? (
                <Link
                  to="/account"
                  title={`${userDisplayName} (${isAdmin ? 'Admin' : 'Member'})`}
                  aria-label="Akun Saya"
                  className="flex items-center gap-2 pl-1 pr-2 py-1 rounded-full border border-border-ecru bg-surface-card hover:border-primary transition-colors"
                >
                  <img
                    alt={userDisplayName}
                    className="w-7 h-7 rounded-full object-cover border border-border-ecru shrink-0"
                    referrerPolicy="no-referrer"
                    onError={handleImageError}
                    src={userAvatarSrc}
                  />
                  <span className="hidden sm:inline-block font-body-sm text-xs font-medium text-primary max-w-[120px] truncate">
                    {userDisplayName}
                  </span>
                </Link>
              ) : (
                <button
                  type="button"
                  onClick={() => openLoginModal()}
                  className="inline-flex items-center justify-center h-9 px-4 rounded-full border border-primary bg-primary text-on-primary hover:bg-neutral-800 font-label-uppercase text-[11px] uppercase tracking-wider transition-colors cursor-pointer whitespace-nowrap"
                >
                  Masuk
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Mobile Slide-down Menu */}
        {mobileMenuOpen && (
          <div className="xl:hidden bg-surface-card border-b border-border-ecru px-margin-mobile py-4 shadow-md">
            <form
              onSubmit={handleSearchSubmit}
              className="flex md:hidden items-center bg-surface-container-low border border-border-ecru rounded-full px-3 py-2 mb-4"
            >
              <span className="material-symbols-outlined text-[18px] text-text-muted mr-2">search</span>
              <input
                value={searchInput}
                onChange={(e) => applySearch(e.target.value)}
                className="bg-transparent w-full text-body-sm font-body-sm text-on-surface placeholder:text-text-muted focus:outline-none"
                placeholder="Cari racun outfit..."
                type="text"
              />
            </form>
            <div className="flex flex-col space-y-3">
              <Link
                to="/"
                onClick={() => setMobileMenuOpen(false)}
                className={`font-label-uppercase text-label-uppercase uppercase py-1.5 border-b border-border-ecru/50 ${
                  location.pathname === '/' ? 'text-primary font-semibold' : 'text-on-surface-variant'
                }`}
              >
                Home
              </Link>

              <div className="py-1.5 border-b border-border-ecru/50 space-y-2">
                <Link
                  to="/koleksi"
                  onClick={() => setMobileMenuOpen(false)}
                  className={`block font-label-uppercase text-label-uppercase uppercase ${
                    isCollectionActive ? 'text-primary font-semibold' : 'text-on-surface-variant'
                  }`}
                >
                  Semua Koleksi ({products.length})
                </Link>
                {dynamicCategories.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {dynamicCategories.map((cat) => (
                      <Link
                        key={cat.value}
                        to={cat.path}
                        onClick={() => setMobileMenuOpen(false)}
                        className="px-3 py-1 rounded-full bg-surface-container-low border border-border-ecru text-xs text-primary"
                      >
                        {cat.label} ({cat.count})
                      </Link>
                    ))}
                  </div>
                )}
              </div>

              <Link
                to="/about"
                onClick={() => setMobileMenuOpen(false)}
                className={`font-label-uppercase text-label-uppercase uppercase py-1.5 border-b border-border-ecru/50 ${
                  location.pathname === '/about' ? 'text-primary font-semibold' : 'text-on-surface-variant'
                }`}
              >
                Tentang
              </Link>
              {isAdmin && (
                <Link
                  to="/admin/dashboard"
                  onClick={() => setMobileMenuOpen(false)}
                  className="font-label-uppercase text-label-uppercase uppercase py-1.5 border-b border-border-ecru/50 text-secondary font-semibold"
                >
                  Admin Atelier Dashboard →
                </Link>
              )}
              {user ? (
                <Link
                  to="/account"
                  onClick={() => setMobileMenuOpen(false)}
                  className="font-label-uppercase text-label-uppercase uppercase py-1.5 border-b border-border-ecru/50 text-primary"
                >
                  Akun: {userDisplayName}
                </Link>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    openLoginModal();
                  }}
                  className="text-left font-label-uppercase text-label-uppercase uppercase py-1.5 border-b border-border-ecru/50 text-primary cursor-pointer"
                >
                  Masuk dengan Google →
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setSizeGuideOpen(true);
                  setMobileMenuOpen(false);
                }}
                className="text-left font-label-uppercase text-label-uppercase uppercase py-1.5 text-secondary cursor-pointer"
              >
                Panduan Size Anti-Zonk →
              </button>
            </div>
          </div>
        )}
      </div>
    </header>
  );
};
