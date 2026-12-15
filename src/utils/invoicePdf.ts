import type { SiteSettings, StoreOrder } from '../types/cms';
import { formatCurrency } from './store';

/**
 * Pure zero-dependency PDF 1.4 invoice generator.
 * Produces valid ISO-32000-1 / PDF 1.4 bytes with standard Type1 Helvetica & Helvetica-Bold fonts,
 * clean typographic hierarchy, itemized table, customer billing/shipping block, payment reference,
 * and digital product delivery summary. Works identically in Node.js (server/tests) and Browser.
 */

function toPdfSafeAscii(input: string): string {
  return String(input || '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/€/g, 'EUR ')
    .replace(/£/g, 'GBP ')
    .replace(/•/g, '*')
    .replace(/[—–]/g, '-')
    .replace(/[^\x20-\x7E]/g, ' ')
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)')
    .trim();
}

function wrapText(text: string, maxChars: number): string[] {
  const clean = String(text || '').replace(/\s+/g, ' ').trim();
  if (!clean) return [];
  const words = clean.split(' ');
  const lines: string[] = [];
  let line = '';
  for (const w of words) {
    if (!line) {
      line = w;
    } else if ((line + ' ' + w).length <= maxChars) {
      line += ' ' + w;
    } else {
      lines.push(line);
      line = w;
    }
  }
  if (line) lines.push(line);
  return lines;
}

export function formatInvoiceNumber(order: StoreOrder): string {
  if (order.invoiceNumber && order.invoiceNumber.trim()) return order.invoiceNumber.trim();
  const yr = (order.createdAt || new Date().toISOString()).slice(0, 4);
  const shortId = order.id.replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(-6) || '000001';
  return `INV-${yr}-${shortId}`;
}

export function generateInvoicePdfBytes(
  order: StoreOrder,
  siteSettings?: Partial<SiteSettings>
): Uint8Array {
  const encoder = new TextEncoder();
  const cmds: string[] = [];

  const text = (x: number, y: number, size: number, value: string, bold = false, rgb: [number, number, number] = [0.07, 0.09, 0.15]) => {
    const safe = toPdfSafeAscii(value);
    if (!safe) return;
    cmds.push(`${rgb[0].toFixed(3)} ${rgb[1].toFixed(3)} ${rgb[2].toFixed(3)} rg`);
    cmds.push(`BT /${bold ? 'F2' : 'F1'} ${size} Tf 1 0 0 1 ${x.toFixed(1)} ${y.toFixed(1)} Tm (${safe}) Tj ET`);
  };

  const line = (x1: number, y1: number, x2: number, y2: number, width = 0.75, rgb: [number, number, number] = [0.82, 0.85, 0.9]) => {
    cmds.push(`${width.toFixed(2)} w ${rgb[0].toFixed(3)} ${rgb[1].toFixed(3)} ${rgb[2].toFixed(3)} RG ${x1.toFixed(1)} ${y1.toFixed(1)} m ${x2.toFixed(1)} ${y2.toFixed(1)} l S`);
  };

  const rect = (x: number, y: number, w: number, h: number, rgb: [number, number, number]) => {
    cmds.push(`${rgb[0].toFixed(3)} ${rgb[1].toFixed(3)} ${rgb[2].toFixed(3)} rg ${x.toFixed(1)} ${y.toFixed(1)} ${w.toFixed(1)} ${h.toFixed(1)} re f`);
  };

  const invoiceNo = formatInvoiceNumber(order);
  const siteName = siteSettings?.siteName || 'Verselio Studio';
  const siteUrl = siteSettings?.siteUrl || 'https://verselio.studio';
  const issuedDate = (order.createdAt || new Date().toISOString()).slice(0, 10);
  const currency = order.currency || 'USD';

  // Top Header Band
  rect(0, 770, 595, 72, [0.06, 0.09, 0.16]);
  text(46, 808, 18, siteName, true, [1, 1, 1]);
  text(46, 790, 9.5, `${siteUrl}  |  Zero-Cookie Direct Storefront`, false, [0.76, 0.82, 0.92]);
  text(435, 810, 15, 'INVOICE', true, [1, 1, 1]);
  text(435, 792, 9.5, invoiceNo, false, [0.58, 0.77, 0.99]);

  // Invoice Metadata & Customer Details
  let y = 738;
  text(46, y, 9, 'BILLED TO', true, [0.39, 0.45, 0.55]);
  text(340, y, 9, 'INVOICE DETAILS', true, [0.39, 0.45, 0.55]);
  y -= 16;

  const leftLines: string[] = [order.customerName || 'Valued Customer'];
  if (order.customerCompany) leftLines.push(order.customerCompany);
  if (order.customerVat) leftLines.push(`VAT / Tax ID: ${order.customerVat}`);
  leftLines.push(order.customerEmail || '');
  if (order.customerPhone) leftLines.push(`Phone: ${order.customerPhone}`);
  const addr = order.billingAddress || order.shippingAddress || '';
  if (addr) {
    for (const ln of wrapText(addr, 42)) leftLines.push(ln);
  }

  const rightRows: Array<[string, string]> = [
    ['Invoice #:', invoiceNo],
    ['Order ID:', order.id],
    ['Date Issued:', issuedDate],
    ['Status:', (order.status || 'paid').toUpperCase()],
    ['Payment:', order.paymentMethodDetail || order.gateway || 'Card'],
  ];
  if (order.paymentReference) rightRows.push(['Reference:', order.paymentReference]);

  const maxInfoRows = Math.max(leftLines.length, rightRows.length);
  for (let i = 0; i < maxInfoRows; i++) {
    if (leftLines[i]) {
      text(46, y - i * 14, i === 0 ? 11 : 9.5, leftLines[i], i === 0);
    }
    if (rightRows[i]) {
      text(340, y - i * 14, 9.5, rightRows[i][0], true, [0.35, 0.4, 0.5]);
      text(412, y - i * 14, 9.5, rightRows[i][1], false);
    }
  }

  y -= maxInfoRows * 14 + 22;
  line(46, y + 8, 549, y + 8, 1, [0.85, 0.88, 0.92]);

  // Table Header
  rect(46, y - 20, 503, 22, [0.95, 0.96, 0.98]);
  text(54, y - 13, 9, 'DESCRIPTION', true, [0.25, 0.31, 0.42]);
  text(318, y - 13, 9, 'TYPE', true, [0.25, 0.31, 0.42]);
  text(388, y - 13, 9, 'QTY', true, [0.25, 0.31, 0.42]);
  text(432, y - 13, 9, 'UNIT', true, [0.25, 0.31, 0.42]);
  text(492, y - 13, 9, 'AMOUNT', true, [0.25, 0.31, 0.42]);
  y -= 34;

  // Line Items
  const items = order.items || [];
  for (const item of items) {
    const variant = [item.size, item.option].filter(Boolean).join(' / ');
    const label = variant ? `${item.title} (${variant})` : item.title;
    const wrapped = wrapText(label, 40);
    const lineAmt = item.unitPrice * item.quantity;

    text(54, y, 10, wrapped[0] || item.title, true);
    text(318, y, 8.5, item.isDigital ? 'Digital' : 'Physical', false, item.isDigital ? [0.06, 0.46, 0.43] : [0.35, 0.4, 0.5]);
    text(392, y, 9.5, String(item.quantity), false);
    text(432, y, 9.5, formatCurrency(item.unitPrice, currency), false);
    text(492, y, 9.5, formatCurrency(lineAmt, currency), true);

    if (wrapped.length > 1) {
      y -= 13;
      text(54, y, 9, wrapped.slice(1).join(' '), false, [0.35, 0.4, 0.5]);
    }
    y -= 10;
    line(46, y, 549, y, 0.5, [0.9, 0.92, 0.95]);
    y -= 16;
  }

  // Totals Summary Block
  const computedSubtotal =
    typeof order.subtotal === 'number'
      ? order.subtotal
      : items.reduce((sum, it) => sum + it.unitPrice * it.quantity, 0);

  y -= 4;
  text(382, y, 9.5, 'Subtotal', false, [0.35, 0.4, 0.5]);
  text(492, y, 9.5, formatCurrency(computedSubtotal, currency), false);
  y -= 16;

  if (order.discount > 0) {
    text(382, y, 9.5, `Discount${order.couponCode ? ` (${order.couponCode})` : ''}`, false, [0.06, 0.48, 0.32]);
    text(492, y, 9.5, `-${formatCurrency(order.discount, currency)}`, false, [0.06, 0.48, 0.32]);
    y -= 16;
  }

  text(382, y, 9.5, 'Shipping / Delivery', false, [0.35, 0.4, 0.5]);
  text(492, y, 9.5, '$0.00', false);
  y -= 12;

  line(376, y, 549, y, 1, [0.07, 0.09, 0.15]);
  y -= 18;
  rect(376, y - 6, 173, 24, [0.94, 0.96, 1.0]);
  text(384, y + 2, 11, 'TOTAL PAID', true, [0.07, 0.09, 0.15]);
  text(492, y + 2, 11, formatCurrency(order.total, currency), true, [0.14, 0.39, 0.92]);

  // Digital Product Delivery Block (if applicable)
  if (order.digitalDownloads && order.digitalDownloads.length > 0 && y > 130) {
    y -= 36;
    rect(46, y - 16 - order.digitalDownloads.length * 16, 503, 24 + order.digitalDownloads.length * 16, [0.94, 0.99, 0.96]);
    text(56, y - 4, 9.5, 'DIGITAL PRODUCT DELIVERY INCLUDED', true, [0.05, 0.46, 0.33]);
    let dy = y - 20;
    for (const dl of order.digitalDownloads) {
      text(56, dy, 9, `${dl.title}  ->  ${dl.fileName}`, false, [0.1, 0.25, 0.2]);
      dy -= 15;
    }
  }

  // Footer
  line(46, 74, 549, 74, 0.6, [0.85, 0.88, 0.92]);
  text(46, 56, 8.5, `Thank you for supporting ${siteName}. This invoice was generated directly without third-party trackers.`, false, [0.42, 0.47, 0.56]);
  text(46, 43, 8, `Invoice ${invoiceNo}  |  Order ${order.id}  |  Issued ${issuedDate}`, false, [0.52, 0.57, 0.65]);

  const streamStr = cmds.join('\n');
  const streamBytes = encoder.encode(streamStr);

  const objects: string[] = [
    '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
    '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n',
    '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>\nendobj\n',
    '4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n',
    '5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n',
    `6 0 obj\n<< /Length ${streamBytes.length} >>\nstream\n${streamStr}\nendstream\nendobj\n`,
  ];

  const header = '%PDF-1.4\n%\xE2\xE3\xCF\xD3\n';
  const chunks: Uint8Array[] = [encoder.encode(header)];
  let offset = chunks[0].length;
  const offsets: number[] = [0];

  for (const obj of objects) {
    offsets.push(offset);
    const bytes = encoder.encode(obj);
    chunks.push(bytes);
    offset += bytes.length;
  }

  const xrefStart = offset;
  let xref = `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i <= objects.length; i++) {
    xref += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  const trailer = `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF\n`;
  chunks.push(encoder.encode(xref + trailer));

  const totalLen = chunks.reduce((sum, c) => sum + c.length, 0);
  const out = new Uint8Array(totalLen);
  let pos = 0;
  for (const c of chunks) {
    out.set(c, pos);
    pos += c.length;
  }
  return out;
}

export function triggerInvoicePdfDownload(order: StoreOrder, siteSettings?: Partial<SiteSettings>): void {
  const bytes = generateInvoicePdfBytes(order, siteSettings);
  const blob = new Blob([bytes.buffer as ArrayBuffer], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${formatInvoiceNumber(order)}.pdf`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}
