import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useModalEffects } from '../utils/storage';
import { AlertBanner, Button } from './ui';

const GoogleIcon: React.FC = () => (
  <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
    <path
      fill="#4285F4"
      d="M23.745 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-8.97z"
    />
    <path
      fill="#34A853"
      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"
    />
    <path
      fill="#FBBC05"
      d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"
    />
    <path
      fill="#EA4335"
      d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"
    />
  </svg>
);

export const LoginModal: React.FC = () => {
  const {
    loginModalOpen,
    loginModalRedirect,
    closeLoginModal,
    signInWithGoogle,
    isConfigured,
  } = useAuth();
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useModalEffects(loginModalOpen, () => {
    if (!submitting) {
      setErrorMsg(null);
      closeLoginModal();
    }
  });

  if (!loginModalOpen) return null;

  const handleGoogleContinue = async () => {
    if (submitting || !isConfigured) return;
    setErrorMsg(null);
    setSubmitting(true);
    const res = await signInWithGoogle(loginModalRedirect);
    if (res.error) {
      setErrorMsg(res.error);
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Masuk dengan Google"
      className="fixed inset-0 z-50 bg-black/45 backdrop-blur-[2px] flex items-center justify-center p-4"
      onClick={() => {
        if (!submitting) {
          setErrorMsg(null);
          closeLoginModal();
        }
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md bg-surface-card border border-border-ecru rounded-2xl p-6 sm:p-8 shadow-xl space-y-5 animate-fade-in"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            <span className="font-label-uppercase text-[10px] uppercase tracking-widest text-secondary block">
              URBANSTORE
            </span>
            <h2 className="font-headline-sm text-2xl text-primary">Masuk dengan Google</h2>
            <p className="font-body-sm text-xs text-text-muted leading-relaxed">
              Masuk atau daftar otomatis menggunakan akun Google kamu.
            </p>
          </div>
          <button
            type="button"
            disabled={submitting}
            onClick={() => {
              setErrorMsg(null);
              closeLoginModal();
            }}
            aria-label="Tutup popup login"
            className="p-1.5 rounded-full text-text-muted hover:text-primary hover:bg-surface-sand transition-colors cursor-pointer shrink-0"
          >
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>

        {!isConfigured && (
          <AlertBanner variant="warning">
            Koneksi Supabase belum terkonfigurasi.
          </AlertBanner>
        )}

        {errorMsg && <AlertBanner variant="error">{errorMsg}</AlertBanner>}

        <Button
          type="button"
          variant="outline"
          size="lg"
          fullWidth
          disabled={submitting || !isConfigured}
          onClick={() => void handleGoogleContinue()}
          className="bg-white border-border-ecru hover:border-primary hover:bg-surface-sand/40 text-primary shadow-xs h-12"
        >
          <GoogleIcon />
          <span className="font-medium tracking-normal normal-case text-sm">
            {submitting ? 'Menghubungkan ke Google...' : 'Lanjutkan dengan Google'}
          </span>
        </Button>
      </div>
    </div>
  );
};
