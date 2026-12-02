/* Laboratório do Professor: lê os perfis dos alunos deste computador e os arquivos .json importados,
   mostra a evolução individual (sem ranking), exporta CSV e distribui atividades por arquivo.
   O PIN protege a tela neste computador; não é segurança forte (tudo é local). */

const ASSIGN_MODES = { rush: 'Corrida de 90 s', marathon: 'Maratona', accents: 'Acentos e símbolos', daily: 'Desafio do Dia', weak: 'Treino dos meus erros', shortcuts: 'Atalhos do Windows' };

const Assign = {
    clean(raw) {
        if (!raw || typeof raw !== 'object') return null;
        const id = /^[a-z0-9]{3,24}$/.test(raw.id) ? raw.id : null, kind = raw.kind;
        if (!id || !['lesson', 'module', 'mode', 'text'].includes(kind)) return null;
        const a = { id, kind, title: String(raw.title || '').replace(/[<>]/g, '').slice(0, 60), note: String(raw.note || '').replace(/[<>]/g, '').slice(0, 120), goal: Math.min(100, Math.max(0, parseInt(raw.goal, 10) || 0)) };
        if (!a.title) return null;
        if (kind === 'lesson') { a.ref = parseInt(raw.ref, 10); if (!(a.ref >= 1 && a.ref <= CAMPAIGN_LESSONS.length)) return null; }
        else if (kind === 'module') { a.ref = parseInt(raw.ref, 10); if (!JOURNEY.some(m => m.n === a.ref)) return null; }
        else if (kind === 'mode') { if (!ASSIGN_MODES[raw.ref]) return null; a.ref = raw.ref; }
        else { a.ref = [...String(raw.ref || '').replace(/\s+/g, ' ').trim()].filter(c => c === ' ' || analyzeChar(c)).join('').slice(0, 800).trim(); if (a.ref.length < 10) return null; }
        return a;
    }
};

const Teacher = {
    PIN: 'mt_teacher_pin', ROSTER: 'mt_roster', ASSIGN: 'mt_assign', ok: false, turma: '',

    hash(s) { let h = 5381; for (const c of String(s)) h = ((h << 5) + h + c.charCodeAt(0)) | 0; return String(h); },
    store(k) { try { const v = JSON.parse(localStorage.getItem(k) || '[]'); return Array.isArray(v) ? v : []; } catch (e) { return []; } },
    put(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { alert('Não foi possível salvar (armazenamento cheio ou bloqueado).'); } },

    mount() { mkScreen('teacher'); UI.onShow.teacher = () => this.render(); },

    open() {
        if (this.ok) { UI.showScreen('teacher'); return; }
        let saved = '';
        try { saved = localStorage.getItem(this.PIN) || ''; } catch (e) { /* ignorar */ }
        if (!saved) {
            const p = prompt('Primeiro acesso: crie um PIN do professor (4 a 8 números). Ele protege os relatórios neste computador.');
            if (p === null) return;
            if (!/^\d{4,8}$/.test(p)) { alert('PIN inválido. Use de 4 a 8 números.'); return; }
            try { localStorage.setItem(this.PIN, this.hash(p)); } catch (e) { /* ignorar */ }
            this.ok = true; UI.showScreen('teacher');
        } else {
            const p = prompt('PIN do professor:');
            if (p !== null && this.hash(p) === saved) { this.ok = true; UI.showScreen('teacher'); } else if (p !== null) alert('PIN incorreto.');
        }
    },
    lock() { this.ok = false; UI.showScreen('home'); },

    /** Alunos deste computador (dados ao vivo) + perfis importados por arquivo */
    rows() {
        const out = [];
        Students.list().forEach(s => {
            try {
                const raw = localStorage.getItem(Students.key(s.id));
                const d = raw ? Profile.sanitize(JSON.parse(raw)) : Profile.defaults();
                out.push({ name: d.name || s.name, group: d.group || s.group || '', d, src: 'neste computador' });
            } catch (e) { /* ignorar perfil ilegível */ }
        });
        this.store(this.ROSTER).forEach(r => {
            const d = Profile.sanitize(r);
            if (!out.some(o => o.name === d.name && o.group === d.group)) out.push({ name: d.name || 'Sem nome', group: d.group || '', d, src: 'arquivo' });
        });
        return out.sort((a, b) => a.name.localeCompare(b.name, 'pt-BR')); // ordem alfabética: sem ranking
    },

    importFiles(input) {
        const files = [...input.files].slice(0, 60);
        let pending = files.length;
        const ro = this.store(this.ROSTER);
        files.forEach(f => {
            if (f.size > 1000000) { pending--; return; }
            const r = new FileReader();
            r.onload = e => {
                try {
                    const raw = JSON.parse(e.target.result);
                    if (raw && typeof raw === 'object' && Number.isFinite(raw.xp)) {
                        const d = Profile.sanitize(raw), i = ro.findIndex(x => x.name === d.name && x.group === d.group);
                        if (i >= 0) ro[i] = d; else ro.push(d);
                    }
                } catch (err) { /* ignorar arquivo inválido */ }
            };
            r.onloadend = () => { if (--pending <= 0) { this.put(this.ROSTER, ro.slice(-200)); input.value = ''; this.render(); } };
            r.readAsText(f);
        });
        if (!files.length) input.value = '';
    },

    csv(rows) {
        const H = ['Turma', 'Aluno', 'Etapa', 'Licoes_concluidas', 'Modulos_Jornada', 'Precisao_media', 'PPM_recorde', 'Sessoes', 'Tendencia_precisao', 'Dificuldade_recorrente', 'Ultima_pratica'];
        const lines = [H.join(';')];
        rows.forEach(r => {
            const m = Reports.metrics(r.d);
            lines.push([r.group, r.name, (STAGES[r.d.stage] || {}).label || '', m.lessons, m.journey, m.acc, m.rec, m.sessions, Reports.trendText(m.trend), m.diff, m.last].map(v => Reports.csvEscape(v)).join(';'));
        });
        return '\uFEFF' + lines.join('\r\n');
    },
    download(name, text, type) {
        const a = document.createElement('a');
        a.href = URL.createObjectURL(new Blob([text], { type }));
        a.download = name;
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    },

    render() {
        const s = document.getElementById('screen-teacher');
        s.innerHTML = '';
        s.appendChild(backBtn('home'));
        const top = el('div', 'flex flex-wrap justify-between items-center gap-3 mb-2');
        top.append(el('h2', 'text-3xl font-bold', '👩‍🏫 Laboratório do Professor'), btn('Bloquear', BTN.S, () => this.lock()));
        s.appendChild(top);
        s.appendChild(el('p', 'text-gray-400 mb-4', 'Acompanhe a evolução de cada aluno. Não há ranking: o foco é o progresso individual, a precisão e a autonomia.'));

        const all = this.rows(), groups = [...new Set(all.map(r => r.group).filter(Boolean))].sort();
        const rows = all.filter(r => !this.turma || r.group === this.turma);
        const bar = el('div', 'flex flex-wrap items-end gap-3 mb-4');
        const sel = el('select', 'bg-gray-900 border border-gray-600 rounded p-2 text-gray-100');
        sel.setAttribute('aria-label', 'Filtrar por turma');
        sel.appendChild(Object.assign(el('option', '', 'Todas as turmas'), { value: '' }));
        groups.forEach(g => sel.appendChild(Object.assign(el('option', '', g), { value: g })));
        sel.value = this.turma;
        sel.onchange = () => { this.turma = sel.value; this.render(); };
        const imp = el('label', BTN.S + ' cursor-pointer', 'Importar perfis (.json)');
        const f = el('input'); f.type = 'file'; f.accept = '.json,application/json'; f.multiple = true; f.className = 'sr-only'; f.onchange = () => this.importFiles(f);
        imp.appendChild(f);
        bar.append(sel, imp, btn('Exportar CSV', BTN.P, () => this.download('turma.csv', this.csv(rows), 'text/csv;charset=utf-8')));
        s.appendChild(bar);

        const avg = rows.length ? Math.round(rows.reduce((t, r) => t + (r.d.avgAcc || 0), 0) / rows.length * 10) / 10 : 0;
        s.appendChild(el('p', 'text-sm text-gray-300 mb-3', `${rows.length} aluno(s) · precisão média da turma: ${avg}%`));

        const wrap = el('div', 'overflow-x-auto mb-8'), tbl = el('table', 'w-full text-sm text-left');
        const head = el('tr', 'border-b border-gray-600 text-gray-400');
        ['Aluno', 'Turma', 'Lições', 'Jornada', 'Precisão', 'PPM recorde', 'Tendência', 'Dificuldade recorrente', 'Relatório'].forEach(t => head.appendChild(el('th', 'py-2 pr-4', t)));
        tbl.appendChild(head);
        if (!rows.length) { const tr = el('tr'); tr.appendChild(Object.assign(el('td', 'py-3 text-gray-500 italic', 'Nenhum aluno ainda. Os alunos criados neste computador aparecem aqui; perfis de outros computadores podem ser importados.'), { colSpan: 9 })); tbl.appendChild(tr); }
        rows.forEach(r => {
            const m = Reports.metrics(r.d), tr = el('tr', 'border-b border-gray-700');
            [r.name, r.group || '-', `${m.lessons}/30`, `${m.journey}/15`, `${m.acc}%`, m.rec, Reports.trendText(m.trend), m.diff].forEach(t => tr.appendChild(el('td', 'py-2 pr-4', String(t))));
            const td = el('td', 'py-2');
            td.appendChild(btn('Imprimir', 'text-blue-400 hover:text-blue-300 underline', () => Reports.print(r.d, 'report')));
            tr.appendChild(td);
            tbl.appendChild(tr);
        });
        wrap.appendChild(tbl);
        s.appendChild(wrap);

        /* atividades */
        s.appendChild(el('h3', 'text-2xl font-bold mb-2', 'Atividades para a turma'));
        s.appendChild(el('p', 'text-gray-400 mb-3 text-sm', 'Crie atividades, exporte o arquivo e entregue aos alunos (pen drive, e-mail ou grupo da turma). Cada aluno importa o arquivo na tela inicial.'));
        const form = el('form', BTN.CARD + ' grid md:grid-cols-2 gap-3 mb-4');
        const inCls = 'w-full bg-gray-900 border border-gray-600 rounded p-2 text-gray-100';
        const fld = (label, node) => { const w = el('label', 'block'); w.append(el('span', 'block text-sm text-gray-300 mb-1', label), node); return w; };
        const title = el('input', inCls); title.maxLength = 60; title.required = true;
        const kind = el('select', inCls);
        [['lesson', 'Lição do curso'], ['module', 'Módulo da Jornada'], ['mode', 'Modo de treino'], ['text', 'Texto livre']].forEach(([v, t]) => kind.appendChild(Object.assign(el('option', '', t), { value: v })));
        const ref = el('select', inCls), text = el('textarea', inCls);
        text.rows = 3; text.classList.add('hidden');
        const fill = () => {
            ref.innerHTML = '';
            const k = kind.value;
            text.classList.toggle('hidden', k !== 'text'); ref.classList.toggle('hidden', k === 'text');
            const opts = k === 'lesson' ? CAMPAIGN_LESSONS.map(l => [l.id, `${l.id}. ${l.title}`]) : k === 'module' ? JOURNEY.map(m => [m.n, `${m.n}. ${m.title}`]) : Object.entries(ASSIGN_MODES);
            if (k !== 'text') opts.forEach(([v, t]) => ref.appendChild(Object.assign(el('option', '', t), { value: v })));
        };
        kind.onchange = fill; fill();
        const goal = el('select', inCls);
        [[0, 'Sem meta'], [80, 'Precisão 80%'], [90, 'Precisão 90%'], [95, 'Precisão 95%']].forEach(([v, t]) => goal.appendChild(Object.assign(el('option', '', t), { value: v })));
        const note = el('input', inCls); note.maxLength = 120;
        const ok = btn('Adicionar atividade', BTN.P); ok.type = 'submit';
        const content = fld('Conteúdo', ref);
        content.appendChild(text);
        form.append(fld('Título', title), fld('Tipo', kind), content, fld('Meta', goal), fld('Recado para o aluno (opcional)', note));
        form.appendChild(ok);
        form.onsubmit = e => {
            e.preventDefault();
            const a = Assign.clean({ id: ('a' + Date.now().toString(36)).slice(0, 24), kind: kind.value, title: title.value, ref: kind.value === 'text' ? text.value : ref.value, goal: goal.value, note: note.value });
            if (!a) { alert('Confira o título e o conteúdo (texto livre: mínimo de 10 caracteres digitáveis).'); return; }
            const list = this.store(this.ASSIGN); list.push(a); this.put(this.ASSIGN, list.slice(-30)); this.render();
        };
        s.appendChild(form);
        const list = this.store(this.ASSIGN).map(x => Assign.clean(x)).filter(Boolean);
        list.forEach(a => {
            const r = el('div', 'flex items-center justify-between gap-3 bg-gray-800 border border-gray-700 rounded-lg p-3 mb-2');
            r.appendChild(el('span', 'text-sm', `${a.title} · ${a.kind === 'lesson' ? 'Lição ' + a.ref : a.kind === 'module' ? 'Módulo ' + a.ref : a.kind === 'mode' ? ASSIGN_MODES[a.ref] : 'Texto livre'}${a.goal ? ' · meta ' + a.goal + '%' : ''}`));
            r.appendChild(btn('Remover', 'text-xs text-red-400 hover:text-red-300', () => { this.put(this.ASSIGN, list.filter(x => x.id !== a.id)); this.render(); }));
            s.appendChild(r);
        });
        if (list.length) s.appendChild(btn('Exportar atividades (.json)', BTN.P + ' mt-2', () => this.download('atividades_turma.json', JSON.stringify({ v: 1, items: list }, null, 2), 'application/json')));
    }
};
