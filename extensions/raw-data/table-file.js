/* Builds an Excel or CSV file in the browser, page by page, so that a large table never has to be one long text.
 *   const f = TableFile.create('xlsx' | 'csv', { columns: [{ name, type }], about: () => [[label, value], …], sheet: 'Data' });
 *   await f.add(rows);              rows = arrays of plain values (string, number, boolean, Date, null)
 *   const blob = await f.finish();
 * type: string | int | float | bool | date | date-time. Dates are taken as they read in UTC, which is how Tableau hands them over.
 * No library: an .xlsx is a ZIP with a few XML files, and the browser itself can compress.
 */
(function (root) {
  'use strict';
  const enc = new TextEncoder(); const EPOCH = Date.UTC(1899, 11, 30); const MAX_TEXT = 32767; // Excel's own limits
  const xml = (s) => { const t = s.length > MAX_TEXT ? s.slice(0, MAX_TEXT) : s; return /[&<>\u0000-\u001f\ufffe\uffff]/.test(t) ? t.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;') : t; };
  const attr = (s) => xml(String(s)).replace(/"/g, '&quot;');
  const letters = (i) => { let s = ''; for (let n = i + 1; n; n = Math.floor((n - 1) / 26)) s = String.fromCharCode(65 + (n - 1) % 26) + s; return s; };
  const asDate = (v) => (v instanceof Date ? v : typeof v === 'string' && /^\d{4}-\d{2}-\d{2}/.test(v) ? new Date(/[zZ]|[+-]\d\d:?\d\d$/.test(v) ? v : v.slice(0, 10) + 'T' + (v.slice(11, 19) || '00:00:00') + 'Z') : null);
  const isoText = (d, type) => (type === 'date' ? d.toISOString().slice(0, 10) : d.toISOString().slice(0, 19).replace('T', ' '));

  // ---------------------------------------------------------------- ZIP
  const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  function entry (name) { // one file in the ZIP, written in pieces
    const e = { name: enc.encode(name), crc: 0xffffffff, size: 0, packed: 0, parts: [], method: typeof CompressionStream === 'function' ? 8 : 0 };
    let writer = null; let reading = null;
    if (e.method) {
      let s; try { s = new CompressionStream('deflate-raw'); } catch (err) { e.method = 0; }
      if (s) { writer = s.writable.getWriter(); const r = s.readable.getReader(); reading = (async () => { for (;;) { const { done, value } = await r.read(); if (done) return; e.parts.push(value); e.packed += value.length; } })(); }
    }
    e.write = async (text) => {
      const b = enc.encode(text); let c = e.crc; for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 255] ^ (c >>> 8); e.crc = c >>> 0; e.size += b.length;
      if (writer) await writer.write(b); else { e.parts.push(b); e.packed += b.length; }
    };
    e.end = async () => { if (writer) { await writer.close(); await reading; } e.crc = (e.crc ^ 0xffffffff) >>> 0; return e; };
    return e;
  }
  function zip (entries, mime) {
    const out = []; const central = []; let at = 0; const now = new Date(); const time = (now.getHours() << 11) | (now.getMinutes() << 5) | (now.getSeconds() >> 1); const date = ((now.getFullYear() - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate();
    entries.forEach((e) => {
      const common = (v, o) => { v.setUint16(o, 20, true); v.setUint16(o + 2, 0x0800, true); v.setUint16(o + 4, e.method, true); v.setUint16(o + 6, time, true); v.setUint16(o + 8, date, true); v.setUint32(o + 10, e.crc, true); v.setUint32(o + 14, e.packed, true); v.setUint32(o + 18, e.size, true); v.setUint16(o + 22, e.name.length, true); };
      const h = new DataView(new ArrayBuffer(30)); h.setUint32(0, 0x04034b50, true); common(h, 4); out.push(h.buffer, e.name, ...e.parts);
      const c = new DataView(new ArrayBuffer(46)); c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); common(c, 6); c.setUint32(42, at, true); central.push(c.buffer, e.name);
      at += 30 + e.name.length + e.packed;
    });
    const size = central.reduce((n, x) => n + x.byteLength, 0); const z = new DataView(new ArrayBuffer(22)); z.setUint32(0, 0x06054b50, true); z.setUint16(8, entries.length, true); z.setUint16(10, entries.length, true); z.setUint32(12, size, true); z.setUint32(16, at, true);
    return new Blob([...out, ...central, z.buffer], { type: mime });
  }

  // ---------------------------------------------------------------- Excel
  const STYLES = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><numFmts count="2"><numFmt numFmtId="164" formatCode="yyyy\\-mm\\-dd"/><numFmt numFmtId="165" formatCode="yyyy\\-mm\\-dd\\ hh:mm:ss"/></numFmts><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFEDEFF4"/></patternFill></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="4"><xf xfId="0"/><xf numFmtId="164" applyNumberFormat="1" xfId="0"/><xf numFmtId="165" applyNumberFormat="1" xfId="0"/><xf fontId="1" fillId="2" applyFont="1" applyFill="1" xfId="0"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>';
  const HEAD = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'; const NS = 'xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"';
  const text = (ref, s, style) => `<c r="${ref}"${style ? ` s="${style}"` : ''} t="inlineStr"><is><t xml:space="preserve">${xml(s)}</t></is></c>`;
  function xlsx (opt) {
    const cols = opt.columns; const L = cols.map((c, i) => letters(i)); const sheet = entry('xl/worksheets/sheet1.xml'); let n = 0;
    const widthOf = (v, c) => (v === null || v === undefined ? 0 : v instanceof Date ? (c.type === 'date' ? 10 : 19) : String(v).length);
    async function start (rows) {
      const w = cols.map((c, i) => Math.min(48, Math.max(c.name.length + 3, ...rows.slice(0, 200).map((r) => widthOf(r[i], c))) + 1));
      await sheet.write(`${HEAD}<worksheet ${NS}><sheetViews><sheetView workbookViewId="0" tabSelected="1"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${w.map((x, i) => `<col min="${i + 1}" max="${i + 1}" width="${x}" customWidth="1"/>`).join('')}</cols><sheetData><row r="1">${cols.map((c, i) => text(L[i] + 1, c.name, 3)).join('')}</row>`);
      n = 1;
    }
    function cell (v, i, r) {
      if (v === null || v === undefined || v === '') return ''; const t = cols[i].type; const ref = L[i] + r;
      if (t === 'date' || t === 'date-time') { const d = asDate(v); if (d && !isNaN(d) && d.getTime() >= EPOCH + 864e5) return `<c r="${ref}" s="${t === 'date' ? 1 : 2}"><v>${+((d.getTime() - EPOCH) / 864e5).toFixed(10)}</v></c>`; if (d && !isNaN(d)) return text(ref, isoText(d, t)); }
      // a number with more than 15 digits would lose its end in Excel: it stays text
      if (typeof v === 'number') return !isFinite(v) ? '' : Number.isInteger(v) && Math.abs(v) >= 1e15 ? text(ref, String(v)) : `<c r="${ref}"><v>${v}</v></c>`;
      if (typeof v === 'boolean') return `<c r="${ref}" t="b"><v>${v ? 1 : 0}</v></c>`;
      return text(ref, v instanceof Date ? isoText(v, 'date-time') : String(v));
    }
    return {
      async add (rows) {
        if (!n) await start(rows);
        for (let at = 0; at < rows.length; at += 2000) { const out = []; for (const row of rows.slice(at, at + 2000)) { n++; let s = `<row r="${n}">`; for (let i = 0; i < cols.length; i++) s += cell(row[i], i, n); out.push(s + '</row>'); } await sheet.write(out.join('')); }
      },
      async finish () {
        if (!n) await start([]); const last = `${L[L.length - 1]}${n}`;
        await sheet.write(`</sheetData><autoFilter ref="A1:${last}"/></worksheet>`); await sheet.end();
        const one = async (name, s) => { const e = entry(name); await e.write(HEAD + s); return e.end(); }; const about = (opt.about && opt.about()) || []; const two = about.length > 0; const R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships'; const P = 'http://schemas.openxmlformats.org/package/2006'; const CT = 'application/vnd.openxmlformats-officedocument.spreadsheetml';
        const files = [
          await one('[Content_Types].xml', `<Types xmlns="${P}/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="${CT}.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="${CT}.styles+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="${CT}.worksheet+xml"/>${two ? `<Override PartName="/xl/worksheets/sheet2.xml" ContentType="${CT}.worksheet+xml"/>` : ''}</Types>`),
          await one('_rels/.rels', `<Relationships xmlns="${P}/relationships"><Relationship Id="rId1" Type="${R}/officeDocument" Target="xl/workbook.xml"/></Relationships>`),
          await one('xl/workbook.xml', `<workbook ${NS} xmlns:r="${R}"><sheets><sheet name="${attr(opt.sheet || 'Data')}" sheetId="1" r:id="rId1"/>${two ? '<sheet name="About" sheetId="2" r:id="rId2"/>' : ''}</sheets><definedNames><definedName name="_xlnm._FilterDatabase" localSheetId="0" hidden="1">'${attr(opt.sheet || 'Data')}'!$A$1:$${L[L.length - 1]}$${n}</definedName></definedNames></workbook>`),
          await one('xl/_rels/workbook.xml.rels', `<Relationships xmlns="${P}/relationships"><Relationship Id="rId1" Type="${R}/worksheet" Target="worksheets/sheet1.xml"/>${two ? `<Relationship Id="rId2" Type="${R}/worksheet" Target="worksheets/sheet2.xml"/>` : ''}<Relationship Id="rId9" Type="${R}/styles" Target="styles.xml"/></Relationships>`),
          await one('xl/styles.xml', STYLES.replace(HEAD, '')), sheet
        ];
        if (two) files.push(await one('xl/worksheets/sheet2.xml', `<worksheet ${NS}><cols><col min="1" max="1" width="24" customWidth="1"/><col min="2" max="2" width="70" customWidth="1"/></cols><sheetData>${about.map(([k, v], i) => `<row r="${i + 1}">${text('A' + (i + 1), String(k), 3)}${typeof v === 'number' ? `<c r="B${i + 1}"><v>${v}</v></c>` : text('B' + (i + 1), String(v))}</row>`).join('')}</sheetData></worksheet>`));
        return zip(files, `${CT}.sheet`);
      }
    };
  }

  // ---------------------------------------------------------------- CSV (UTF-8 with a mark, so that Excel reads Arabic)
  function csv (opt) {
    const cols = opt.columns; const parts = []; const quote = (s) => (/[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s);
    // a text that begins like a formula would run in Excel: an apostrophe keeps it a text
    const safe = (s) => quote(/^[=+\-@\t\r]/.test(s) && !/^[+-]?[\d.,\s]+$/.test(s) ? "'" + s : s);
    const cell = (v, i) => { if (v === null || v === undefined) return ''; const t = cols[i].type; if (t === 'date' || t === 'date-time' || v instanceof Date) { const d = asDate(v); if (d && !isNaN(d)) return isoText(d, t === 'date' ? 'date' : 'date-time'); } return typeof v === 'number' ? (isFinite(v) ? String(v) : '') : safe(String(v)); };
    parts.push('\ufeff' + cols.map((c) => safe(c.name)).join(',') + '\r\n');
    return { async add (rows) { if (rows.length) parts.push(new Blob([rows.map((r) => cols.map((c, i) => cell(r[i], i)).join(',')).join('\r\n') + '\r\n'])); }, async finish () { return new Blob(parts, { type: 'text/csv;charset=utf-8' }); } };
  }
  root.TableFile = { create: (kind, opt) => (kind === 'csv' ? csv(opt) : xlsx(opt)) };
})(typeof window === 'undefined' ? globalThis : window);
