/* Simulador de computador no navegador: janelas que abrem, movem e fecham; pastas e arquivos
   (criar, renomear, copiar, recortar, colar, mover, excluir com lixeira) e missões guiadas passo a passo.
   Tudo é simulado: nenhum arquivo real do computador é tocado. */

const SIM_MISSIONS = {
    janelas: {
        title: 'Janelas e mouse', intro: 'Pratique abrir, mover e fechar janelas.',
        setup: S => S.defaultFS(),
        steps: [
            { t: 'Abra "Meu Computador" (dois cliques no ícone ou Enter).', ok: S => S.flags.openedPC },
            { t: 'Abra a pasta "Documentos" (dois cliques).', ok: S => S.flags.openedFolder },
            { t: 'Mova a janela arrastando a barra de título (ou use as setas do teclado nela).', ok: S => S.flags.moved },
            { t: 'Feche a janela no botão ✕.', ok: S => S.flags.closed }
        ]
    },
    'minha-escola': {
        title: 'Minha Escola', intro: 'Organize as atividades da escola criando pastas e um documento.',
        setup: S => S.defaultFS(),
        steps: [
            { t: 'Crie a pasta "Minha Escola".', ok: S => !!S.byName('Minha Escola', 'folder') },
            { t: 'Dentro dela, crie a pasta "Atividades".', ok: S => { const m = S.byName('Minha Escola', 'folder'); return !!(m && S.byName('Atividades', 'folder', m)); } },
            { t: 'Dentro de "Minha Escola", crie o documento "Trabalho de História".', ok: S => { const m = S.byName('Minha Escola', 'folder'); return !!(m && S.byName('Trabalho de História', 'file', m)); } },
            { t: 'Mova o documento para a pasta "Atividades".', ok: S => { const a = S.byName('Atividades', 'folder'); return !!(a && a.children.some(c => c.type === 'file')); } },
            { t: 'Renomeie o documento para "Trabalho de História - Brasil".', ok: S => { const a = S.byName('Atividades', 'folder'); return !!(a && S.byName('Trabalho de História - Brasil', 'file', a)); } }
        ]
    },
    organizar: {
        title: 'Organizar arquivos', intro: 'A pasta Downloads está bagunçada. Coloque cada arquivo no lugar certo.',
        setup: S => {
            const r = S.defaultFS();
            const dl = S.byName('Downloads', 'folder', r);
            ['foto_aniversario.jpg', 'trabalho_ciencias.doc', 'receita.txt', 'foto_escola.jpg', 'rascunho_apagar.txt', 'boletim.pdf'].forEach(n => dl.children.push(S.mkNode(n, 'file', n.endsWith('.txt') || n.endsWith('.doc') ? '<p>' + n + '</p>' : '')));
            r.children.push(S.mkNode('Fotos', 'folder'));
            return r;
        },
        steps: [
            { t: 'Mova as duas fotos (.jpg) para a pasta "Fotos".', ok: S => S.inFolder('Fotos', ['foto_aniversario.jpg', 'foto_escola.jpg']) },
            { t: 'Mova trabalho_ciencias.doc, receita.txt e boletim.pdf para "Documentos".', ok: S => S.inFolder('Documentos', ['trabalho_ciencias.doc', 'receita.txt', 'boletim.pdf']) },
            { t: 'Envie rascunho_apagar.txt para a Lixeira.', ok: S => S.trash.some(x => x.node.name === 'rascunho_apagar.txt') }
        ]
    }
};

const Sim = {
    fs: null, trash: [], clip: null, wins: [], zc: 10, flags: {}, done: [], mission: null, free: false, opts: {},
    desk: null, panel: null, _id: 0, _w: 0,

    /* ------------------------------------------------ modelo de arquivos */
    uid() { return 'n' + (++this._id); },
    mkNode(name, type, content) {
        const n = { id: this.uid(), name, type };
        if (type === 'folder') n.children = []; else n.content = content || '';
        return n;
    },
    defaultFS() {
        const r = this.mkNode('Meu Computador', 'folder');
        ['Documentos', 'Imagens', 'Downloads'].forEach(n => r.children.push(this.mkNode(n, 'folder')));
        return r;
    },
    norm(s) { return String(s).trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); },
    cleanName(n) { return String(n || '').replace(/[\\/:*?"<>|]/g, '').trim().slice(0, 40); },
    find(id, node = this.fs) {
        if (node.id === id) return node;
        for (const c of node.children || []) { const f = this.find(id, c); if (f) return f; }
        return null;
    },
    parent(id, node = this.fs) {
        for (const c of node.children || []) {
            if (c.id === id) return node;
            const f = this.parent(id, c);
            if (f) return f;
        }
        return null;
    },
    byName(name, type, node = this.fs) {
        const w = this.norm(name);
        for (const c of node.children || []) {
            if (this.norm(c.name) === w && (!type || c.type === type)) return c;
            const f = c.children && this.byName(name, type, c);
            if (f) return f;
        }
        return null;
    },
    inFolder(folder, names) {
        const f = this.byName(folder, 'folder');
        return !!f && names.every(n => f.children.some(c => c.name === n));
    },
    path(id) { const out = []; let n = this.find(id); while (n) { out.unshift(n.name); n = this.parent(n.id); } return out.join(' > '); },
    uniq(p, name) { let n = name, i = 2; while (p.children.some(c => c.name === n)) n = `${name} (${i++})`; return n; },
    isInside(id, anc) { const a = this.find(anc); return !!(a && this.find(id, a)); },
    clone(n) { const c = this.mkNode(n.name, n.type, n.content); (n.children || []).forEach(k => c.children.push(this.clone(k))); return c; },

    add(parentId, name, type, content) {
        const p = this.find(parentId);
        name = this.cleanName(name);
        if (!p || p.type !== 'folder' || !name) return null;
        const n = this.mkNode(this.uniq(p, name), type, content);
        p.children.push(n); this.changed();
        return n;
    },
    rename(id, name) {
        const n = this.find(id), p = this.parent(id);
        name = this.cleanName(name);
        if (!n || !p || !name) return false;
        if (n.name !== name) n.name = this.uniq(p, name);
        this.changed(); return true;
    },
    move(id, toId) {
        const n = this.find(id), to = this.find(toId), p = this.parent(id);
        if (!n || !to || !p || to.type !== 'folder' || p.id === toId || this.isInside(toId, id)) return false;
        p.children = p.children.filter(c => c.id !== id);
        n.name = this.uniq(to, n.name); to.children.push(n); this.changed();
        return true;
    },
    copy(id, toId) {
        const n = this.find(id), to = this.find(toId);
        if (!n || !to || to.type !== 'folder') return false;
        const c = this.clone(n); c.name = this.uniq(to, n.name); to.children.push(c); this.changed();
        return true;
    },
    del(id) {
        const n = this.find(id), p = this.parent(id);
        if (!n || !p) return false;
        p.children = p.children.filter(c => c.id !== id);
        this.trash.push({ node: n, from: p.id }); this.changed();
        return true;
    },
    restore(i) {
        const t = this.trash[i];
        if (!t) return;
        const p = this.find(t.from) || this.fs;
        t.node.name = this.uniq(p, t.node.name); p.children.push(t.node); this.trash.splice(i, 1); this.changed();
    },
    empty() { this.trash = []; this.changed(); },

    /** Valida um sistema de arquivos vindo de perfil importado */
    cleanFS(raw, depth = 0, cnt = { n: 0 }) {
        if (!raw || typeof raw !== 'object' || depth > 6 || ++cnt.n > 200) return null;
        const name = this.cleanName(raw.name);
        if (!name) return null;
        const n = { id: /^n\d{1,6}$/.test(raw.id) ? raw.id : this.uid(), name, type: raw.type === 'folder' ? 'folder' : 'file' };
        if (n.type === 'folder') {
            n.children = (Array.isArray(raw.children) ? raw.children.slice(0, 50) : []).map(c => this.cleanFS(c, depth + 1, cnt)).filter(Boolean);
        } else n.content = Editor.clean(raw.content);
        return n;
    },
    allFiles() {
        const out = [];
        const walk = n => { if (!n) return; if (n.type === 'file' && n.content) out.push(n); (n.children || []).forEach(walk); };
        walk(Profile.data.fs);
        return out;
    },

    /* ------------------------------------------------ início / missões */
    maxId(n) { let m = parseInt(String(n.id).slice(1), 10) || 0; (n.children || []).forEach(c => { m = Math.max(m, this.maxId(c)); }); return m; },

    /** Monta o simulador em host. opts: { missionId | free, onMission(id) } */
    start(host, opts) {
        this.opts = opts; this.free = !!opts.free; this.mission = opts.free ? null : SIM_MISSIONS[opts.missionId];
        this.trash = []; this.clip = null; this.wins = []; this.flags = {}; this.done = []; this.finished = false;
        if (this.free) {
            this.fs = Profile.data.fs ? this.cleanFS(Profile.data.fs) : null;
            if (!this.fs) { this._id = 0; this.fs = this.defaultFS(); } else this._id = this.maxId(this.fs);
        } else { this._id = 0; this.fs = this.mission.setup(this); }
        host.innerHTML = '';
        const grid = el('div', 'grid md:grid-cols-3 gap-4');
        this.panel = el('div', BTN.CARD + ' md:col-span-1 self-start');
        this.desk = el('div', 'relative md:col-span-2 bg-gray-900 border border-gray-600 rounded-xl overflow-hidden');
        this.desk.style.height = '480px';
        this.desk.setAttribute('aria-label', 'Área de trabalho simulada');
        grid.append(this.panel, this.desk);
        host.appendChild(grid);
        const icons = el('div', 'absolute left-3 top-3 flex flex-col gap-3');
        const ic = (emoji, label, fn) => { const b = btn('', 'w-20 text-center text-gray-100 hover:bg-gray-700 rounded p-1', null); b.innerHTML = `<span class="text-3xl block" aria-hidden="true">${emoji}</span><span class="text-xs">${label}</span>`; b.ondblclick = fn; b.onkeydown = e => { if (e.key === 'Enter') fn(); }; b.title = 'Dê dois cliques (ou Enter) para abrir'; return b; };
        icons.append(ic('💻', 'Meu Computador', () => { this.flags.openedPC = true; this.openWin('explorer', this.fs.id); this.check(); }), ic('🗑️', 'Lixeira', () => this.openWin('trash')));
        this.desk.appendChild(icons);
        this.renderPanel();
    },

    renderPanel() {
        const p = this.panel;
        p.innerHTML = '';
        if (!this.mission) {
            p.append(el('h3', 'font-bold text-lg mb-2', 'Modo livre'), el('p', 'text-sm text-gray-300', 'Explore à vontade. Suas pastas e documentos ficam salvos no seu perfil.'),
                el('p', 'text-sm text-gray-400 mt-3', 'Dicas: dois cliques abrem; arraste um item para dentro de uma pasta; Delete exclui; F2 renomeia; Ctrl+C, Ctrl+X e Ctrl+V copiam, recortam e colam.'));
            return;
        }
        p.append(el('h3', 'font-bold text-lg', this.mission.title), el('p', 'text-sm text-gray-300 mb-3', this.mission.intro));
        const ul = el('ol', 'space-y-2 text-sm');
        this.mission.steps.forEach((s, i) => {
            const li = el('li', 'flex gap-2 ' + (this.done[i] ? 'text-green-400' : 'text-gray-200'));
            li.append(el('span', '', this.done[i] ? '✔' : '○'), el('span', '', s.t));
            ul.appendChild(li);
        });
        p.appendChild(ul);
        if (this.finished) p.appendChild(el('p', 'mt-4 font-bold text-green-400', 'Missão cumprida! Muito bem!'));
    },

    check() {
        if (!this.mission) return;
        let all = true;
        this.mission.steps.forEach((s, i) => { if (!this.done[i] && s.ok(this)) this.done[i] = true; if (!this.done[i]) all = false; });
        this.renderPanel();
        if (all && !this.finished) {
            this.finished = true;
            this.renderPanel();
            if (this.opts.onMission) this.opts.onMission(this.opts.missionId);
        }
    },

    changed() {
        this.wins.forEach(w => w.render && w.render());
        this.check();
        if (this.free) { Profile.data.fs = this.fs; clearTimeout(this._pt); this._pt = setTimeout(() => Profile.save(), 500); }
    },

    /* ------------------------------------------------ janelas */
    closeWin(w) {
        w.el.remove();
        this.wins = this.wins.filter(x => x !== w);
        this.flags.closed = true;
        this.check();
    },

    openWin(kind, arg) {
        const w = { kind, arg, folderId: kind === 'explorer' ? arg : null, sel: null };
        const box = el('div', 'absolute bg-gray-800 border border-gray-500 rounded-lg shadow-xl overflow-hidden flex flex-col');
        const n = this.wins.length;
        box.style.cssText = `left:${110 + n * 26}px;top:${24 + n * 22}px;width:min(86%,430px);max-height:92%;z-index:${++this.zc}`;
        box.setAttribute('role', 'dialog');
        const bar = el('div', 'flex items-center justify-between bg-gray-700 px-3 py-2 cursor-move select-none');
        bar.tabIndex = 0;
        bar.style.touchAction = 'none';
        const ttl = el('span', 'font-bold text-sm');
        const x = btn('✕', 'w-7 h-7 rounded bg-red-600 hover:bg-red-500 text-white text-sm', () => this.closeWin(w));
        x.setAttribute('aria-label', 'Fechar janela');
        bar.append(ttl, x);
        const body = el('div', 'p-3 overflow-auto');
        body.tabIndex = 0;
        box.append(bar, body);
        w.el = box; w.body = body;
        const moveTo = (l, t) => {
            const d = this.desk.getBoundingClientRect();
            box.style.left = Math.max(0, Math.min(d.width - 80, l)) + 'px';
            box.style.top = Math.max(0, Math.min(d.height - 40, t)) + 'px';
            this.flags.moved = true; this.check();
        };
        bar.onpointerdown = e => {
            if (e.target === x) return;
            bar.setPointerCapture(e.pointerId);
            const r = box.getBoundingClientRect(), d = this.desk.getBoundingClientRect(), ox = e.clientX - r.left, oy = e.clientY - r.top;
            box.style.zIndex = ++this.zc;
            bar.onpointermove = ev => moveTo(ev.clientX - d.left - ox, ev.clientY - d.top - oy);
            bar.onpointerup = () => { bar.onpointermove = null; };
        };
        bar.onkeydown = e => {
            const step = { ArrowLeft: [-20, 0], ArrowRight: [20, 0], ArrowUp: [0, -20], ArrowDown: [0, 20] }[e.key];
            if (step) { e.preventDefault(); moveTo(box.offsetLeft + step[0], box.offsetTop + step[1]); }
        };
        box.onpointerdown = () => { box.style.zIndex = ++this.zc; };
        w.render = () => {
            if (kind === 'explorer') { ttl.textContent = '📁 ' + (this.find(w.folderId) || this.fs).name; this.renderExplorer(w); }
            else if (kind === 'trash') { ttl.textContent = '🗑️ Lixeira'; this.renderTrash(w); }
        };
        this.wins.push(w);
        this.desk.appendChild(box);
        if (kind === 'editor') {
            const f = this.find(arg);
            ttl.textContent = '📄 ' + (f ? f.name : 'Documento');
            if (f) {
                const ed = Editor.mount(body, { html: f.content, onChange: () => { f.content = ed.getHTML(); if (this.free) { Profile.data.fs = this.fs; clearTimeout(this._pt); this._pt = setTimeout(() => Profile.save(), 800); } } });
            }
        } else w.render();
        return w;
    },

    renderExplorer(w) {
        const b = w.body, cur = this.find(w.folderId) || this.fs;
        b.innerHTML = '';
        const tools = el('div', 'flex flex-wrap gap-1 mb-2');
        const tl = (label, fn) => { const t = btn(label, 'px-2 py-1 text-xs rounded bg-gray-700 hover:bg-gray-600 text-gray-100', fn); tools.appendChild(t); };
        const sel = () => w.sel && this.find(w.sel);
        const doNew = type => { const nm = prompt(type === 'folder' ? 'Nome da nova pasta:' : 'Nome do novo documento:', type === 'folder' ? 'Nova pasta' : 'Novo documento'); if (nm) this.add(cur.id, nm, type, type === 'file' ? '<p></p>' : undefined); };
        const doRename = () => { const s = sel(); if (!s) return UI.notify('Clique em um item primeiro.'); const nm = prompt('Novo nome:', s.name); if (nm) this.rename(s.id, nm); };
        const doDel = () => { const s = sel(); if (!s) return UI.notify('Clique em um item primeiro.'); w.sel = null; this.del(s.id); };
        const doClip = cut => { const s = sel(); if (!s) return UI.notify('Clique em um item primeiro.'); this.clip = { id: s.id, cut }; UI.notify(cut ? 'Item recortado. Abra a pasta de destino e use Colar.' : 'Item copiado. Abra a pasta de destino e use Colar.'); };
        const doPaste = () => { if (!this.clip) return UI.notify('Nada para colar.'); const c = this.clip; if (c.cut) { this.move(c.id, cur.id); this.clip = null; } else this.copy(c.id, cur.id); };
        const doUp = () => { const p = this.parent(cur.id); if (p) { w.folderId = p.id; w.sel = null; this.renderExplorer(w); w.render(); } };
        tl('⬆ Subir', doUp); tl('📁 Nova pasta', () => doNew('folder')); tl('📄 Novo documento', () => doNew('file'));
        tl('✏️ Renomear', doRename); tl('Copiar', () => doClip(false)); tl('Recortar', () => doClip(true)); tl('Colar', doPaste); tl('🗑️ Excluir', doDel);
        b.appendChild(tools);
        b.appendChild(el('p', 'text-xs text-gray-400 mb-2', this.path(cur.id)));
        const grid = el('div', 'grid grid-cols-3 gap-2');
        const open = n => { if (n.type === 'folder') { w.folderId = n.id; w.sel = null; this.flags.openedFolder = true; w.render(); this.check(); } else this.openWin('editor', n.id); };
        if (!cur.children.length) grid.appendChild(el('p', 'col-span-3 text-sm text-gray-500 italic', 'Pasta vazia.'));
        cur.children.forEach(n => {
            const it = btn('', 'rounded p-2 text-center text-gray-100 ' + (w.sel === n.id ? 'bg-blue-700' : 'hover:bg-gray-700'), () => { w.sel = n.id; this.renderExplorer(w); });
            it.innerHTML = `<span class="text-3xl block" aria-hidden="true">${n.type === 'folder' ? '📁' : '📄'}</span>`;
            it.appendChild(el('span', 'text-xs break-all', n.name));
            it.setAttribute('aria-pressed', String(w.sel === n.id));
            it.draggable = true;
            it.ondblclick = () => open(n);
            it.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); open(n); } };
            it.ondragstart = e => { this.dragId = n.id; e.dataTransfer.setData('text/plain', n.id); };
            if (n.type === 'folder') { it.ondragover = e => e.preventDefault(); it.ondrop = e => { e.preventDefault(); if (this.dragId) this.move(this.dragId, n.id); this.dragId = null; }; }
            grid.appendChild(it);
        });
        b.appendChild(grid);
        b.onkeydown = e => {
            if (e.target.tagName === 'INPUT') return;
            const k = e.key.toLowerCase();
            if (e.key === 'Delete') { e.preventDefault(); doDel(); }
            else if (e.key === 'F2') { e.preventDefault(); doRename(); }
            else if (e.ctrlKey && k === 'c') { e.preventDefault(); doClip(false); }
            else if (e.ctrlKey && k === 'x') { e.preventDefault(); doClip(true); }
            else if (e.ctrlKey && k === 'v') { e.preventDefault(); doPaste(); }
            else if (e.key === 'Backspace') { e.preventDefault(); doUp(); }
        };
    },

    renderTrash(w) {
        const b = w.body;
        b.innerHTML = '';
        if (!this.trash.length) b.appendChild(el('p', 'text-sm text-gray-500 italic', 'A lixeira está vazia.'));
        this.trash.forEach((t, i) => {
            const r = el('div', 'flex items-center justify-between gap-2 mb-2');
            r.appendChild(el('span', 'text-sm', (t.node.type === 'folder' ? '📁 ' : '📄 ') + t.node.name));
            r.appendChild(btn('Restaurar', 'px-2 py-1 text-xs rounded bg-green-600 hover:bg-green-500 text-white', () => this.restore(i)));
            b.appendChild(r);
        });
        if (this.trash.length) b.appendChild(btn('Esvaziar lixeira', 'px-2 py-1 text-xs rounded bg-red-600 hover:bg-red-500 text-white', () => { if (confirm('Esvaziar a lixeira? Isso apaga os itens de vez.')) this.empty(); }));
    },

    /* ------------------------------------------------ tela do simulador (escolha de missão) e execução em sequência */
    mount() {
        mkScreen('sim');
        UI.onShow.sim = () => this.renderMenu();
    },

    renderMenu() {
        const s = document.getElementById('screen-sim');
        s.innerHTML = '';
        s.appendChild(backBtn('home'));
        s.appendChild(el('h2', 'text-3xl font-bold mb-2', 'Simulador de Computador'));
        s.appendChild(el('p', 'text-gray-400 mb-4', 'Um computador de mentirinha para você treinar sem medo de errar. Escolha uma missão ou explore no modo livre.'));
        const grid = el('div', 'grid md:grid-cols-2 gap-3 mb-6');
        Object.entries(SIM_MISSIONS).forEach(([id, m]) => {
            const c = el('div', BTN.CARD);
            const done = Profile.data.journey['sim_' + id] && Profile.data.journey['sim_' + id].done;
            c.append(el('p', 'font-bold', (done ? '✔ ' : '') + m.title), el('p', 'text-sm text-gray-400 mb-3', m.intro));
            c.appendChild(btn(done ? 'Fazer de novo' : 'Começar missão', BTN.P, () => this.runOne(id)));
            grid.appendChild(c);
        });
        const free = el('div', BTN.CARD);
        free.append(el('p', 'font-bold', 'Modo livre'), el('p', 'text-sm text-gray-400 mb-3', 'Crie pastas e documentos. Fica salvo no seu perfil.'), btn('Abrir modo livre', BTN.S, () => this.runFree()));
        grid.appendChild(free);
        s.appendChild(grid);
        s.appendChild(el('div')).id = 'sim-host';
    },

    runOne(id) {
        const host = document.getElementById('sim-host');
        this.start(host, { missionId: id, onMission: mid => Journey.simDone(mid) });
        host.scrollIntoView({ behavior: 'smooth' });
    },
    runFree() {
        const host = document.getElementById('sim-host');
        this.start(host, { free: true });
        host.scrollIntoView({ behavior: 'smooth' });
    },

    /** Usado pelos módulos da Jornada: executa as missões em sequência dentro de box */
    run(box, ids, onAll) {
        let i = 0;
        const go = () => {
            box.innerHTML = '';
            const host = el('div'), foot = el('div', 'mt-4');
            box.append(host, foot);
            this.start(host, {
                missionId: ids[i],
                onMission: mid => {
                    Journey.simDone(mid);
                    if (i < ids.length - 1) foot.appendChild(btn('Próxima missão', BTN.P, () => { i++; go(); }));
                    else onAll(100);
                }
            });
        };
        go();
    }
};
