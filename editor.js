/* Editor de textos simples (negrito, itálico, sublinhado, alinhamento, tamanho, cor, listas) e Portfólio digital.
   O HTML guardado passa sempre por Editor.clean() (lista de tags permitidas), inclusive nos perfis importados. */

const Editor = {
    ALLOWED: ['B', 'I', 'U', 'STRONG', 'EM', 'P', 'BR', 'UL', 'OL', 'LI', 'DIV', 'SPAN', 'FONT', 'H1', 'H2', 'H3'],

    clean(html) {
        const t = document.createElement('template');
        t.innerHTML = String(html || '').slice(0, 20000);
        const walk = n => {
            for (const c of [...n.childNodes]) {
                if (c.nodeType === 3) continue;
                if (c.nodeType !== 1) { c.remove(); continue; }
                if (!this.ALLOWED.includes(c.tagName)) { c.replaceWith(document.createTextNode(c.textContent)); continue; }
                const keep = {};
                if (c.tagName === 'FONT') {
                    const col = c.getAttribute('color'), sz = c.getAttribute('size');
                    if (/^#[0-9a-f]{3,6}$/i.test(col || '')) keep.color = col;
                    if (/^[1-7]$/.test(sz || '')) keep.size = sz;
                }
                const al = (c.style && c.style.textAlign) || '';
                [...c.attributes].forEach(a => c.removeAttribute(a.name));
                Object.entries(keep).forEach(([k, v]) => c.setAttribute(k, v));
                if (/^(left|center|right|justify)$/.test(al)) c.style.textAlign = al;
                walk(c);
            }
        };
        walk(t.content);
        const d = document.createElement('div');
        d.appendChild(t.content);
        return d.innerHTML;
    },

    words(root) { return (root.innerText || '').trim().split(/\s+/).filter(Boolean).length; },

    /** Monta o editor dentro de host. Retorna { root, getHTML, getText } */
    mount(host, opts = {}) {
        host.innerHTML = '';
        const wrap = el('div', 'bg-gray-800 border border-gray-700 rounded-xl overflow-hidden');
        const bar = el('div', 'flex flex-wrap items-center gap-1 p-2 border-b border-gray-700');
        bar.setAttribute('role', 'toolbar');
        bar.setAttribute('aria-label', 'Formatação do texto');
        const root = el('div', 'p-4 min-h-[220px] text-gray-100 outline-none');
        root.contentEditable = 'true';
        root.setAttribute('role', 'textbox');
        root.setAttribute('aria-multiline', 'true');
        root.setAttribute('aria-label', 'Área do documento');
        root.style.background = 'var(--editor-bg, transparent)';
        root.innerHTML = this.clean(opts.html || '');
        const run = (cmd, val) => { root.focus(); try { document.execCommand('styleWithCSS', false, false); document.execCommand(cmd, false, val); } catch (e) { /* ignorar */ } if (opts.onChange) opts.onChange(); };
        const tb = (label, icon, cmd, val) => {
            const b = btn('', 'w-9 h-9 rounded bg-gray-700 hover:bg-gray-600 text-gray-100', null);
            b.innerHTML = `<i class="fa-solid fa-${icon}" aria-hidden="true"></i>`;
            b.setAttribute('aria-label', label); b.title = label;
            b.onmousedown = e => e.preventDefault();
            b.onclick = () => run(cmd, val);
            bar.appendChild(b);
        };
        tb('Negrito', 'bold', 'bold'); tb('Itálico', 'italic', 'italic'); tb('Sublinhado', 'underline', 'underline');
        tb('Alinhar à esquerda', 'align-left', 'justifyLeft'); tb('Centralizar', 'align-center', 'justifyCenter'); tb('Alinhar à direita', 'align-right', 'justifyRight');
        tb('Lista com marcadores', 'list-ul', 'insertUnorderedList'); tb('Lista numerada', 'list-ol', 'insertOrderedList');
        tb('Desfazer', 'rotate-left', 'undo'); tb('Refazer', 'rotate-right', 'redo');
        const sel = (label, items, cmd) => {
            const s = el('select', 'h-9 rounded bg-gray-700 text-gray-100 px-1 text-sm');
            s.setAttribute('aria-label', label);
            s.appendChild(Object.assign(el('option', '', label), { value: '' }));
            items.forEach(([t, v]) => s.appendChild(Object.assign(el('option', '', t), { value: v })));
            s.onchange = () => { if (s.value) run(cmd, s.value); s.value = ''; };
            bar.appendChild(s);
        };
        sel('Tamanho', [['Pequeno', '2'], ['Normal', '3'], ['Grande', '5'], ['Enorme', '6']], 'fontSize');
        sel('Cor', [['Preto', '#000000'], ['Azul', '#1d4ed8'], ['Vermelho', '#b91c1c'], ['Verde', '#15803d']], 'foreColor');
        root.addEventListener('input', () => opts.onChange && opts.onChange());
        wrap.append(bar, root);
        host.appendChild(wrap);
        return { root, getHTML: () => this.clean(root.innerHTML), getText: () => root.innerText };
    },

    exportTxt(title, text) {
        const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = (String(title || 'documento').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-zA-Z0-9]+/g, '_').toLowerCase() || 'documento') + '.txt';
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    },

    /** Guarda (ou atualiza) um documento no portfólio do aluno */
    saveDoc(title, html, id) {
        const d = Profile.data;
        title = String(title || 'Documento sem título').slice(0, 60);
        let doc = id && d.docs.find(x => x.id === id);
        if (!doc) {
            if (d.docs.length >= 30) d.docs.shift();
            doc = { id: 'd' + Date.now().toString(36), title, html: '', updated: todayStr() };
            d.docs.push(doc);
        }
        doc.title = title; doc.html = this.clean(html); doc.updated = todayStr();
        Profile.checkBadges();
        Profile.save();
        return doc;
    }
};

/* ---------------------------------------------------------------- Tela do editor e portfólio */
const Docs = {
    current: null,
    mount() {
        mkScreen('editor');
        mkScreen('portfolio');
        UI.onShow.editor = () => this.renderEditor();
        UI.onShow.portfolio = () => this.renderPortfolio();
    },
    openEditor(id) { this.current = id || null; UI.showScreen('editor'); },
    renderEditor() {
        const s = document.getElementById('screen-editor');
        s.innerHTML = '';
        s.appendChild(backBtn('home'));
        s.appendChild(el('h2', 'text-3xl font-bold mb-4', 'Editor de Textos'));
        const doc = Profile.data.docs.find(x => x.id === this.current);
        const title = el('input', 'w-full mb-3 bg-gray-900 border border-gray-600 rounded p-2 text-gray-100');
        title.setAttribute('aria-label', 'Título do documento'); title.placeholder = 'Título do documento'; title.maxLength = 60;
        title.value = doc ? doc.title : '';
        const host = el('div');
        s.append(title, host);
        const ed = Editor.mount(host, { html: doc ? doc.html : '' });
        const row = el('div', 'flex flex-wrap gap-3 mt-4');
        const msg = el('p', 'mt-3 text-sm text-green-400 min-h-[1.25rem]');
        row.append(
            btn('Salvar no portfólio', BTN.P, () => { const d = Editor.saveDoc(title.value || 'Documento sem título', ed.getHTML(), this.current); this.current = d.id; msg.textContent = 'Documento salvo no portfólio.'; }),
            btn('Baixar como texto (.txt)', BTN.S, () => Editor.exportTxt(title.value, ed.getText())),
            btn('Meu portfólio', BTN.S, () => UI.showScreen('portfolio')));
        s.append(row, msg);
    },
    renderPortfolio() {
        const s = document.getElementById('screen-portfolio');
        s.innerHTML = '';
        s.appendChild(backBtn('home'));
        s.appendChild(el('h2', 'text-3xl font-bold mb-2', 'Meu Portfólio'));
        s.appendChild(el('p', 'text-gray-400 mb-4', 'Os trabalhos que você produziu ficam guardados aqui.'));
        const items = Profile.data.docs.map(d => ({ id: d.id, title: d.title, html: d.html, date: d.updated, from: 'editor' }));
        if (typeof Sim !== 'undefined') Sim.allFiles().forEach(f => items.push({ id: f.id, title: f.name, html: f.content, date: '', from: 'simulador' }));
        if (!items.length) s.appendChild(el('p', 'text-gray-400 italic', 'Nenhum trabalho ainda. Crie um documento no Editor de Textos ou nos módulos da Jornada.'));
        const grid = el('div', 'grid md:grid-cols-2 gap-3');
        items.forEach(it => {
            const c = el('div', BTN.CARD);
            c.appendChild(el('p', 'font-bold', it.title));
            c.appendChild(el('p', 'text-xs text-gray-400 mb-3', `${it.from === 'editor' ? 'Editor' : 'Simulador'}${it.date ? ' · ' + it.date : ''}`));
            const preview = el('div', 'text-sm text-gray-300 max-h-24 overflow-hidden mb-3');
            preview.innerHTML = Editor.clean(it.html);
            const row = el('div', 'flex flex-wrap gap-2');
            if (it.from === 'editor') {
                row.appendChild(btn('Abrir', BTN.S, () => this.openEditor(it.id)));
                row.appendChild(btn('Apagar', 'px-4 py-2 rounded bg-red-600 hover:bg-red-500 text-white', () => {
                    if (confirm('Apagar este documento do portfólio?')) { Profile.data.docs = Profile.data.docs.filter(x => x.id !== it.id); Profile.save(); this.renderPortfolio(); }
                }));
            }
            const tmp = document.createElement('div'); tmp.innerHTML = Editor.clean(it.html);
            row.appendChild(btn('Baixar .txt', BTN.S, () => Editor.exportTxt(it.title, tmp.innerText || tmp.textContent)));
            c.append(preview, row);
            grid.appendChild(c);
        });
        s.appendChild(grid);
    }
};
