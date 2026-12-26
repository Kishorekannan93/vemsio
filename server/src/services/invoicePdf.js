import PDFDocument from 'pdfkit';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const currencySymbol = (currency) => ({ INR: '₹', USD: '$', AED: 'د.إ', EUR: '€' }[String(currency || 'INR').toUpperCase()] || String(currency || 'INR').toUpperCase());
const money = (currency, value) => `${currencySymbol(currency)} ${Number(value || 0).toFixed(2)}`;
const value = (input, fallback = '') => String(input ?? fallback).trim();
const line = (doc, x1, y, x2, color = '#167541', width = 0.8) => doc.save().strokeColor(color).lineWidth(width).moveTo(x1, y).lineTo(x2, y).stroke().restore();
const label = (doc, title, text, x, y, width = 240) => { doc.font('Helvetica-Bold').fontSize(8).fillColor('#5c6678').text(title, x, y, { width }); doc.font('Helvetica').fontSize(9).fillColor('#20243a').text(value(text, '—'), x, y + 12, { width }); };
const block = (doc, title, fields, x, y, width) => { doc.font('Helvetica-Bold').fontSize(9).fillColor('#167541').text(title, x, y, { width }); let cursor = y + 17; fields.filter((item) => value(item)).forEach((item) => { doc.font('Helvetica').fontSize(8.5).fillColor('#20243a').text(value(item), x, cursor, { width }); cursor += 12; }); };
const invoiceLabel = (doc, title, text, x, y, width = 240) => {
  doc.font('Helvetica-Bold').fontSize(9.5).fillColor('#5c6678').text(title, x, y, { width, lineGap: 2 });
  doc.font('Helvetica').fontSize(10.5).fillColor('#20243a').text(value(text, 'N/A'), x, y + 16, { width, lineGap: 3 });
};
const invoiceBlock = (doc, title, fields, x, y, width) => {
  doc.font('Helvetica-Bold').fontSize(10.5).fillColor('#167541').text(title, x, y, { width, lineGap: 3 });
  let cursor = y + 23;
  fields.filter((item) => value(item)).forEach((item) => {
    doc.font('Helvetica').fontSize(10).fillColor('#20243a').text(value(item), x, cursor, { width, lineGap: 4 });
    cursor += 18;
  });
};

export function buildInvoicePdf(entry = {}) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: 'A4', margins: { top: 0, bottom: 0, left: 0, right: 0 } });
    const chunks = [];
    doc.on('data', (chunk) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);
    const W = 595.28, green = '#167541', dark = '#20243a', left = 45, right = W - 45;
    const logo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../client/public/logo.png');
    if (fs.existsSync(logo)) doc.image(logo, left, 30, { fit: [130, 92] });
    doc.font('Helvetica-Bold').fontSize(13).fillColor(dark).text(value(entry.company_name, 'VEMSIO MAPPING SOLUTIONS PVT LTD'), 190, 43, { width: 205, lineGap: 3 });
    doc.font('Helvetica-Bold').fontSize(10.5).fillColor('#4e596b').text([entry.company_address_line1, entry.company_address_line2, [entry.company_city, entry.company_state].filter(Boolean).join(' '), [entry.company_country, entry.company_postal_code].filter(Boolean).join(' - ')].filter(Boolean).join('\n') || 'Tamilnadu, India', 190, 78, { width: 205, lineGap: 4 });
    doc.font('Helvetica-Bold').fontSize(26).fillColor(green).text('INVOICE', 420, 43, { width: 130, align: 'left', lineBreak: false });
    invoiceLabel(doc, 'INVOICE NUMBER', entry.invoice_number, 420, 83, 130); invoiceLabel(doc, 'INVOICE DATE', entry.invoice_date, 420, 126, 130); invoiceLabel(doc, 'PO NUMBER', entry.po_number, 420, 169, 130);
    line(doc, left, 220, right, green, 1.4);
    invoiceBlock(doc, 'BILL TO', [entry.bill_to_client_name, entry.bill_to_company_name, entry.bill_to_address_line1, entry.bill_to_address_line2, [entry.bill_to_city, entry.bill_to_postal_code].filter(Boolean).join(' '), entry.bill_to_country], left, 242, 235);
    invoiceBlock(doc, 'FOR', [entry.for_recipient_name, entry.for_company_name, entry.for_address_line1, entry.for_address_line2, [entry.for_city, entry.for_postal_code].filter(Boolean).join(' '), entry.for_country], 320, 242, 230);
    const tableTop = 365;
    doc.roundedRect(left, tableTop, right - left, 27, 3).fill(green);
    doc.font('Helvetica-Bold').fontSize(11).fillColor('#fff').text('ITEM DESCRIPTION', left + 12, tableTop + 8, { width: 360 }); doc.text('AMOUNT', 465, tableTop + 8, { width: 75, align: 'right' });
    const description = value(entry.item_description, entry.item_project_name || entry.project_name || 'Project work and delivery'); const amount = Number(entry.item_amount ?? entry.subtotal ?? entry.estimated_hours ?? 0);
    doc.font('Helvetica-Bold').fontSize(12).fillColor(dark).text(description, left + 12, tableTop + 45, { width: 360, lineGap: 3 }); doc.text(money(entry.currency, amount), 465, tableTop + 45, { width: 75, align: 'right' });
    line(doc, left, tableTop + 75, right, green, 0.8);
    doc.font('Helvetica-Bold').fontSize(11).fillColor(dark).text(`Make all checks payable to ${value(entry.company_name, 'Company Name')}`, left, 490, { width: 505, lineGap: 3 });
    doc.font('Helvetica-Bold').fontSize(11).fillColor(green).text('BANK DETAILS', left, 530, { lineGap: 3 });
    doc.font('Helvetica-Bold').fontSize(10.5).fillColor(dark).text([`BANK : ${value(entry.bank_name)}`, `RTGS/NEFT/IFSC CODE : ${value(entry.bank_ifsc)}`, `SWIFTCODE : ${value(entry.bank_swift)}`, `ACCOUNTNUMBER : ${value(entry.bank_account_number)}`, `ACCOUNTNAME : ${value(entry.bank_account_name)}`].join('\n'), left, 552, { lineGap: 6 });
    doc.font('Helvetica-Bold').fontSize(13).fillColor(green).text('THANK YOU FOR YOUR BUSINESS!', left, 665, { width: 505, align: 'left', lineGap: 3 }); doc.end();
  });
}
