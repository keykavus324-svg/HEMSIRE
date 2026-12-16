// Resmi Çıktı Üreteci — .docx / .xlsx / A4 PDF
// Tüm çıktıların en üstünde resmi antet, altında ABD adı ve imza blokları yer alır.
import {
  Document,
  Packer,
  Paragraph,
  TextRun,
  Table,
  TableRow,
  TableCell,
  WidthType,
  AlignmentType,
  BorderStyle,
} from 'docx';
import * as XLSX from 'xlsx';
import { KURUM } from './constants';

export function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

const dosyaAdiTemizle = (s) =>
  (s || 'belge')
    .replace(/[\\/:*?"<>|]+/g, '-')
    .replace(/\s+/g, '_')
    .slice(0, 80);

// ============================ DOCX ============================

function docxLetterhead(belgeAdi, abd) {
  return [
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 60 },
      children: [new TextRun({ text: KURUM.ust, bold: true, size: 26 })],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 60 },
      children: [new TextRun({ text: KURUM.alt, bold: true, size: 24 })],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 120 },
      border: { bottom: { style: BorderStyle.SINGLE, size: 8, color: '8B1D24' } },
      children: [new TextRun({ text: belgeAdi, bold: true, size: 22 })],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 240 },
      children: [new TextRun({ text: `Anabilim Dalı: ${abd || '-'}`, italics: true, size: 20 })],
    }),
  ];
}

function docxImzalar(imzalar) {
  const paras = [
    new Paragraph({ spacing: { before: 360 }, children: [] }),
    new Paragraph({
      spacing: { before: 240, after: 120 },
      children: [new TextRun({ text: 'İmza Blokları', bold: true, size: 20 })],
    }),
  ];
  (imzalar || []).forEach((im) => {
    paras.push(
      new Paragraph({ spacing: { before: 200, after: 60 }, children: [] }),
      new Paragraph({ children: [new TextRun({ text: `${im.rol}:`, bold: true, size: 20 })] }),
      new Paragraph({ children: [new TextRun({ text: `Ad Soyad / Unvan: ${im.ad || '…………………………'}`, size: 20 })] }),
      new Paragraph({ children: [new TextRun({ text: 'İmza: …………………………', size: 20 })] }),
      new Paragraph({ children: [new TextRun({ text: `Tarih: ${im.tarih || '……./……./……..'}`, size: 20 })] })
    );
  });
  return paras;
}

function docxTable(rows, headerRow = true) {
  const trs = rows.map(
    (row, ri) =>
      new TableRow({
        children: row.map(
          (cell) =>
            new TableCell({
              children: [
                new Paragraph({
                  children: [
                    new TextRun({
                      text: String(cell ?? ''),
                      bold: headerRow && ri === 0,
                      size: 18,
                    }),
                  ],
                }),
              ],
            })
        ),
      })
  );
  return new Table({ rows: trs, width: { size: 100, type: WidthType.PERCENTAGE } });
}

/**
 * blocks: [{type:'p', text, bold?} | {type:'h', text} | {type:'table', rows:[[...]]}]
 */
export async function exportDocx({ abd, belgeAdi, blocks = [], imzalar = [], filename }) {
  const children = docxLetterhead(belgeAdi, abd);
  for (const b of blocks) {
    if (b.type === 'p') {
      children.push(
        new Paragraph({
          spacing: { after: 120 },
          children: [new TextRun({ text: b.text || '', bold: !!b.bold, size: 20 })],
        })
      );
    } else if (b.type === 'h') {
      children.push(
        new Paragraph({
          spacing: { before: 200, after: 120 },
          children: [new TextRun({ text: b.text || '', bold: true, size: 22 })],
        })
      );
    } else if (b.type === 'table') {
      children.push(docxTable(b.rows || [], b.headerRow !== false));
      children.push(new Paragraph({ children: [] }));
    }
  }
  children.push(...docxImzalar(imzalar));
  const doc = new Document({
    styles: { default: { document: { run: { font: 'Calibri', size: 20 } } } },
    sections: [{ children }],
  });
  const blob = await Packer.toBlob(doc);
  downloadBlob(blob, `${dosyaAdiTemizle(filename || belgeAdi)}.docx`);
}

// ============================ XLSX ============================

/**
 * sheets: [{ name, rows: [[...]] }]  — her sayfaya antet satırları eklenir.
 */
export function exportXlsx({ abd, belgeAdi, sheets = [], imzalar = [], filename }) {
  const wb = XLSX.utils.book_new();
  const baslik = [
    [KURUM.ust],
    [KURUM.alt],
    [belgeAdi],
    [`Anabilim Dalı: ${abd || '-'}`],
    [],
  ];
  const imzaBlok = [
    [],
    ['İmza Blokları'],
    ...(imzalar || []).flatMap((im) => [
      [`${im.rol}:`, im.ad || ''],
      ['İmza:', '', 'Tarih:', im.tarih || ''],
      [],
    ]),
  ];
  for (const s of sheets) {
    const aoa = [...baslik, ...(s.rows || []), ...imzaBlok];
    const ws = XLSX.utils.aoa_to_sheet(aoa);
    ws['!cols'] = (s.rows?.[0] || []).map(() => ({ wch: 22 }));
    XLSX.utils.book_append_sheet(wb, ws, (s.name || 'Sayfa').slice(0, 31));
  }
  XLSX.writeFile(wb, `${dosyaAdiTemizle(filename || belgeAdi)}.xlsx`);
}

// ============================ A4 PDF (Yazdırma) ============================

function imzaHtml(imzalar) {
  return `
    <div class="imzalar">
      <div class="imza-baslik">İmza Blokları</div>
      <div class="imza-grid">
        ${(imzalar || [])
          .map(
            (im) => `
          <div class="imza-kutu">
            <div><b>${im.rol}:</b></div>
            <div>Ad Soyad / Unvan: ${im.ad || '…………………………'}</div>
            <div>İmza: …………………………</div>
            <div>Tarih: ${im.tarih || '……./……./……..'}</div>
          </div>`
          )
          .join('')}
      </div>
    </div>`;
}

/**
 * A4 baskı görünümü açar (kullanıcı "PDF olarak kaydet" seçeneğiyle indirir).
 */
export function printA4({ abd, belgeAdi, html = '', imzalar = [] }) {
  const iframe = document.createElement('iframe');
  iframe.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;';
  document.body.appendChild(iframe);
  const doc = iframe.contentWindow.document;
  doc.open();
  doc.write(`<!doctype html><html lang="tr"><head><meta charset="utf-8">
    <title>${belgeAdi}</title>
    <style>
      @page { size: A4; margin: 18mm 16mm; }
      * { box-sizing: border-box; }
      body { font-family: 'Times New Roman', serif; color:#111; margin:0; font-size: 12pt; }
      .antet { text-align:center; border-bottom: 2.5px solid #8B1D24; padding-bottom: 8px; margin-bottom: 6px; }
      .antet .ust { font-size: 14pt; font-weight: 700; letter-spacing: .3px; }
      .antet .alt { font-size: 13pt; font-weight: 700; }
      .belge { text-align:center; font-size: 13pt; font-weight:700; margin: 10px 0 4px; }
      .abd { text-align:center; font-style: italic; margin-bottom: 14px; }
      table { width:100%; border-collapse: collapse; margin: 10px 0; font-size: 10.5pt; }
      th, td { border: 1px solid #444; padding: 5px 7px; text-align: left; }
      th { background:#eef2f7; }
      .imzalar { margin-top: 30px; }
      .imza-baslik { font-weight: 700; margin-bottom: 10px; }
      .imza-grid { display:flex; flex-wrap:wrap; gap: 24px; }
      .imza-kutu { width: 45%; min-width: 240px; margin-top: 14px; line-height: 1.9; }
      .not { font-size: 10pt; color:#444; margin-top: 16px; }
    </style></head><body>
    <div class="antet">
      <div class="ust">${KURUM.ust}</div>
      <div class="alt">${KURUM.alt}</div>
    </div>
    <div class="belge">${belgeAdi}</div>
    <div class="abd">Anabilim Dalı: ${abd || '-'}</div>
    ${html}
    ${imzaHtml(imzalar)}
  </body></html>`);
  doc.close();
  setTimeout(() => {
    iframe.contentWindow.focus();
    iframe.contentWindow.print();
    setTimeout(() => iframe.remove(), 1500);
  }, 250);
}

/** HTML tablo kolaylaştırıcı (printA4 içeriği için). */
export function htmlTable(rows, headerRow = true) {
  if (!rows || !rows.length) return '<p>Veri yok.</p>';
  const head = headerRow
    ? `<tr>${rows[0].map((c) => `<th>${c ?? ''}</th>`).join('')}</tr>`
    : '';
  const body = (headerRow ? rows.slice(1) : rows)
    .map((r) => `<tr>${r.map((c) => `<td>${c ?? ''}</td>`).join('')}</tr>`)
    .join('');
  return `<table>${head}${body}</table>`;
}
