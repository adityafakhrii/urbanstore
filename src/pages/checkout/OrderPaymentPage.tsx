import React, { useCallback, useEffect, useState } from 'react';
import { Link, useLocation, useParams, useSearchParams } from 'react-router-dom';
import { useStore } from '../../context/StoreContext';
import {
  OrderRecord,
  fetchOrderByNumberFromDb,
  formatRupiah,
} from '../../services/supabaseService';
import {
  checkMayarPaymentStatus,
  createMayarPaymentForOrder,
} from '../../services/mayarService';
import {
  formatCountdown,
  formatCourierLabel,
  formatPaymentMethodLabel,
  getOrderStatusBadge,
  getRemainingSeconds,
  isOrderPaymentExpired,
} from '../../utils/payment';
import { AlertBanner, Button, StatusBadge, getButtonClassName } from '../../components/ui';
import { exportOrderInvoicePdf } from '../../utils/invoicePdf';
import { usePageSeo } from '../../utils/seo';

function toSafeErrorString(val: unknown): string | null {
  if (!val) return null;
  if (typeof val === 'string') return val;
  if (typeof val === 'object') {
    const obj = val as Record<string, unknown>;
    if (typeof obj.message === 'string') return obj.message;
    if (typeof obj.error === 'string') return obj.error;
    try {
      return JSON.stringify(obj);
    } catch {
      return 'Terjadi kesalahan pada gateway pembayaran.';
    }
  }
  return String(val);
}

export const OrderPaymentPage: React.FC = () => {
  const { orderNumber } = useParams<{ orderNumber: string }>();
  usePageSeo({
    title: orderNumber
      ? `Pesanan #${orderNumber} — UrbanStore Indonesia`
      : 'Detail Pesanan — UrbanStore Indonesia',
    description: 'Detail pesanan dan status pembayaran UrbanStore Indonesia.',
    path: `/orders/${encodeURIComponent(orderNumber || '')}/payment`,
    noindex: true,
  });
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const { orders, catalogLoaded, useSupabaseDb, updateOrder, loadCatalog, showToast } = useStore();

  const localMatch = orders.find((o) => o.id === orderNumber);
  const [fetchedOrder, setFetchedOrder] = useState<OrderRecord | null>(null);
  const [loadingOrder, setLoadingOrder] = useState<boolean>(!localMatch);
  const [nowTick, setNowTick] = useState<number>(() => Date.now());
  const [creatingLink, setCreatingLink] = useState<boolean>(false);
  const [checkingStatus, setCheckingStatus] = useState<boolean>(false);
  const [gatewayError, setGatewayError] = useState<string | null>(() => {
    const state = location.state as { mayarInitError?: unknown } | null;
    return toSafeErrorString(state?.mayarInitError);
  });

  const order = fetchedOrder || localMatch || null;

  const refreshOrderFromDb = useCallback(async () => {
    if (!orderNumber || !useSupabaseDb) return null;
    const fresh = await fetchOrderByNumberFromDb(orderNumber);
    if (fresh) {
      setFetchedOrder(fresh);
      updateOrder(fresh);
    }
    return fresh;
  }, [orderNumber, useSupabaseDb, updateOrder]);

  useEffect(() => {
    if (!orderNumber) {
      setLoadingOrder(false);
      return;
    }
    if (!catalogLoaded) {
      return;
    }
    if (!useSupabaseDb) {
      setLoadingOrder(false);
      return;
    }
    let mounted = true;
    if (!localMatch) setLoadingOrder(true);
    void fetchOrderByNumberFromDb(orderNumber).then((res) => {
      if (!mounted) return;
      if (res) {
        setFetchedOrder(res);
        updateOrder(res);
      }
      setLoadingOrder(false);
    });
    return () => {
      mounted = false;
    };
  }, [orderNumber, useSupabaseDb, localMatch, updateOrder]);

  useEffect(() => {
    const timer = window.setInterval(() => setNowTick(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const handleCheckPaymentStatus = useCallback(
    async (silent = false) => {
      if (!orderNumber || !useSupabaseDb || checkingStatus) return;
      setCheckingStatus(true);
      if (!silent) setGatewayError(null);

      const res = await checkMayarPaymentStatus({
        orderId: order?.dbId,
        orderNumber,
      });
      setCheckingStatus(false);

      if (!res.ok) {
        if (!silent) {
          setGatewayError(toSafeErrorString(res.error) || 'Gagal mengecek status pembayaran dari Mayar.id.');
        }
        return;
      }

      if (res.status && order) {
        const merged: OrderRecord = {
          ...order,
          status: res.status,
          mayarPaymentStatus: res.mayarPaymentStatus || order.mayarPaymentStatus,
          mayarPaymentMethod: res.mayarPaymentMethod || order.mayarPaymentMethod,
          mayarTransactionId: res.mayarTransactionId || order.mayarTransactionId,
          mayarInvoiceId: res.mayarInvoiceId || order.mayarInvoiceId,
          mayarVerifiedAt: res.mayarVerifiedAt || order.mayarVerifiedAt,
          paidAt: res.paidAt || order.paidAt,
        };
        setFetchedOrder(merged);
        updateOrder(merged);
      } else {
        await refreshOrderFromDb();
      }

      if (res.updated && res.status === 'paid') {
        void loadCatalog();
        showToast('Pembayaran berhasil dikonfirmasi!');
      } else if (res.updated && res.status === 'expired') {
        void loadCatalog();
        showToast('Batas waktu pembayaran berakhir. Stok produk telah dikembalikan.');
      } else if (!silent) {
        if (res.status === 'paid') {
          showToast('Pembayaran pesanan ini sudah lunas.');
        } else {
          showToast('Menunggu pembayaran diselesaikan di Mayar.id.');
        }
      }
    },
    [orderNumber, useSupabaseDb, checkingStatus, order, updateOrder, refreshOrderFromDb, loadCatalog, showToast]
  );

  // Immediately verify with Mayar API when customer returns from Mayar checkout (?mayar_return=1)
  useEffect(() => {
    const isMayarReturn = searchParams.get('mayar_return') === '1';
    if (!isMayarReturn || !orderNumber || !useSupabaseDb || loadingOrder) return;

    void handleCheckPaymentStatus(false).finally(() => {
      const nextParams = new URLSearchParams(searchParams);
      nextParams.delete('mayar_return');
      setSearchParams(nextParams, { replace: true });
    });
  }, [searchParams, setSearchParams, orderNumber, useSupabaseDb, loadingOrder, handleCheckPaymentStatus]);

  // Lightweight background polling while waiting for Mayar webhook / payment completion
  useEffect(() => {
    if (!order || !useSupabaseDb) return;
    if (order.status !== 'pending') return;
    if (isOrderPaymentExpired(order)) return;

    const interval = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        void handleCheckPaymentStatus(true);
      }
    }, 8000);

    return () => window.clearInterval(interval);
  }, [order, useSupabaseDb, handleCheckPaymentStatus]);

  const handleGenerateMayarLink = async (forceRecreate = false) => {
    if (!order || creatingLink) return;
    setGatewayError(null);
    setCreatingLink(true);

    const res = await createMayarPaymentForOrder({
      orderId: order.dbId,
      orderNumber: order.id,
      forceRecreate,
    });
    setCreatingLink(false);

    if (!res.ok) {
      setGatewayError(toSafeErrorString(res.error) || 'Gagal membuat link pembayaran Mayar.id.');
      if (res.expired) {
        await refreshOrderFromDb();
        void loadCatalog();
      }
      return;
    }

    const updated: OrderRecord = {
      ...order,
      status: res.status || order.status,
      paymentGateway: 'mayar',
      mayarInvoiceId: res.invoiceId || order.mayarInvoiceId,
      mayarTransactionId: res.transactionId || order.mayarTransactionId,
      mayarPaymentLink: res.paymentLink || order.mayarPaymentLink,
      paymentExpiresAt: res.expiredAt || order.paymentExpiresAt,
      paidAt: res.paidAt || order.paidAt,
      mayarVerifiedAt: res.mayarVerifiedAt || order.mayarVerifiedAt,
    };
    setFetchedOrder(updated);
    updateOrder(updated);

    if (res.alreadyPaid) {
      showToast('Pesanan ini sudah dibayar dan dikonfirmasi lunas!');
      return;
    }

    if (res.paymentLink) {
      window.location.assign(res.paymentLink);
      return;
    }

    showToast('Halaman pembayaran Mayar.id siap dibuka!');
  };

  if (!catalogLoaded || loadingOrder) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="text-center space-y-2">
          <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="font-label-uppercase text-[11px] uppercase tracking-widest text-secondary">
            Memuat detail pesanan...
          </p>
        </div>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="max-w-xl mx-auto px-5 py-14 text-center">
        <div className="border border-border-ecru rounded-2xl bg-surface-card p-10 space-y-4">
          <h1 className="font-headline-sm text-2xl text-primary">Pesanan Tidak Ditemukan</h1>
          <p className="font-body-sm text-text-muted">
            Nomor order <span className="font-mono">{orderNumber}</span> tidak ditemukan atau tidak
            berada pada sesi akun ini.
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <Link
              to="/account/orders"
              className={getButtonClassName({ variant: 'primary', size: 'sm' })}
            >
              Riwayat Pesanan
            </Link>
            <Link to="/" className={getButtonClassName({ variant: 'outline', size: 'sm' })}>
              Ke Beranda
            </Link>
          </div>
        </div>
      </div>
    );
  }

  void nowTick;
  const expired = isOrderPaymentExpired(order);
  const remainingSec = order.status === 'pending' ? getRemainingSeconds(order.paymentExpiresAt) : 0;
  const badge = getOrderStatusBadge(order.status, expired);
  const isPaid = ['paid', 'packed', 'shipped', 'delivered'].includes(order.status || '');
  const isClosed = expired || order.status === 'cancelled';

  return (
    <div className="max-w-4xl mx-auto px-5 sm:px-8 py-8 sm:py-12 space-y-6">
      {/* Header Status */}
      <div className="bg-surface-card border border-border-ecru rounded-2xl p-5 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="font-label-uppercase text-[10px] uppercase tracking-widest text-secondary block mb-1">
            DETAIL PESANAN · URBANSTORE
          </span>
          <h1 className="font-headline-sm text-2xl text-primary">Pesanan #{order.id}</h1>
          <p className="text-xs text-text-muted mt-1">
            Dibuat pada {order.createdAt} · Penerima: {order.fullName}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <StatusBadge label={badge.label} className={badge.cls} />
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              exportOrderInvoicePdf(order);
              showToast(`PDF pesanan #${order.id} berhasil diunduh.`);
            }}
          >
            <span className="material-symbols-outlined text-[15px]">picture_as_pdf</span>
            Download PDF
          </Button>
        </div>
      </div>

      {/* Confirming payment right after return from Mayar */}
      {order.status === 'pending' && checkingStatus && (
        <AlertBanner variant="info" title="Memeriksa Status Pembayaran...">
          Mohon tunggu sebentar, kami sedang mengonfirmasi pembayaranmu.
        </AlertBanner>
      )}

      {/* 1-Hour Countdown while pending */}
      {order.status === 'pending' && !checkingStatus && (
        <AlertBanner
          variant={expired ? 'error' : 'warning'}
          title={
            expired
              ? 'Batas Waktu Pembayaran Berakhir'
              : 'Menunggu Pembayaran'
          }
          action={
            <span className="font-mono text-2xl font-bold tracking-wider">
              {expired ? '00:00' : formatCountdown(remainingSec)}
            </span>
          }
        >
          {expired
            ? 'Pesanan ini telah melewati batas waktu pembayaran.'
            : 'Selesaikan pembayaran melalui Mayar.id sebelum waktu habis.'}
        </AlertBanner>
      )}

      {gatewayError && <AlertBanner variant="error">{gatewayError}</AlertBanner>}

      {/* Order Payment & Items Panel */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
        <section className="md:col-span-6 bg-surface-card border border-border-ecru rounded-2xl p-5 sm:p-6 space-y-5">
          <div className="flex items-center justify-between gap-3 border-b border-border-ecru pb-3">
            <h2 className="font-label-uppercase text-[11px] uppercase tracking-widest text-secondary">
              Status Pembayaran
            </h2>
          </div>

          <div className="bg-surface border border-border-ecru rounded-xl p-4 flex items-center justify-between gap-3">
            <div>
              <p className="text-[11px] text-text-muted">Total Pembayaran</p>
              <p className="font-mono text-xl sm:text-2xl font-bold text-primary">
                {formatRupiah(order.total)}
              </p>
            </div>
            <div className="text-right text-xs">
              <p className="text-text-muted">Metode Bayar</p>
              <p className="font-medium text-primary">
                {formatPaymentMethodLabel(order.paymentMethod, order.mayarPaymentMethod)}
              </p>
            </div>
          </div>

          {isPaid ? (
            <AlertBanner variant="success" title="Terima Kasih! Pembayaran Berhasil">
              Pembayaran untuk pesananmu sudah kami terima dan pesananmu segera diproses.
              {(order.mayarVerifiedAt || order.paidAt) && (
                <p className="mt-1 text-[11px]">
                  Dibayar pada:{' '}
                  {new Date(order.mayarVerifiedAt || order.paidAt!).toLocaleString('id-ID')}
                </p>
              )}
            </AlertBanner>
          ) : isClosed ? (
            <AlertBanner variant="error" title="Pesanan Tidak Aktif">
              Pesanan ini berstatus <strong>{badge.label}</strong>. Silakan buat pesanan baru jika
              masih ingin berbelanja.
            </AlertBanner>
          ) : (
            <div className="space-y-4">
              {order.mayarPaymentLink ? (
                <div className="space-y-3">
                  <a
                    href={order.mayarPaymentLink}
                    className={getButtonClassName({
                      variant: 'primary',
                      size: 'lg',
                      fullWidth: true,
                    })}
                  >
                    <span className="material-symbols-outlined text-[18px]">payments</span>
                    Bayar Sekarang di Mayar.id →
                  </a>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    fullWidth
                    disabled={checkingStatus}
                    onClick={() => void handleCheckPaymentStatus(false)}
                  >
                    <span className="material-symbols-outlined text-[16px]">sync</span>
                    {checkingStatus ? 'Memeriksa Status...' : 'Perbarui Status Pembayaran'}
                  </Button>
                </div>
              ) : (
                <div className="space-y-3">
                  <AlertBanner variant="warning">
                    Halaman pembayaran Mayar.id belum terbuka. Klik tombol di bawah untuk melanjutkan pembayaran.
                  </AlertBanner>
                  <Button
                    type="button"
                    variant="primary"
                    size="lg"
                    fullWidth
                    disabled={creatingLink || !useSupabaseDb}
                    onClick={() => void handleGenerateMayarLink(true)}
                  >
                    <span className="material-symbols-outlined text-[18px]">payments</span>
                    {creatingLink ? 'Mengarahkan ke Mayar.id...' : 'Bayar via Mayar.id'}
                  </Button>
                </div>
              )}
            </div>
          )}

          <div className="pt-2 border-t border-border-ecru flex flex-wrap gap-3">
            <Link
              to="/account/orders"
              className={getButtonClassName({ variant: 'outline', size: 'sm', className: 'flex-1' })}
            >
              Semua Pesanan Saya
            </Link>
            <Link
              to="/curated-drops"
              className={getButtonClassName({ variant: 'outline', size: 'sm', className: 'flex-1' })}
            >
              Belanja Lagi
            </Link>
          </div>
        </section>

        {/* Order Items & Cost Summary */}
        <section className="md:col-span-6 bg-surface-card border border-border-ecru rounded-2xl p-5 sm:p-6 space-y-4">
          <h2 className="font-label-uppercase text-[11px] uppercase tracking-widest text-secondary border-b border-border-ecru pb-3">
            Ringkasan Produk ({order.itemsCount} Item)
          </h2>

          {order.items && order.items.length > 0 ? (
            <div className="space-y-3 max-h-64 overflow-y-auto pr-1">
              {order.items.map((item, idx) => (
                <div
                  key={`${item.productSku}-${idx}`}
                  className="flex items-start justify-between gap-3 pb-3 border-b border-border-ecru/60 last:border-b-0 last:pb-0 text-xs"
                >
                  <div className="min-w-0">
                    <p className="font-medium text-primary">{item.productName}</p>
                    <p className="text-[11px] text-text-muted mt-0.5">
                      {item.color} · Size {item.size} · {item.quantity}x
                    </p>
                  </div>
                  <span className="font-medium text-primary shrink-0">
                    {formatRupiah(item.lineTotal)}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-text-muted">Pesanan {order.itemsCount} item produk kurasi UrbanStore.</p>
          )}

          <div className="pt-3 border-t border-border-ecru space-y-1.5 text-xs">
            {typeof order.subtotal === 'number' && (
              <div className="flex justify-between text-text-muted">
                <span>Subtotal</span>
                <span>{formatRupiah(order.subtotal)}</span>
              </div>
            )}
            {typeof order.discount === 'number' && order.discount > 0 && (
              <div className="flex justify-between text-status-stock">
                <span>Diskon Promo</span>
                <span>-{formatRupiah(order.discount)}</span>
              </div>
            )}
            <div className="flex justify-between text-text-muted">
              <span>Pengiriman ({formatCourierLabel(order.courier)})</span>
              <span>
                {!order.shippingCost || order.shippingCost === 0
                  ? 'Gratis'
                  : formatRupiah(order.shippingCost)}
              </span>
            </div>
            <div className="flex justify-between text-sm font-semibold text-primary pt-2 border-t border-border-ecru">
              <span>Total</span>
              <span>{formatRupiah(order.total)}</span>
            </div>
          </div>
        </section>
      </div>

      {/* Shipping Summary */}
      <section className="bg-surface-card border border-border-ecru rounded-2xl p-5 sm:p-6 space-y-4">
        <h2 className="font-label-uppercase text-[11px] uppercase tracking-widest text-secondary border-b border-border-ecru pb-3">
          Informasi Pengiriman
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div>
            <p className="text-text-muted mb-1">Penerima &amp; Alamat</p>
            <p className="text-primary font-medium">
              {order.fullName} ({order.whatsapp})
            </p>
            <p className="text-text-muted mt-0.5">
              {[
                order.address,
                order.district ? `Kec. ${order.district}` : '',
                order.city,
                order.province,
                order.postalCode,
              ]
                .filter(Boolean)
                .join(', ')}
            </p>
            {order.deliveryNotes && (
              <p className="text-secondary mt-1">Catatan: {order.deliveryNotes}</p>
            )}
          </div>
          <div>
            <p className="text-text-muted mb-1">Layanan &amp; Status Kirim</p>
            <p className="text-primary font-medium">
              {order.shippingExpedition
                ? `${order.shippingExpedition} (${formatCourierLabel(order.courier)})`
                : formatCourierLabel(order.courier)}
            </p>
            <p className="text-text-muted mt-0.5">
              {order.courier === 'free'
                ? 'Ambil langsung di toko UrbanStore.'
                : order.trackingNumber ? (
                    <>
                      No. Resi:{' '}
                      <span className="font-mono text-primary font-medium">{order.trackingNumber}</span>
                    </>
                  ) : (
                    'No. Resi akan muncul setelah paket dikirim.'
                  )}
            </p>
          </div>
        </div>
      </section>
    </div>
  );
};
