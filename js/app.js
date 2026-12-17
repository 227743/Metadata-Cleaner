'use strict';

const CONFIG = {
    // The one tag written into every clean copy. Set to '' to add nothing.
    mark: 'Cleaned by saeed.my',
};

class Store {
    static get(key) {
        try { return localStorage.getItem(key); } catch { return null; }
    }

    static set(key, value) {
        try { localStorage.setItem(key, value); } catch {}
    }
}

class MetadataCleaner {
    static KINDS = ['image', 'pdf', 'word', 'excel', 'powerpoint', 'video'];
    static STATES = {
        clean: ['ti-shield-check', 'is-clean'],
        none: ['ti-circle-check', 'is-muted'],
        left: ['ti-alert-triangle', 'is-danger'],
        error: ['ti-alert-circle', 'is-danger'],
    };
    static STAGES = { pending: 'ti-point', active: 'ti-loader-2 spin', done: 'ti-check' };
    static FORMAT_FILES = { 'ti-photo': ['image'], 'ti-file-type-pdf': ['pdf'], 'ti-file-text': ['word', 'excel', 'powerpoint'], 'ti-movie': ['video'] };
    static PACE = 850;
    static VISIBLE = 6;
    static ROWS = 8;

    constructor(root) {
        const $ = s => root.querySelector(s);
        this.root = root;
        this.input = $('[data-input]');
        this.drop = $('[data-drop]');
        this.dropTitle = $('[data-drop-title]');
        this.formats = $('[data-formats]');
        this.steps = $('[data-steps]');
        this.results = $('[data-results]');
        this.bar = $('[data-bar]');
        this.list = $('[data-list]');
        this.count = $('[data-count]');
        this.total = $('[data-total]');
        this.zipBtn = $('[data-zip]');
        this.tpl = document.getElementById('row-template');
        this.dialog = document.querySelector('[data-preview]');
        this.dialogUrls = [];
        this.rows = [];
        this.queue = Promise.resolve();
        this.serial = 0;
        Mark.text = CONFIG.mark || '';
    }

    setLanguage(t, locale) {
        this.ui = t.ui;
        this.labels = t.labels;
        Fmt.locale = locale === 'ar' ? 'ar-u-nu-latn' : 'en';
        this.cleaner = new Cleaner(this.ui.anon_author);
        this.dropTitle.textContent = this.ui.drop_title;
        this.formats.replaceChildren(...this.ui.formats.map(f => this.chip(f)));
        this.steps.replaceChildren(...this.ui.steps.map((s, i) => this.step(s, i + 1)));
        if (this.dialog.open) this.dialog.close();
        this.rows.forEach(row => this.render(row));
        this.refresh();
    }

    start() {
        this.input.addEventListener('change', () => { this.add([...this.input.files]); this.input.value = ''; });
        const files = e => [...(e.dataTransfer?.types || [])].includes('Files');
        const over = on => {
            this.drop.toggleAttribute('data-over', on);
            this.dropTitle.textContent = on ? this.ui.drop_active : this.ui.drop_title;
        };
        this.drop.addEventListener('dragover', e => { if (!files(e)) return; e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; over(true); });
        this.drop.addEventListener('dragleave', e => { if (!this.drop.contains(e.relatedTarget)) over(false); });
        this.drop.addEventListener('drop', e => { e.preventDefault(); over(false); this.add([...e.dataTransfer.files]); });
        window.addEventListener('dragover', e => { if (files(e)) e.preventDefault(); });
        window.addEventListener('drop', e => { if (files(e)) e.preventDefault(); });
        this.root.querySelector('[data-clear]').addEventListener('click', () => [...this.rows].forEach(row => this.remove(row)));
        this.zipBtn.addEventListener('click', () => this.downloadAll());
        this.dialog.querySelector('[data-preview-close]').addEventListener('click', () => this.dialog.close());
        this.dialog.addEventListener('click', e => { if (e.target === this.dialog) this.dialog.close(); });
        this.dialog.addEventListener('close', () => {
            document.documentElement.classList.remove('is-locked');
            this.dialog.querySelector('[data-preview-body]').replaceChildren();
            this.dialogUrls.forEach(url => URL.revokeObjectURL(url));
            this.dialogUrls = [];
            if (this.dialogFrom?.isConnected) this.dialogFrom.focus();
        });
        Libs.prefetch();
    }

    el(tag, className = '', text = '') {
        const node = document.createElement(tag);
        if (className) node.className = className;
        if (text) node.textContent = text;
        return node;
    }

    icon(name, className = '') {
        return this.el('i', `ti ${name}${className ? ` ${className}` : ''}`);
    }

    fileIcon(kind, className) {
        const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        svg.setAttribute('class', className);
        svg.setAttribute('aria-hidden', 'true');
        const use = document.createElementNS('http://www.w3.org/2000/svg', 'use');
        use.setAttribute('href', `#file-${kind}`);
        svg.append(use);
        return svg;
    }

    bdi(value, className = '') {
        const node = this.el('bdi', className, value);
        node.dir = Fmt.dir(value);
        return node;
    }

    chip(format) {
        const li = this.el('li', 'chip');
        const icons = this.el('span', 'chip__icons');
        icons.append(...(MetadataCleaner.FORMAT_FILES[format.icon] || ['file']).map(kind => this.fileIcon(kind, 'chip__icon')));
        li.append(icons, this.el('span', 'chip__name', format.name));
        if (format.ext) {
            const ext = this.bdi(format.ext, 'chip__ext');
            ext.dir = 'ltr';
            li.append(ext);
        }
        return li;
    }

    step(step, n) {
        const li = this.el('li', 'step');
        const body = this.el('div', 'step__body');
        body.append(this.el('p', 'step__title', step.title), this.el('p', 'step__text', step.body));
        li.append(this.el('span', 'step__num', Fmt.num(n)), body);
        return li;
    }

    add(files) {
        if (!files.length) return;
        const rows = files.map(file => this.row(file));
        for (const row of rows) this.queue = this.queue.then(() => this.process(row));
        this.refresh();
        rows[0].el.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'nearest' });
    }

    row(file) {
        const row = { id: ++this.serial, file, el: this.el('li'), urls: [], state: 'working', stage: 0, result: null, error: null, open: false, blob: null, removed: 0 };
        this.list.append(row.el);
        this.rows.push(row);
        this.render(row);
        return row;
    }

    render(row) {
        row.urls.forEach(url => URL.revokeObjectURL(url));
        row.urls = [];
        row.result?.found.forEach(f => f.media?.forEach(m => { delete m.url; }));
        const el = this.tpl.content.firstElementChild.cloneNode(true);
        row.el.replaceWith(el);
        row.el = el;
        row.$ = s => el.querySelector(s);

        const panel = row.$('[data-panel]'), toggle = row.$('[data-toggle]');
        panel.id = `file-panel-${row.id}`;
        toggle.setAttribute('aria-controls', panel.id);
        toggle.addEventListener('click', () => this.open(row, !row.open));
        const remove = row.$('[data-remove]');
        remove.setAttribute('aria-label', this.ui.remove);
        remove.addEventListener('click', () => this.remove(row));
        row.$('[data-thumb]').addEventListener('error', e => { e.target.hidden = true; });
        const name = row.$('[data-name]');
        name.textContent = row.file.name;
        name.dir = Fmt.dir(row.file.name);
        row.$('[data-download-label]').textContent = this.ui.download;
        row.$('[data-media-title]').textContent = this.ui.media_title;
        row.$('[data-stages]').replaceChildren(...this.ui.stages.map(text => {
            const li = this.el('li', 'stage');
            const dot = this.el('span', 'stage__dot');
            dot.append(this.icon('ti-point'));
            li.append(dot, this.el('span', '', text));
            return li;
        }));
        this.meta(row, [Fmt.size(row.file.size)]);

        if (row.state === 'working') this.stage(row);
        else if (row.state === 'done') this.done(row);
        else this.fail(row);
        this.open(row, row.open);
    }

    remove(row) {
        row.urls.forEach(url => URL.revokeObjectURL(url));
        row.el.remove();
        this.rows = this.rows.filter(r => r !== row);
        this.refresh();
    }

    refresh() {
        const removed = this.rows.reduce((n, row) => n + row.removed, 0);
        this.results.hidden = !this.rows.length;
        this.steps.hidden = !!this.rows.length;
        this.bar.hidden = this.rows.length < 2;
        this.count.textContent = Fmt.plural(this.ui.files, this.rows.length);
        this.total.textContent = this.rows.some(row => row.state === 'working') ? this.ui.working : removed ? Fmt.plural(this.ui.total, removed) : this.ui.total_none;
        this.zipBtn.disabled = !this.rows.some(row => row.blob);
    }

    url(row, blob) {
        const url = URL.createObjectURL(blob);
        row.urls.push(url);
        return url;
    }

    meta(row, parts) {
        const box = row.$('[data-meta]');
        box.replaceChildren();
        parts.filter(Boolean).forEach((part, i) => {
            if (i) box.append(Object.assign(this.el('span', 'meta__sep', '·'), { ariaHidden: 'true' }));
            box.append(typeof part === 'string' ? this.bdi(part, 'nowrap') : part);
        });
    }

    status(row, state, text) {
        const [icon, tone] = MetadataCleaner.STATES[state];
        row.$('[data-status-icon]').className = `ti ${icon} ${tone}`;
        row.$('[data-status-text]').textContent = text;
    }

    stage(row) {
        const stages = row.el.querySelectorAll('.stage');
        stages.forEach((li, i) => {
            const state = i < row.stage ? 'done' : i === row.stage ? 'active' : 'pending';
            li.dataset.state = state;
            li.querySelector('.stage__dot').firstElementChild.className = `ti ${MetadataCleaner.STAGES[state]}`;
        });
        row.$('[data-fill]').style.width = `${Math.min(100, ((row.stage + (row.stage < stages.length ? 0.5 : 0)) / stages.length) * 100)}%`;
    }

    async process(row) {
        if (!this.rows.includes(row)) return;
        const sleep = ms => new Promise(r => setTimeout(r, ms));
        const pace = matchMedia('(prefers-reduced-motion: reduce)').matches ? 200 : MetadataCleaner.PACE;
        const total = this.ui.stages.length;
        let reached = 0, failed = false;
        const work = sleep(30).then(() => this.cleaner.run(row.file, step => { reached = Math.max(reached, step === 'cleaning' ? 2 : 3); }));
        work.then(() => { reached = total; }, () => { failed = true; });
        for (let i = 0; i < total && !failed; i++) {
            row.stage = i;
            this.stage(row);
            await sleep(pace);
            while (reached <= i && !failed) await sleep(50);
        }
        try {
            row.result = await work;
            row.stage = total;
            this.stage(row);
            await sleep(pace / 2);
            row.state = 'done';
            if (this.rows.length === 1) row.open = true;
        } catch (e) {
            if (!(e instanceof CleanError)) console.error(e);
            row.error = e instanceof CleanError ? e.code : 'broken';
            row.state = 'error';
            row.open = true;
        }
        if (this.rows.includes(row)) this.render(row);
        this.refresh();
    }

    finish(row, state, text) {
        row.$('[data-working]').hidden = true;
        row.$('[data-sweep]').hidden = true;
        row.el.querySelectorAll('[data-badge]').forEach(badge => {
            badge.classList.add(`badge--${state === 'clean' ? 'clean' : state === 'none' ? 'muted' : 'danger'}`);
            badge.replaceChildren(this.icon(MetadataCleaner.STATES[state][0]), text);
            badge.hidden = false;
        });
        row.$('[data-toggle]').disabled = false;
        row.$('[data-chevron]').hidden = false;
    }

    fail(row) {
        this.finish(row, 'error', this.ui.badge_error);
        this.status(row, 'error', this.ui.errors[row.error].replace(':size', Fmt.size(Cleaner.LIMIT)));
    }

    open(row, on) {
        row.open = on;
        row.$('[data-panel]').hidden = !on;
        row.$('[data-toggle]').setAttribute('aria-expanded', String(on));
        row.el.toggleAttribute('data-open', on);
    }

    unique(list) {
        const keys = Object.keys(this.labels);
        const cameras = list.filter(f => f.k === 'camera').map(f => f.v);
        if (cameras.length > 1) {
            const camera = cameras.reduce((a, b) => b.toLowerCase().includes(a.toLowerCase()) ? b : a.toLowerCase().includes(b.toLowerCase()) ? a : `${a} ${b}`);
            list = [{ k: 'camera', v: camera }, ...list.filter(f => f.k !== 'camera')];
        }
        const sig = f => `${f.k}|${f.v || ''}|${(f.rows || []).map(r => `${r.label || r.k}=${r.v}`).join(';')}`;
        return list
            .filter((f, i) => list.findIndex(g => sig(g) === sig(f)) === i)
            .sort((a, b) => keys.indexOf(a.k) - keys.indexOf(b.k));
    }

    done(row) {
        const { kind, blob, marked } = row.result;
        const found = this.unique(row.result.found), after = this.unique(row.result.after);
        row.blob = blob;
        row.kind = kind;
        row.removed = Math.max(found.length - after.length, 0);

        row.$('[data-icon] use').setAttribute('href', `#file-${MetadataCleaner.KINDS.includes(kind) ? kind : 'file'}`);
        row.href = this.url(row, blob);
        if (kind === 'image') Object.assign(row.$('[data-thumb]'), { src: row.href, hidden: false });
        const sizes = this.el('span', 'meta__sizes');
        const [sizeFrom, sizeTo] = Fmt.sizes(row.file.size, blob.size);
        sizes.append(this.bdi(sizeFrom), this.icon('ti-arrow-right', 'flip-rtl'), this.bdi(sizeTo, 'meta__to'));
        this.meta(row, [this.ui.kinds[kind] || '', sizes]);

        const link = row.$('[data-download]');
        link.href = row.href;
        link.download = this.cleanName(row.file.name);
        row.$('[data-actions]').hidden = false;

        const state = !found.length && !after.length ? 'none' : !after.length ? 'clean' : 'left';
        this.finish(row, state, state === 'none' ? this.ui.badge_none : state === 'clean' ? Fmt.plural(this.ui.badge, row.removed) : Fmt.plural(this.ui.badge_left, after.length));
        if (state === 'none') this.status(row, 'none', this.ui.none);
        else if (state === 'clean') this.status(row, 'clean', `${Fmt.plural(this.ui.found, found.length)} ${this.ui.verified}`);
        else this.status(row, 'left', `${Fmt.plural(this.ui.found, row.removed)} ${Fmt.plural(this.ui.left, after.length)}`);

        if (marked) {
            const [before, rest = ''] = this.ui.mark_note.split(':mark');
            row.$('[data-mark-text]').replaceChildren(before, this.bdi(Mark.text, 'mark'), rest);
            row.$('[data-mark]').hidden = false;
        }

        this.group(row, 'left', after, this.ui.left_title);
        this.group(row, 'found', found.filter(f => !after.some(a => a.k === f.k)), this.ui.found_title);
        this.tiles(row, found);
    }

    group(row, name, list, title) {
        const box = row.$(`[data-group="${name}"]`);
        if (!list.length) return;
        box.hidden = false;
        box.querySelector('[data-group-title]').textContent = `${title} (${Fmt.num(list.length)})`;
        const cards = list.map(f => this.item(row, f));
        box.querySelector('[data-items]').replaceChildren(...cards);
        const more = box.querySelector('[data-more]');
        if (!more || cards.length <= MetadataCleaner.VISIBLE) return;
        const show = all => {
            cards.forEach((card, i) => { card.hidden = !all && i >= MetadataCleaner.VISIBLE; });
            more.textContent = all ? this.ui.show_less : this.ui.show_all.replace(':count', Fmt.num(cards.length));
            more.setAttribute('aria-expanded', String(all));
        };
        more.hidden = false;
        more.addEventListener('click', () => show(more.getAttribute('aria-expanded') !== 'true'));
        show(false);
    }

    item(row, { k, v, rows = [] }) {
        const label = this.labels[k] || this.labels.tag;
        const card = this.el('li', `finding${rows.length ? ' finding--wide' : ''}`);
        const iconBox = this.el('span', 'finding__icon');
        iconBox.append(this.icon(label.icon));
        const body = this.el('div', 'finding__body');
        body.append(this.el('p', 'finding__label', label.label));
        if (v) {
            const value = this.el('p', 'finding__value');
            value.append(this.bdi(v.length > 400 ? `${v.slice(0, 400)}…` : v));
            body.append(value);
        }
        if (rows.length) body.append(this.table(rows));
        card.append(iconBox, body);
        return card;
    }

    table(rows) {
        const dl = this.el('dl', 'kv');
        const lines = rows.map(r => {
            const name = r.label ?? (r.k ? (this.labels[r.k] || this.labels.tag).label : '');
            const line = this.el('div', `kv__row${name ? ' kv__row--pair' : ''}`);
            if (name) {
                const dt = this.el('dt');
                dt.append(this.bdi(name));
                line.append(dt);
            }
            const dd = this.el('dd');
            dd.append(this.bdi(r.v ? (r.v.length > 300 ? `${r.v.slice(0, 300)}…` : r.v) : '—'));
            line.append(dd);
            return line;
        });
        dl.append(...lines);
        if (lines.length > MetadataCleaner.ROWS) {
            lines.slice(MetadataCleaner.ROWS).forEach(line => { line.hidden = true; });
            const more = this.el('button', 'kv__more', this.ui.more_rows.replace(':count', Fmt.num(lines.length - MetadataCleaner.ROWS)));
            more.type = 'button';
            more.addEventListener('click', () => { lines.forEach(line => { line.hidden = false; }); more.remove(); });
            dl.append(more);
        }
        return dl;
    }

    tiles(row, list) {
        const items = list.flatMap(f => (f.media || []).map(m => this.tile(row, f, m)));
        if (!items.length) return;
        row.$('[data-tiles]').replaceChildren(...items);
        row.$('[data-media]').hidden = false;
    }

    tile(row, f, m) {
        const label = this.labels[f.k] || this.labels.tag;
        const pdf = m.type === 'pdf';
        const title = pdf ? this.ui.version.replace(':n', Fmt.num(m.version)) : label.label;
        const li = this.el('li');
        const btn = this.el('button', 'tile');
        btn.type = 'button';
        btn.setAttribute('aria-label', `${this.ui.view}: ${title}`);
        btn.addEventListener('click', () => this.preview(row, label, m, btn));
        if (pdf) {
            const paper = this.el('span', 'tile__paper');
            paper.append(this.el('span', 'tile__line tile__line--title'), ...['100%', '92%', '80%', '100%', '66%'].map(w => Object.assign(this.el('span', 'tile__line'), { style: `width:${w}` })));
            btn.append(paper);
        } else {
            m.url ??= this.url(row, new Blob([m.bytes], { type: Images.mime(m.bytes) || 'image/jpeg' }));
            const img = Object.assign(this.el('img', 'tile__img'), { src: m.url, alt: '', loading: 'lazy' });
            img.addEventListener('error', () => li.remove());
            btn.append(img);
        }
        const chip = this.el('span', 'tile__chip');
        chip.append(this.icon(pdf ? 'ti-eye' : 'ti-zoom-in'));
        const caption = this.el('span', 'tile__caption');
        const sub = this.el('span', 'tile__sub');
        sub.append(this.bdi(pdf ? Fmt.size(m.bytes.length) : f.v && f.v.length < 30 ? f.v : Fmt.size(m.bytes.length)));
        caption.append(this.el('span', 'tile__title', title), sub);
        btn.append(chip, caption);
        li.append(btn);
        return li;
    }

    figure(src, caption, hidden) {
        const fig = this.el('figure', `figure${hidden ? ' figure--hidden' : ''}`);
        const cap = this.el('figcaption', 'figure__caption');
        cap.append(this.icon(hidden ? 'ti-eye-off' : 'ti-eye'), this.el('span', '', caption));
        const frame = this.el('div', 'figure__frame');
        frame.append(Object.assign(this.el('img'), { src, alt: caption }));
        fig.append(cap, frame);
        return fig;
    }

    preview(row, label, m, from) {
        const d = this.dialog, $ = s => d.querySelector(s);
        const body = $('[data-preview-body]'), actions = $('[data-preview-actions]');
        $('[data-preview-icon]').className = `ti ${label.icon}`;
        $('[data-preview-title]').textContent = m.type === 'pdf' ? `${label.label} · ${this.ui.version.replace(':n', Fmt.num(m.version))}` : label.label;
        const file = $('[data-preview-file]');
        file.textContent = row.file.name;
        file.dir = Fmt.dir(row.file.name);
        $('[data-preview-close]').setAttribute('aria-label', this.ui.close);
        actions.replaceChildren();
        body.replaceChildren();

        if (m.type === 'image') {
            const compare = m.compare && row.kind === 'image';
            const grid = this.el('div', `figures${compare ? ' figures--compare' : ''}`);
            if (compare) grid.append(this.figure(row.href, this.ui.preview_seen, false));
            grid.append(this.figure(m.url, this.ui.preview_hidden, true));
            body.append(grid);
        } else {
            const url = URL.createObjectURL(new Blob([m.bytes], { type: 'application/pdf' }));
            this.dialogUrls.push(url);
            const frame = Object.assign(this.el('iframe', 'dialog__pdf'), { src: url, title: $('[data-preview-title]').textContent });
            const hint = this.el('p', 'hint');
            hint.append(this.icon('ti-device-mobile'), this.el('span', '', this.ui.preview_fallback));
            const details = this.el('div');
            body.append(frame, hint, details);
            const openLink = Object.assign(this.el('a', 'btn btn--ghost'), { href: url, target: '_blank', rel: 'noopener' });
            openLink.append(this.icon('ti-external-link'), this.el('span', '', this.ui.preview_open));
            const save = Object.assign(this.el('a', 'btn btn--primary'), { href: url, download: this.cleanName(row.file.name).replace(/-clean(\.[^.]*)?$/, `-version-${m.version}$1`) });
            save.append(this.icon('ti-download'), this.el('span', '', this.ui.preview_download));
            actions.append(openLink, save);
            this.versionDetails(m, details);
        }

        this.dialogFrom = from;
        document.documentElement.classList.add('is-locked');
        d.showModal();
        $('[data-preview-close]').focus();
    }

    async versionDetails(m, box) {
        try {
            const lib = await Libs.get('pdf');
            const found = this.unique(Pdf.scan(lib, await Pdf.open(lib, m.bytes), m.bytes, false)).filter(f => f.k !== 'old_versions');
            if (!found.length || !box.isConnected) return;
            const title = this.el('p', 'eyebrow eyebrow--spaced');
            title.append(this.icon('ti-history'), this.el('span', '', this.ui.version_details));
            const list = this.el('ul', 'findings');
            list.append(...found.map(f => this.item(null, f)));
            box.append(title, list);
        } catch {}
    }

    cleanName(name) {
        const dot = name.lastIndexOf('.');
        return dot > 0 ? `${name.slice(0, dot)}-clean${name.slice(dot)}` : `${name}-clean`;
    }

    async downloadAll() {
        this.zipBtn.disabled = true;
        try {
            const zip = await Libs.get('zip'), files = {};
            for (const row of this.rows) {
                if (!row.blob) continue;
                let name = this.cleanName(row.file.name), n = 1;
                while (files[name]) name = this.cleanName(row.file.name).replace(/(\.[^.]*)?$/, ext => ` (${++n})${ext}`);
                files[name] = [new Uint8Array(await row.blob.arrayBuffer()), { level: 0 }];
            }
            const url = URL.createObjectURL(new Blob([zip.zipSync(files, { mtime: new Date(1980, 0, 1, 12) })], { type: 'application/zip' }));
            const a = Object.assign(document.createElement('a'), { href: url, download: 'clean-files.zip' });
            document.body.append(a);
            a.click();
            a.remove();
            setTimeout(() => URL.revokeObjectURL(url), 60000);
        } finally {
            this.refresh();
        }
    }
}

class App {
    constructor() {
        this.html = document.documentElement;
        this.cleaner = new MetadataCleaner(document.querySelector('[data-cleaner]'));
        this.lang = I18N[this.html.lang] ? this.html.lang : 'en';
    }

    text(path) {
        return path.split('.').reduce((node, key) => node?.[key], I18N[this.lang]) ?? '';
    }

    apply() {
        const page = I18N[this.lang].page;
        this.html.lang = this.lang;
        this.html.dir = this.lang === 'ar' ? 'rtl' : 'ltr';
        document.title = page.doc_title;
        document.querySelector('meta[name="description"]').content = page.description;
        document.querySelectorAll('[data-i18n]').forEach(el => { el.textContent = this.text(el.dataset.i18n); });
        document.querySelectorAll('[data-i18n-label]').forEach(el => {
            el.setAttribute('aria-label', this.text(el.dataset.i18nLabel));
            el.title = this.text(el.dataset.i18nLabel);
        });
        const toggle = document.querySelector('[data-lang-toggle]');
        toggle.setAttribute('aria-label', page.switch_lang_label);
        toggle.lang = this.lang === 'ar' ? 'en' : 'ar';
        document.querySelector('[data-points]').replaceChildren(...page.points.map(p => {
            const li = this.cleaner.el('li');
            li.append(this.cleaner.icon(p.icon), this.cleaner.el('span', '', p.text));
            return li;
        }));
        this.cleaner.setLanguage(I18N[this.lang], this.lang);
    }

    start() {
        document.querySelector('[data-lang-toggle]').addEventListener('click', () => {
            this.lang = this.lang === 'ar' ? 'en' : 'ar';
            Store.set('mc-lang', this.lang);
            this.apply();
        });
        document.querySelector('[data-theme-toggle]').addEventListener('click', () => {
            const theme = this.html.dataset.theme === 'dark' ? 'light' : 'dark';
            this.html.dataset.theme = theme;
            Store.set('mc-theme', theme);
        });
        this.apply();
        this.cleaner.start();
    }
}

new App().start();
