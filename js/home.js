/* Tela inicial: as cinco áreas da plataforma, o próximo passo recomendado pelo tutor, ferramentas,
   textos contextualizados/interdisciplinares e as atividades enviadas pelo professor. */

const Home = {
    mount() {
        mkScreen('home'); mkScreen('texts');
        UI.onShow.home = () => this.render();
        UI.onShow.texts = () => this.renderTexts();
    },

    cards() {
        const d = Profile.data, jInfo = JOURNEY.filter(m => m.area === 'info'), done = (list) => list.filter(m => Journey.isDone(m.n)).length;
        const area = (k) => { const l = JOURNEY.filter(m => m.area === k); return `${done(l)}/${l.length} módulos`; };
        const c = [
            { key: 'keyboard', icon: '⌨️', title: 'Escola do Teclado', desc: `${d.lessonsCompleted.length}/30 lições. Dez dedos, ABNT2, acentos e atalhos.`, run: () => UI.showScreen('menu') },
            { key: 'info', icon: '🖥️', title: 'Escola da Informática', desc: `${area('info')}. Mouse, janelas, arquivos e pastas.`, run: () => Journey.open('info') },
            { key: 'prod', icon: '📝', title: 'Escola da Produtividade', desc: `${area('prod')}. Textos, e-mail, planilhas e apresentações.`, run: () => Journey.open('prod') },
            { key: 'digital', icon: '🌐', title: 'Escola Digital', desc: `${area('digital')}. Pesquisa, segurança e inteligência artificial.`, run: () => Journey.open('digital') },
            { key: 'teacher', icon: '👩‍🏫', title: 'Laboratório do Professor', desc: 'Turmas, relatórios, atividades e CSV (protegido por PIN).', run: () => Teacher.open() },
            { key: 'hunt', icon: '🔤', title: 'Jogo das Letras', desc: 'Figura e primeira letra. Sem tempo e sem pressa.', run: () => Lab.hunt() },
            { key: 'lab', icon: '🧪', title: 'Laboratório do Teclado', desc: 'Explore cada tecla, Shift, Ctrl, Alt e atalhos.', run: () => UI.showScreen('lab') },
            { key: 'sim', icon: '💻', title: 'Simulador de Computador', desc: 'Janelas, pastas, arquivos e lixeira de mentirinha.', run: () => UI.showScreen('sim') },
            { key: 'editor', icon: '✍️', title: 'Editor de Textos', desc: 'Escreva, formate e salve no seu portfólio.', run: () => Docs.openEditor() },
            { key: 'portfolio', icon: '🗂️', title: 'Meu Portfólio', desc: 'Seus trabalhos guardados.', run: () => UI.showScreen('portfolio') },
            { key: 'texts', icon: '📚', title: 'Textos para treinar', desc: 'Receita, currículo, e-mail e textos de outras matérias.', run: () => UI.showScreen('texts') }
        ];
        jInfo.length && JOURNEY.forEach(m => c.push({ key: 'mod' + m.n, hidden: true, icon: m.icon, title: `Módulo ${m.n}: ${m.title}`, desc: AREAS[m.area].label, run: () => Journey.run(m.n) }));
        return c;
    },

    render() {
        const s = document.getElementById('screen-home'), d = Profile.data, st = STAGES[d.stage];
        s.innerHTML = '';
        const hello = el('div', BTN.CARD + ' mb-5 flex flex-wrap items-center justify-between gap-3');
        const who = el('div');
        who.append(el('h2', 'text-3xl font-bold', `Olá, ${d.name || 'aluno'}!`), el('p', 'text-gray-400', st ? `${st.icon} ${st.label}: ${st.blurb}` : 'Escolha o seu percurso para receber sugestões sob medida.'));
        const ctl = el('div', 'flex flex-wrap items-center gap-3');
        const sel = el('select', 'bg-gray-900 border border-gray-600 rounded p-2 text-gray-100 text-sm');
        sel.setAttribute('aria-label', 'Percurso');
        sel.appendChild(Object.assign(el('option', '', 'Percurso...'), { value: '' }));
        Object.entries(STAGES).forEach(([k, v]) => sel.appendChild(Object.assign(el('option', '', `${v.icon} ${v.label}`), { value: k })));
        sel.value = d.stage || '';
        sel.onchange = () => { d.stage = sel.value; Profile.save(); Students.syncMeta(); Stages.apply(); this.render(); };
        const lbl = el('label', 'flex items-center gap-2 text-sm text-gray-300');
        const cb = el('input'); cb.type = 'checkbox'; cb.checked = d.learnFirst !== false;
        cb.onchange = () => { d.learnFirst = cb.checked; Profile.save(); };
        lbl.append(cb, document.createTextNode('Aprenda antes de praticar'));
        ctl.append(sel, lbl);
        hello.append(who, ctl);
        s.appendChild(hello);

        const rec = Tutor.next(d), next = el('div', BTN.CARD + ' mb-5 border-blue-500 flex flex-wrap items-center justify-between gap-3');
        next.append(el('p', '', '➡️ Próximo passo recomendado: ' + rec.text), btn('Começar', BTN.P, rec.run));
        s.appendChild(next);

        this.renderAssigned(s);

        const cards = this.cards(), recKeys = Stages.cfg().rec || [];
        const isRec = c => recKeys.includes(c.key);
        const grid = (list, cls) => { const g = el('div', cls || 'grid sm:grid-cols-2 lg:grid-cols-3 gap-4'); list.forEach(c => g.appendChild(this.card(c, isRec(c)))); return g; };
        if (recKeys.length) {
            s.appendChild(el('h3', 'text-xl font-bold mb-3', 'Recomendado para o seu percurso'));
            s.appendChild(grid(cards.filter(isRec)));
        }
        const rest = cards.filter(c => !c.hidden && !isRec(c));
        const det = el('details', 'mt-6');
        if (!recKeys.length) det.open = true;
        det.appendChild(el('summary', 'cursor-pointer text-xl font-bold mb-3', recKeys.length ? 'Todas as áreas e ferramentas' : 'Áreas e ferramentas'));
        det.appendChild(grid(rest));
        s.appendChild(det);
    },

    card(c, rec) {
        const b = btn('', BTN.CARD + ' text-left hover:border-blue-500 transition w-full', c.run);
        b.append(el('span', 'text-3xl block', c.icon), el('span', 'font-bold block mt-1', c.title + (rec ? ' (recomendado)' : '')), el('span', 'text-sm text-gray-400 block', c.desc));
        return b;
    },

    /* ---------------------------------------------- atividades do professor */
    renderAssigned(s) {
        const d = Profile.data, box = el('div', BTN.CARD + ' mb-5');
        box.appendChild(el('h3', 'text-lg font-bold mb-2', '📌 Atividades da turma'));
        if (!d.assigned.length) box.appendChild(el('p', 'text-sm text-gray-400 mb-2', 'Nenhuma atividade por enquanto. Seu professor pode enviar um arquivo para você importar.'));
        d.assigned.forEach(a => {
            const done = d.assignedDone[a.id], r = el('div', 'flex flex-wrap items-center justify-between gap-2 mb-2');
            const txt = el('span', done ? 'text-green-400' : '', `${done ? '✔ ' : ''}${a.title}${a.note ? ' (' + a.note + ')' : ''}${a.goal ? ' · meta ' + a.goal + '%' : ''}`);
            r.append(txt, btn(done ? 'Fazer de novo' : 'Começar', BTN.S + ' text-sm', () => this.runAssigned(a)));
            box.appendChild(r);
        });
        const imp = el('label', 'inline-block text-sm text-blue-400 hover:text-blue-300 cursor-pointer underline', 'Importar atividades do professor (.json)');
        const f = el('input'); f.type = 'file'; f.accept = '.json,application/json'; f.className = 'sr-only'; f.onchange = () => this.importAssigned(f);
        imp.appendChild(f);
        box.appendChild(imp);
        s.appendChild(box);
    },

    runAssigned(a) {
        if (a.kind === 'lesson') Engine.startLesson(a.ref);
        else if (a.kind === 'module') Journey.run(a.ref);
        else if (a.kind === 'mode') Engine.startMode(a.ref);
        else { Engine.customText = a.ref; Engine.startMode('custom'); }
    },

    importAssigned(input) {
        const file = input.files[0];
        if (!file) return;
        if (file.size > 300000) { alert('Arquivo grande demais.'); input.value = ''; return; }
        const r = new FileReader();
        r.onload = e => {
            try {
                const raw = JSON.parse(e.target.result);
                const items = (Array.isArray(raw.items) ? raw.items : []).slice(0, 30).map(x => Assign.clean(x)).filter(Boolean);
                if (!items.length) throw new Error('vazio');
                const d = Profile.data;
                items.forEach(a => { if (!d.assigned.some(x => x.id === a.id)) d.assigned.push(a); });
                d.assigned = d.assigned.slice(-30);
                Profile.save(); this.render();
                UI.notify(`${items.length} atividade(s) importada(s).`);
            } catch (err) { alert('Arquivo inválido. Use o arquivo de atividades exportado pelo professor.'); }
        };
        r.onloadend = () => { input.value = ''; };
        r.readAsText(file);
    },

    /* ---------------------------------------------- textos para treinar */
    textStage: '',
    renderTexts() {
        const s = document.getElementById('screen-texts'), cur = this.textStage || Profile.data.stage || 'fund';
        s.innerHTML = '';
        s.appendChild(backBtn('home'));
        s.appendChild(el('h2', 'text-3xl font-bold mb-2', 'Textos para treinar'));
        s.appendChild(el('p', 'text-gray-400 mb-4', 'Escolha um texto do dia a dia ou de uma matéria. A digitação segue o padrão ABNT2.'));
        const tabs = el('div', 'flex flex-wrap gap-2 mb-4');
        Object.entries(STAGES).forEach(([k, v]) => tabs.appendChild(btn(`${v.icon} ${v.label}`, (cur === k ? BTN.P : BTN.S) + ' text-sm', () => { this.textStage = k; this.renderTexts(); })));
        s.appendChild(tabs);
        const grid = el('div', 'grid md:grid-cols-2 gap-3 mb-8');
        STAGE_TEXTS[cur].forEach(t => grid.appendChild(this.textCard(t.title, t.t)));
        s.appendChild(grid);
        s.appendChild(el('h3', 'text-xl font-bold mb-3', 'Desafios interdisciplinares'));
        const g2 = el('div', 'grid md:grid-cols-2 gap-3');
        SUBJECT_TEXTS.forEach(t => g2.appendChild(this.textCard(`${t.subj}: ${t.title}`, t.t)));
        s.appendChild(g2);
    },
    textCard(title, text) {
        const c = el('div', BTN.CARD);
        c.append(el('p', 'font-bold mb-1', title), el('p', 'text-sm text-gray-400 mb-3', text.slice(0, 90) + (text.length > 90 ? '...' : '')));
        c.appendChild(btn('Digitar este texto', BTN.P + ' text-sm', () => { Engine.customText = text; Engine.startMode('custom'); }));
        return c;
    }
};

/** Monta todas as áreas dinâmicas (chamado uma vez no carregamento) */
const Platform = {
    mountAll() { [Students, Home, Journey, Sim, Docs, Lab, Teacher].forEach(m => m.mount()); }
};
