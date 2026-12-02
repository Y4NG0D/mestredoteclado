/* Vários alunos no mesmo computador: cada um tem o seu perfil. O localStorage é do navegador,
   então a tela inicial pede a identificação e há um botão explícito para encerrar a sessão. */

const Students = {
    LIST: 'mt_students',
    ACTIVE: 'mt_active',

    list() {
        try {
            const l = JSON.parse(localStorage.getItem(this.LIST) || '[]');
            return Array.isArray(l) ? l.filter(s => s && /^[a-z0-9]{3,24}$/.test(s.id)) : [];
        } catch (e) { return []; }
    },
    setList(l) { try { localStorage.setItem(this.LIST, JSON.stringify(l)); } catch (e) { /* ignorar */ } },
    activeId() { try { return localStorage.getItem(this.ACTIVE) || ''; } catch (e) { return ''; } },
    key(id) { return 'abnt2_pro_profile_' + (id || this.activeId() || 'guest'); },

    init() {
        // migra o perfil único das versões anteriores
        try {
            const old = localStorage.getItem(STORAGE_KEY);
            if (old && !this.list().length) {
                let d = {};
                try { d = JSON.parse(old) || {}; } catch (e) { /* ignorar */ }
                localStorage.setItem(this.key('aluno1'), old);
                this.setList([{ id: 'aluno1', name: String(d.name || 'Aluno 1').slice(0, 40), group: String(d.group || '').slice(0, 40), stage: '', seen: Date.now() }]);
                localStorage.removeItem(STORAGE_KEY);
            }
        } catch (e) { /* ignorar */ }
    },

    mount() {
        const s = mkScreen('students');
        s.classList.add('max-w-3xl');
        UI.onShow.students = () => this.render();
    },

    syncMeta() {
        const id = this.activeId(), l = this.list(), e = l.find(x => x.id === id);
        if (e) { e.name = Profile.data.name || e.name; e.group = Profile.data.group || ''; e.stage = Profile.data.stage || ''; e.seen = Date.now(); this.setList(l); }
    },

    create(name, group, stage) {
        name = String(name || '').replace(/[<>]/g, '').trim().slice(0, 40);
        if (name.length < 2) { UI.notify('Digite o nome do aluno.'); return; }
        const id = ('s' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5)).slice(0, 24);
        const l = this.list();
        l.push({ id, name, group: String(group || '').replace(/[<>]/g, '').trim().slice(0, 40), stage: STAGES[stage] ? stage : '', seen: Date.now() });
        this.setList(l);
        try { localStorage.setItem(this.ACTIVE, id); } catch (e) { /* ignorar */ }
        Profile.data = Profile.defaults();
        const e = l[l.length - 1];
        Object.assign(Profile.data, { name: e.name, group: e.group, stage: e.stage });
        Profile.save();
        this.enter();
    },

    select(id) {
        try { localStorage.setItem(this.ACTIVE, id); } catch (e) { /* ignorar */ }
        Profile.load();
        const e = this.list().find(x => x.id === id);
        if (e && !Profile.data.name) Profile.data.name = e.name;
        this.syncMeta();
        this.enter();
    },

    enter() {
        Stages.apply();
        UI.updateProfileView();
        UI.showScreen('home');
    },

    /** Encerra a sessão: salva, esquece o aluno ativo e limpa os dados temporários da memória */
    logout(ask = true) {
        if (ask && confirm('Baixar uma cópia (.json) do seu progresso antes de sair? Recomendado em computadores compartilhados.')) Profile.exportData();
        if (this.activeId()) { this.syncMeta(); Profile.save(); }
        try { localStorage.removeItem(this.ACTIVE); sessionStorage.clear(); } catch (e) { /* ignorar */ }
        Engine.cleanupAndExit(false);
        Profile.data = Profile.defaults();
        document.body.classList.remove('stage-infantil');
        UI.showScreen('students');
    },

    remove(id) {
        const e = this.list().find(x => x.id === id);
        if (!e || !confirm(`Apagar o aluno "${e.name}" e todo o progresso salvo neste computador? Baixe o arquivo .json antes se quiser guardar.`)) return;
        this.setList(this.list().filter(x => x.id !== id));
        try { localStorage.removeItem(this.key(id)); } catch (err) { /* ignorar */ }
        this.render();
    },

    importAsNew(event) {
        const input = event.target, file = input.files[0];
        if (!file) return;
        if (file.size > 1000000) { alert('Arquivo grande demais para ser um perfil.'); input.value = ''; return; }
        const r = new FileReader();
        r.onload = e => {
            try {
                const raw = JSON.parse(e.target.result);
                if (!raw || typeof raw !== 'object' || !Number.isFinite(raw.xp)) throw new Error('formato');
                const d = Profile.sanitize(raw), id = ('s' + Date.now().toString(36)).slice(0, 24), l = this.list();
                l.push({ id, name: d.name || 'Aluno importado', group: d.group || '', stage: d.stage || '', seen: Date.now() });
                this.setList(l);
                localStorage.setItem(this.key(id), JSON.stringify(d));
                this.render();
                UI.notify('Perfil importado. Escolha o aluno na lista.');
            } catch (err) { alert('Arquivo inválido. Use um perfil exportado pelo Mestre do Teclado.'); }
        };
        r.onloadend = () => { input.value = ''; };
        r.readAsText(file);
    },

    render() {
        const s = document.getElementById('screen-students');
        s.innerHTML = '';
        s.appendChild(el('h2', 'text-3xl font-bold mb-2', 'Quem vai estudar agora?'));
        s.appendChild(el('p', 'text-gray-400 mb-6', 'Escolha o seu nome. O progresso fica salvo neste navegador; para levar para outro computador, use "Baixar progresso" no seu perfil.'));
        const list = this.list();
        const grid = el('div', 'grid sm:grid-cols-2 gap-3 mb-8');
        if (!list.length) grid.appendChild(el('p', 'text-gray-400 italic', 'Ainda não há alunos neste computador. Crie o primeiro abaixo.'));
        list.forEach(e => {
            const card = el('div', BTN.CARD + ' flex items-center gap-3');
            const go = btn('', 'flex-1 text-left', () => this.select(e.id));
            go.appendChild(el('span', 'block font-bold text-lg', (STAGES[e.stage] ? STAGES[e.stage].icon + ' ' : '') + e.name));
            go.appendChild(el('span', 'block text-sm text-gray-400', e.group || 'Sem turma'));
            const del = btn('Apagar', 'text-xs text-red-400 hover:text-red-300', () => this.remove(e.id));
            del.setAttribute('aria-label', 'Apagar o aluno ' + e.name);
            card.append(go, del);
            grid.appendChild(card);
        });
        s.appendChild(grid);

        const form = el('form', BTN.CARD + ' space-y-3');
        form.onsubmit = ev => { ev.preventDefault(); this.create(nm.value, gr.value, st.value); };
        form.appendChild(el('h3', 'text-xl font-bold', 'Novo aluno'));
        const mk = (label, node) => { const w = el('label', 'block'); w.appendChild(el('span', 'block text-sm text-gray-300 mb-1', label)); w.appendChild(node); return w; };
        const inCls = 'w-full bg-gray-900 border border-gray-600 rounded p-2 text-gray-100';
        const nm = el('input', inCls); nm.maxLength = 40; nm.required = true; nm.autocomplete = 'off';
        const gr = el('input', inCls); gr.maxLength = 40; gr.placeholder = 'Ex.: EJA noite'; gr.autocomplete = 'off';
        const st = el('select', inCls);
        st.appendChild(Object.assign(el('option', '', 'Escolha o percurso'), { value: '' }));
        Object.entries(STAGES).forEach(([k, v]) => st.appendChild(Object.assign(el('option', '', `${v.icon} ${v.label}: ${v.blurb}`), { value: k })));
        form.append(mk('Nome', nm), mk('Turma (opcional)', gr), mk('Percurso', st));
        const ok = btn('Criar e entrar', BTN.P); ok.type = 'submit';
        form.appendChild(ok);
        s.appendChild(form);

        const imp = el('label', 'inline-block mt-6 text-sm text-blue-400 hover:text-blue-300 cursor-pointer underline', 'Já tenho um arquivo de progresso (.json): importar como novo aluno');
        const f = el('input'); f.type = 'file'; f.accept = '.json,application/json'; f.className = 'sr-only'; f.onchange = ev => this.importAsNew(ev);
        imp.appendChild(f);
        s.appendChild(imp);
        s.appendChild(el('p', 'text-xs text-gray-500 mt-6', 'Aviso: o progresso é salvo automaticamente neste computador e navegador. Se o navegador limpar os dados do site, o progresso se perde: baixe o arquivo .json de vez em quando.'));
    }
};
