import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { OrderRecord, formatRupiah } from '../services/supabaseService';
import { formatCourierLabel, formatPaymentMethodLabel, getInvoiceStamp } from './payment';

interface JsPdfWithAutoTable extends jsPDF {
  lastAutoTable?: { finalY: number };
}

export function exportOrderInvoicePdf(order: OrderRecord): string {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' }) as JsPdfWithAutoTable;
  const stamp = getInvoiceStamp(order);
  const items = order.items || [];
  const subtotal =
    order.subtotal ?? (items.length > 0 ? items.reduce((s, i) => s + i.lineTotal, 0) : order.total);
  const discount = order.discount ?? 0;
  const shippingCost = order.shippingCost ?? 0;

  const fullAddress = [
    order.address,
    order.district ? `Kec. ${order.district}` : '',
    order.city,
    order.province,
    order.postalCode,
  ]
    .filter(Boolean)
    .join(', ');

  // Header Band
  doc.setFillColor(28, 28, 25);
  doc.rect(0, 0, 210, 34, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.text('URBANSTORE', 14, 15);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(230, 225, 216);
  doc.text('support@urbanstore.my.id', 14, 22);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(255, 255, 255);
  doc.text(`INV-${order.id}`, 196, 15, { align: 'right' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(210, 204, 194);
  doc.text(`Tanggal: ${order.createdAt}`, 196, 21, { align: 'right' });
  doc.text(`Status: ${stamp.label}`, 196, 27, { align: 'right' });

  // Customer & Shipping Box
  doc.setFillColor(252, 249, 244);
  doc.setDrawColor(230, 225, 216);
  doc.roundedRect(14, 42, 88, 42, 2, 2, 'FD');
  doc.roundedRect(108, 42, 88, 42, 2, 2, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(133, 82, 36);
  doc.text('DITAGIHKAN & DIKIRIM KE', 18, 49);
  doc.text('INFORMASI PESANAN & KURIR', 112, 49);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(28, 28, 25);
  doc.text(order.fullName || '-', 18, 56);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(107, 102, 95);
  doc.text(order.email || '-', 18, 61.5);
  doc.text(`WhatsApp: ${order.whatsapp || '-'}`, 18, 66.5);
  const addrLines = doc.splitTextToSize(fullAddress || '-', 80) as string[];
  doc.setTextColor(28, 28, 25);
  doc.text(addrLines.slice(0, 3), 18, 72);

  // Right Box Details
  const courierText = order.shippingExpedition
    ? `${order.shippingExpedition} (${formatCourierLabel(order.courier)})`
    : formatCourierLabel(order.courier);
  const payMethodText = formatPaymentMethodLabel(order.paymentMethod, order.mayarPaymentMethod);

  doc.setFontSize(8.5);
  doc.setTextColor(107, 102, 95);
  doc.text('Nomor Pesanan:', 112, 56);
  doc.text('Metode Bayar:', 112, 62);
  doc.text('Layanan Kurir:', 112, 68);
  if (order.trackingNumber) {
    doc.text('No. Resi:', 112, 74);
  }
  if (order.mayarVerifiedAt || order.paidAt) {
    doc.text('Tanggal Bayar:', 112, order.trackingNumber ? 80 : 74);
  }

  doc.setFont('helvetica', 'bold');
  doc.setTextColor(28, 28, 25);
  doc.text(order.id, 142, 56);
  doc.text(payMethodText, 142, 62);
  doc.text(courierText, 142, 68);
  if (order.trackingNumber) {
    doc.text(order.trackingNumber, 142, 74);
  }
  if (order.mayarVerifiedAt || order.paidAt) {
    const paidLabel = new Date(order.mayarVerifiedAt || order.paidAt!).toLocaleString('id-ID');
    doc.setTextColor(45, 90, 61);
    doc.text(paidLabel, 142, order.trackingNumber ? 80 : 74);
  }

  // Items Table
  const bodyRows =
    items.length > 0
      ? items.map((item) => [
          item.productSku,
          `${item.productName}\n${item.color} · Size ${item.size}`,
          String(item.quantity),
          formatRupiah(item.unitPrice),
          formatRupiah(item.lineTotal),
        ])
      : [['-', `Pesanan Kurasi (${order.itemsCount} item)`, String(order.itemsCount), '-', formatRupiah(order.total)]];

  autoTable(doc, {
    startY: 92,
    margin: { left: 14, right: 14 },
    theme: 'grid',
    styles: {
      fontSize: 8.5,
      cellPadding: 3.5,
      textColor: [28, 28, 25],
      lineColor: [230, 225, 216],
      lineWidth: 0.25,
    },
    headStyles: {
      fillColor: [245, 242, 235],
      textColor: [133, 82, 36],
      fontStyle: 'bold',
    },
    head: [['SKU', 'Produk', 'Qty', 'Harga Satuan', 'Total']],
    body: bodyRows,
    columnStyles: {
      0: { cellWidth: 28 },
      1: { cellWidth: 74 },
      2: { halign: 'center', cellWidth: 16 },
      3: { halign: 'right', cellWidth: 32 },
      4: { halign: 'right', fontStyle: 'bold', cellWidth: 32 },
    },
  });

  // Totals Summary
  const tableEndY = typeof doc.lastAutoTable?.finalY === 'number' ? doc.lastAutoTable.finalY : 130;
  let sumY = tableEndY + 10;
  const pageH = doc.internal.pageSize.getHeight();
  if (sumY + 34 > pageH - 20) {
    doc.addPage();
    sumY = 20;
  }

  const labelX = 132;
  const valueX = 196;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(107, 102, 95);
  doc.text('Subtotal', labelX, sumY);
  doc.setTextColor(28, 28, 25);
  doc.text(formatRupiah(subtotal), valueX, sumY, { align: 'right' });

  if (discount > 0) {
    sumY += 6;
    doc.setTextColor(45, 90, 61);
    doc.text('Diskon', labelX, sumY);
    doc.text(`-${formatRupiah(discount)}`, valueX, sumY, { align: 'right' });
  }

  sumY += 6;
  doc.setTextColor(107, 102, 95);
  doc.text('Ongkos Kirim', labelX, sumY);
  doc.setTextColor(28, 28, 25);
  doc.text(shippingCost === 0 ? 'GRATIS' : formatRupiah(shippingCost), valueX, sumY, {
    align: 'right',
  });

  sumY += 4;
  doc.setDrawColor(28, 28, 25);
  doc.setLineWidth(0.5);
  doc.line(labelX, sumY, valueX, sumY);

  sumY += 6.5;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(28, 28, 25);
  doc.text('Total Tagihan', labelX, sumY);
  doc.text(formatRupiah(order.total), valueX, sumY, { align: 'right' });

  // Footer
  const totalPages = doc.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    const h = doc.internal.pageSize.getHeight();
    doc.setDrawColor(230, 225, 216);
    doc.setLineWidth(0.3);
    doc.line(14, h - 14, 196, h - 14);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(107, 102, 95);
    doc.text('UrbanStore Indonesia · Bukti Pesanan Resmi', 14, h - 9);
    doc.text(`Halaman ${i} dari ${totalPages}`, 196, h - 9, { align: 'right' });
  }

  const fileName = `urbanstore-pesanan-${order.id.toLowerCase()}.pdf`;
  doc.save(fileName);
  return fileName;
}
