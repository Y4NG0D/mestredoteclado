        const UI = {
            screens: ['menu', 'lessons', 'game', 'results', 'trophies'],
            defaultTutorHtml: '',
            onShow: {},

            init() {
                this.defaultTutorHtml = document.getElementById('adaptive-recommendations').innerHTML;
                this.renderKeyboard();
                this.updateProfileView(); // também desenha a grade de lições
            },

            /**
             * Esconde as telas inativas e exibe a solicitada
             */
            showScreen(screenId) {
                // Parada de segurança caso saia do meio de um jogo
                Engine.cleanupAndExit(false);

                this.screens.forEach(id => {
                    const el = document.getElementById(`screen-${id}`);
                    el.classList.toggle('active-screen', id === screenId);
                });
                window.scrollTo(0, 0);
                AudioEngine.startBgMusic(); // música também nos menus
                if (this.onShow[screenId]) this.onShow[screenId]();
                if (screenId !== 'game') { // leitores de tela: o foco vai para a tela nova
                    const target = document.getElementById(`screen-${screenId}`);
                    if (target) { target.setAttribute('tabindex', '-1'); target.focus({ preventScroll: true }); }
                }

                if (screenId === 'game') {
                    AudioEngine.startBgMusic();
                    document.getElementById('hidden-input').focus({ preventScroll: true });
                }
            },

            /**
             * Constrói o layout visual do teclado em HTML a partir da matriz ABNT2_LAYOUT.
             * Usa textContent (e não innerHTML) para que símbolos como < & " nunca sejam interpretados como HTML.
             */
            renderKeyboard(containerId = 'keyboard-ui', prefix = 'key-') {
                const container = document.getElementById(containerId);
                container.innerHTML = '';
                container.setAttribute('aria-hidden', 'true'); // recurso puramente visual

                const addSpan = (parent, cls, text) => {
                    const s = document.createElement('span');
                    s.className = cls;
                    s.textContent = text;
                    parent.appendChild(s);
                };

                ABNT2_LAYOUT.forEach((row, rowIndex) => {
                    const rowDiv = document.createElement('div');
                    rowDiv.className = 'kb-row' + (rowIndex === 2 ? ' kb-row-home' : '');

                    row.forEach(key => {
                        const keyDiv = document.createElement('div');
                        keyDiv.className = `key ${key.w || ''} ${key.finger || ''}`.replace(/\s+/g, ' ').trim();
                        keyDiv.id = prefix + key.code;

                        addSpan(keyDiv, 'main-char', key.main);
                        // Caracteres secundários só nas teclas "de verdade"
                        if (key.type !== 'ctrl' && key.type !== 'mod') {
                            if (key.shift) addSpan(keyDiv, 'shift-char', key.shift);
                            if (key.altgr) addSpan(keyDiv, 'altgr-char', key.altgr);
                        }

                        // Marcação tátil para as teclas âncora (F e J)
                        if (key.bump) {
                            const bump = document.createElement('div');
                            bump.className = 'bump';
                            keyDiv.appendChild(bump);
                        }

                        rowDiv.appendChild(keyDiv);
                    });
                    container.appendChild(rowDiv);
                });
            },

            /**
             * Sincroniza a tela de Perfil com os dados salvos em Profile.data
             */
            updateProfileView() {
                const d = Profile.data;
                document.getElementById('nav-level').textContent = d.level;
                document.getElementById('nav-xp').textContent = `${d.xp} / ${d.nextLevelXp} XP`;

                document.getElementById('profile-level').textContent = d.level;
                document.getElementById('profile-xp-text').textContent = `${d.xp} / ${d.nextLevelXp} XP`;
                document.getElementById('profile-record-wpm').textContent = d.recordWpm;
                document.getElementById('profile-avg-acc').textContent = `${d.avgAcc || 0}%`;
                document.getElementById('profile-title').textContent = d.name ? d.name + (d.group ? ' · ' + d.group : '') : 'Seu Perfil';
                this.renderHistory();

                const percentage = Math.min(100, (d.xp / d.nextLevelXp) * 100);
                document.getElementById('profile-xp-bar').style.width = `${percentage}%`;

                // Exibição de Badges/Conquistas
                this.renderTrophyStrip();

                this.renderTutor();
                this.renderLessons(); // atualiza a trilha para destravar as novas lições
            },

            /**
             * Tutor: recomendações baseadas no mapa de calor global.
             * Montado com DOM/textContent para ser imune a conteúdo malicioso em perfis importados.
             */
            renderTutor() {
                const container = document.getElementById('adaptive-recommendations');
                const top = Object.entries(Profile.data.errorHeatmap)
                    .filter(([, count]) => count >= 5) // Filtro de irrelevância
                    .sort((a, b) => b[1] - a[1])
                    .slice(0, 3);

                if (top.length === 0) {
                    container.innerHTML = this.defaultTutorHtml;
                    return;
                }

                const ul = document.createElement('ul');
                ul.className = 'list-disc pl-4 space-y-2';
                top.forEach(([key, count]) => {
                    const li = document.createElement('li');
                    const strong = document.createElement('strong');
                    let text;
                    if (key === 'Technique') {
                        strong.textContent = 'Técnica Incorreta:';
                        text = ` Você usou o Shift ou AltGr do lado errado ${count}x. Reveja a Lição 17.`;
                    } else if (key === 'BracketLeft' || key === 'Quote') {
                        strong.textContent = 'Acentos:';
                        text = ` Falha de sincronia nas teclas mortas ${count}x. Pratique a Lição 20.`;
                    } else {
                        strong.textContent = `Tecla [${keyLabel(key)}]:`;
                        text = ` Errada ${count}x. Observe a cor do dedo que deve alcançá-la.`;
                    }
                    li.append(strong, text);
                    ul.appendChild(li);
                });
                container.innerHTML = '';
                container.appendChild(ul);
                const bw = el('button', 'mt-3 w-full text-sm bg-pink-600 hover:bg-pink-500 text-white font-bold py-2 rounded transition', 'Treinar meus erros agora');
                bw.onclick = () => Engine.startMode('weak');
                container.appendChild(bw);
                Tutor.insights(Profile.data).forEach(t => container.appendChild(el('p', 'mt-3 text-sm text-gray-300 border-t border-gray-700 pt-2', t)));
            },

            /**
             * Constrói a Grade de 30 Lições com bloqueio progressivo
             */
            trophyCard(t) {
                const d = Profile.data, [cur, max] = t.p(d), got = d.trophies[t.id] !== undefined;
                const c = el('div', 'trophy' + (got ? ' got' : ''));
                c.style.setProperty('--tc', TIER_COLORS[t.tier]);
                const m = el('div', 'medal');
                m.appendChild(el('i', 'fa-solid fa-' + t.icon));
                const b = el('div', 'min-w-0 flex-1');
                b.appendChild(el('p', 'font-bold text-white', t.name));
                const tn = el('p', 'text-xs', TIER_NAMES[t.tier]);
                tn.style.color = TIER_COLORS[t.tier];
                b.appendChild(tn);
                b.appendChild(el('p', 'text-sm text-gray-400 mt-1', t.desc));
                if (got) {
                    const dt = d.trophies[t.id];
                    b.appendChild(el('p', 'text-xs text-gray-500 mt-2', dt ? 'Conquistado em ' + dt.split('-').reverse().join('/') : 'Conquistado'));
                } else if (max > 1) {
                    const bar = el('div', 'trophy-bar'), fill = el('div');
                    fill.style.width = Math.min(100, (cur / max) * 100) + '%';
                    bar.appendChild(fill);
                    b.append(bar, el('p', 'text-xs text-gray-500 mt-1', `${Math.min(cur, max)} / ${max}`));
                }
                c.append(m, b);
                return c;
            },

            renderTrophies() {
                const g = document.getElementById('trophy-grid'), sum = document.getElementById('trophy-summary');
                if (!g || !sum) return;
                g.innerHTML = ''; sum.innerHTML = '';
                const owned = t => Profile.data.trophies[t.id] !== undefined;
                sum.appendChild(el('span', 'text-gray-300 mr-2', `${TROPHIES.filter(owned).length} de ${TROPHIES.length} conquistados`));
                Object.keys(TIER_NAMES).forEach(k => {
                    const all = TROPHIES.filter(t => t.tier === k);
                    if (!all.length) return;
                    const chip = el('span', 'text-xs px-2 py-1 rounded-full border', `${TIER_NAMES[k]} ${all.filter(owned).length}/${all.length}`);
                    chip.style.color = chip.style.borderColor = TIER_COLORS[k];
                    sum.appendChild(chip);
                });
                [...new Set(TROPHIES.map(t => t.cat))].forEach(cat => {
                    g.appendChild(el('h3', 'col-span-full text-lg font-bold text-gray-200 mt-4', cat));
                    TROPHIES.filter(t => t.cat === cat).forEach(t => g.appendChild(this.trophyCard(t)));
                });
            },

            renderTrophyStrip() {
                const ids = Object.keys(Profile.data.trophies);
                const cnt = document.getElementById('trophy-count');
                if (cnt) cnt.textContent = `${ids.length}/${TROPHIES.length}`;
                const st = document.getElementById('trophy-strip');
                if (st) {
                    st.innerHTML = '';
                    if (!ids.length) st.appendChild(el('p', 'text-xs text-gray-500 italic', 'Conclua a Lição 1 para ganhar o primeiro troféu.'));
                    ids.slice(-6).forEach(id => {
                        const t = TROPHIES.find(x => x.id === id);
                        if (!t) return;
                        const m = el('div', 'medal-sm');
                        m.title = t.name;
                        m.style.setProperty('--tc', TIER_COLORS[t.tier]);
                        m.appendChild(el('i', 'fa-solid fa-' + t.icon));
                        st.appendChild(m);
                    });
                }
                this.renderTrophies();
            },

            /** Gráfico simples em SVG: PPM (azul) e precisão (verde) das últimas 30 sessões */
            renderHistory() {
                const box = document.getElementById('history-chart');
                if (!box) return;
                box.innerHTML = '';
                const hs = Profile.data.history || [];
                if (hs.length < 2) { box.appendChild(el('p', 'text-xs text-gray-500 italic', 'Faça 2 ou mais sessões para ver a sua evolução.')); return; }
                const NS = 'http://www.w3.org/2000/svg', W = 300, H = 100;
                const svg = document.createElementNS(NS, 'svg');
                svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.setAttribute('class', 'w-full'); svg.setAttribute('role', 'img');
                svg.setAttribute('aria-label', `Evolução nas últimas ${hs.length} sessões. Última: ${hs[hs.length - 1].w} PPM e ${hs[hs.length - 1].a}% de precisão.`);
                const maxW = Math.max(20, ...hs.map(x => x.w));
                const line = (key, max, color) => {
                    const pts = hs.map((x, i) => `${(i / (hs.length - 1)) * (W - 8) + 4},${H - 6 - (x[key] / max) * (H - 12)}`).join(' ');
                    const pl = document.createElementNS(NS, 'polyline');
                    pl.setAttribute('points', pts); pl.setAttribute('fill', 'none'); pl.setAttribute('stroke', color); pl.setAttribute('stroke-width', '2');
                    svg.appendChild(pl);
                };
                line('w', maxW, '#60a5fa'); line('a', 100, '#4ade80');
                box.appendChild(svg);
                box.appendChild(el('p', 'text-xs text-gray-400 mt-1', `Azul: PPM (máx. ${maxW}) · Verde: precisão (0-100%)`));
            },

            updateHint(txt) {
                const h = document.getElementById('finger-hint');
                if (h) h.textContent = txt;
                const sr = document.getElementById('sr-hint'); // equivalente acessível do teclado virtual (aria-hidden)
                if (sr) sr.textContent = txt;
            },

            renderLessons() {
                const grid = document.getElementById('lessons-grid');
                grid.innerHTML = '';
                const done = Profile.data.lessonsCompleted;
                const ub = document.getElementById('btn-unlock');
                if (ub) ub.textContent = Profile.data.unlockAll ? 'Voltar à trilha guiada (bloquear lições)' : 'Já sei digitar: fazer o teste de nivelamento';

                CAMPAIGN_LESSONS.forEach((lesson, index) => {
                    // A lição está destravada se for a primeira, ou se a anterior foi concluída
                    const isUnlocked = index === 0 || Profile.data.unlockAll || done.includes(CAMPAIGN_LESSONS[index - 1].id);
                    const isCompleted = done.includes(lesson.id);

                    const card = document.createElement('div');
                    card.className = `p-6 rounded-xl border relative transition ${isUnlocked ? 'bg-gray-800 border-gray-600 hover:border-blue-500 cursor-pointer' : 'bg-gray-900 border-gray-800 opacity-60 cursor-not-allowed'}`;

                    let html = '';
                    // Decoração Visual de Conclusão/Cadeado
                    if (isCompleted) {
                        html += `<div class="absolute -top-3 -right-3 bg-green-500 text-white w-8 h-8 flex justify-center items-center rounded-full shadow"><i class="fa-solid fa-check"></i></div>`;
                        card.classList.add('border-green-500', 'bg-green-900/20');
                    } else if (!isUnlocked) {
                        html += `<div class="absolute top-4 right-4 text-gray-600"><i class="fa-solid fa-lock"></i></div>`;
                    }

                    html += `
                        <h3 class="font-bold text-lg text-white mb-1">Lição ${lesson.id}: ${lesson.title}</h3>
                        <p class="text-sm text-gray-400 mb-3 min-h-[2.5rem]">${lesson.desc}</p>
                        <div class="flex gap-4 text-xs font-bold ${isUnlocked ? 'text-gray-300' : 'text-gray-600'}">
                            <span title="Precisão Mínima Exigida"><i class="fa-solid fa-bullseye"></i> ${lesson.minAcc}%</span>
                            <span title="Velocidade Mínima Exigida"><i class="fa-solid fa-gauge-high"></i> ${lesson.minWpm} PPM</span>
                        </div>
                    `;
                    card.innerHTML = html;

                    // Acessibilidade: o card precisa ser alcançável e acionável pelo teclado
                    card.setAttribute('role', 'button');
                    card.setAttribute('aria-disabled', String(!isUnlocked));
                    if (isUnlocked) {
                        card.tabIndex = 0;
                        card.onclick = () => Engine.startLesson(lesson.id);
                        card.onkeydown = (e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault();
                                Engine.startLesson(lesson.id);
                            }
                        };
                    }

                    grid.appendChild(card);
                });
            },

            /**
             * Renderiza os caracteres da sessão atual com base nos erros.
             * Cada palavra fica num bloco "sem quebra", para que a linha nunca corte
             * uma palavra no meio (antes cada letra era um bloco independente).
             * @param {string} text Texto completo alvo
             * @param {number} currentIndex Onde o cursor está
             * @param {Map} errorsMap Histórico exato dos erros por índice
             */
            renderText(text, currentIndex, errorsMap) {
                const display = document.getElementById('text-display');
                const rt = this._rt;
                if (rt && rt.text === text && rt.spans.length && display.contains(rt.spans[0])) {
                    const a = Math.max(0, Math.min(rt.idx, currentIndex) - 1), b = Math.min(text.length - 1, Math.max(rt.idx, currentIndex) + 1);
                    for (let i = a; i <= b; i++) {
                        rt.spans[i].className = 'char ' + (i < currentIndex ? (errorsMap.has(i) ? 'typed-wrong' : 'typed-correct') : (i === currentIndex ? 'current' : 'untyped'));
                    }
                    rt.idx = currentIndex;
                    if (this.flashIdx != null && rt.spans[this.flashIdx]) rt.spans[this.flashIdx].classList.add('wrong-flash');
                    const cur = rt.spans[currentIndex];
                    if (cur) {
                        const top = cur.offsetTop, bottom = top + cur.offsetHeight;
                        if (bottom > display.scrollTop + display.clientHeight) display.scrollTop = bottom - display.clientHeight + 12;
                        else if (top < display.scrollTop) display.scrollTop = top - 12;
                    }
                    return;
                }
                const frag = document.createDocumentFragment();
                let wordEl = null;

                for (let i = 0; i < text.length; i++) {
                    let classes = 'char ';
                    if (i < currentIndex) {
                        classes += errorsMap.has(i) ? 'typed-wrong' : 'typed-correct';
                    } else if (i === currentIndex) {
                        classes += 'current';
                    } else {
                        classes += 'untyped';
                    }

                    const span = document.createElement('span');
                    span.className = classes;

                    if (text[i] === ' ') {
                        span.textContent = '\u00A0'; // espaço não-quebrável para o sublinhado aparecer
                        frag.appendChild(span);
                        wordEl = null; // o espaço é o ponto onde a linha pode quebrar
                    } else {
                        span.textContent = text[i];
                        if (!wordEl) {
                            wordEl = document.createElement('span');
                            wordEl.className = 'word';
                            frag.appendChild(wordEl);
                        }
                        wordEl.appendChild(span);
                    }
                }

                display.innerHTML = '';
                display.appendChild(frag);
                this._rt = { text, idx: currentIndex, spans: Array.from(display.querySelectorAll('.char')) };

                // Mantém o caractere atual visível quando o texto é longo (Corrida)
                const cur = display.querySelector('.current');
                if (cur) {
                    const top = cur.offsetTop;
                    const bottom = top + cur.offsetHeight;
                    if (bottom > display.scrollTop + display.clientHeight) {
                        display.scrollTop = bottom - display.clientHeight + 12;
                    } else if (top < display.scrollTop) {
                        display.scrollTop = top - 12;
                    }
                }
            },

            /**
             * Cria e anima o texto flutuante de COMBO de acertos
             */
            spawnComboFloat(combo) {
                if (document.body.classList.contains('reduce-motion')) return;
                const container = document.getElementById('combo-container');
                const div = document.createElement('div');
                div.className = 'combo-text';
                div.textContent = `${combo}x COMBO!`;
                container.appendChild(div);

                // Conquista Específica por Combo
                if (combo === 50) {
                    Profile.awardBadge(4);
                }

                setTimeout(() => div.remove(), 1000);
            },

            /**
             * Toast de Notificação
             */
            notify(msg) {
                const el = document.createElement('div');
                el.className = 'fixed bottom-4 right-4 bg-yellow-500 text-black px-4 py-2 rounded font-bold shadow-lg z-50 animate-bounce';
                el.setAttribute('role', 'status');
                el.textContent = msg;
                document.body.appendChild(el);
                setTimeout(() => el.remove(), 3000);
            }
        };

        /**
         * ----------------------------------------------------------------------
         * 6. ENGINE DE JOGO E VALIDAÇÃO FÍSICA ABNT2
         * ----------------------------------------------------------------------
         * Coração lógico responsável pelo rastreamento híbrido (Físico + S.O.)
         * Processa a cronometragem contínua e as regras de pontuação.
         *
         * Contabilidade da sessão:
         *   correctChars = acertos | errorsCount = tentativas erradas
         *   Precisão     = acertos / (acertos + erros)
         *   PPM Líquida  = ((acertos / 5) - erros) / minutos
         */
