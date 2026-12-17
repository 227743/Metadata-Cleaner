'use strict';

class CleanError extends Error {
    constructor(code) { super(code); this.code = code; }
}

class Fmt {
    static locale = 'en';

    static date(d) {
        return d instanceof Date && !isNaN(d) && d.getFullYear() > 1970
            ? new Intl.DateTimeFormat(Fmt.locale, { year: 'numeric', month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit' }).format(d) : '';
    }

    static when(s) { return Fmt.date(new Date(s)) || s; }

    static size(n) {
        const [unit, div] = [['gigabyte', 1e9], ['megabyte', 1e6], ['kilobyte', 1e3]].find(([, d]) => n >= d) || ['byte', 1];
        return new Intl.NumberFormat(Fmt.locale, { style: 'unit', unit, unitDisplay: 'short', maximumFractionDigits: 1 }).format(n / div);
    }

    static sizes(from, to) {
        const [unit, div] = [['gigabyte', 1e9], ['megabyte', 1e6], ['kilobyte', 1e3]].find(([, d]) => Math.max(from, to) >= d) || ['byte', 1];
        const f = new Intl.NumberFormat(Fmt.locale, { style: 'unit', unit, unitDisplay: 'short', maximumFractionDigits: 1 });
        const bare = f.formatToParts(from / div).filter(p => p.type !== 'unit').map(p => p.value).join('').trim();
        return [bare, f.format(to / div)];
    }

    static num(n) { return new Intl.NumberFormat(Fmt.locale).format(n); }

    static plural(forms, n) {
        const form = forms[new Intl.PluralRules(Fmt.locale).select(n)] ?? forms.other;
        return form.replace(':count', Fmt.num(n));
    }

    static join(list) { return list.join(Fmt.locale.startsWith('ar') ? '، ' : ', '); }

    static dir(s) { return /[֐-ࣿיִ-﷿ﹰ-﻿]/.test(s) ? 'rtl' : 'ltr'; }

    static printable(s) { return s.replace(/[^\x20-\x7e]+/g, ' ').replace(/\s+/g, ' ').trim(); }
}

class Mark {
    static text = '';

    static is(value) { return !!Mark.text && value === Mark.text; }
}

class Bin {
    static async read(blob, start = 0, end = blob.size) { return new Uint8Array(await blob.slice(start, end).arrayBuffer()); }
    static view(b) { return new DataView(b.buffer, b.byteOffset, b.byteLength); }
    static latin(b) { let s = ''; for (let i = 0; i < b.length; i++) s += String.fromCharCode(b[i]); return s; }
    static utf8(b) { return new TextDecoder().decode(b).replace(/\0/g, '').trim(); }
    static utf16(b) { return new TextDecoder('utf-16le').decode(b).replace(/\0/g, '').trim(); }
    static hex(b) { return [...b].map(x => x.toString(16).padStart(2, '0')).join(''); }

    static join(parts) {
        const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
        let at = 0;
        for (const p of parts) { out.set(p, at); at += p.length; }
        return out;
    }

    static crc32(b) {
        let crc = 0xffffffff;
        for (let n = 0; n < b.length; n++) {
            let c = (crc ^ b[n]) & 0xff;
            for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
            crc = (crc >>> 8) ^ c;
        }
        return (crc ^ 0xffffffff) >>> 0;
    }

    static count(b, word) {
        const codes = [...word].map(c => c.charCodeAt(0));
        let n = 0;
        for (let i = b.indexOf(codes[0]); i !== -1; i = b.indexOf(codes[0], i + 1)) {
            if (codes.every((c, j) => b[i + j] === c)) n++;
        }
        return n;
    }

    static patch(blob, patches, type) {
        const parts = [];
        let at = 0;
        for (const p of patches.sort((a, b) => a.at - b.at)) {
            parts.push(blob.slice(at, p.at), p.bytes);
            at = p.at + p.bytes.length;
        }
        parts.push(blob.slice(at));
        return new Blob(parts, { type });
    }
}

class Xmp {
    static LIMIT = 80;
    static SKIP = /^(xmlns|rdf:|x:|xml:lang$)/;

    static decode(s) {
        return s.replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
            .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(+d))
            .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&');
    }

    static read(text) {
        const rows = [], stack = [];
        const local = n => n.split(':').pop();
        const prop = () => [...stack].reverse().find(n => !/^(rdf|x):/.test(n));
        const add = (label, value) => {
            value = Xmp.decode(value).trim();
            if (value && rows.length < Xmp.LIMIT && !rows.some(r => r.label === label && r.v === value)) rows.push({ label, v: value });
        };
        for (const m of text.matchAll(/<(\/?)([\w:.-]+)((?:\s+[\w:.-]+\s*=\s*(?:"[^"]*"|'[^']*'))*)\s*(\/?)>|([^<]+)/g)) {
            if (m[5] !== undefined) {
                const p = prop();
                if (p) add(local(p), m[5]);
                continue;
            }
            const [, close, name, attrs, self] = m;
            if (close) {
                const i = stack.lastIndexOf(name);
                if (i !== -1) stack.length = i;
                continue;
            }
            const p = prop();
            for (const a of attrs.matchAll(/([\w:.-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)) {
                if (!Xmp.SKIP.test(a[1])) add(p ? `${local(p)} › ${local(a[1])}` : local(a[1]), a[2] ?? a[3]);
            }
            if (!self) stack.push(name);
        }
        return rows.length ? { k: 'xmp', rows } : null;
    }
}

class Iptc {
    static NAMES = { 5: 'Object name', 15: 'Category', 20: 'Supplemental category', 25: 'Keywords', 40: 'Special instructions', 55: 'Date created', 60: 'Time created', 62: 'Digital creation date', 65: 'Originating program', 80: 'By-line', 85: 'By-line title', 90: 'City', 92: 'Sub-location', 95: 'Province/State', 100: 'Country code', 101: 'Country', 103: 'Transmission reference', 105: 'Headline', 110: 'Credit', 115: 'Source', 116: 'Copyright notice', 118: 'Contact', 120: 'Caption', 122: 'Caption writer' };

    static records(d) {
        const rows = [];
        let p = 0;
        while (p + 5 <= d.length && d[p] === 0x1c) {
            const len = (d[p + 3] << 8) | d[p + 4];
            if (len & 0x8000) break;
            const name = d[p + 1] === 2 && Iptc.NAMES[d[p + 2]];
            const value = Bin.utf8(d.subarray(p + 5, p + 5 + len));
            if (name && value) rows.push({ label: name, v: value });
            p += 5 + len;
        }
        return rows;
    }

    static photoshop(b) {
        const found = [], v = Bin.view(b);
        let p = 0;
        while (p + 12 <= b.length && Bin.latin(b.subarray(p, p + 4)) === '8BIM') {
            const id = v.getUint16(p + 4), name = b[p + 6], q = p + 7 + name + ((name + 1) & 1);
            if (q + 4 > b.length) break;
            const size = v.getUint32(q), data = b.subarray(q + 4, q + 4 + size);
            if (id === 0x0404) {
                const rows = Iptc.records(data);
                if (rows.length) found.push({ k: 'iptc', rows });
            }
            if ((id === 0x040c || id === 0x0409) && data.length > 28 && data[28] === 0xff && data[29] === 0xd8) {
                found.push({ k: 'thumbnail', v: Fmt.size(data.length - 28), media: [{ type: 'image', bytes: data.subarray(28), compare: true }] });
            }
            p = q + 4 + size + (size & 1);
        }
        return found;
    }
}

class Exif {
    static TEXT = { 0x010e: 'description', 0x0131: 'software', 0x013b: 'author', 0x8298: 'copyright', 0xa430: 'owner', 0xa431: 'serial', 0xa434: 'lens', 0xa420: 'doc_id', 0x9c9b: 'title', 0x9c9c: 'comment', 0x9c9d: 'author', 0x9c9e: 'keywords', 0x9c9f: 'subject' };
    static DATES = { 0x9003: ['taken', 0x9011], 0x0132: ['modified', 0x9010] };
    static SIZES = [0, 1, 1, 2, 4, 8, 1, 1, 2, 4, 8, 4, 8];

    static read(t) {
        if (!t || t.length < 8) return null;
        const le = t[0] === 0x49, v = Bin.view(t);
        if (v.getUint16(2, le) !== 42) return null;
        const u16 = o => v.getUint16(o, le), u32 = o => v.getUint32(o, le);
        const vals = {}, gps = {}, thumb = {}, seen = new Set();
        let orientation = 1;

        const value = (type, count, at, size) => {
            if (type === 2) return Bin.latin(t.subarray(at, at + size)).replace(/\0/g, '').trim();
            if (type === 3) return u16(at);
            if (type === 4) return u32(at);
            if (type === 5 || type === 10) return Array.from({ length: count }, (_, i) => (type === 10 ? v.getInt32(at + i * 8, le) : u32(at + i * 8)) / (u32(at + i * 8 + 4) || 1));
            return t.subarray(at, at + size);
        };
        const ifd = (off, onTag) => {
            if (!off || seen.has(off) || off + 2 > t.length) return 0;
            seen.add(off);
            const n = u16(off);
            for (let i = 0; i < n; i++) {
                const e = off + 2 + i * 12;
                if (e + 12 > t.length) return 0;
                const type = u16(e + 2), count = u32(e + 4), size = (Exif.SIZES[type] || 1) * count;
                const at = size > 4 ? u32(e + 8) : e + 8;
                if (at + size <= t.length) onTag(u16(e), type, count, at, size);
            }
            const next = off + 2 + n * 12;
            return next + 4 <= t.length ? u32(next) : 0;
        };
        const tag = (id, type, count, at, size) => {
            if (id === 0x8769) ifd(u32(at), tag);
            else if (id === 0x8825) ifd(u32(at), (g, ...rest) => { gps[g] = value(...rest); });
            else if (id === 0x0112) orientation = u16(at);
            else if (id === 0x927c) vals.makernote = size;
            else vals[id] = value(type, count, at, size);
        };
        const next = ifd(u32(4), tag);
        if (next) ifd(next, (id, ...rest) => { if (id === 0x0201 || id === 0x0202) thumb[id] = value(...rest); });

        const found = [];
        const str = x => typeof x === 'string' ? x : x instanceof Uint8Array ? Bin.utf16(x) : '';
        const make = str(vals[0x010f]), model = str(vals[0x0110]);
        if (make || model) found.push({ k: 'camera', v: model.toLowerCase().startsWith(make.toLowerCase()) ? model : `${make} ${model}`.trim() });
        if (Array.isArray(gps[2]) && Array.isArray(gps[4])) {
            const deg = (d, ref) => (d[0] + (d[1] || 0) / 60 + (d[2] || 0) / 3600) * (/^[SW]/.test(ref || '') ? -1 : 1);
            const rows = [];
            if (Array.isArray(gps[6])) rows.push({ label: 'Altitude', v: `${Math.round(gps[6][0] * (gps[5] instanceof Uint8Array && gps[5][0] === 1 ? -1 : 1))} m` });
            if (Array.isArray(gps[17])) rows.push({ label: 'Direction', v: `${Math.round(gps[17][0])}°` });
            if (typeof gps[29] === 'string' && gps[29]) rows.push({ label: 'GPS date', v: gps[29].replace(/:/g, '-') });
            found.push({ k: 'location', v: `${deg(gps[2], gps[1]).toFixed(5)}, ${deg(gps[4], gps[3]).toFixed(5)}`, rows });
        }
        for (const [id, [k, offset]] of Object.entries(Exif.DATES)) {
            const m = /^(\d{4}):(\d\d):(\d\d) (\d\d):(\d\d):(\d\d)/.exec(str(vals[id]));
            const d = m && Fmt.date(new Date(m[1], m[2] - 1, m[3], m[4], m[5], m[6]));
            if (d) found.push({ k, v: str(vals[offset]) ? `${d} (UTC${str(vals[offset])})` : d });
        }
        for (const [id, k] of Object.entries(Exif.TEXT)) {
            const s = str(vals[id]);
            if (s) found.push({ k, v: s });
        }
        const off = thumb[0x0201], len = thumb[0x0202];
        if (off && len && off + len <= t.length) found.push({ k: 'thumbnail', v: Fmt.size(len), media: t[off] === 0xff && t[off + 1] === 0xd8 ? [{ type: 'image', bytes: t.subarray(off, off + len), compare: true }] : [] });
        if (vals.makernote) found.push({ k: 'makernote', v: Fmt.size(vals.makernote) });
        return { found, orientation };
    }

    static tiff(orientation = 1, text = '') {
        const str = text ? new TextEncoder().encode(`${text}\0`) : null;
        const entries = [];
        if (orientation > 1 && orientation <= 8) entries.push({ tag: 0x0112, type: 3, count: 1, short: orientation });
        if (str) entries.push({ tag: 0x0131, type: 2, count: str.length, bytes: str });
        const ifd = 2 + entries.length * 12 + 4, out = new Uint8Array(8 + ifd + (str?.length || 0)), v = Bin.view(out);
        out.set([0x4d, 0x4d, 0, 0x2a]);
        v.setUint32(4, 8);
        v.setUint16(8, entries.length);
        let data = 8 + ifd;
        entries.forEach((e, i) => {
            const at = 10 + i * 12;
            v.setUint16(at, e.tag);
            v.setUint16(at + 2, e.type);
            v.setUint32(at + 4, e.count);
            if (e.bytes && e.bytes.length > 4) { v.setUint32(at + 8, data); out.set(e.bytes, data); data += e.bytes.length; }
            else if (e.bytes) out.set(e.bytes, at + 8);
            else v.setUint16(at + 8, e.short);
        });
        return out;
    }
}

class Jpeg {
    static is(b) { return b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff; }

    static segments(b) {
        const list = [];
        let i = 2, scan = false;
        while (i + 1 < b.length) {
            if (b[i] !== 0xff) { if (!scan) break; i++; continue; }
            const m = b[i + 1];
            if (m === 0xff) { i++; continue; }
            if (m === 0x00 || m === 0x01 || (m >= 0xd0 && m <= 0xd7)) { i += 2; continue; }
            if (m === 0xd9) return { list, end: i + 2 };
            if (i + 4 > b.length) break;
            const end = i + 2 + ((b[i + 2] << 8) | b[i + 3]);
            list.push({ m, start: i, end, id: Bin.latin(b.subarray(i + 4, Math.min(end, i + 36))) });
            if (m === 0xda) scan = true;
            i = end;
        }
        return { list, end: b.length };
    }

    static junk({ m, id }) {
        if (m === 0xfe) return true;
        if (m < 0xe0 || m > 0xef) return false;
        if (m === 0xe0) return !id.startsWith('JFIF\0');
        if (m === 0xe2) return !id.startsWith('ICC_PROFILE');
        if (m === 0xee) return !id.startsWith('Adobe');
        return true;
    }

    static inspect(b) {
        const { list, end } = Jpeg.segments(b), found = [], other = [];
        let orientation = 1;
        for (const s of list) {
            const body = b.subarray(s.start + 4, s.end);
            if (s.m === 0xe1 && s.id.startsWith('Exif\0')) {
                const exif = Exif.read(body.subarray(6));
                if (exif) { found.push(...exif.found); orientation = exif.orientation; }
            }
            else if (s.m === 0xe1 && s.id.startsWith('http://ns.adobe.com/x')) { const x = Xmp.read(Bin.utf8(body)); if (x) found.push(x); }
            else if (s.m === 0xed && s.id.startsWith('Photoshop')) {
                const ps = Iptc.photoshop(body.subarray(body.indexOf(0) + 1));
                if (ps.length) found.push(...ps); else other.push({ label: 'APP13', v: 'Photoshop' });
            }
            else if (s.m === 0xeb) found.push({ k: 'c2pa', v: Fmt.size(s.end - s.start) });
            else if (s.m === 0xfe) found.push({ k: 'comment', v: Bin.utf8(body) });
            else if (s.m === 0xe2 && s.id.startsWith('MPF')) continue;
            else if (Jpeg.junk(s)) other.push({ label: `APP${s.m - 0xe0}`, v: Fmt.printable(s.id) || Fmt.size(s.end - s.start) });
        }
        const rest = b.subarray(end);
        if (rest.some(x => x !== 0)) found.push({ k: 'extra_images', v: Fmt.size(rest.length), media: rest[0] === 0xff && rest[1] === 0xd8 ? [{ type: 'image', bytes: rest }] : [] });
        if (other.length) found.push({ k: 'app_data', rows: other });
        return { found, orientation, list, end };
    }

    static clean(b, mark = '', keepOrientation = true) {
        const { list, end, orientation } = Jpeg.inspect(b);
        const parts = [b.subarray(0, 2)];
        const turn = keepOrientation && orientation > 1 && orientation <= 8 ? orientation : 1;
        if (turn > 1 || mark) {
            const exif = Bin.join([Uint8Array.of(0x45, 0x78, 0x69, 0x66, 0, 0), Exif.tiff(turn, mark)]);
            parts.push(Uint8Array.of(0xff, 0xe1, (exif.length + 2) >> 8, (exif.length + 2) & 255), exif);
        }
        let at = 2;
        for (const s of list) if (Jpeg.junk(s)) { parts.push(b.subarray(at, s.start)); at = s.end; }
        parts.push(b.subarray(at, end));
        return Bin.join(parts);
    }
}

class Png {
    static DROP = ['tEXt', 'zTXt', 'iTXt', 'eXIf', 'tIME', 'caBX'];
    static inflate = null;

    static is(b) { return b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47; }

    static chunks(b) {
        const v = Bin.view(b), list = [];
        let i = 8;
        while (i + 12 <= b.length) {
            const len = v.getUint32(i), end = i + 12 + len;
            if (end > b.length) break;
            const type = Bin.latin(b.subarray(i + 4, i + 8));
            list.push({ type, start: i, end, data: b.subarray(i + 8, i + 8 + len) });
            i = end;
            if (type === 'IEND') break;
        }
        return list;
    }

    static unpack(data, compressed) {
        if (!compressed) return Bin.utf8(data);
        try { return Png.inflate ? Bin.utf8(Png.inflate(data)) : ''; } catch { return ''; }
    }

    static inspect(b) {
        const found = [], texts = [];
        for (const { type, data } of Png.chunks(b)) {
            if (type === 'tEXt' || type === 'zTXt' || type === 'iTXt') {
                const z = data.indexOf(0), key = Bin.latin(data.subarray(0, z));
                let text = '';
                if (type === 'tEXt') text = Bin.utf8(data.subarray(z + 1));
                if (type === 'zTXt') text = Png.unpack(data.subarray(z + 2), true);
                if (type === 'iTXt') {
                    const lang = data.indexOf(0, z + 3), tr = data.indexOf(0, lang + 1);
                    text = Png.unpack(data.subarray(tr + 1), data[z + 1] === 1);
                }
                if (key === 'XML:com.adobe.xmp') { const x = Xmp.read(text); if (x) found.push(x); }
                else texts.push({ label: key, v: text || Fmt.size(data.length) });
            }
            else if (type === 'eXIf') found.push(...(Exif.read(data)?.found || []));
            else if (type === 'tIME' && data.length >= 7) {
                const d = Fmt.date(new Date(Date.UTC((data[0] << 8) | data[1], data[2] - 1, data[3], data[4], data[5], data[6])));
                if (d) found.push({ k: 'modified', v: d });
            }
            else if (type === 'caBX') found.push({ k: 'c2pa', v: Fmt.size(data.length) });
        }
        if (texts.length) found.push({ k: 'text', rows: texts });
        return { found };
    }

    static chunk(type, data) {
        const body = Bin.join([new TextEncoder().encode(type), data]), out = new Uint8Array(body.length + 8), v = Bin.view(out);
        v.setUint32(0, data.length);
        out.set(body, 4);
        v.setUint32(body.length + 4, Bin.crc32(body));
        return out;
    }

    static clean(b, mark = '') {
        const parts = [b.subarray(0, 8)];
        for (const c of Png.chunks(b)) {
            if (Png.DROP.includes(c.type)) continue;
            parts.push(b.subarray(c.start, c.end));
            if (c.type === 'IHDR' && mark) parts.push(Png.chunk('tEXt', new TextEncoder().encode(`Software\0${mark}`)));
        }
        return Bin.join(parts);
    }
}

class Webp {
    static is(b) { return Bin.latin(b.subarray(0, 4)) === 'RIFF' && Bin.latin(b.subarray(8, 12)) === 'WEBP'; }

    static chunks(b) {
        const v = Bin.view(b), list = [];
        let i = 12;
        while (i + 8 <= b.length) {
            const len = v.getUint32(i + 4, true), end = Math.min(b.length, i + 8 + len + (len & 1));
            list.push({ type: Bin.latin(b.subarray(i, i + 4)), start: i, end, data: b.subarray(i + 8, Math.min(b.length, i + 8 + len)) });
            i = end;
        }
        return list;
    }

    static inspect(b) {
        const found = [];
        for (const { type, data } of Webp.chunks(b)) {
            if (type === 'EXIF') found.push(...(Exif.read(Bin.latin(data.subarray(0, 4)) === 'Exif' ? data.subarray(6) : data)?.found || []));
            if (type === 'XMP ') { const x = Xmp.read(Bin.utf8(data)); if (x) found.push(x); }
        }
        return { found };
    }

    static canvas(chunks) {
        const c = chunks.find(x => x.type === 'VP8 ' || x.type === 'VP8L'), d = c?.data;
        if (!d) return null;
        if (c.type === 'VP8 ' && d.length >= 10) return { w: ((d[7] << 8) | d[6]) & 0x3fff, h: ((d[9] << 8) | d[8]) & 0x3fff, alpha: false };
        if (c.type === 'VP8L' && d.length >= 5 && d[0] === 0x2f) {
            const bits = (d[1] | (d[2] << 8) | (d[3] << 16) | (d[4] << 24)) >>> 0;
            return { w: (bits & 0x3fff) + 1, h: ((bits >>> 14) & 0x3fff) + 1, alpha: !!((bits >>> 28) & 1) };
        }
        return null;
    }

    static clean(b, mark = '') {
        const parts = [b.slice(0, 12)], chunks = Webp.chunks(b);
        let extended = chunks.some(c => c.type === 'VP8X');
        if (mark && !extended) {
            const size = Webp.canvas(chunks);
            if (size) {
                const x = new Uint8Array(18), v = Bin.view(x);
                x.set(new TextEncoder().encode('VP8X'));
                v.setUint32(4, 10, true);
                x[8] = (size.alpha ? 0x10 : 0) | 0x08;
                [size.w - 1, size.h - 1].forEach((n, i) => x.set([n & 255, (n >> 8) & 255, (n >> 16) & 255], 12 + i * 3));
                parts.push(x);
                extended = true;
            }
        }
        for (const c of chunks) {
            if (c.type === 'EXIF' || c.type === 'XMP ') continue;
            const chunk = b.slice(c.start, c.end);
            if (c.type === 'VP8X') chunk[8] = (chunk[8] & ~0x0c) | (mark ? 0x08 : 0);
            parts.push(chunk);
        }
        if (mark && extended) {
            const tiff = Exif.tiff(1, mark), head = new Uint8Array(8);
            head.set(new TextEncoder().encode('EXIF'));
            Bin.view(head).setUint32(4, tiff.length, true);
            parts.push(head, tiff, new Uint8Array(tiff.length & 1));
        }
        const out = Bin.join(parts);
        Bin.view(out).setUint32(4, out.length - 8, true);
        return out;
    }
}

class Images {
    static MEDIA = 12;

    static of(b) { return Jpeg.is(b) ? Jpeg : Png.is(b) ? Png : Webp.is(b) ? Webp : null; }

    static mime(b) { return Jpeg.is(b) ? 'image/jpeg' : Png.is(b) ? 'image/png' : Webp.is(b) ? 'image/webp' : ''; }

    static nested(found) { return found.flatMap(f => f.rows?.length && !f.v ? f.rows : [{ k: f.k, v: f.v || '' }]); }
}

class Bmff {
    static IMAGE_BRANDS = ['heic', 'heix', 'heim', 'heis', 'mif1', 'msf1', 'avif', 'avis'];
    static XMP_UUID = 'be7acfcb97a942e89c71999491e3afac';
    static ATOMS = { '©xyz': 'location', '©mak': 'camera', '©mod': 'camera', '©swr': 'software', '©too': 'software', '©day': 'created', '©ART': 'author', '©aut': 'author', '©nam': 'title', '©cmt': 'comment', '©des': 'description', '©cpy': 'copyright', '©key': 'keywords' };
    static KEYS = { ISO6709: 'location', location: 'location', make: 'camera', model: 'camera', software: 'software', creationdate: 'taken', creation_time: 'taken', encoder: 'software', author: 'author', artist: 'author', description: 'description', comment: 'comment', title: 'title', keywords: 'keywords', copyright: 'copyright' };
    static MOOV_LIMIT = 256e6;

    static is(b) { return ['ftyp', 'moov', 'mdat', 'wide', 'pnot'].includes(Bin.latin(b.subarray(4, 8))); }

    static kind(b) { return Bin.latin(b.subarray(4, 8)) === 'ftyp' && Bmff.IMAGE_BRANDS.includes(Bin.latin(b.subarray(8, 12))) ? 'image' : 'video'; }

    static async boxes(file) {
        const list = [];
        let at = 0;
        while (at + 8 <= file.size) {
            const h = await Bin.read(file, at, Math.min(file.size, at + 24)), v = Bin.view(h);
            let size = v.getUint32(0), head = 8;
            if (size === 1) { if (h.length < 16) break; size = Number(v.getBigUint64(8)); head = 16; }
            else if (size === 0) size = file.size - at;
            if (size < head || at + size > file.size) break;
            list.push({ type: Bin.latin(h.subarray(4, 8)), start: at, end: at + size, head, uuid: Bin.hex(h.subarray(8, 24)) });
            at += size;
        }
        return list;
    }

    static kids(b, from, to) {
        const v = Bin.view(b), list = [];
        let at = from;
        while (at + 8 <= to) {
            let size = v.getUint32(at), head = 8;
            if (size === 1) { size = Number(v.getBigUint64(at + 8)); head = 16; }
            else if (size === 0) size = to - at;
            if (size < head || at + size > to) break;
            list.push({ type: Bin.latin(b.subarray(at + 4, at + 8)), start: at, end: at + size, body: at + head });
            at += size;
        }
        return list;
    }

    static metaKids(b, meta) {
        return Bmff.kids(b, meta.body + (Bin.latin(b.subarray(meta.body + 4, meta.body + 8)) === 'hdlr' ? 0 : 4), meta.end);
    }

    static blank(b, box) {
        b.set([0x66, 0x72, 0x65, 0x65], box.start + 4);
        b.fill(0, box.body, box.end);
    }

    static iso6709(s) {
        const m = /([+-]\d+(?:\.\d+)?)([+-]\d+(?:\.\d+)?)/.exec(s || '');
        return m ? `${(+m[1]).toFixed(5)}, ${(+m[2]).toFixed(5)}` : s;
    }

    static loci(b, a) {
        const v = Bin.view(b), end = b.indexOf(0, a.body + 6), p = (end === -1 ? a.end : end) + 2;
        const name = Bin.utf8(b.subarray(a.body + 6, Math.max(a.body + 6, end)));
        if (p + 8 > a.end) return { k: 'location', v: name };
        return { k: 'location', v: `${(v.getInt32(p + 4) / 65536).toFixed(5)}, ${(v.getInt32(p) / 65536).toFixed(5)}`, rows: name ? [{ label: 'Name', v: name }] : [] };
    }

    static text(b, a) {
        if (Bin.latin(b.subarray(a.body + 4, a.body + 8)) === 'data') return Bin.utf8(b.subarray(a.body + 16, a.end));
        const len = (b[a.body] << 8) | b[a.body + 1];
        return len && a.body + 4 + len <= a.end ? Bin.utf8(b.subarray(a.body + 4, a.body + 4 + len)) : '';
    }

    static entry(k, v) { return { k, v: k === 'location' ? Bmff.iso6709(v) : k === 'taken' || k === 'created' ? Fmt.when(v) : v }; }

    static keys(b, meta, found, other) {
        const v = Bin.view(b), kids = Bmff.metaKids(b, meta);
        const keys = kids.find(k => k.type === 'keys'), ilst = kids.find(k => k.type === 'ilst'), names = [];
        if (keys) {
            let p = keys.body + 8;
            for (let i = 0, n = v.getUint32(keys.body + 4); i < n && p + 8 <= keys.end; i++) {
                const size = v.getUint32(p);
                if (size < 8) break;
                names.push(Bin.latin(b.subarray(p + 8, p + size)));
                p += size;
            }
        }
        if (!ilst) return;
        for (const item of Bmff.kids(b, ilst.body, ilst.end)) {
            const name = keys ? names[v.getUint32(item.start + 4) - 1] || '' : item.type;
            const data = Bmff.kids(b, item.body, item.end).find(d => d.type === 'data');
            if (!data) continue;
            const value = (v.getUint32(data.body) & 0xffffff) === 1 ? Bin.utf8(b.subarray(data.body + 8, data.end)) : Fmt.size(data.end - data.body - 8);
            const k = Bmff.KEYS[name.split('.').pop()] ?? Bmff.ATOMS[name];
            if (k) found.push(Bmff.entry(k, value));
            else other.push({ label: name, v: value });
        }
    }

    static uuid(b, box, found, other) {
        const id = Bin.hex(b.subarray(box.body, box.body + 16));
        const xmp = id === Bmff.XMP_UUID && Xmp.read(Bin.utf8(b.subarray(box.body + 16, box.end)));
        if (xmp) found.push(xmp);
        else other.push({ label: 'uuid', v: `${id} · ${Fmt.size(box.end - box.start)}` });
    }

    static movie(m, head, found, other, clean) {
        const v = Bin.view(m);
        const walk = (from, to) => {
            for (const c of Bmff.kids(m, from, to)) {
                if (c.type === 'trak' || c.type === 'mdia') walk(c.body, c.end);
                else if (c.type === 'mvhd' || c.type === 'tkhd' || c.type === 'mdhd') {
                    const wide = m[c.body] === 1, created = wide ? Number(v.getBigUint64(c.body + 4)) : v.getUint32(c.body + 4);
                    const d = c.type === 'mvhd' && created ? Fmt.date(new Date((created - 2082844800) * 1000)) : '';
                    if (d) found.push({ k: 'created', v: d });
                    if (clean) m.fill(0, c.body + 4, c.body + (wide ? 20 : 12));
                }
                else if (c.type === 'udta' || c.type === 'meta' || c.type === 'uuid') {
                    if (c.type === 'meta') Bmff.keys(m, c, found, other);
                    if (c.type === 'uuid') Bmff.uuid(m, c, found, other);
                    if (c.type === 'udta') for (const a of Bmff.kids(m, c.body, c.end)) {
                        if (a.type === 'meta') Bmff.keys(m, a, found, other);
                        else if (Bmff.ATOMS[a.type]) found.push(Bmff.entry(Bmff.ATOMS[a.type], Bmff.text(m, a)));
                        else if (a.type === 'loci') found.push(Bmff.loci(m, a));
                        else if (!['free', 'skip'].includes(a.type)) other.push({ label: a.type, v: Fmt.printable(Bin.latin(m.subarray(a.body, Math.min(a.end, a.body + 120)))) || Fmt.size(a.end - a.body) });
                    }
                    if (clean) {
                        Bmff.blank(m, c);
                        if (!signed && from === head) signed = Bmff.sign(m, c);
                    }
                }
            }
        };
        let signed = false;
        walk(head, m.length);
    }

    static sign(b, box) {
        if (!Mark.text || box.body !== box.start + 8) return false;
        const text = new TextEncoder().encode(Mark.text), atom = 12 + text.length, room = box.end - box.body;
        if (room !== atom && room < atom + 8) return false;
        const v = Bin.view(b);
        b.set([0x75, 0x64, 0x74, 0x61], box.start + 4);
        v.setUint32(box.body, atom);
        b.set([0xa9, 0x74, 0x6f, 0x6f], box.body + 4);
        v.setUint16(box.body + 8, text.length);
        v.setUint16(box.body + 10, 0x55c4);
        b.set(text, box.body + 12);
        const rest = box.body + atom;
        if (rest < box.end) { v.setUint32(rest, box.end - rest); b.set([0x66, 0x72, 0x65, 0x65], rest + 4); }
        return true;
    }

    static items(m) {
        const v = Bin.view(m), kids = Bmff.metaKids(m, Bmff.kids(m, 0, m.length)[0]);
        const iinf = kids.find(k => k.type === 'iinf'), iloc = kids.find(k => k.type === 'iloc'), idat = kids.find(k => k.type === 'idat');
        const items = new Map();
        if (iinf) {
            for (const e of Bmff.kids(m, iinf.body + 4 + (m[iinf.body] === 0 ? 2 : 4), iinf.end)) {
                const ver = m[e.body];
                if (e.type !== 'infe' || ver < 2) continue;
                let p = e.body + 4;
                const id = ver === 2 ? v.getUint16(p) : v.getUint32(p);
                p += (ver === 2 ? 2 : 4) + 2;
                const type = Bin.latin(m.subarray(p, p + 4));
                p = m.indexOf(0, p + 4) + 1;
                const mime = type === 'mime' && p > 0 ? Bin.latin(m.subarray(p, Math.max(p, m.indexOf(0, p)))) : '';
                items.set(id, { type, mime, extents: [] });
            }
        }
        if (iloc) {
            const ver = m[iloc.body];
            let p = iloc.body + 4;
            const num = size => { let x = 0; for (let i = 0; i < size; i++) x = x * 256 + m[p + i]; p += size; return x; };
            const sizes = num(2), os = sizes >> 12, ls = (sizes >> 8) & 15, bs = (sizes >> 4) & 15, is = ver > 0 ? sizes & 15 : 0;
            const count = num(ver < 2 ? 2 : 4);
            for (let i = 0; i < count && p < iloc.end; i++) {
                const item = items.get(num(ver < 2 ? 2 : 4));
                const method = ver > 0 ? num(2) & 15 : 0;
                num(2);
                const base = num(bs);
                for (let j = 0, n = num(2); j < n; j++) {
                    if (is) num(is);
                    const offset = base + num(os), length = num(ls);
                    item?.extents.push({ at: method === 1 ? (idat ? idat.body + offset : -1) : method === 0 ? offset : -1, length, local: method === 1 });
                }
            }
        }
        return [...items.values()];
    }

    static async heif(file, box, found, patches) {
        const m = await Bin.read(file, box.start, box.end);
        for (const item of Bmff.items(m)) {
            const xmp = item.type === 'mime' && /rdf\+xml|xmp/i.test(item.mime);
            if (item.type !== 'Exif' && !xmp) continue;
            const parts = item.extents.filter(e => e.at >= 0 && e.length).map(e => ({ ...e, at: e.local ? box.start + e.at : e.at })).filter(e => e.at + e.length <= file.size);
            if (!parts.length) continue;
            const data = Bin.join(await Promise.all(parts.map(e => Bin.read(file, e.at, e.at + e.length))));
            const blank = new Uint8Array(data.length).fill(xmp ? 0x20 : 0);
            if (xmp) {
                const x = Xmp.read(Bin.utf8(data));
                if (x) found.push(x);
                const empty = new TextEncoder().encode('\u003c?xpacket begin="" id="W5M0MpCehiHzreSzNTczkc9d"?>\u003cx:xmpmeta xmlns:x="adobe:ns:meta/"/>\u003c?xpacket end="w"?>');
                if (empty.length <= data.length) blank.set(empty);
            }
            else {
                const skip = 4 + Bin.view(data).getUint32(0);
                found.push(...(Exif.read(data.subarray(skip))?.found || []));
                const tiff = Exif.tiff(1, Mark.text);
                if (skip + 14 <= data.length) { blank.set(data.subarray(0, skip)); blank.set(skip + tiff.length <= data.length ? tiff : Exif.tiff(), skip); }
            }
            let at = 0;
            for (const e of parts) { patches?.push({ at: e.at, bytes: blank.subarray(at, at + e.length) }); at += e.length; }
        }
    }

    static async run(file, clean) {
        const found = [], other = [], patches = clean ? [] : null;
        for (const box of await Bmff.boxes(file)) {
            if (box.type === 'moov') {
                if (box.end - box.start > Bmff.MOOV_LIMIT) throw new CleanError('too_big');
                const m = await Bin.read(file, box.start, box.end);
                Bmff.movie(m, box.head, found, other, clean);
                patches?.push({ at: box.start, bytes: m });
            }
            else if (box.type === 'meta') await Bmff.heif(file, box, found, patches);
            else if (box.type === 'uuid' || box.type === 'udta') {
                const b = await Bin.read(file, box.start, Math.min(box.end, box.start + 4e6));
                const local = { start: 0, end: b.length, body: box.head };
                if (box.type === 'uuid') Bmff.uuid(b, local, found, other);
                else other.push({ label: 'udta', v: Fmt.printable(Bin.latin(b.subarray(box.head, box.head + 120))) || Fmt.size(box.end - box.start) });
                if (clean) {
                    const bytes = new Uint8Array(box.end - box.start - 4);
                    bytes.set([0x66, 0x72, 0x65, 0x65]);
                    if (box.head === 16) bytes.set(b.subarray(8, 16), 4);
                    patches.push({ at: box.start + 4, bytes });
                }
            }
        }
        if (other.length) found.push({ k: 'app_data', rows: other });
        return { found, blob: clean ? Bin.patch(file, patches, file.type) : null };
    }
}

class Pdf {
    static INFO = { Title: 'title', Author: 'author', Subject: 'subject', Keywords: 'keywords', Creator: 'app', Producer: 'producer', CreationDate: 'created', ModDate: 'modified', Trapped: null };

    static is(b) { return Bin.latin(b.subarray(0, 1024)).includes('%PDF-'); }

    static async open(lib, bytes) {
        try {
            return await lib.PDFDocument.load(bytes, { updateMetadata: false });
        } catch (e) {
            throw new CleanError(e instanceof lib.EncryptedPDFError ? 'locked' : 'broken');
        }
    }

    static text(lib, o) {
        if (o instanceof lib.PDFString || o instanceof lib.PDFHexString || o instanceof lib.PDFName) return o.decodeText().trim();
        return o instanceof lib.PDFNumber || o instanceof lib.PDFBool ? o.toString() : '';
    }

    static date(s) {
        const m = /D:(\d{4})(\d\d)?(\d\d)?(\d\d)?(\d\d)?(\d\d)?/.exec(s);
        return (m && Fmt.date(new Date(m[1], (m[2] || 1) - 1, m[3] || 1, m[4] || 0, m[5] || 0, m[6] || 0))) || s;
    }

    static scan(lib, doc, bytes, clean) {
        const { PDFName, PDFDict, PDFStream, PDFRawStream, PDFArray } = lib;
        const ctx = doc.context, found = [], people = new Set(), xmp = [], apps = [], images = [], photos = [];
        const name = n => PDFName.of(n);

        const info = ctx.lookup(ctx.trailerInfo.Info);
        if (info instanceof PDFDict) {
            for (const [key, val] of info.entries()) {
                const field = key.decodeText(), k = field in Pdf.INFO ? Pdf.INFO[field] : 'custom';
                const text = Pdf.text(lib, ctx.lookup(val));
                if (k && text) found.push({ k, v: k === 'custom' ? `${field}: ${text}` : k === 'created' || k === 'modified' ? Pdf.date(text) : text });
            }
        }
        const id = ctx.lookup(ctx.trailerInfo.ID);
        if (id instanceof PDFArray && id.size()) found.push({ k: 'doc_id', v: id.get(0).toString().replace(/[<>()]/g, '').slice(0, 32) });

        for (const [ref, obj] of ctx.enumerateIndirectObjects()) {
            const dict = obj instanceof PDFDict ? obj : obj instanceof PDFStream ? obj.dict : null;
            if (!dict) continue;
            if (dict.has(name('Metadata'))) {
                const stream = ctx.lookup(dict.get(name('Metadata')));
                try {
                    const x = stream instanceof PDFRawStream && Xmp.read(Bin.utf8(lib.decodePDFRawStream(stream).decode()));
                    xmp.push(...(x ? x.rows : []));
                } catch {}
                if (!xmp.length) xmp.push({ label: 'XMP', v: Fmt.size(stream?.contents?.length || 0) });
                if (clean) dict.delete(name('Metadata'));
            }
            const piece = dict.lookup(name('PieceInfo'));
            if (piece instanceof PDFDict) apps.push({ label: 'PieceInfo', v: piece.keys().map(k => k.decodeText()).join(', ') });
            const modified = Pdf.text(lib, dict.lookup(name('LastModified')));
            if (modified) apps.push({ label: 'LastModified', v: Pdf.date(modified) });
            if (clean) { dict.delete(name('PieceInfo')); dict.delete(name('LastModified')); }
            if (dict.has(name('Subtype')) && dict.has(name('T')) && !dict.has(name('FT'))) {
                const author = Pdf.text(lib, dict.lookup(name('T')));
                if (author) people.add(author);
                if (clean) for (const key of ['T', 'M', 'CreationDate']) dict.delete(name(key));
            }
            const filter = dict.lookup(name('Filter'));
            const jpeg = filter === name('DCTDecode') || (filter instanceof PDFArray && filter.size() === 1 && filter.lookup(0) === name('DCTDecode'));
            if (jpeg && obj instanceof PDFRawStream && Jpeg.is(obj.contents)) {
                const inner = Jpeg.inspect(obj.contents).found;
                if (inner.length) {
                    images.push(...Images.nested(inner));
                    if (photos.length < Images.MEDIA) photos.push({ type: 'image', bytes: obj.contents });
                    if (clean) ctx.assign(ref, PDFRawStream.of(dict, Jpeg.clean(obj.contents, '', false)));
                }
            }
        }

        const versions = Pdf.revisions(bytes);
        if (people.size) found.push({ k: 'people', v: Fmt.join([...people]) });
        if (xmp.length) found.push({ k: 'xmp', rows: xmp.slice(0, Xmp.LIMIT) });
        if (apps.length) found.push({ k: 'app_data', rows: apps });
        if (images.length) found.push({ k: 'images_meta', rows: images, media: photos });
        if (versions.length) found.push({ k: 'old_versions', v: Fmt.num(versions.length), media: versions.map((end, i) => ({ type: 'pdf', bytes: bytes.subarray(0, end), version: i + 1 })) });

        if (clean) {
            ctx.trailerInfo.Info = undefined;
            ctx.trailerInfo.ID = undefined;
            Pdf.collect(lib, ctx);
            if (Mark.text) doc.setProducer(Mark.text);
        }
        return found;
    }

    static revisions(bytes) {
        const ends = [], mark = [0x25, 0x25, 0x45, 0x4f, 0x46];
        for (let i = bytes.indexOf(0x25); i !== -1; i = bytes.indexOf(0x25, i + 1)) {
            if (mark.every((c, j) => bytes[i + j] === c)) ends.push(i + 5);
        }
        ends.pop();
        if (Bin.latin(bytes.subarray(0, 1024)).includes('/Linearized')) ends.shift();
        return ends;
    }

    static collect(lib, ctx) {
        const { PDFRef, PDFDict, PDFArray, PDFStream } = lib;
        const seen = new Set(), stack = [ctx.trailerInfo.Root];
        while (stack.length) {
            const o = stack.pop();
            if (o instanceof PDFRef) {
                if (seen.has(o.tag)) continue;
                seen.add(o.tag);
                stack.push(ctx.lookup(o));
            }
            else if (o instanceof PDFDict) for (const [, val] of o.entries()) stack.push(val);
            else if (o instanceof PDFArray) stack.push(...o.asArray());
            else if (o instanceof PDFStream) stack.push(o.dict);
        }
        for (const [ref] of ctx.enumerateIndirectObjects()) if (!seen.has(ref.tag)) ctx.delete(ref);
    }
}

class Office {
    static TYPES = { 'word/document.xml': 'word', 'xl/workbook.xml': 'excel', 'ppt/presentation.xml': 'powerpoint' };
    static CORE = { creator: 'author', lastModifiedBy: 'last_editor', created: 'created', modified: 'modified', lastPrinted: 'printed', title: 'title', subject: 'subject', keywords: 'keywords', description: 'description', category: 'category', revision: 'revisions', contentStatus: 'status', identifier: 'tag', version: 'tag' };
    static APP = { Company: 'company', Manager: 'manager', Application: 'app', Template: 'template', TotalTime: 'edit_time', HyperlinkBase: 'path' };

    static kind(files) { return Object.entries(Office.TYPES).find(([path]) => files[path])?.[1] || null; }

    static fields(text) {
        const inner = text.replace(/^[\s\S]*?<[\w:]*(?:coreProperties|Properties)\b[^>]*>/, '').replace(/<\/[\w:]*(?:coreProperties|Properties)>[\s\S]*$/, '');
        return [...inner.matchAll(/<([\w:]+)((?:\s[^>]*?)?)>([\s\S]*?)<\/\1>/g)]
            .map(m => ({ name: m[1].split(':').pop(), attrs: m[2], text: Xmp.decode(m[3].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()) }));
    }

    static scrub(path, x, anon) {
        if (path === 'docProps/core.xml') {
            const out = x.replace(/(<[\w:]*coreProperties\b[^>]*[^/]>)[\s\S]*(<\/[\w:]*coreProperties>)/, '$1$2');
            const prefix = (out.match(/<(\w+:)?coreProperties\b/) || [])[1] || '';
            const mark = Mark.text.replace(/&/g, '&amp;').replace(/</g, '&lt;');
            return Mark.text ? out.replace(/(<\/[\w:]*coreProperties>)/, `<${prefix}lastModifiedBy>${mark}</${prefix}lastModifiedBy>$1`) : out;
        }
        if (path === 'docProps/custom.xml') return x.replace(/(<[\w:]*Properties\b[^>]*[^/]>)[\s\S]*(<\/[\w:]*Properties>)/, '$1$2');
        if (path === 'docProps/app.xml') return x.replace(/<(Company|Manager|Template|TotalTime|HyperlinkBase|Application|AppVersion)\b[^>]*?(?:\/>|>[\s\S]*?<\/\1>)/g, '');
        return x
            .replace(/\s(?:w:rsid\w*|w:date|w16du:dateUtc|w:initials)="[^"]*"/g, '')
            .replace(/<w:rsids>[\s\S]*?<\/w:rsids>/g, '')
            .replace(/\b(w:author|w15:author)="[^"]*"/g, `$1="${anon}"`)
            .replace(/<w15:presenceInfo\b[^>]*\/>/g, '')
            .replace(/(<(?:p:cmAuthor|p188:author)\b[^>]*?\s)name="[^"]*"/g, `$1name="${anon}"`)
            .replace(/(<(?:p:cmAuthor|p188:author)\b[^>]*?\s)initials="[^"]*"/g, '$1initials=""')
            .replace(/<author>[^<]*<\/author>/g, `<author>${anon}</author>`)
            .replace(/\bdisplayName="[^"]*"/g, `displayName="${anon}"`)
            .replace(/\buserId="[^"]*"/g, `userId="${anon}"`)
            .replace(/\bproviderId="[^"]*"/g, 'providerId="None"')
            .replace(/<mc:AlternateContent\b[^>]*>\s*<mc:Choice\b[^>]*>\s*<x15ac:absPath\b[^>]*\/>\s*<\/mc:Choice>\s*<\/mc:AlternateContent>/g, '')
            .replace(/<x15ac:absPath\b[^>]*\/>/g, '')
            .replace(/Target="file:[^"]*?([^"/\\]*)"/gi, 'Target="$1"');
    }

    static scan(files, clean, anon) {
        const found = [], dec = path => files[path] && new TextDecoder().decode(files[path]);
        const people = new Set(), accounts = new Set(), paths = new Set(), rsids = new Set(), dates = new Set(), images = [], photos = [];
        let text;

        if ((text = dec('docProps/core.xml'))) for (const { name, text: v } of Office.fields(text)) {
            const k = Office.CORE[name];
            if (k && v) found.push({ k, v: ['created', 'modified', 'printed'].includes(k) ? Fmt.when(v) : k === 'tag' ? `${name}: ${v}` : v });
        }
        if ((text = dec('docProps/app.xml'))) for (const { name, text: v } of Office.fields(text)) {
            const k = Office.APP[name];
            if (k && v && !(k === 'edit_time' && v === '0')) found.push({ k, v: k === 'edit_time' ? Fmt.num(+v) : v });
        }
        if ((text = dec('docProps/custom.xml'))) {
            const rows = Office.fields(text).map(f => ({ label: (f.attrs.match(/\bname="([^"]*)"/) || [])[1] || f.name, v: f.text })).filter(r => r.v);
            if (rows.length) found.push({ k: 'custom', rows });
        }

        for (const [path, data] of Object.entries(files)) {
            if (/\.(xml|rels)$/i.test(path)) {
                const x = new TextDecoder().decode(data);
                for (const m of x.matchAll(/\b(?:w:author|w15:author|displayName)="([^"]*)"|<(?:p:cmAuthor|p188:author)\b[^>]*?\sname="([^"]*)"|<author>([^<]*)<\/author>/g)) people.add(Xmp.decode(m[1] ?? m[2] ?? m[3]).trim());
                for (const m of x.matchAll(/\buserId="([^"]*)"/g)) accounts.add(Xmp.decode(m[1]).trim());
                for (const m of x.matchAll(/<x15ac:absPath\b[^>]*\burl="([^"]*)"|Target="(file:[^"]*)"/gi)) paths.add(Xmp.decode(m[1] ?? m[2]));
                for (const m of x.matchAll(/<w:rsid(?:Root)?\s+w:val="([^"]*)"/g)) rsids.add(m[1]);
                for (const m of x.matchAll(/\s(?:w:date|w16du:dateUtc)="([^"]*)"/g)) dates.add(Fmt.when(m[1]));
                if (clean) {
                    const out = Office.scrub(path, x, anon);
                    if (out !== x) files[path] = new TextEncoder().encode(out);
                }
            } else {
                const image = Images.of(data);
                const inner = image ? image.inspect(data).found : [];
                if (inner.length) {
                    images.push(...Images.nested(inner));
                    if (photos.length < Images.MEDIA) photos.push({ type: 'image', bytes: data });
                    if (clean) files[path] = image.clean(data);
                }
            }
        }

        const named = list => [...list].filter(s => s && s !== anon && s !== 'None');
        if (named(people).length) found.push({ k: 'people', v: Fmt.join(named(people)) });
        if (named(accounts).length) found.push({ k: 'accounts', v: Fmt.join(named(accounts)) });
        for (const p of paths) found.push({ k: 'path', v: p });
        if (rsids.size) found.push({ k: 'rsid', v: [...rsids].join(' · ') });
        if (dates.size) found.push({ k: 'edit_dates', rows: [...dates].map(v => ({ v })) });
        if (images.length) found.push({ k: 'images_meta', rows: images, media: photos });
        return found;
    }
}

class Libs {
    static FILES = { pdf: ['vendor/pdf-lib.min.js', 'PDFLib'], zip: ['vendor/fflate.min.js', 'fflate'] };
    static pending = {};

    static get(name) {
        const [src, global] = Libs.FILES[name];
        if (window[global]) return Promise.resolve(window[global]);
        return Libs.pending[name] ??= new Promise((resolve, reject) => {
            const script = Object.assign(document.createElement('script'), { src });
            script.addEventListener('load', () => resolve(window[global]));
            script.addEventListener('error', () => { delete Libs.pending[name]; script.remove(); reject(new Error(`Could not load ${src}`)); });
            document.head.append(script);
        });
    }

    static prefetch() {
        (window.requestIdleCallback || setTimeout)(() => ['pdf', 'zip'].forEach(n => Libs.get(n).catch(() => {})));
    }
}

class Cleaner {
    static LIMIT = 512e6;

    constructor(anon) { this.anon = anon; }

    seal(result) {
        const marked = result.after.some(f => Mark.is(f.v) || f.rows?.some(r => Mark.is(r.v)));
        const strip = list => list
            .map(f => f.rows ? { ...f, rows: f.rows.filter(r => !Mark.is(r.v)) } : f)
            .filter(f => !Mark.is(f.v) && (!f.rows || f.rows.length || f.v || f.media?.length));
        return { ...result, found: strip(result.found), after: strip(result.after), marked };
    }

    async run(file, step) {
        const head = await Bin.read(file, 0, Math.min(file.size, 1024));
        const image = Images.of(head);
        const big = () => { if (file.size > Cleaner.LIMIT) throw new CleanError('too_big'); };
        const zipLib = async () => { const zip = await Libs.get('zip'); Png.inflate ??= zip.unzlibSync; return zip; };

        if (image) {
            big();
            if (image === Png) await zipLib();
            const bytes = await Bin.read(file);
            const found = image.inspect(bytes).found;
            step('cleaning');
            const out = image.clean(bytes, Mark.text);
            step('checking');
            return this.seal({ kind: 'image', found, after: image.inspect(out).found, blob: new Blob([out], { type: file.type }) });
        }
        if (Bmff.is(head)) {
            const kind = Bmff.kind(head);
            step('cleaning');
            const { found, blob } = await Bmff.run(file, true);
            step('checking');
            return this.seal({ kind, found, after: (await Bmff.run(blob, false)).found, blob });
        }
        if (Pdf.is(head)) {
            big();
            const lib = await Libs.get('pdf'), bytes = await Bin.read(file);
            const doc = await Pdf.open(lib, bytes);
            step('cleaning');
            const found = Pdf.scan(lib, doc, bytes, true);
            const out = await doc.save({ addDefaultPage: false, updateFieldAppearances: false });
            step('checking');
            return this.seal({ kind: 'pdf', found, after: Pdf.scan(lib, await Pdf.open(lib, out), out, false), blob: new Blob([out], { type: 'application/pdf' }) });
        }
        if (head[0] === 0x50 && head[1] === 0x4b) {
            big();
            const zip = await zipLib();
            let files;
            try { files = zip.unzipSync(await Bin.read(file)); } catch { throw new CleanError('broken'); }
            const kind = Office.kind(files);
            if (!kind) throw new CleanError('unsupported');
            step('cleaning');
            const found = Office.scan(files, true, this.anon);
            const out = zip.zipSync(files, { level: 6, mtime: new Date(1980, 0, 1, 12) });
            step('checking');
            return this.seal({ kind, found, after: Office.scan(zip.unzipSync(out), false, this.anon), blob: new Blob([out], { type: file.type }) });
        }
        if (head[0] === 0xd0 && head[1] === 0xcf && head[2] === 0x11 && head[3] === 0xe0) throw new CleanError('old_office');
        throw new CleanError('unsupported');
    }
}
