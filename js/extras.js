/* Suporte compartilhado pelas áreas: telas dinâmicas, voz, etapas de ensino, tutor adaptativo,
   relatórios/certificado e a sequência "Aprenda antes de praticar". */

const BTN = {
    P: 'px-4 py-2 rounded bg-blue-600 hover:bg-blue-500 text-white font-semibold transition',
    S: 'px-4 py-2 rounded bg-gray-700 hover:bg-gray-600 text-gray-100 transition',
    CARD: 'bg-gray-800 border border-gray-700 rounded-xl p-5'
};

function btn(text, cls, fn) {
    const b = el('button', cls, text);
    b.type = 'button';
    if (fn) b.onclick = fn;
    return b;
}

/** Cria uma tela (<main class="screen">) e a registra no UI */
function mkScreen(id) {
    const m = document.createElement('main');
    m.id = 'screen-' + id;
    m.className = 'screen p-4 md:p-8 max-w-6xl mx-auto w-full flex-grow';
    m.setAttribute('tabindex', '-1');
    document.body.insertBefore(m, document.querySelector('footer'));
    UI.screens.push(id);
    return m;
}

function backBtn(to = 'home', label = 'Voltar ao início') {
    const b = btn('', 'mb-6 text-gray-400 hover:text-white transition flex items-center gap-2', () => UI.showScreen(to));
    b.innerHTML = '<i class="fa-solid fa-arrow-left" aria-hidden="true"></i> ';
    b.appendChild(document.createTextNode(label));
    return b;
}

function todayStr() { return new Date().toISOString().slice(0, 10); }

/* ---------------------------------------------------------------- Voz (narração) */
const Voice = {
    say(t) {
        try {
            if (!('speechSynthesis' in window)) return;
            speechSynthesis.cancel();
            const u = new SpeechSynthesisUtterance(t);
            u.lang = 'pt-BR'; u.rate = 0.9;
            u.onend = u.onerror = () => AudioEngine.unduck();
            AudioEngine.duck(20000);
            speechSynthesis.speak(u);
        } catch (e) { /* ignorar */ }
    },
    maybe(t) { if (Stages.cfg().voice) this.say(t); }
};

/* ---------------------------------------------------------------- Etapas de ensino */
const Stages = {
    key() { return (Profile.data && Profile.data.stage) || ''; },
    cfg() { return STAGES[this.key()] || { relaxSpeed: false, voice: false, rec: [], label: '' }; },
    apply() {
        document.body.classList.toggle('stage-infantil', this.key() === 'infantil');
        const c = document.getElementById('nav-student');
        if (c) c.textContent = Profile.data.name || 'Aluno';
    },
    contextTexts() { return STAGE_TEXTS[this.key() || 'fund'] || STAGE_TEXTS.fund; },
    pickText() { const l = this.contextTexts(); return l[Math.floor(Math.random() * l.length)].t; }
};

/* ---------------------------------------------------------------- Tutor adaptativo (regras + mapa de calor, 100% offline) */
const Tutor = {
    trend(d) {
        const h = d.history || [];
        if (h.length < 4) return null;
        const n = Math.min(5, Math.floor(h.length / 2));
        const avg = a => a.reduce((s, x) => s + x.a, 0) / a.length;
        return Math.round((avg(h.slice(-n)) - avg(h.slice(-2 * n, -n))) * 10) / 10;
    },
    topErrors(d, n = 3) { return Object.entries(d.errorHeatmap || {}).sort((a, b) => b[1] - a[1]).slice(0, n); },
    label(code) {
        if (code === 'Technique') return 'o uso do Shift e do AltGr';
        return LAYOUT_BY_CODE[code] ? `a tecla ${keyLabel(code)}` : code;
    },
    insights(d) {
        const out = [], t = this.trend(d), te = this.topErrors(d, 1)[0];
        if (t !== null) {
            if (t >= 2) out.push(`Sua precisão subiu ${t} pontos nas últimas sessões. Continue assim!`);
            else if (t <= -2) out.push(`Sua precisão caiu ${Math.abs(t)} pontos nas últimas sessões. Vá com calma e faça um treino de revisão.`);
            else out.push('Sua precisão está estável. Para avançar, foque nos acertos e não na pressa.');
        }
        if (te && te[0] === 'Technique') out.push('Erros frequentes no Shift ou AltGr: revise a Lição 17 antes de seguir em frente.');
        else if (te) out.push(`O erro mais comum é em ${this.label(te[0])}. O treino "Meus Erros" ajuda a corrigir.`);
        return out;
    },
    /** Próximo passo recomendado: { text, run } */
    next(d) {
        const t = this.trend(d), te = this.topErrors(d, 1)[0];
        if (te && te[0] === 'Technique' && te[1] >= 3) return { text: 'Revise o uso do Shift e do AltGr (Lição 17).', run: () => Engine.startLesson(17) };
        if (t !== null && t <= -3) return { text: 'Faça o treino dos seus erros para recuperar a precisão.', run: () => Engine.startMode('weak') };
        if (Stages.key() === 'infantil') return { text: 'Brinque no Jogo das Letras.', run: () => Lab.hunt() };
        const nl = CAMPAIGN_LESSONS.find(l => !d.lessonsCompleted.includes(l.id));
        const nm = JOURNEY.find(m => !(d.journey[m.n] && d.journey[m.n].done));
        if (nm && (!nl || journeyCount(d) <= d.lessonsCompleted.length / 2)) return { text: `Módulo ${nm.n}: ${nm.title}.`, run: () => Journey.run(nm.n) };
        if (nl) return { text: `Lição ${nl.id}: ${nl.title}.`, run: () => Engine.startLesson(nl.id) };
        return { text: 'Você completou tudo! Revise com o Desafio do Dia.', run: () => Engine.startMode('daily') };
    }
};

/* ---------------------------------------------------------------- Relatórios e certificado (documentos separados) */
const Reports = {
    metrics(d) {
        const te = Tutor.topErrors(d, 1)[0];
        return {
            lessons: d.lessonsCompleted.length, journey: journeyCount(d), acc: d.avgAcc || 0, rec: d.recordWpm || 0,
            sessions: d.totalSessions || 0, trend: Tutor.trend(d), diff: te ? Tutor.label(te[0]).replace(/^a tecla /, 'tecla ') : '-', last: d.lastDay || '-'
        };
    },
    trendText(t) { return t === null ? 'poucos dados' : t >= 2 ? `subiu ${t} pts` : t <= -2 ? `caiu ${Math.abs(t)} pts` : 'estável'; },
    csvEscape(v) {
        let s = String(v === undefined || v === null ? '' : v);
        if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; // evita fórmulas ao abrir no Excel
        return /[";\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
    },
    canCertify(d) { return d.lessonsCompleted.length >= 30 || journeyCount(d) >= 15; },
    /** type: 'cert' (Certificado de Conclusão) ou 'report' (Relatório de Desempenho) */
    print(d, type) {
        if (type === 'cert' && !this.canCertify(d)) { alert('O certificado fica disponível ao concluir as 30 lições ou os 15 módulos da Jornada. O Relatório de Desempenho pode ser impresso a qualquer momento.'); return; }
        const old = document.getElementById('certificate');
        if (old) old.remove();
        const c = el('div'); c.id = 'certificate';
        const m = this.metrics(d), who = d.name || '(sem nome)', date = new Date().toLocaleDateString('pt-BR');
        c.appendChild(el('h1', '', type === 'cert' ? 'Certificado de Conclusão' : 'Relatório de Desempenho'));
        c.appendChild(el('p', '', 'Mestre do Teclado - Plataforma de Letramento Digital'));
        if (type === 'cert') {
            const done = [];
            if (m.lessons >= 30) done.push('a trilha Escola do Teclado (30 lições de digitação no padrão ABNT2)');
            if (m.journey >= 15) done.push('a Jornada da Informática (15 módulos práticos)');
            const t = el('p', '', `Certificamos que ${who}${d.group ? ' (turma ' + d.group + ')' : ''} concluiu ${done.join(' e ')}, em ${date}.`);
            t.style.cssText = 'font-size:20px;margin:48px 0;line-height:1.6;color:#000;text-align:center';
            c.appendChild(t);
            const sig = el('p', '', '______________________________  Professor(a) responsável');
            sig.style.marginTop = '80px';
            c.appendChild(sig);
        } else {
            const t = el('table');
            [['Aluno', who], ['Turma', d.group || '-'], ['Etapa', (STAGES[d.stage] || {}).label || '-'], ['Data', date],
             ['Lições concluídas', m.lessons + ' de 30'], ['Módulos da Jornada', m.journey + ' de 15'], ['Precisão média', m.acc + '%'],
             ['PPM recorde', m.rec], ['Sessões realizadas', m.sessions], ['Tendência da precisão', this.trendText(m.trend)],
             ['Dificuldade recorrente', m.diff], ['Última prática', m.last]]
                .forEach(([k, v]) => { const tr = el('tr'); tr.append(el('th', '', k), el('td', '', String(v))); t.appendChild(tr); });
            c.appendChild(t);
            const n = el('p', '', 'Este relatório destaca a evolução individual do aluno. A velocidade é apenas um dos indicadores: precisão e autonomia têm mais peso.');
            n.style.marginTop = '24px';
            c.appendChild(n);
        }
        document.body.appendChild(c);
        window.addEventListener('afterprint', () => c.remove(), { once: true });
        window.print();
    }
};

/* ---------------------------------------------------------------- Aprenda antes de praticar (etapas 1 e 2) */
const Learn = {
    should(l) { return Profile.data.learnFirst !== false && !Profile.data.lessonsCompleted.includes(l.id); },
    keysFor(l) {
        const prev = new Set();
        CAMPAIGN_LESSONS.filter(x => x.id < l.id).forEach(x => [...x.text].forEach(ch => ch !== ' ' && prev.add(ch)));
        let cur = [...new Set([...l.text].filter(ch => ch !== ' '))];
        const fresh = cur.filter(ch => !prev.has(ch));
        if (fresh.length) cur = fresh;
        const codes = [];
        cur.forEach(ch => { const i = analyzeChar(ch); if (i && i.code && !codes.includes(i.code)) codes.push(i.code); });
        return codes.slice(0, 6);
    },
    clearKeys() { document.querySelectorAll('.key.active').forEach(k => k.classList.remove('active')); },
    hide() {
        const p = document.getElementById('learn-panel');
        if (p) p.remove();
        Engine.state.learning = false;
    },
    show(l) {
        this.hide();
        const g = document.getElementById('screen-game');
        const p = el('section', 'bg-gray-800 border border-blue-500 rounded-xl p-5 mb-4');
        p.id = 'learn-panel';
        p.setAttribute('aria-label', 'Aprenda antes de praticar');
        g.insertBefore(p, g.firstChild);
        Engine.state.learning = true;
        const keys = this.keysFor(l);
        let i = -1;
        const demo = el('p', 'mt-3 text-lg text-sky-300 min-h-[3rem]', keys.length ? 'Aperte "Mostrar no teclado" para ver o dedo certo de cada tecla.' : '');
        demo.setAttribute('aria-live', 'polite');
        const showKey = () => {
            if (!keys.length) return;
            i = (i + 1) % keys.length;
            this.clearKeys();
            const code = keys[i], k = LAYOUT_BY_CODE[code], node = document.getElementById('key-' + code);
            if (node) node.classList.add('active');
            const txt = `Tecla ${keyLabel(code)}: use o dedo ${FINGER_NAMES[k.finger] || 'indicado'}.`;
            demo.textContent = txt;
            Voice.maybe(txt);
        };
        const go = btn('Entendi, vamos praticar', BTN.P, () => {
            this.hide(); this.clearKeys();
            Engine.highlightNextExpectedKeys();
            document.getElementById('hidden-input').focus({ preventScroll: true });
        });
        const row = el('div', 'flex flex-wrap gap-3 mt-4');
        row.append(btn('Mostrar no teclado', BTN.S, showKey), go);
        p.append(el('p', 'text-xs text-blue-300 font-bold', 'APRENDA ANTES DE PRATICAR: 1 EXPLICAÇÃO, 2 DEMONSTRAÇÃO'),
            el('h3', 'text-xl font-bold mt-1', `Lição ${l.id}: ${l.title}`), el('p', 'mt-2 text-gray-200', l.desc),
            el('p', 'mt-2 text-sm text-gray-400', 'Depois vem a prática com dicas, a prática sem dicas e a aplicação no dia a dia.'), demo, row);
        Voice.maybe(`${l.title}. ${l.desc}`);
        go.focus();
    }
};

/* ---------------------------------------------------------------- Ganchos de fim de sessão e atividades do professor */
const Extras = {
    tempBlind: false,
    afterSession(s, passed, acc) {
        if (this.tempBlind) {
            this.tempBlind = false;
            try { A11y.applyBlind(localStorage.getItem(BLIND_KEY) === '1'); } catch (e) { A11y.applyBlind(false); }
        }
        const box = document.getElementById('res-extras');
        if (!box) return;
        box.innerHTML = '';
        const rec = Tutor.next(Profile.data);
        const row = el('div', 'flex flex-wrap justify-center items-center gap-3');
        box.appendChild(el('p', 'text-sm text-gray-300 mb-2', 'Próximo passo recomendado: ' + rec.text));
        row.appendChild(btn('Fazer agora', BTN.P, rec.run));
        if (s.mode === 'lesson' && passed) {
            const id = s.lessonRef.id;
            row.appendChild(btn('Praticar sem dicas', BTN.S, () => { A11y.applyBlind(true); this.tempBlind = true; Engine.startLesson(id); }));
            row.appendChild(btn('Aplicar no dia a dia', BTN.S, () => { Engine.customText = Stages.pickText(); Engine.startMode('custom'); }));
        }
        box.appendChild(row);
        this.markAssigned(s, acc, passed);
    },
    markAssigned(s, acc, passed) {
        const d = Profile.data;
        let changed = false;
        (d.assigned || []).forEach(a => {
            if (d.assignedDone[a.id]) return;
            const ok = a.kind === 'lesson' ? (s.mode === 'lesson' && s.lessonRef.id === a.ref && passed)
                : a.kind === 'mode' ? (s.mode === a.ref && acc >= (a.goal || 0))
                : a.kind === 'text' ? (s.mode === 'custom' && s.text === a.ref && acc >= (a.goal || 0)) : false;
            if (ok) { d.assignedDone[a.id] = todayStr(); changed = true; }
        });
        if (changed) Profile.save();
    }
};
