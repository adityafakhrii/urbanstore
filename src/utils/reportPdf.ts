import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { AdminOrderRow, formatRupiah } from '../services/supabaseService';
import { Product } from '../data/products';
import { formatPaymentMethodLabel, getOrderStatusLabel } from './payment';

interface JsPdfWithAutoTable extends jsPDF {
  lastAutoTable?: { finalY: number };
}

export interface SalesReportPdfInput {
  periodLabel: string;
  scopeLabel: string;
  downloadedBy: string;
  netRevenue: number;
  confirmedCount: number;
  aov: number;
  totalUnitsSold: number;
  completionRatePct: number;
  closedCount: number;
  pendingAmount: number;
  pendingCount: number;
  totalDiscount: number;
  totalShipping: number;
  categoryList: { label: string; revenue: number; qty: number }[];
  totalCatRev: number;
  topRegions: { province: string; orders: number; revenue: number }[];
  paymentList: { method: string; orders: number; revenue: number }[];
  topProducts: { sku: string; name: string; categoryLabel: string; qty: number; revenue: number }[];
  slowMovingProducts: Product[];
  scopedOrders: AdminOrderRow[];
  aiInsightText?: string | null;
}

function getNextY(doc: JsPdfWithAutoTable, fallback: number, gap = 8): number {
  const lastY = doc.lastAutoTable?.finalY;
  return typeof lastY === 'number' ? lastY + gap : fallback;
}

function ensureRoom(doc: JsPdfWithAutoTable, currentY: number, neededHeight = 28): number {
  const pageHeight = doc.internal.pageSize.getHeight();
  if (currentY + neededHeight > pageHeight - 20) {
    doc.addPage();
    return 18;
  }
  return currentY;
}

function drawSectionHeading(doc: JsPdfWithAutoTable, title: string, y: number): number {
  const safeY = ensureRoom(doc, y, 24);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(28, 28, 25);
  doc.text(title.toUpperCase(), 14, safeY);
  doc.setDrawColor(230, 225, 216);
  doc.setLineWidth(0.4);
  doc.line(14, safeY + 2.2, 196, safeY + 2.2);
  return safeY + 6;
}

function formatCompactLocation(ord: AdminOrderRow): string {
  const city = (ord.city || '').trim();
  const province = (ord.province || '').trim();
  if (city.toLowerCase().startsWith('ambil di tempat')) {
    return 'Ambil di Tempat';
  }
  return [city, province].filter(Boolean).join(', ') || '-';
}

function isAiSectionTitle(line: string): boolean {
  const trimmed = line.trim();
  return (
    trimmed.length > 0 &&
    trimmed.length <= 60 &&
    trimmed === trimmed.toUpperCase() &&
    /[A-Z]{3,}/.test(trimmed)
  );
}

export function exportSalesReportPdf(data: SalesReportPdfInput): string {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' }) as JsPdfWithAutoTable;
  const now = new Date();
  const downloadedAt = now.toLocaleString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
  const dateSlug = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
    now.getDate()
  ).padStart(2, '0')}`;

  // Top Header Band
  doc.setFillColor(28, 28, 25);
  doc.rect(0, 0, 210, 30, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.text('URBANSTORE', 14, 13);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(230, 225, 216);
  doc.text('Laporan Penjualan', 14, 20);

  doc.setFontSize(8);
  doc.setTextColor(210, 204, 194);
  doc.text(`${downloadedAt} WIB`, 196, 13, { align: 'right' });
  doc.text(data.downloadedBy || 'Admin', 196, 20, { align: 'right' });

  // Report Metadata Bar
  doc.setFillColor(245, 242, 235);
  doc.setDrawColor(230, 225, 216);
  doc.roundedRect(14, 35, 182, 14, 2, 2, 'FD');

  doc.setTextColor(107, 102, 95);
  doc.setFontSize(7.5);
  doc.setFont('helvetica', 'bold');
  doc.text('PERIODE:', 18, 41);
  doc.text('CAKUPAN:', 108, 41);

  doc.setTextColor(28, 28, 25);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.text(data.periodLabel, 18, 46);
  doc.text(data.scopeLabel, 108, 46);

  let y = 57;

  // Section 1: Financial Summary
  y = drawSectionHeading(doc, '1. Ringkasan Keuangan', y);
  autoTable(doc, {
    startY: y,
    margin: { left: 14, right: 14 },
    theme: 'grid',
    styles: {
      fontSize: 8.2,
      cellPadding: 2.8,
      textColor: [28, 28, 25],
      lineColor: [230, 225, 216],
      lineWidth: 0.25,
    },
    headStyles: {
      fillColor: [245, 242, 235],
      textColor: [133, 82, 36],
      fontStyle: 'bold',
    },
    head: [['Indikator', 'Nilai', 'Catatan']],
    body: [
      [
        'Pendapatan Bersih',
        formatRupiah(data.netRevenue),
        `${data.confirmedCount} pesanan lunas`,
      ],
      [
        'Rata-rata Nilai Order',
        formatRupiah(data.aov),
        `${data.totalUnitsSold} pcs terjual`,
      ],
      [
        'Tingkat Berhasil Bayar',
        `${data.completionRatePct}%`,
        `${data.closedCount} batal / kedaluwarsa`,
      ],
      [
        'Omzet Tertunda',
        formatRupiah(data.pendingAmount),
        `${data.pendingCount} pesanan menunggu bayar`,
      ],
      [
        'Diskon & Ongkir',
        formatRupiah(data.totalDiscount),
        `Ongkir: ${formatRupiah(data.totalShipping)}`,
      ],
    ],
    columnStyles: {
      0: { fontStyle: 'bold', cellWidth: 56 },
      1: { halign: 'right', fontStyle: 'bold', cellWidth: 44 },
      2: { cellWidth: 82 },
    },
  });
  y = getNextY(doc, y, 9);

  // Section 2: Category & Top Regions
  y = drawSectionHeading(doc, '2. Kategori & Wilayah Pembeli', y);
  autoTable(doc, {
    startY: y,
    margin: { left: 14, right: 14 },
    theme: 'striped',
    styles: {
      fontSize: 8.2,
      cellPadding: 2.6,
      textColor: [28, 28, 25],
    },
    headStyles: {
      fillColor: [28, 28, 25],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
    },
    alternateRowStyles: { fillColor: [250, 248, 244] },
    head: [['Kategori', 'Terjual', 'Pendapatan', 'Porsi']],
    body: data.categoryList.map((c) => {
      const pct = data.totalCatRev > 0 ? Math.round((c.revenue / data.totalCatRev) * 100) : 0;
      return [c.label, `${c.qty} pcs`, formatRupiah(c.revenue), `${pct}%`];
    }),
    columnStyles: {
      0: { cellWidth: 74 },
      1: { halign: 'right', cellWidth: 32 },
      2: { halign: 'right', cellWidth: 48 },
      3: { halign: 'right', cellWidth: 28 },
    },
  });
  y = getNextY(doc, y, 6);

  if (data.topRegions.length > 0) {
    autoTable(doc, {
      startY: y,
      margin: { left: 14, right: 14 },
      theme: 'striped',
      styles: { fontSize: 8.2, cellPadding: 2.6, textColor: [28, 28, 25] },
      headStyles: { fillColor: [133, 82, 36], textColor: [255, 255, 255], fontStyle: 'bold' },
      alternateRowStyles: { fillColor: [250, 248, 244] },
      head: [['Wilayah Pembeli', 'Order', 'Total Nilai']],
      body: data.topRegions.map((r) => [r.province, `${r.orders} order`, formatRupiah(r.revenue)]),
      columnStyles: {
        0: { cellWidth: 102 },
        1: { halign: 'right', cellWidth: 32 },
        2: { halign: 'right', cellWidth: 48 },
      },
    });
    y = getNextY(doc, y, 9);
  }

  // Section 3: Top Products (clean summary without wall of SKU text)
  y = drawSectionHeading(doc, '3. Produk Terlaris', y);
  autoTable(doc, {
    startY: y,
    margin: { left: 14, right: 14 },
    theme: 'striped',
    styles: { fontSize: 8.2, cellPadding: 2.6, textColor: [28, 28, 25] },
    headStyles: { fillColor: [28, 28, 25], textColor: [255, 255, 255], fontStyle: 'bold' },
    alternateRowStyles: { fillColor: [250, 248, 244] },
    head: [['SKU', 'Produk', 'Kategori', 'Terjual', 'Omzet']],
    body:
      data.topProducts.length > 0
        ? data.topProducts.map((tp) => [
            tp.sku,
            tp.name,
            tp.categoryLabel,
            `${tp.qty} pcs`,
            formatRupiah(tp.revenue),
          ])
        : [['-', 'Belum ada produk terjual pada periode ini', '-', '0 pcs', 'Rp 0']],
    columnStyles: {
      0: { cellWidth: 28 },
      1: { cellWidth: 70 },
      2: { cellWidth: 30 },
      3: { halign: 'right', cellWidth: 20 },
      4: { halign: 'right', cellWidth: 34 },
    },
  });
  y = getNextY(doc, y, 6);

  if (data.slowMovingProducts.length > 0) {
    y = ensureRoom(doc, y, 10);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.2);
    doc.setTextColor(107, 102, 95);
    doc.text(
      `Produk aktif belum terjual pada periode ini: ${data.slowMovingProducts.length} produk.`,
      14,
      y
    );
    y += 8;
  }

  // Section 4: AI Business Insight (structured, readable formatting)
  const hasAiInsight = Boolean(data.aiInsightText && data.aiInsightText.trim());
  if (hasAiInsight) {
    y = drawSectionHeading(doc, '4. Analisa Bisnis', y);
    const rawLines = data.aiInsightText!.trim().split(/\r?\n/);

    for (const rawLine of rawLines) {
      const trimmed = rawLine.trim();
      if (!trimmed) {
        y += 2;
        continue;
      }

      if (isAiSectionTitle(trimmed)) {
        y = ensureRoom(doc, y, 12);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(8.5);
        doc.setTextColor(133, 82, 36);
        doc.text(trimmed, 14, y);
        y += 4.5;
        continue;
      }

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.2);
      doc.setTextColor(40, 40, 36);
      const wrapped = doc.splitTextToSize(trimmed, 180) as string[];
      for (const wLine of wrapped) {
        y = ensureRoom(doc, y, 6);
        doc.text(wLine, 16, y);
        y += 4;
      }
      y += 1;
    }
    y += 4;
  }

  // Section 5 (or 4): Transactions Table
  const txTitleNumber = hasAiInsight ? '5' : '4';
  y = drawSectionHeading(
    doc,
    `${txTitleNumber}. Rincian Transaksi (${data.scopedOrders.length} Pesanan)`,
    y
  );
  autoTable(doc, {
    startY: y,
    margin: { left: 14, right: 14, bottom: 20 },
    showHead: 'everyPage',
    theme: 'striped',
    styles: {
      fontSize: 7.5,
      cellPadding: 2.5,
      textColor: [28, 28, 25],
      overflow: 'linebreak',
    },
    headStyles: { fillColor: [28, 28, 25], textColor: [255, 255, 255], fontStyle: 'bold' },
    alternateRowStyles: { fillColor: [250, 248, 244] },
    head: [['No. Order', 'Tanggal', 'Customer & Wilayah', 'Pembayaran', 'Status', 'Total']],
    body:
      data.scopedOrders.length > 0
        ? data.scopedOrders.map((ord) => [
            `#${ord.order_number}`,
            new Date(ord.created_at).toLocaleDateString('id-ID', {
              day: '2-digit',
              month: 'short',
              year: 'numeric',
            }),
            `${ord.full_name}\n${formatCompactLocation(ord)}`,
            formatPaymentMethodLabel(ord.payment_method, ord.mayar_payment_method),
            getOrderStatusLabel(ord.status),
            formatRupiah(ord.total),
          ])
        : [['-', '-', 'Tidak ada transaksi pada periode terpilih', '-', '-', 'Rp 0']],
    columnStyles: {
      0: { cellWidth: 35 },
      1: { cellWidth: 21 },
      2: { cellWidth: 48 },
      3: { cellWidth: 29 },
      4: { cellWidth: 25 },
      5: { halign: 'right', fontStyle: 'bold', cellWidth: 24 },
    },
  });

  // Footer
  const totalPages = doc.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    const pageH = doc.internal.pageSize.getHeight();
    doc.setDrawColor(230, 225, 216);
    doc.setLineWidth(0.3);
    doc.line(14, pageH - 14, 196, pageH - 14);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(107, 102, 95);
    doc.text(`UrbanStore · Laporan Penjualan · ${downloadedAt} WIB`, 14, pageH - 9);
    doc.text(`Halaman ${i} dari ${totalPages}`, 196, pageH - 9, { align: 'right' });
  }

  const fileName = `urbanstore-laporan-penjualan-${dateSlug}.pdf`;
  doc.save(fileName);
  return downloadedAt;
}
