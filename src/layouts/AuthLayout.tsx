import React from 'react';
import { Link, Outlet } from 'react-router-dom';
import { ToastBanner } from '../components/ToastBanner';
import { BRAND_ASSETS } from '../data/products';
import { usePageSeo } from '../utils/seo';

export const AuthLayout: React.FC = () => {
  usePageSeo({
    title: 'Masuk Akun — UrbanStore Indonesia',
    description: 'Autentikasi member dan pengelola UrbanStore Indonesia via Google OAuth.',
    path: '/login',
    noindex: true,
  });
  return (
    <div className="min-h-screen flex flex-col bg-surface font-body-md text-on-surface antialiased">
      <header className="w-full border-b border-border-ecru bg-surface/95 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <Link
            to="/"
            className="flex items-center gap-2.5 hover:opacity-85 transition-opacity"
          >
            <img
              src={BRAND_ASSETS.logo}
              alt="UrbanStore Logo"
              className="h-8 w-8 rounded-xl object-cover border border-border-ecru"
            />
            <span className="font-headline-sm text-lg tracking-[0.22em] text-primary">
              URBANSTORE
            </span>
          </Link>
          <Link
            to="/"
            className="flex items-center gap-1.5 font-label-uppercase text-[11px] uppercase tracking-wider text-secondary hover:text-primary transition-colors"
          >
            <span className="material-symbols-outlined text-[15px]">arrow_back</span>
            Kembali ke Toko
          </Link>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 py-12 sm:py-16">
        <Outlet />
      </main>

      <footer className="py-6 border-t border-border-ecru text-center">
        <p className="font-label-uppercase text-[10px] uppercase tracking-[0.2em] text-text-muted">
          © 2026 UrbanStore Indonesia — Architectural Apparel
        </p>
      </footer>

      <ToastBanner />
    </div>
  );
};
