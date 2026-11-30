import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useStore } from '../../context/StoreContext';
import { supabase } from '../../lib/supabase';
import {
  AdminOrderRow,
  OrderRecord,
  fetchAllOrdersAdmin,
  formatRupiah,
  updateOrderAdmin,
} from '../../services/supabaseService';
import {
  checkMayarPaymentStatus,
  syncAllPendingMayarOrders,
} from '../../services/mayarService';
import {
  EXPEDITION_OPTIONS,
  ORDER_STATUS_OPTIONS_ID,
  formatCourierLabel,
  formatPaymentMethodLabel,
  getOrderStatusBadge,
} from '../../utils/payment';
import { exportOrderInvoicePdf } from '../../utils/invoicePdf';
import {
  AlertBanner,
  Button,
  CustomSelect,
  InputField,
  StatusBadge,
} from '../../components/ui';

type OrderFilterKey =
  | 'all'
  | 'pending'
  | 'needs_shipping'
  | 'completed'
  | 'waiting_verification'
  | 'closed';

const ORDER_FILTER_TABS: { key: OrderFilterKey; label: string }[] = [
  { key: 'all', label: 'Semua' },
  { key: 'pending', label: 'Belum Bayar' },
  { key: 'needs_shipping', label: 'Perlu Dikirim' },
  { key: 'completed', label: 'Selesai / Lunas' },
  { key: 'waiting_verification', label: 'Perlu Verifikasi' },
  { key: 'closed', label: 'Batal / Kedaluwarsa' },
];

interface OrderEditState {
  status: AdminOrderRow['status'];
  expeditionSelect: string;
  customExpedition: string;
  tracking: string;
}

function parseExpeditionState(raw?: string | null): {
  expeditionSelect: string;
  customExpedition: string;
} {
  const cleaned = (raw || '').trim();
  if (!cleaned) return { expeditionSelect: '', customExpedition: '' };
  if (EXPEDITION_OPTIONS.includes(cleaned)) {
    return { expeditionSelect: cleaned, customExpedition: '' };
  }
  return { expeditionSelect: 'Lainnya', customExpedition: cleaned };
}

function formatCompactAddress(ord: AdminOrderRow): string {
  if (ord.courier === 'free') return 'Ambil di Tempat';
  return [
    ord.address,
    ord.district ? `Kec. ${ord.district}` : '',
    ord.city,
    ord.province,
    ord.postal_code,
  ]
    .filter(Boolean)
    .join(', ');
}

function toOrderRecordForPdf(ord: AdminOrderRow): OrderRecord {
  const items = ord.order_items || [];
  return {
    dbId: ord.id,
    id: ord.order_number,
    createdAt: new Date(ord.created_at).toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    }),
    fullName: ord.full_name,
    email: ord.email,
    whatsapp: ord.whatsapp,
    province: ord.province,
    city: ord.city,
    district: ord.district,
    address: ord.address,
    postalCode: ord.postal_code,
    deliveryNotes: ord.delivery_notes,
    courier: ord.courier,
    paymentMethod: ord.payment_method,
    paymentGateway: ord.payment_gateway === 'mayar' ? 'mayar' : 'manual',
    subtotal: ord.subtotal,
    discount: ord.discount,
    shippingCost: ord.shipping_cost,
    total: ord.total,
    itemsCount: items.reduce((sum, i) => sum + i.quantity, 0),
    status: ord.status,
    trackingNumber: ord.tracking_number ?? undefined,
    shippingExpedition: ord.shipping_expedition ?? undefined,
    paymentExpiresAt: ord.payment_expires_at,
    paidAt: ord.paid_at ?? undefined,
    mayarPaymentMethod: ord.mayar_payment_method ?? undefined,
    mayarVerifiedAt: ord.mayar_verified_at ?? undefined,
    items: items.map((item) => ({
      productName: item.product_name,
      productSku: item.product_sku,
      size: item.size,
      color: item.color,
      quantity: item.quantity,
      unitPrice: item.unit_price,
      lineTotal: item.line_total,
    })),
  };
}

export const AdminOrdersPage: React.FC = () => {
  const { showToast, loadCatalog } = useStore();
  const [searchParams, setSearchParams] = useSearchParams();
  const rawFilter = (searchParams.get('status') || 'all') as OrderFilterKey;
  const activeFilter: OrderFilterKey = ORDER_FILTER_TABS.some((t) => t.key === rawFilter)
    ? rawFilter
    : 'all';

  const [orders, setOrders] = useState<AdminOrderRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [syncingAll, setSyncingAll] = useState(false);
  const [syncingOrderId, setSyncingOrderId] = useState<string | null>(null);
  const [orderEdits, setOrderEdits] = useState<Record<string, OrderEditState>>({});
  const [orderErrors, setOrderErrors] = useState<Record<string, string>>({});

  const loadOrders = useCallback(async () => {
    setLoading(true);
    const ordData = await fetchAllOrdersAdmin();
    setOrders(ordData);

    const edits: Record<string, OrderEditState> = {};
    ordData.forEach((o) => {
      const exp = parseExpeditionState(o.shipping_expedition);
      edits[o.id] = {
        status: o.status,
        expeditionSelect: exp.expeditionSelect,
        customExpedition: exp.customExpedition,
        tracking: o.tracking_number || '',
      };
    });
    setOrderEdits(edits);
    setOrderErrors({});
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadOrders();
  }, [loadOrders]);

  const totalRevenue = orders
    .filter((o) => ['paid', 'packed', 'shipped', 'delivered'].includes(o.status))
    .reduce((sum, o) => sum + o.total, 0);
  const pendingCount = orders.filter(
    (o) => o.status === 'pending' || o.status === 'waiting_verification'
  ).length;
  const paidCount = orders.filter((o) =>
    ['paid', 'packed', 'shipped', 'delivered'].includes(o.status)
  ).length;

  const filterCounts = useMemo(
    () => ({
      all: orders.length,
      waiting_verification: orders.filter((o) => o.status === 'waiting_verification').length,
      needs_shipping: orders.filter(
        (o) =>
          o.courier !== 'free' &&
          (o.status === 'paid' || o.status === 'packed') &&
          !o.tracking_number
      ).length,
      pending: orders.filter((o) => o.status === 'pending').length,
      completed: orders.filter((o) =>
        ['paid', 'packed', 'shipped', 'delivered'].includes(o.status)
      ).length,
      closed: orders.filter((o) => o.status === 'cancelled' || o.status === 'expired').length,
    }),
    [orders]
  );

  const filteredOrders = useMemo(() => {
    switch (activeFilter) {
      case 'waiting_verification':
        return orders.filter((o) => o.status === 'waiting_verification');
      case 'needs_shipping':
        return orders.filter(
          (o) =>
            o.courier !== 'free' &&
            (o.status === 'paid' || o.status === 'packed') &&
            !o.tracking_number
        );
      case 'pending':
        return orders.filter((o) => o.status === 'pending');
      case 'completed':
        return orders.filter((o) =>
          ['paid', 'packed', 'shipped', 'delivered'].includes(o.status)
        );
      case 'closed':
        return orders.filter((o) => o.status === 'cancelled' || o.status === 'expired');
      default:
        return orders;
    }
  }, [orders, activeFilter]);

  const handleSelectFilter = (key: OrderFilterKey) => {
    if (key === 'all') {
      searchParams.delete('status');
      setSearchParams(searchParams, { replace: true });
    } else {
      setSearchParams({ status: key }, { replace: true });
    }
  };

  const resolveExpeditionName = (edit: OrderEditState): string => {
    if (edit.expeditionSelect === 'Lainnya') {
      return edit.customExpedition.trim();
    }
    return edit.expeditionSelect.trim();
  };

  const handleSyncSingleMayar = async (ord: AdminOrderRow) => {
    if (syncingOrderId) return;
    setSyncingOrderId(ord.id);
    setOrderErrors((prev) => {
      const next = { ...prev };
      delete next[ord.id];
      return next;
    });

    const res = await checkMayarPaymentStatus({
      orderId: ord.id,
      orderNumber: ord.order_number,
    });
    setSyncingOrderId(null);

    if (!res.ok) {
      const msg = res.error || 'Gagal memeriksa status pembayaran.';
      setOrderErrors((prev) => ({ ...prev, [ord.id]: msg }));
      showToast(msg);
      return;
    }

    if (res.updated && res.status === 'paid') {
      showToast(`Pesanan #${ord.order_number} sudah lunas!`);
      void loadCatalog();
    } else if (res.updated && res.status === 'expired') {
      showToast(`Pesanan #${ord.order_number} kedaluwarsa. Stok dikembalikan.`);
      void loadCatalog();
    } else if (res.status === 'paid') {
      showToast(`Pesanan #${ord.order_number} sudah berstatus Lunas.`);
    } else {
      showToast(`Pesanan #${ord.order_number} masih menunggu pembayaran.`);
    }

    await loadOrders();
  };

  const handleSyncAllPendingMayar = async () => {
    if (syncingAll || !supabase) return;
    setSyncingAll(true);
    const { data } = await supabase.auth.getSession();
    const accessToken = data.session?.access_token;

    if (!accessToken) {
      setSyncingAll(false);
      showToast('Sesi login admin tidak ditemukan. Silakan masuk ulang.');
      return;
    }

    const res = await syncAllPendingMayarOrders(accessToken);
    setSyncingAll(false);

    if (!res.ok) {
      showToast(res.error || 'Gagal menyinkronkan status pembayaran.');
      return;
    }

    showToast(
      `Sinkronisasi selesai: ${res.paidUpdatedCount ?? 0} lunas, ${res.expiredUpdatedCount ?? 0} kedaluwarsa.`
    );
    if ((res.paidUpdatedCount ?? 0) > 0 || (res.expiredUpdatedCount ?? 0) > 0) {
      void loadCatalog();
    }
    await loadOrders();
  };

  const handleSaveOrder = async (ord: AdminOrderRow) => {
    const edit = orderEdits[ord.id];
    if (!edit) return;

    const expeditionName = ord.courier === 'free' ? '' : resolveExpeditionName(edit);
    const trackingNumber = ord.courier === 'free' ? '' : edit.tracking.trim();

    if (edit.status === 'shipped' && ord.courier !== 'free' && (!expeditionName || !trackingNumber)) {
      const msg = 'Untuk status Dikirim, wajib isi Ekspedisi dan No. Resi.';
      setOrderErrors((prev) => ({ ...prev, [ord.id]: msg }));
      showToast(msg);
      return;
    }

    setOrderErrors((prev) => {
      const next = { ...prev };
      delete next[ord.id];
      return next;
    });

    const shouldSetPaidAt =
      ['paid', 'packed', 'shipped', 'delivered'].includes(edit.status) && !ord.paid_at;

    const res = await updateOrderAdmin(ord.id, {
      status: edit.status,
      shipping_expedition: expeditionName || null,
      tracking_number: trackingNumber || null,
      ...(shouldSetPaidAt ? { paid_at: new Date().toISOString() } : {}),
    });

    if (res.error) {
      setOrderErrors((prev) => ({ ...prev, [ord.id]: res.error! }));
      showToast(`Gagal memperbarui pesanan: ${res.error}`);
      return;
    }

    if ((edit.status === 'cancelled' || edit.status === 'expired') && ord.status !== edit.status) {
      void loadCatalog();
    }

    showToast('Pesanan diperbarui!');
    await loadOrders();
  };

  const statusSelectOptions = ORDER_STATUS_OPTIONS_ID.map((o) => ({
    value: o.value,
    label: o.label,
  }));

  const expeditionSelectOptions = EXPEDITION_OPTIONS.map((name) => ({
    value: name,
    label: name,
  }));

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-border-ecru pb-5">
        <div>
          <span className="font-label-uppercase text-[10px] uppercase tracking-widest text-secondary block mb-1">
            MANAJEMEN ORDER
          </span>
          <h1 className="font-headline-sm text-2xl sm:text-3xl text-primary">Pesanan Masuk</h1>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Button
            variant="outline"
            size="sm"
            disabled={syncingAll}
            onClick={() => void handleSyncAllPendingMayar()}
          >
            <span className="material-symbols-outlined text-[15px]">sync</span>
            {syncingAll ? 'Mengecek...' : 'Cek Pembayaran Pending'}
          </Button>
          <Button variant="primary" size="sm" onClick={() => void loadOrders()}>
            Refresh
          </Button>
        </div>
      </div>

      {/* Ringkasan KPI */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 sm:p-5 bg-surface-card border border-border-ecru rounded-2xl">
          <span className="font-label-uppercase text-[10px] uppercase text-text-muted block mb-1">
            Total Pesanan
          </span>
          <span className="font-headline-sm text-2xl text-primary tabular-nums">{orders.length}</span>
        </div>
        <div className="p-4 sm:p-5 bg-surface-card border border-border-ecru rounded-2xl">
          <span className="font-label-uppercase text-[10px] uppercase text-text-muted block mb-1">
            Belum Bayar
          </span>
          <span className="font-headline-sm text-2xl text-secondary tabular-nums">{pendingCount}</span>
        </div>
        <div className="p-4 sm:p-5 bg-surface-card border border-border-ecru rounded-2xl">
          <span className="font-label-uppercase text-[10px] uppercase text-text-muted block mb-1">
            Sudah Lunas
          </span>
          <span className="font-headline-sm text-2xl text-status-stock tabular-nums">{paidCount}</span>
        </div>
        <div className="p-4 sm:p-5 bg-surface-card border border-border-ecru rounded-2xl">
          <span className="font-label-uppercase text-[10px] uppercase text-text-muted block mb-1">
            Omzet Lunas
          </span>
          <span className="font-headline-sm text-xl text-primary tabular-nums">
            {formatRupiah(totalRevenue)}
          </span>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-border-ecru pb-4">
        {ORDER_FILTER_TABS.map((tab) => {
          const isSelected = activeFilter === tab.key;
          const count = filterCounts[tab.key];
          if (tab.key === 'waiting_verification' && count === 0 && !isSelected) return null;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => handleSelectFilter(tab.key)}
              className={`px-3.5 py-1.5 rounded-full text-[11px] font-label-uppercase uppercase tracking-wider border transition-colors cursor-pointer flex items-center gap-1.5 ${
                isSelected
                  ? 'bg-primary text-on-primary border-primary'
                  : 'bg-surface-card text-secondary border-border-ecru hover:border-primary hover:text-primary'
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`px-1.5 py-0.2 text-[10px] rounded-full ${
                  isSelected ? 'bg-white/20 text-white' : 'bg-surface-sand text-primary'
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {loading ? (
        <div className="p-12 text-center bg-surface-card border border-border-ecru rounded-2xl text-xs text-text-muted">
          Memuat daftar pesanan...
        </div>
      ) : filteredOrders.length === 0 ? (
        <div className="p-12 text-center bg-surface-card border border-border-ecru rounded-2xl text-xs text-text-muted space-y-2">
          <p>{orders.length === 0 ? 'Belum ada pesanan masuk.' : 'Tidak ada pesanan pada filter ini.'}</p>
          {activeFilter !== 'all' && orders.length > 0 && (
            <button
              type="button"
              onClick={() => handleSelectFilter('all')}
              className="underline text-primary cursor-pointer"
            >
              Tampilkan semua pesanan
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {filteredOrders.map((ord) => {
            const edit: OrderEditState = orderEdits[ord.id] || {
              status: ord.status,
              expeditionSelect: parseExpeditionState(ord.shipping_expedition).expeditionSelect,
              customExpedition: parseExpeditionState(ord.shipping_expedition).customExpedition,
              tracking: ord.tracking_number || '',
            };
            const badge = getOrderStatusBadge(ord.status);
            const isPickup = ord.courier === 'free';
            const isShippedSelected = edit.status === 'shipped';
            const cardError = orderErrors[ord.id];
            const canCheckMayar = ord.status === 'pending' || ord.status === 'waiting_verification';

            return (
              <article
                key={ord.id}
                className="bg-surface-card border border-border-ecru rounded-2xl p-5 sm:p-6 space-y-4"
              >
                {/* Header Order */}
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border-ecru/70 pb-3.5">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="font-mono text-sm font-bold text-primary">
                        #{ord.order_number}
                      </span>
                      <StatusBadge label={badge.label} className={badge.cls} />
                      <span className="text-[11px] text-text-muted">
                        {new Date(ord.created_at).toLocaleString('id-ID', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </div>
                    <p className="text-xs text-primary font-medium">
                      {ord.full_name} · {ord.whatsapp}
                    </p>
                  </div>

                  <div className="text-right">
                    <p className="text-base font-bold text-primary tabular-nums">
                      {formatRupiah(ord.total)}
                    </p>
                    <p className="text-[11px] text-text-muted">
                      {formatPaymentMethodLabel(ord.payment_method, ord.mayar_payment_method)} ·{' '}
                      {formatCourierLabel(ord.courier)}
                    </p>
                  </div>
                </div>

                {cardError && <AlertBanner variant="error">{cardError}</AlertBanner>}

                {/* 2 Kolom Sederhana: Detail Item/Alamat & Aksi Admin */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 text-xs items-start">
                  {/* Kiri: Produk & Alamat */}
                  <div className="lg:col-span-6 space-y-3">
                    {ord.order_items && ord.order_items.length > 0 && (
                      <div className="bg-surface border border-border-ecru rounded-xl p-3.5 space-y-1.5">
                        <p className="font-label-uppercase text-[10px] uppercase tracking-wider text-secondary">
                          Item Pesanan
                        </p>
                        {ord.order_items.map((item, idx) => (
                          <div key={idx} className="flex justify-between gap-3 text-xs">
                            <span className="text-primary">
                              {item.quantity}x <strong>{item.product_name}</strong> ({item.color},{' '}
                              {item.size})
                            </span>
                            <span className="font-medium text-primary shrink-0 tabular-nums">
                              {formatRupiah(item.line_total)}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}

                    <div className="space-y-1">
                      <p className="font-label-uppercase text-[10px] uppercase tracking-wider text-text-muted">
                        {isPickup ? 'Pengambilan' : 'Alamat Pengiriman'}
                      </p>
                      <p className="text-primary leading-relaxed">{formatCompactAddress(ord)}</p>
                      {ord.delivery_notes && (
                        <p className="text-secondary">Catatan: {ord.delivery_notes}</p>
                      )}
                    </div>
                  </div>

                  {/* Kanan: Status, Resi, & Aksi */}
                  <div className="lg:col-span-6 space-y-3">
                    <div
                      className={`grid grid-cols-1 ${
                        isPickup ? '' : 'sm:grid-cols-2'
                      } gap-3`}
                    >
                      <CustomSelect
                        label="Status Pesanan"
                        size="sm"
                        value={edit.status}
                        onChange={(val) => {
                          setOrderErrors((prev) => {
                            const next = { ...prev };
                            delete next[ord.id];
                            return next;
                          });
                          setOrderEdits((prev) => ({
                            ...prev,
                            [ord.id]: {
                              ...edit,
                              status: val as AdminOrderRow['status'],
                            },
                          }));
                        }}
                        options={statusSelectOptions}
                      />

                      {!isPickup && (
                        <CustomSelect
                          label="Ekspedisi"
                          required={isShippedSelected}
                          size="sm"
                          value={edit.expeditionSelect}
                          onChange={(val) =>
                            setOrderEdits((prev) => ({
                              ...prev,
                              [ord.id]: { ...edit, expeditionSelect: val },
                            }))
                          }
                          options={expeditionSelectOptions}
                          placeholder="Pilih Ekspedisi..."
                        />
                      )}
                    </div>

                    {!isPickup && edit.expeditionSelect === 'Lainnya' && (
                      <InputField
                        label="Nama Ekspedisi Lainnya"
                        required={isShippedSelected}
                        type="text"
                        value={edit.customExpedition}
                        onChange={(e) =>
                          setOrderEdits((prev) => ({
                            ...prev,
                            [ord.id]: { ...edit, customExpedition: e.target.value },
                          }))
                        }
                        placeholder="Contoh: Wahana / TIKI / Lalamove"
                      />
                    )}

                    {!isPickup && (
                      <InputField
                        label="No. Resi"
                        required={isShippedSelected}
                        type="text"
                        value={edit.tracking}
                        onChange={(e) =>
                          setOrderEdits((prev) => ({
                            ...prev,
                            [ord.id]: { ...edit, tracking: e.target.value },
                          }))
                        }
                        placeholder="Isi saat pesanan dikirim"
                      />
                    )}

                    <div className="flex flex-wrap gap-2 pt-1">
                      <Button
                        variant="primary"
                        size="sm"
                        onClick={() => void handleSaveOrder(ord)}
                      >
                        Simpan Status
                      </Button>
                      {canCheckMayar && (
                        <Button
                          variant="success"
                          size="sm"
                          disabled={syncingOrderId === ord.id}
                          onClick={() => void handleSyncSingleMayar(ord)}
                        >
                          <span className="material-symbols-outlined text-[15px]">sync</span>
                          {syncingOrderId === ord.id ? 'Mengecek...' : 'Cek Pembayaran'}
                        </Button>
                      )}
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          exportOrderInvoicePdf(toOrderRecordForPdf(ord));
                          showToast(`PDF pesanan #${ord.order_number} diunduh.`);
                        }}
                      >
                        <span className="material-symbols-outlined text-[15px]">picture_as_pdf</span>
                        Download PDF
                      </Button>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
