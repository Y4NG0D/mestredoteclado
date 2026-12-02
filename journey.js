/* Jornada da Informática: mapa dos 15 módulos e os tipos de atividade prática (Act).
   Cada módulo = situação real + conceito + atividade interativa. O módulo conclui com 60% ou mais. */

const SITE_PAGES = {
    home: { url: 'www.cidadeexemplo.gov.br', title: 'Prefeitura de Cidade Exemplo', text: 'Bem-vindo ao portal da prefeitura.', links: [['Notícias', 'news'], ['Cultura e Lazer', 'cult'], ['Saúde', 'saude']] },
    news: { url: 'www.cidadeexemplo.gov.br/noticias', title: 'Notícias', text: 'Obras na praça central terminam em março.', links: [['Início', 'home']] },
    saude: { url: 'www.cidadeexemplo.gov.br/saude', title: 'Saúde', text: 'Campanha de vacinação nos postos de saúde.', links: [['Início', 'home']] },
    cult: { url: 'www.cidadeexemplo.gov.br/cultura', title: 'Cultura e Lazer', text: 'Teatros, museus e bibliotecas da cidade.', links: [['Biblioteca Municipal', 'bib'], ['Museu da Cidade', 'museu'], ['Início', 'home']] },
    museu: { url: 'www.cidadeexemplo.gov.br/cultura/museu', title: 'Museu da Cidade', text: 'Visitas de terça a domingo, das 9h às 16h.', links: [['Voltar à Cultura', 'cult']] },
    bib: { url: 'www.cidadeexemplo.gov.br/cultura/biblioteca', title: 'Biblioteca Municipal', text: 'Empréstimo de livros com cartão gratuito.', links: [['Horário de funcionamento', 'hor'], ['Voltar à Cultura', 'cult']] },
    hor: { url: 'www.cidadeexemplo.gov.br/cultura/biblioteca/horarios', title: 'Horário de funcionamento', text: 'Segunda a sexta: 8h às 17h. Sábado: 8h às 12h. Domingo: fechado.', links: [['Voltar à Biblioteca', 'bib']] }
};

const CHECKS = {
    words25: { label: 'Tem pelo menos 25 palavras', fn: r => Editor.words(r) >= 25 },
    words60: { label: 'Tem pelo menos 60 palavras', fn: r => Editor.words(r) >= 60 },
    capital: { label: 'Começa com letra maiúscula', fn: r => /^[A-ZÀ-Ý]/.test((r.innerText || '').trim()) },
    endsDot: { label: 'Termina com ponto final', fn: r => /[.!?]$/.test((r.innerText || '').trim()) },
    bold: { label: 'Tem texto em negrito', fn: r => !!r.querySelector('b,strong') },
    italic: { label: 'Tem texto em itálico', fn: r => !!r.querySelector('i,em') },
    center: { label: 'Tem texto centralizado', fn: r => !!r.querySelector('[style*="center"],[align="center"]') },
    list: { label: 'Tem uma lista', fn: r => !!r.querySelector('ul li,ol li') }
};

/** Avalia fórmulas simples da planilha: =B2+B3, =SOMA(B2:B5), =B7-B6 */
function sheetEval(raw, get, depth = 0) {
    raw = String(raw === undefined ? '' : raw).trim();
    if (raw[0] !== '=') { const n = parseFloat(raw.replace(',', '.')); return Number.isFinite(n) ? n : 0; }
    if (depth > 5) return NaN;
    let f = raw.slice(1).toUpperCase().replace(/SOMA/g, 'SUM');
    f = f.replace(/SUM\(([A-Z])(\d+):([A-Z])(\d+)\)/g, (m, c1, r1, c2, r2) => { let t = 0; for (let r = +r1; r <= +r2; r++) t += get(c1 + r, depth + 1); return t; });
    f = f.replace(/[A-Z]\d+/g, m => get(m, depth + 1));
    if (!/^[0-9+\-*/().\s]+$/.test(f)) return NaN;
    try { return Function('"use strict";return (' + f + ')')(); } catch (e) { return NaN; }
}

const Act = {
    quiz(box, cfg, done) {
        let i = 0, first = 0, tried = false;
        const render = () => {
            box.innerHTML = '';
            const r = cfg.rounds[i];
            box.append(el('p', 'text-sm text-gray-400 mb-2', `Pergunta ${i + 1} de ${cfg.rounds.length}`), el('p', 'text-xl font-bold mb-4', r.q));
            const fb = el('p', 'mt-4 min-h-[1.5rem]');
            fb.setAttribute('aria-live', 'polite');
            const next = btn('Continuar', BTN.P, () => { i++; if (i < cfg.rounds.length) { tried = false; render(); } else { box.innerHTML = ''; box.appendChild(el('p', 'text-xl font-bold', 'Atividade concluída!')); done(Math.round((first / cfg.rounds.length) * 100)); } });
            next.classList.add('hidden');
            r.o.forEach((o, k) => {
                const b = btn(o, BTN.S + ' block w-full text-left mb-2', null);
                b.dataset.o = '1';
                b.onclick = () => {
                    if (k === r.a) {
                        if (!tried) first++;
                        fb.className = 'mt-4 text-green-400'; fb.textContent = 'Muito bem! ' + (r.why || '');
                        box.querySelectorAll('button[data-o]').forEach(x => { x.disabled = true; });
                        next.classList.remove('hidden'); next.focus();
                    } else { tried = true; fb.className = 'mt-4 text-yellow-300'; fb.textContent = 'Quase! Tente outra opção.'; b.disabled = true; }
                };
                box.appendChild(b);
            });
            box.append(fb, next);
        };
        render();
    },

    classify(box, cfg, done) {
        let ok = 0, n = 0;
        box.appendChild(el('p', 'mb-4', cfg.prompt || 'Classifique cada item.'));
        cfg.items.forEach(it => {
            const row = el('div', BTN.CARD + ' mb-3');
            const fb = el('p', 'mt-2 text-sm min-h-[1.25rem]'), bs = el('div', 'flex flex-wrap gap-2');
            fb.setAttribute('aria-live', 'polite');
            row.appendChild(el('p', 'mb-3', it.t));
            cfg.cats.forEach((c, k) => bs.appendChild(btn(c, BTN.S, () => {
                if (k === it.c) { ok++; fb.className = 'mt-2 text-sm text-green-400'; fb.textContent = 'Certo! ' + (it.why || ''); }
                else { fb.className = 'mt-2 text-sm text-yellow-300'; fb.textContent = 'Não é bem assim. ' + (it.why || ''); }
                bs.querySelectorAll('button').forEach(x => { x.disabled = true; });
                if (++n === cfg.items.length) box.appendChild(btn('Ver resultado', BTN.P, () => done(Math.round((ok / n) * 100))));
            })));
            row.append(bs, fb);
            box.appendChild(row);
        });
    },

    order(box, cfg, done) {
        let arr = shuffle([...cfg.items]);
        if (arr.every((t, i) => t === cfg.items[i])) arr.reverse();
        const list = el('div'), fb = el('p', 'mt-3 min-h-[1.5rem]');
        fb.setAttribute('aria-live', 'polite');
        const draw = () => {
            list.innerHTML = '';
            arr.forEach((t, i) => {
                const r = el('div', 'flex items-center gap-2 bg-gray-800 border border-gray-700 rounded-lg p-3 mb-2');
                const up = btn('▲', BTN.S, () => { if (i > 0) { [arr[i - 1], arr[i]] = [arr[i], arr[i - 1]]; draw(); } });
                const dn = btn('▼', BTN.S, () => { if (i < arr.length - 1) { [arr[i + 1], arr[i]] = [arr[i], arr[i + 1]]; draw(); } });
                up.setAttribute('aria-label', 'Subir: ' + t); dn.setAttribute('aria-label', 'Descer: ' + t);
                r.append(el('span', 'flex-1', t), up, dn);
                list.appendChild(r);
            });
        };
        draw();
        box.append(el('p', 'mb-3', cfg.prompt), list, btn('Verificar a ordem', BTN.P, () => {
            if (arr.every((t, i) => t === cfg.items[i])) { fb.className = 'mt-3 text-green-400'; fb.textContent = 'Perfeito! Ordem correta.'; done(100); }
            else { fb.className = 'mt-3 text-yellow-300'; fb.textContent = 'Ainda não. ' + (cfg.hint || 'Pense no começo, no meio e no fim.'); }
        }), fb);
    },

    mouse(box, cfg, done) {
        let i = 0;
        const info = el('p', 'text-xl font-bold mb-3'), arena = el('div', 'relative bg-gray-800 border border-gray-700 rounded-xl');
        info.setAttribute('aria-live', 'polite');
        arena.style.cssText = 'height:320px;touch-action:none;user-select:none;overflow:hidden';
        box.append(info, arena);
        const rnd = m => Math.floor(Math.random() * m);
        const next = () => {
            arena.innerHTML = '';
            if (i >= cfg.rounds.length) { info.textContent = 'Você dominou o mouse!'; done(100); return; }
            const r = cfg.rounds[i];
            info.textContent = `${i + 1} de ${cfg.rounds.length}: ${r.say}`;
            Voice.maybe(r.say);
            const ok = () => { AudioEngine.playSuccess(); i++; setTimeout(next, 300); };
            const item = btn(r.emoji, 'absolute text-5xl', null);
            item.style.left = (15 + rnd(55)) + '%'; item.style.top = (10 + rnd(50)) + '%';
            item.setAttribute('aria-label', r.say);
            arena.appendChild(item);
            if (r.kind === 'click') item.onclick = ok;
            else {
                item.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); ok(); } };
                if (r.kind === 'dbl') item.ondblclick = ok;
                else {
                    const tg = el('div', 'absolute text-6xl', r.target);
                    tg.style.right = '8%'; tg.style.bottom = '8%';
                    arena.appendChild(tg);
                    let drag = false, ox = 0, oy = 0;
                    item.style.touchAction = 'none';
                    item.onpointerdown = e => { drag = true; item.setPointerCapture(e.pointerId); const b = item.getBoundingClientRect(); ox = e.clientX - b.left; oy = e.clientY - b.top; };
                    item.onpointermove = e => { if (!drag) return; const a = arena.getBoundingClientRect(); item.style.left = (e.clientX - a.left - ox) + 'px'; item.style.top = (e.clientY - a.top - oy) + 'px'; };
                    item.onpointerup = () => {
                        if (!drag) return;
                        drag = false;
                        const a = item.getBoundingClientRect(), t = tg.getBoundingClientRect();
                        if (!(a.right < t.left || a.left > t.right || a.bottom < t.top || a.top > t.bottom)) ok();
                    };
                }
            }
        };
        next();
    },

    sim(box, cfg, done) { Sim.run(box, cfg.missions, done); },

    editor(box, cfg, done) {
        box.appendChild(el('p', 'mb-3', cfg.task));
        const host = el('div'), list = el('ul', 'mt-3 text-sm space-y-1');
        box.appendChild(host);
        const ed = Editor.mount(host, {});
        box.append(list, btn('Verificar meu texto', BTN.P + ' mt-3', () => {
            list.innerHTML = '';
            let all = true;
            cfg.checks.forEach(k => { const c = CHECKS[k], ok = c.fn(ed.root); all = all && ok; list.appendChild(el('li', ok ? 'text-green-400' : 'text-yellow-300', (ok ? '✔ ' : '○ ') + c.label)); });
            if (all) { Editor.saveDoc(cfg.docTitle, ed.getHTML()); list.appendChild(el('li', 'text-green-400 font-bold mt-2', 'Tudo certo! Seu texto foi salvo no Portfólio.')); done(100); }
        }));
    },

    site(box, cfg, done) {
        let page = 'home';
        const hist = [];
        box.appendChild(el('p', 'mb-3 font-bold', 'Tarefa: descubra o horário de funcionamento da biblioteca no sábado.'));
        const win = el('div', BTN.CARD + ' mb-4'), bar = el('div', 'flex gap-2 mb-3'), url = el('div', 'flex-1 bg-gray-900 border border-gray-600 rounded px-3 py-2 text-sm text-gray-200');
        const back = btn('◀ Voltar', BTN.S, () => { if (hist.length) { page = hist.pop(); draw(); } });
        bar.append(back, url);
        const content = el('div');
        win.append(bar, content);
        box.appendChild(win);
        const draw = () => {
            const p = SITE_PAGES[page];
            url.textContent = '🔒 ' + p.url;
            content.innerHTML = '';
            content.append(el('h3', 'text-xl font-bold mb-2', p.title), el('p', 'mb-3 text-gray-200', p.text));
            const nav = el('div', 'flex flex-wrap gap-2');
            p.links.forEach(([t, to]) => nav.appendChild(btn(t, 'underline text-blue-400 hover:text-blue-300', () => { hist.push(page); page = to; draw(); })));
            content.appendChild(nav);
        };
        draw();
        const q = el('div');
        box.appendChild(q);
        Act.quiz(q, { rounds: [{ q: 'Qual é o horário da biblioteca no sábado?', o: ['8h às 17h', '8h às 12h', 'Fechado'], a: 1, why: 'Você encontrou a página de horários.' }] }, done);
    },

    email(box, cfg, done) {
        const inCls = 'w-full bg-gray-900 border border-gray-600 rounded p-2 text-gray-100';
        const mk = (label, node) => { const w = el('label', 'block mb-3'); w.append(el('span', 'block text-sm text-gray-300 mb-1', label), node); return w; };
        box.appendChild(el('p', 'mb-3', `Tarefa: envie o seu currículo para ${cfg.to}. Lembre de cumprimentar, escrever o assunto e anexar o arquivo certo.`));
        const to = el('input', inCls), sub = el('input', inCls), body = el('textarea', inCls), att = el('select', inCls), out = el('ul', 'text-sm space-y-1 mt-3');
        body.rows = 5;
        att.appendChild(Object.assign(el('option', '', 'Sem anexo'), { value: '' }));
        cfg.files.forEach(f => att.appendChild(Object.assign(el('option', '', f), { value: f })));
        box.append(mk('Para', to), mk('Assunto', sub), mk('Mensagem', body), mk('Anexo', att));
        box.append(btn('Enviar e-mail', BTN.P, () => {
            const checks = [
                ['Destinatário correto', to.value.trim().toLowerCase() === cfg.to],
                ['Assunto preenchido (mín. 5 letras)', sub.value.trim().length >= 5],
                ['Cumprimento (Bom dia, Olá, Prezados...)', /(bom dia|boa tarde|boa noite|ol[aá]|prezad)/i.test(body.value)],
                ['Mensagem com pelo menos 40 letras', body.value.trim().length >= 40],
                ['Anexo certo: ' + cfg.attach, att.value === cfg.attach]
            ];
            out.innerHTML = '';
            checks.forEach(([t, ok]) => out.appendChild(el('li', ok ? 'text-green-400' : 'text-yellow-300', (ok ? '✔ ' : '○ ') + t)));
            if (checks.every(c => c[1])) { out.appendChild(el('li', 'text-green-400 font-bold mt-2', 'E-mail enviado com sucesso!')); done(100); }
        }), out);
    },

    sheet(box, cfg, done) {
        const rows = [['Item', 'Valor (R$)'], ['Aluguel', '800'], ['Mercado', '450'], ['Luz', '120'], ['Água', '60'], ['Total de despesas', ''], ['Renda do mês', '1800'], ['Sobra', '']];
        const cells = {};
        rows.forEach((r, i) => { if (i > 0) cells['B' + (i + 1)] = r[1]; });
        box.appendChild(el('p', 'mb-3', 'Tarefa: em B6 calcule o total das despesas com uma fórmula (=SOMA(B2:B5)). Em B8 calcule quanto sobra (renda menos despesas) com outra fórmula (=B7-B6).'));
        const tbl = el('table', 'border-collapse mb-3');
        const vals = {};
        const get = (ref, d) => sheetEval(cells[ref], get, d);
        const refresh = () => Object.keys(vals).forEach(k => { const v = sheetEval(cells[k], get); vals[k].textContent = Number.isFinite(v) ? v : 'erro'; });
        const head = el('tr');
        ['', 'A', 'B', 'Resultado'].forEach(t => head.appendChild(el('th', 'border border-gray-600 px-3 py-1 text-gray-400', t)));
        tbl.appendChild(head);
        rows.forEach((r, i) => {
            const tr = el('tr');
            tr.appendChild(el('th', 'border border-gray-600 px-3 py-1 text-gray-400', String(i + 1)));
            tr.appendChild(el('td', 'border border-gray-600 px-3 py-1', r[0]));
            const td = el('td', 'border border-gray-600 p-0');
            if (i > 0) {
                const inp = el('input', 'w-32 bg-gray-900 text-gray-100 px-2 py-1'); inp.value = r[1]; inp.setAttribute('aria-label', `Célula B${i + 1}: ${r[0]}`);
                inp.oninput = () => { cells['B' + (i + 1)] = inp.value; refresh(); };
                td.appendChild(inp);
            }
            tr.appendChild(td);
            const res = el('td', 'border border-gray-600 px-3 py-1 text-right', '');
            if (i > 0) vals['B' + (i + 1)] = res;
            tr.appendChild(res);
            tbl.appendChild(tr);
        });
        const wrap = el('div', 'overflow-x-auto'), fb = el('ul', 'text-sm space-y-1 mt-3');
        wrap.appendChild(tbl);
        refresh();
        box.append(wrap, btn('Verificar a planilha', BTN.P, () => {
            const b6 = String(cells.B6).trim().startsWith('=') && sheetEval(cells.B6, get) === sheetEval(cells.B2, get) + sheetEval(cells.B3, get) + sheetEval(cells.B4, get) + sheetEval(cells.B5, get);
            const b8 = String(cells.B8).trim().startsWith('=') && sheetEval(cells.B8, get) === sheetEval(cells.B7, get) - sheetEval(cells.B6, get) && b6;
            fb.innerHTML = '';
            [['B6: fórmula com o total das despesas', b6], ['B8: fórmula com a sobra do mês', b8]].forEach(([t, ok]) => fb.appendChild(el('li', ok ? 'text-green-400' : 'text-yellow-300', (ok ? '✔ ' : '○ ') + t)));
            if (b6 && b8) { fb.appendChild(el('li', 'text-green-400 font-bold mt-2', 'Planilha correta! Se você mudar um valor, o resultado muda sozinho.')); done(100); }
        }), fb);
    },

    shortcuts(box, cfg, done) {
        box.appendChild(el('p', 'mb-3', 'Agora pratique de verdade: faça uma rodada do modo Atalhos do Windows e acerte pelo menos 80%. O módulo conclui sozinho quando você passar.'));
        box.appendChild(btn('Praticar atalhos agora', BTN.P, () => Engine.startMode('shortcuts')));
        if (Journey.isDone(14)) { box.appendChild(el('p', 'mt-3 text-green-400', 'Você já concluiu a prática de atalhos.')); done(100); }
    },

    multi(box, cfg, done) {
        let i = 0, total = 0;
        const step = () => {
            box.innerHTML = '';
            const part = el('div');
            box.appendChild(part);
            Act.go(part, cfg.parts[i], s => { total += s; i++; if (i < cfg.parts.length) { box.appendChild(btn('Próxima parte', BTN.P + ' mt-4', step)); } else done(Math.round(total / cfg.parts.length)); });
        };
        step();
    },

    project(box, cfg, done) {
        const n = Object.keys(Profile.data.journey).filter(k => /^\d+$/.test(k) && Journey.isDone(+k) && +k < 15).length;
        box.appendChild(el('p', 'mb-2', 'Escolha um assunto de que você gosta (um bicho, um time, uma receita, sua cidade). Escreva um trabalho com título em negrito, pelo menos 60 palavras e uma lista com os pontos principais.'));
        if (n < 8) box.appendChild(el('p', 'mb-3 text-yellow-300 text-sm', `Dica: você concluiu ${n} dos 14 módulos anteriores. Revisitar os outros ajuda muito no projeto, mas você pode começar agora.`));
        Act.editor(box, { task: '', docTitle: 'Projeto final', checks: ['bold', 'list', 'words60'] }, done);
    },

    go(box, cfg, done) { (this[cfg.type] || (() => box.appendChild(el('p', '', 'Atividade indisponível.'))))(box, cfg, done); }
};
Act.go = Act.go.bind(Act);

const Journey = {
    filter: 'all', cur: 1,
    mount() {
        mkScreen('journey'); mkScreen('module');
        UI.onShow.journey = () => this.renderMap();
        UI.onShow.module = () => this.renderModule();
    },
    open(area) { this.filter = area || 'all'; UI.showScreen('journey'); },
    isDone(n) { const j = Profile.data.journey[n]; return !!(j && j.done); },

    complete(n, score) {
        const d = Profile.data, prev = d.journey[n];
        d.journey[n] = { done: true, score: Math.max(score || 0, prev ? prev.score : 0), date: todayStr() };
        (d.assigned || []).forEach(a => { if (a.kind === 'module' && a.ref === n && !d.assignedDone[a.id]) d.assignedDone[a.id] = todayStr(); });
        Profile.checkBadges();
        Profile.save();
    },
    simDone(mid) {
        Profile.data.journey['sim_' + mid] = { done: true, score: 100, date: todayStr() };
        Profile.awardBadge('sim_missao');
        Profile.save();
    },
    shortcutsPassed() { if (!this.isDone(14)) { this.complete(14, 100); UI.notify('Módulo 14 concluído: Atalhos e produtividade!'); } },

    renderMap() {
        const s = document.getElementById('screen-journey'), d = Profile.data;
        s.innerHTML = '';
        s.appendChild(backBtn('home'));
        const area = AREAS[this.filter];
        s.appendChild(el('h2', 'text-3xl font-bold mb-1', area ? `${area.icon} ${area.label}` : '🧭 Jornada da Informática'));
        s.appendChild(el('p', 'text-gray-400 mb-4', area ? area.blurb : 'São 15 módulos práticos. Você pode escolher a ordem, mas a sequência abaixo é a recomendada.'));
        const tabs = el('div', 'flex flex-wrap gap-2 mb-5');
        [['all', 'Todos'], ...Object.entries(AREAS).map(([k, v]) => [k, v.label])].forEach(([k, label]) => {
            tabs.appendChild(btn(label, (this.filter === k ? BTN.P : BTN.S) + ' text-sm', () => { this.filter = k; this.renderMap(); }));
        });
        s.appendChild(tabs);
        const total = JOURNEY.length, done = journeyCount(d);
        s.appendChild(el('p', 'text-sm text-gray-300 mb-3', `${done} de ${total} módulos concluídos`));
        const grid = el('div', 'grid md:grid-cols-2 lg:grid-cols-3 gap-4');
        JOURNEY.filter(m => this.filter === 'all' || m.area === this.filter).forEach(m => {
            const j = d.journey[m.n], c = el('div', BTN.CARD + ' flex flex-col');
            c.append(el('p', 'text-3xl', m.icon), el('p', 'font-bold mt-1', `${m.n}. ${m.title}`), el('p', 'text-xs text-gray-400 mb-3', AREAS[m.area].label));
            if (j && j.done) c.appendChild(el('p', 'text-sm text-green-400 mb-2', `✔ Concluído${j.score ? ' (' + j.score + '%)' : ''}`));
            const b = btn(j && j.done ? 'Revisar' : 'Começar', BTN.P + ' mt-auto', () => this.run(m.n));
            b.setAttribute('aria-label', `${j && j.done ? 'Revisar' : 'Começar'} o módulo ${m.n}: ${m.title}`);
            c.appendChild(b);
            grid.appendChild(c);
        });
        s.appendChild(grid);
    },

    run(n) { this.cur = n; UI.showScreen('module'); },

    renderModule() {
        const m = JOURNEY.find(x => x.n === this.cur), s = document.getElementById('screen-module');
        if (!m) return;
        s.innerHTML = '';
        s.appendChild(backBtn('journey', 'Voltar aos módulos'));
        s.appendChild(el('h2', 'text-3xl font-bold mb-4', `${m.icon} ${m.n}. ${m.title}`));
        const intro = el('div', 'grid md:grid-cols-2 gap-4 mb-6');
        const c1 = el('div', BTN.CARD), c2 = el('div', BTN.CARD);
        c1.append(el('p', 'text-xs font-bold text-blue-300 mb-1', 'SITUAÇÃO'), el('p', '', m.scenario));
        c2.append(el('p', 'text-xs font-bold text-green-400 mb-1', 'CONCEITO'), el('p', '', m.concept));
        intro.append(c1, c2);
        s.appendChild(intro);
        const listen = btn('🔊 Ouvir a situação e o conceito', BTN.S + ' mb-6', () => Voice.say(`${m.scenario} ${m.concept}`));
        s.appendChild(listen);
        s.appendChild(el('p', 'text-xs font-bold text-yellow-300 mb-2', 'ATIVIDADE PRÁTICA'));
        const box = el('div', 'mb-6'), res = el('div');
        s.append(box, res);
        Voice.maybe(`${m.scenario} ${m.concept}`);
        Act.go(box, m.act, score => {
            res.innerHTML = '';
            if (score >= 60) {
                this.complete(m.n, score);
                res.appendChild(el('p', 'text-xl font-bold text-green-400 mb-3', `Módulo concluído! Aproveitamento: ${score}%.`));
                const nx = JOURNEY.find(x => x.n === m.n + 1);
                const row = el('div', 'flex flex-wrap gap-3');
                if (nx) row.appendChild(btn(`Próximo: ${nx.title}`, BTN.P, () => this.run(nx.n)));
                row.appendChild(btn('Voltar aos módulos', BTN.S, () => UI.showScreen('journey')));
                res.appendChild(row);
            } else {
                res.appendChild(el('p', 'text-lg text-yellow-300 mb-3', `Você acertou ${score}%. São necessários 60%. Respire e tente de novo!`));
                res.appendChild(btn('Tentar de novo', BTN.P, () => this.renderModule()));
            }
        });
    }
};
