        const Engine = {
            state: {
                active: false,
                mode: '',
                text: '',
                currentIndex: 0,
                correctChars: 0,       // Total de caracteres acertados na sessão
                errorsCount: 0,
                shiftCharsDone: 0,     // Acertos que exigiram Shift/AltGr/acento (para a conquista de técnica)
                charErrorsLog: new Map(),
                sessionHeatmap: {},
                startTime: 0,
                timerInterval: null,
                timeRemaining: 0,      // Corrida: segundos restantes | demais modos: segundos decorridos
                deadKeyPending: null,
                marathonTextsRemaining: [],
                lessonRef: null,
                currentCombo: 0,
                maxCombo: 0,
                capsWarned: false
            },

            // Set que guarda chaves pressionadas fisicamente (vital para validação do Shift e AltGr)
            physicalKeysDown: new Set(),
            composing: false,     // true enquanto o S.O. monta um caractere acentuado
            lastComposed: null,   // evita processar duas vezes o mesmo caractere composto
            lastCode: '',         // última tecla física pressionada (usada nos efeitos visuais)
            alertTimer: null,

            init() {
                const hi = document.getElementById('hidden-input');

                // Eventos Nativos
                window.addEventListener('keydown', (e) => this.handleKeyDown(e));
                window.addEventListener('keyup', (e) => this.handleKeyUp(e));
                ['pause-overlay', 'custom-modal'].forEach(id => document.body.appendChild(document.getElementById(id)));
                document.addEventListener('click', (e) => {
                    // composedPath: o ícone do botão pode ser trocado durante o clique (ex.: efeitos sonoros)
                    const path = e.composedPath ? e.composedPath() : [];
                    const b = path.find(n => n.tagName === 'BUTTON');
                    if (!b || b.closest('#pause-overlay, #custom-modal')) return;
                    setTimeout(() => {
                        if (this.state.active && !this.state.paused && !this.state.learning) document.getElementById('hidden-input').focus({ preventScroll: true });
                    }, 0);
                });
                // Se a janela perder o foco com uma tecla pressionada, o keyup nunca chega: limpamos tudo
                window.addEventListener('blur', () => this.physicalKeysDown.clear());

                // A validação final confia no caractere já montado pelo Sistema Operacional.
                // Teclas mortas (´ ~ ^ `) geram "composição": só processamos quando ela termina.
                hi.addEventListener('compositionstart', () => { this.composing = true; });
                hi.addEventListener('compositionend', (e) => {
                    this.composing = false;
                    this.lastComposed = { data: e.data || '', time: performance.now() };
                    hi.value = '';
                    this.processTyped(e.data);
                });
                hi.addEventListener('input', (e) => this.handleInput(e));

                // Colar texto burlaria o exercício
                hi.addEventListener('paste', (e) => e.preventDefault());

                // Mantém o foco no campo oculto durante o jogo
                hi.addEventListener('blur', (e) => {
                    this.composing = false;
                    const rt = e.relatedTarget;
                    if (this.state.active && !this.state.paused && !(rt && rt.closest && rt.closest('button, textarea'))) setTimeout(() => hi.focus({ preventScroll: true }), 0);
                });
                document.getElementById('text-display').addEventListener('click', () => hi.focus({ preventScroll: true }));
            },

            /**
             * Rotina de segurança e coleta de lixo (Garbage Collection)
             */
            cleanupAndExit(goToMenu = true) {
                Learn.hide();
                this.state.paused = false;
                clearTimeout(this.state.scHintT);
                const po = document.getElementById('pause-overlay');
                if (po) po.classList.add('hidden');
                this.state.active = false;
                clearInterval(this.state.timerInterval);
                clearTimeout(this.alertTimer);
                AudioEngine.unduck();

                this.physicalKeysDown.clear();
                this.composing = false;
                this.state.deadKeyPending = null;
                document.getElementById('hidden-input').value = '';
                document.getElementById('technique-alert').style.opacity = '0';

                // Reseta UI
                document.querySelectorAll('.key').forEach(k => {
                    k.classList.remove('active', 'correct', 'wrong', 'technique-error');
                });

                if (goToMenu) UI.showScreen('menu');
            },

            startLesson(id) {
                const idx = CAMPAIGN_LESSONS.findIndex(x => x.id === id);
                if (idx === -1) return;

                // Impede abrir uma lição ainda bloqueada
                if (idx > 0 && !Profile.data.unlockAll && !Profile.data.lessonsCompleted.includes(CAMPAIGN_LESSONS[idx - 1].id)) return;

                const l = CAMPAIGN_LESSONS[idx];
                this.cleanupAndExit(false);
                this.state.mode = 'lesson';
                this.state.lessonRef = l;
                // Lições iniciais repetem o texto para dar tempo de fixar o movimento
                this.state.text = l.id <= 18 ? Array(Math.max(1, Math.round(60 / l.text.length))).fill(l.text).join(' ') : l.text;

                document.getElementById('game-title').textContent = `Lição ${l.id}: ${l.title}`;
                document.getElementById('game-objective').textContent = `Meta: ${l.minAcc}% de precisão${l.minWpm > 0 && !Stages.cfg().relaxSpeed ? ` e ${l.minWpm} PPM (ou ${Math.min(100, l.minAcc + 4)}% de precisão)` : ''}`;

                this.setupSession();
                if (Learn.should(l)) Learn.show(l);
            },

            startMode(modeName) {
                if (!['rush', 'marathon', 'accents', 'weak', 'daily', 'sudden', 'placement', 'custom', 'shortcuts'].includes(modeName)) return;
                let weakText = null;
                if (modeName === 'weak') {
                    weakText = this.buildWeakText();
                    if (!weakText) { UI.notify('Jogue algumas sessões primeiro: este treino usa os seus erros.'); return; }
                }

                this.cleanupAndExit(false);
                this.state.mode = modeName;
                this.state.lessonRef = null;

                if (modeName === 'rush') {
                    this.state.text = RUSH_STARTS[Math.floor(Math.random() * RUSH_STARTS.length)];
                    document.getElementById('game-title').textContent = "Corrida 90s";
                    document.getElementById('game-objective').textContent = "Escreva o máximo que puder sem pausas!";
                }
                else if (modeName === 'marathon') {
                    // Prepara a fila com os textos randomizados
                    this.state.marathonTextsRemaining = shuffle(MARATHON_TEXTS);
                    this.state.text = this.state.marathonTextsRemaining.pop();
                    document.getElementById('game-title').textContent = `Maratona (Texto 1 de ${MARATHON_TEXTS.length})`;
                    document.getElementById('game-objective').textContent = "Conclua toda a bateria sequencialmente.";
                }
                else if (modeName === 'shortcuts') {
                    const pick = (lvl, n) => shuffle(SHORTCUTS.filter(x => x.lvl === lvl)).slice(0, n);
                    this.state.scList = [...pick(1, 5), ...pick(2, 4), ...pick(3, 3)];
                    this.state.scIdx = 0;
                    this.state.text = '•'.repeat(this.state.scList.length);
                    document.getElementById('game-title').textContent = 'Atalhos do Windows';
                    document.getElementById('game-objective').textContent = 'Aperte a combinação certa. Padrão universal (navegador, Bloco de Notas, Google Docs): no Word em português alguns mudam, como negrito e salvar. Ctrl+W, Alt+F4 e a tecla Windows não são treinados.';
                }
                else if (modeName === 'custom') {
                    this.state.text = this.customText;
                    document.getElementById('game-title').textContent = 'Texto Livre';
                    document.getElementById('game-objective').textContent = 'Texto escolhido por você ou pelo professor.';
                }
                else if (modeName === 'placement') {
                    this.state.text = 'O Brasil possui 27 unidades federativas, e 100% dos alunos podem aprender. Envie o e-mail para aluno@escola.com.br até 15/11. Fui à escola às 7h; o 1º lugar é meu. Você já praticou hoje? Não, mas vou começar agora!';
                    document.getElementById('game-title').textContent = 'Teste de Nivelamento';
                    document.getElementById('game-objective').textContent = 'Para liberar as 30 lições: 95% de precisão e 25 PPM.';
                }
                else if (modeName === 'weak') {
                    this.state.text = weakText;
                    document.getElementById('game-title').textContent = 'Treino dos Meus Erros';
                    document.getElementById('game-objective').textContent = 'Palavras escolhidas a partir das teclas em que você mais errou.';
                }
                else if (modeName === 'daily') {
                    const d = new Date();
                    this.state.text = this.dailyText(`${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`);
                    document.getElementById('game-title').textContent = `Desafio do Dia (${d.toLocaleDateString('pt-BR')})`;
                    document.getElementById('game-objective').textContent = 'Mesmo texto para toda a turma hoje. Meta: 95% de precisão.';
                }
                else if (modeName === 'sudden') {
                    this.state.text = shuffle(MARATHON_TEXTS).slice(0, 2).join(' ');
                    this.state.lives = 3;
                    document.getElementById('game-title').textContent = 'Morte Súbita';
                    document.getElementById('game-objective').textContent = '♥♥♥ Cada erro custa uma vida.';
                }
                else if (modeName === 'accents') {
                    this.state.text = shuffle(ACCENT_BANK).slice(0, 3).join(' ');
                    document.getElementById('game-title').textContent = "Mestre dos Símbolos";
                    document.getElementById('game-objective').textContent = "Domine as Dead Keys (Acentos) e o AltGr.";
                }

                this.setupSession();
            },

            /** Monta palavras com as letras/acentos que o aluno mais erra (a partir do mapa de calor) */
            buildWeakText() {
                const AC = { BracketLeft: 'áéíóúà', Quote: 'ãõâêôñ' };
                const top = Object.entries(Profile.data.errorHeatmap).sort((a, b) => b[1] - a[1]).slice(0, 5).map(e => e[0]);
                let pool = [];
                top.forEach(k => {
                    if (k === 'Technique') { pool.push(...WORD_BANK.slice(0, 24).map(w => w[0].toUpperCase() + w.slice(1))); return; }
                    const chars = AC[k] || (LAYOUT_BY_CODE[k] && LAYOUT_BY_CODE[k].main.length === 1 ? LAYOUT_BY_CODE[k].main : '');
                    if (chars) pool.push(...WORD_BANK.filter(w => [...chars].some(c => w.includes(c))));
                });
                pool = [...new Set(pool)];
                if (!pool.length) return null;
                const out = [];
                while (out.length < 16) out.push(...shuffle(pool));
                return out.slice(0, 16).join(' ');
            },

            /** Texto do Desafio do Dia: sorteio com semente = data, igual para todos no mesmo dia */
            dailyText(seed) {
                let h = 0;
                for (const c of seed) h = (Math.imul(h, 31) + c.charCodeAt(0)) | 0;
                const rnd = () => {
                    h = (h + 0x6D2B79F5) | 0;
                    let t = Math.imul(h ^ (h >>> 15), 1 | h);
                    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
                    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
                };
                const pool = [...DAILY_BANK], out = [];
                while (out.length < 4) out.push(pool.splice(Math.floor(rnd() * pool.length), 1)[0]);
                return out.join(' ');
            },

            /** Dica em texto: qual dedo e qual modificador usar para o próximo caractere */
            describeNext() {
                const s = this.state, t = s.text[s.currentIndex];
                if (t === undefined) return '';
                if (t === ' ') return 'Espaço: use o polegar.';
                const i = analyzeChar(t);
                if (!i) return '';
                const step1 = i.dead && !s.deadKeyPending;
                const kc = step1 ? i.dead.dead : i.code, k = LAYOUT_BY_CODE[kc];
                let txt = `Tecla ${keyLabel(kc)}: dedo ${FINGER_NAMES[k.finger] || ''}.`;
                const sh = step1 ? i.deadShift : i.finalShift;
                if (sh) txt += ` Segure o Shift ${sh === 'ShiftLeft' ? 'esquerdo' : 'direito'} (mão oposta).`;
                if (i.altGr && !i.dead) txt += ' Segure o AltGr com o polegar direito.';
                return txt;
            },

            setupSession() {
                const s = this.state;
                // Reset de estado da sessão
                s.currentIndex = 0;
                s.correctChars = 0;
                s.errorsCount = 0;
                s.shiftCharsDone = 0;
                s.currentCombo = 0;
                s.maxCombo = 0;
                s.charErrorsLog.clear();
                s.sessionHeatmap = {};
                s.deadKeyPending = null;
                s.capsWarned = false;
                Profile.newTrophies = [];
                s.paused = false;
                document.getElementById('pause-overlay').classList.add('hidden');
                AudioEngine.pickMelody();
                // Corrida conta regressivamente; os demais modos contam de 0 (antes a lição herdava o tempo da Corrida)
                s.timeRemaining = s.mode === 'rush' ? RUSH_SECONDS : 0;

                document.getElementById('hidden-input').value = '';
                UI.showScreen('game'); // limpa o estado anterior (cleanupAndExit) antes de ativarmos a sessão

                // O temporizador só inicia após a primeira tecla
                s.startTime = 0;
                s.active = true;

                this.updateStatsUI();
                UI.renderText(s.text, 0, s.charErrorsLog);
                this.highlightNextExpectedKeys();
            },

            /** Mostra o atalho atual; a dica com as teclas aparece na hora (nível 1) ou após alguns segundos */
            renderShortcut() {
                const s = this.state, it = s.scList[s.scIdx], d = document.getElementById('text-display');
                if (!it) return;
                clearTimeout(s.scHintT);
                d.innerHTML = '';
                const w = el('div', 'text-center py-6');
                w.appendChild(el('p', 'text-sm text-gray-400 mb-2', `Atalho ${s.scIdx + 1} de ${s.scList.length}`));
                w.appendChild(el('p', 'text-3xl font-bold text-white mb-2', it.name));
                w.appendChild(el('p', 'text-gray-300 mb-4', it.desc));
                const hint = el('p', 'text-3xl font-mono text-sky-300 min-h-[2.5rem]');
                w.appendChild(hint);
                const msg = el('p', 'text-red-300 mt-3 min-h-[1.5rem]');
                msg.id = 'sc-msg';
                w.appendChild(msg);
                d.appendChild(w);
                document.querySelectorAll('.key.active').forEach(k => k.classList.remove('active'));
                UI.updateHint('');
                const show = () => {
                    hint.textContent = it.label.split('+').join(' + ');
                    [it.ctrl && 'ControlLeft', it.shift && 'ShiftLeft', it.alt && 'AltLeft', it.code].forEach(c => c && document.getElementById('key-' + c)?.classList.add('active'));
                };
                if (it.lvl === 1) show(); else s.scHintT = setTimeout(show, it.lvl === 2 ? 4000 : 7000);
            },

            handleShortcut(e) {
                e.preventDefault(); // impede o navegador de agir (salvar página, imprimir, atualizar...)
                const s = this.state, code = e.code;
                if (s.paused || e.repeat) return;
                if (/^(Control|Shift|Alt|Meta)/.test(code)) { this.flashKey(code, 'pressed', 150); return; }
                if (!s.startTime) this.startTimer();
                const it = s.scList[s.scIdx];
                if (!it) return;
                const ok = code === it.code && e.ctrlKey === it.ctrl && e.shiftKey === it.shift && e.altKey === it.alt && !e.metaKey;
                if (ok) {
                    s.correctChars++; s.currentCombo++; s.maxCombo = Math.max(s.maxCombo, s.currentCombo);
                    AudioEngine.playKey(code);
                    s.scIdx++; s.currentIndex = s.scIdx;
                    this.updateStatsUI();
                    if (s.scIdx >= s.scList.length) this.endSession(); else this.highlightNextExpectedKeys();
                } else {
                    s.errorsCount++;
                    this.breakCombo();
                    AudioEngine.playError();
                    const got = [e.ctrlKey && 'Ctrl', e.shiftKey && 'Shift', e.altKey && 'Alt', e.key.length === 1 ? e.key.toUpperCase() : e.key].filter(Boolean).join(' + ');
                    const sm = document.getElementById('sc-msg');
                    if (sm) sm.textContent = `Você apertou ${got}. Tente de novo!`;
                    this.updateStatsUI();
                }
            },

            togglePause() {
                const s = this.state;
                if (!s.active) return;
                const ov = document.getElementById('pause-overlay');
                if (!s.paused) {
                    s.paused = true; s.pausedAt = Date.now();
                    clearTimeout(s.scHintT);
                    clearInterval(s.timerInterval);
                    AudioEngine.unduck();
                    ov.classList.remove('hidden');
                    document.getElementById('btn-resume').focus();
                } else {
                    if (s.startTime) { s.startTime += Date.now() - s.pausedAt; s.timerInterval = setInterval(() => this.tick(), 250); }
                    s.paused = false;
                    ov.classList.add('hidden');
                    if (s.mode === 'shortcuts') this.renderShortcut();
                    document.getElementById('hidden-input').focus({ preventScroll: true });
                }
            },

            /** Recomeça a mesma lição/modo do zero */
            restart() {
                const s = this.state;
                if (s.mode === 'lesson' && s.lessonRef) this.startLesson(s.lessonRef.id);
                else if (s.mode) this.startMode(s.mode);
            },

            openCustom() {
                document.getElementById('custom-modal').classList.remove('hidden');
                document.getElementById('custom-text').focus();
            },

            /** Texto livre: só mantém caracteres que o ABNT2 consegue digitar */
            startCustom() {
                let t = document.getElementById('custom-text').value.replace(/\s+/g, ' ').trim();
                t = [...t].filter(c => c === ' ' || analyzeChar(c)).join('').replace(/\s+/g, ' ').slice(0, 800).trim();
                if (t.length < 10) { UI.notify('Cole um texto com pelo menos 10 caracteres digitáveis.'); return; }
                this.customText = t;
                document.getElementById('custom-modal').classList.add('hidden');
                this.startMode('custom');
            },

            startTimer() {
                this.state.startTime = Date.now();
                // Baseado no relógio real (Date.now), e não em contagem de ticks:
                // não atrasa se a aba ficar em segundo plano.
                this.state.timerInterval = setInterval(() => this.tick(), 250);
            },

            tick() {
                const s = this.state;
                const elapsed = Math.floor((Date.now() - s.startTime) / 1000);

                if (s.mode === 'rush') {
                    s.timeRemaining = Math.max(0, RUSH_SECONDS - elapsed);
                    this.updateStatsUI();
                    if (s.timeRemaining <= 0) this.endSession();
                } else {
                    s.timeRemaining = elapsed;
                    this.updateStatsUI();
                }
            },

            /** Minutos decorridos desde a primeira tecla (limitado a 90s na Corrida) */
            getElapsedMins() {
                const s = this.state;
                if (!s.startTime) return 0;
                let ms = Date.now() - s.startTime;
                if (s.mode === 'rush') ms = Math.min(ms, RUSH_SECONDS * 1000);
                return ms / 60000;
            },

            /** Calcula PPM líquida e precisão a partir dos contadores da sessão */
            calcStats(mins) {
                const correct = this.state.correctChars;
                const errs = this.state.errorsCount;
                const attempts = correct + errs;
                const acc = attempts > 0 ? Math.round((correct / attempts) * 100) : 100;
                // Padrão da digitação: 1 palavra = 5 toques (espaços e pontuação contam). PPM = acertos / 5 / minutos.
                // Erros não geram palavras, mas também não são subtraídos (antes cada erro descontava 1 palavra inteira).
                const eff = this.state.mode === 'rush' ? correct : Math.max(0, correct - 1);
                const wpm = mins > 0 ? Math.round((eff / 5 / mins) * 10) / 10 : 0;
                const gross = mins > 0 ? Math.round(((eff + errs) / 5 / mins) * 10) / 10 : 0;
                return { wpm, acc, gross };
            },

            /**
             * Tratador Físico: Usado para identificar teclas mortas
             * e modificadores retidos (Shift, AltGr)
             */
            handleKeyDown(e) {
                if (!this.state.active) return;

                // Evita que Tab/setas tirem o foco do campo de digitação.
                // ATENÇÃO: o Espaço NÃO pode ser bloqueado aqui, senão o espaço nunca chega ao campo de texto.
                const code = e.code || '';
                if (this.state.learning && code !== 'Tab') return;
                if (!this.state.paused && !this.state.learning && (code === 'Tab' || code.startsWith('Arrow'))) {
                    e.preventDefault();
                }

                if (code === 'Escape') { e.preventDefault(); this.togglePause(); return; }
                if (this.state.paused) return;
                if (this.state.mode === 'shortcuts') { AudioEngine.duck(); this.handleShortcut(e); return; }
                this.physicalKeysDown.add(code);
                this.lastCode = code;
                this.flashKey(code, 'pressed', 120);
                AudioEngine.duck();

                // Aviso de Caps Lock (todas as letras sairiam maiúsculas e o aluno não entenderia o erro)
                if (!this.state.capsWarned && e.getModifierState && e.getModifierState('CapsLock')) {
                    this.state.capsWarned = true;
                    UI.notify('Caps Lock está ativado! Desligue-o para continuar.');
                }

                // Acompanhamento Rigoroso de Tecla Morta (Acentos)
                if (!e.repeat && (code === 'BracketLeft' || code === 'Quote')) {
                    this.checkDeadKey(code);
                }
            },

            handleKeyUp(e) {
                this.physicalKeysDown.delete(e.code);
            },

            /** Valida a tecla do acento (´ ~ ^ `) no momento exato em que é pressionada */
            checkDeadKey(code) {
                const s = this.state;
                const info = analyzeChar(s.text[s.currentIndex]);

                if (info && info.dead && info.dead.dead === code) {
                    const shiftHeld = this.physicalKeysDown.has('ShiftLeft') || this.physicalKeysDown.has('ShiftRight');
                    // Crase e circunflexo exigem o Shift esquerdo; o agudo e o til não aceitam Shift
                    const shiftValid = info.deadShift ? this.physicalKeysDown.has(info.deadShift) : !shiftHeld;

                    if (shiftValid) {
                        s.deadKeyPending = code;
                        
                        this.highlightNextExpectedKeys();
                    } else {
                        s.deadErrAt = Date.now();
                        this.registerError('Technique', true);
                        this.breakCombo();
                        this.signalTechniqueError();
                    }
                } else {
                    // Bateu o acento na hora errada ou o acento errado
                    s.deadErrAt = Date.now();
                    this.registerError(code, true);
                    this.breakCombo();
                    this.signalTechniqueError();
                }
            },

            /**
             * Tratador Lógico (S.O.): o campo já traz o caractere composto,
             * só precisamos ver se ele bate com as regras do professor.
             */
            handleInput(e) {
                if (!this.state.active) return;
                // Durante a composição de um acento o campo guarda um caractere provisório (ex: "´"):
                // apagá-lo agora quebraria a composição. Esperamos o evento compositionend.
                if (this.state.learning) { if (e.target) e.target.value = ''; return; }
                if (this.state.mode === 'shortcuts' || e.isComposing || this.composing) return;

                const hi = document.getElementById('hidden-input');
                const data = hi.value;
                hi.value = '';
                if (!data) return;

                // Alguns navegadores disparam 'input' logo após 'compositionend': ignora a duplicata
                const lc = this.lastComposed;
                if (lc && performance.now() - lc.time < 80 && lc.data.normalize('NFC') === data.normalize('NFC')) {
                    this.lastComposed = null;
                    return;
                }

                this.processTyped(data);
            },

            /** Recebe o texto digitado já finalizado e decide se é acerto, erro ou erro de técnica */
            processTyped(raw) {
                const s = this.state;
                if (!s.active || !raw) return;

                // NFC: junta "a" + "~" em "ã", garantindo comparação correta
                const typed = raw.normalize('NFC');
                const target = s.text[s.currentIndex];
                if (target === undefined) return;

                if (s.paused) return;
                if (s.startTime === 0) this.startTimer();
                if (s.mode === 'rush' && Date.now() - s.startTime >= RUSH_SECONDS * 1000) { this.endSession(); return; }

                // Regra Máxima: Técnica sempre sobrepõe digitação
                if (!this.validateTechnique(target)) {
                    this.registerError('Technique', true);
                    this.breakCombo();
                    s.deadKeyPending = null;
                    this.signalTechniqueError();
                    this.highlightNextExpectedKeys();
                    return;
                }

                // Mais de um caractere (ex: acento + letra que não combina, como "´x") é sempre erro
                if (typed === target) {
                    this.handleCorrectChar(target);
                } else {
                    this.handleWrongChar(typed, target);
                }
            },

            /**
             * Confirmação Físico-Lógica de Shift e AltGr Oposto.
             */
            validateTechnique(targetChar) {
                const info = analyzeChar(targetChar);
                if (!info) return true; // Espaço e caracteres sem exigência especial

                if (info.altGr && !(this.physicalKeysDown.has('AltRight') || (this.physicalKeysDown.has('ControlLeft') && this.physicalKeysDown.has('AltLeft')))) return false;
                if (info.finalShift && !this.physicalKeysDown.has(info.finalShift)) return false;
                return true;
            },

            /** Alerta visual + sonoro de erro de técnica */
            signalTechniqueError() {
                AudioEngine.playError();
                this.flashKey(this.lastCode, 'technique-error', 300);
                const alertEl = document.getElementById('technique-alert');
                alertEl.style.opacity = '1';
                clearTimeout(this.alertTimer);
                this.alertTimer = setTimeout(() => { alertEl.style.opacity = '0'; }, 1500);
            },

            /** Pisca uma tecla do teclado virtual com uma classe de estado (correct / wrong / technique-error) */
            flashKey(code, cls, ms = 180) {
                const el = document.getElementById(`key-${code}`);
                if (!el) return;
                el.classList.add(cls);
                setTimeout(() => el.classList.remove(cls), ms);
            },

            /**
             * Tratador de Sucesso. Avança índices, comita combo e processa
             * as regras infinitas da Maratona e do Rush.
             */
            handleCorrectChar(target) {
                const s = this.state;
                AudioEngine.playKey(this.lastCode);
                this.flashKey(this.lastCode, 'correct');

                const info = analyzeChar(target);
                if (info && (info.dead || info.finalShift || info.altGr)) s.shiftCharsDone++;

                s.currentIndex++;
                s.correctChars++;
                s.deadKeyPending = null;

                // Progressão de Combo
                s.currentCombo++;
                if (s.currentCombo > s.maxCombo) s.maxCombo = s.currentCombo;
                if ([10, 25, 50, 100, 200].includes(s.currentCombo)) {
                    UI.spawnComboFloat(s.currentCombo);
                }

                // Análise de Fim de String Local
                if (s.currentIndex >= s.text.length) {
                    if (s.mode === 'rush') {
                        this.extendRushText();
                    } else if (s.mode === 'marathon' && s.marathonTextsRemaining.length > 0) {
                        // Puxa o próximo texto da bateria (acertos e erros acumulados são mantidos)
                        s.text = s.marathonTextsRemaining.pop();
                        s.currentIndex = 0;
                        s.charErrorsLog.clear(); // erros de posição do texto anterior não valem para o novo texto
                        const n = MARATHON_TEXTS.length - s.marathonTextsRemaining.length;
                        document.getElementById('game-title').textContent = `Maratona (Texto ${n} de ${MARATHON_TEXTS.length})`;
                    } else {
                        // Concluiu com louvor a missão/maratona
                        UI.renderText(s.text, s.currentIndex, s.charErrorsLog);
                        this.updateStatsUI();
                        this.endSession();
                        return;
                    }
                }

                UI.renderText(s.text, s.currentIndex, s.charErrorsLog);
                this.updateStatsUI();
                this.highlightNextExpectedKeys();
            },

            /** Corrida: acrescenta palavras aleatórias para o texto nunca acabar antes do tempo */
            extendRushText() {
                this.state.text += " " + shuffle(RUSH_WORDS).join(' ');
            },

            handleWrongChar(charTyped, targetChar) {
                const s = this.state;
                AudioEngine.playError();
                this.flashKey(this.lastCode, 'wrong');
                this.breakCombo();

                const forgive = s.deadErrAt && Date.now() - s.deadErrAt < 3000; // erro de acento já contado no keydown
                s.deadErrAt = 0;
                if (!forgive) s.errorsCount++;
                s.charErrorsLog.set(s.currentIndex, true);
                s.deadKeyPending = null; // o acento pendente foi consumido pelo S.O.

                const info = analyzeChar(targetChar);
                if (!forgive) this.registerError(info ? info.code : 'Unknown');

                if (s.mode === 'rush') {
                    // Rush não para pra corrigir: o caractere é pulado
                    s.currentIndex++;
                    if (s.currentIndex >= s.text.length) this.extendRushText(); // antes a sessão encerrava sozinha aqui
                } else {
                    // Outros modos piscam a letra para correção coercitiva
                    const fi = s.currentIndex;
                    UI.flashIdx = fi;
                    setTimeout(() => {
                        if (UI.flashIdx !== fi) return;
                        UI.flashIdx = null;
                        const sp = UI._rt && UI._rt.spans[fi];
                        if (sp) sp.classList.remove('wrong-flash');
                    }, 200);
                }

                UI.renderText(s.text, s.currentIndex, s.charErrorsLog);
                this.updateStatsUI();
                this.highlightNextExpectedKeys();
            },

            breakCombo() {
                this.state.currentCombo = 0;
            },

            registerError(code, count = false) {
                if (count) { this.state.errorsCount++; this.updateStatsUI(); }
                this.state.sessionHeatmap[code] = (this.state.sessionHeatmap[code] || 0) + 1;
                if (this.state.mode === 'sudden' && this.state.active) {
                    this.state.lives--;
                    const l = Math.max(0, this.state.lives);
                    document.getElementById('game-objective').textContent = '♥'.repeat(l) + '♡'.repeat(3 - l) + ' Cada erro custa uma vida.';
                    if (l === 0) setTimeout(() => this.endSession(), 0);
                }
            },

            /**
             * Destaca no teclado virtual quais teclas o aluno deve pressionar.
             * Fundamental para a didática visual das aulas.
             */
            highlightNextExpectedKeys() {
                if (this.state.mode === 'shortcuts') { this.renderShortcut(); return; }
                document.querySelectorAll('.key.active').forEach(k => k.classList.remove('active'));
                UI.updateHint(this.describeNext());

                const s = this.state;
                if (s.currentIndex >= s.text.length) return;

                const t = s.text[s.currentIndex];
                const add = (code) => document.getElementById(`key-${code}`)?.classList.add('active');

                if (t === ' ') {
                    add('Space');
                    return;
                }

                const info = analyzeChar(t);
                if (!info) return;

                if (info.dead) {
                    if (!s.deadKeyPending) {
                        // 1º passo: tecla do acento (e Shift, se for crase/circunflexo)
                        add(info.dead.dead);
                        if (info.deadShift) add(info.deadShift);
                    } else {
                        // 2º passo: a vogal (e o Shift oposto, se for maiúscula)
                        add(info.code);
                        if (info.finalShift) add(info.finalShift);
                    }
                    return;
                }

                add(info.code);
                if (info.finalShift) add(info.finalShift);
                if (info.altGr) add('AltRight');
            },

            /**
             * Avalia continuamente a pontuação.
             */
            updateStatsUI() {
                const s = this.state;
                const mins = this.getElapsedMins();
                const { wpm, acc } = this.calcStats(mins > 0.05 ? mins : 0);

                document.getElementById('stat-time').textContent = formatTime(s.timeRemaining);
                document.getElementById('stat-wpm').textContent = s.mode === 'shortcuts' ? '-' : wpm;
                document.getElementById('stat-acc').textContent = acc + '%';
                document.getElementById('stat-errors').textContent = s.errorsCount;
            },

            /**
             * Finaliza e empacota os dados da sessão, aprovando o aluno
             * e despachando recompensas ou lições aprendidas.
             */
            endSession() {
                const s = this.state;
                if (!s.active) return; // evita finalizar duas vezes (ex: fim do texto e do tempo juntos)
                s.active = false;
                clearInterval(s.timerInterval);
                clearTimeout(AudioEngine.unduckT);
                AudioEngine.unduckT = setTimeout(() => AudioEngine.unduck(), 1800); // deixa o acorde de vitória soar sozinho

                const mins = Math.max(this.getElapsedMins(), 0.05);
                const { wpm: netWpm, acc, gross: grossWpm } = this.calcStats(mins);

                let passed = true;
                let title = "Sessão Concluída";
                let msg = "Treino finalizado com sucesso.";
                const lesson = s.mode === 'lesson' ? s.lessonRef : null;
                const nextLesson = lesson ? CAMPAIGN_LESSONS.find(x => x.id === lesson.id + 1) : null;

                // Regras Estritas do Curso
                if (lesson) {
                    const needWpm = (Stages.cfg().relaxSpeed || acc >= lesson.minAcc + 4) ? 0 : lesson.minWpm; // precisão excelente ou percurso sem pressa dispensa o PPM
                    if (acc < lesson.minAcc || netWpm < needWpm) {
                        passed = false;
                        title = "Não foi desta vez";
                        const falhas = [];
                        if (acc < lesson.minAcc) falhas.push(`precisão exigida de ${lesson.minAcc}% (você fez ${acc}%)`);
                        if (netWpm < needWpm) falhas.push(`velocidade de ${needWpm} PPM, ou ${Math.min(100, lesson.minAcc + 4)}% de precisão (você fez ${netWpm} PPM)`);
                        msg = `Meta não alcançada: ${falhas.join(' e ')}. Tente novamente com calma!`;
                    } else {
                        title = "Aprovado!";
                        msg = nextLesson
                            ? "Excelente. Você absorveu os fundamentos e pode prosseguir."
                            : "Parabéns! Você concluiu todo o curso e se formou Mestre do Teclado!";
                        if (lesson.minWpm > 0 && netWpm < lesson.minWpm) msg = 'Sua precisão foi ótima, então você avança: a velocidade vem com a prática.';
                    }
                }

                if (s.mode === 'sudden') {
                    passed = s.lives > 0;
                    title = passed ? 'Sobrevivente!' : 'Fim das vidas';
                    msg = passed ? 'Você terminou os textos sem perder todas as vidas.' : `Você acertou ${s.correctChars} caracteres antes de perder as três vidas.`;
                }
                if (s.mode === 'placement') {
                    passed = acc >= 95 && netWpm >= 25;
                    title = passed ? 'Nivelamento aprovado!' : 'Ainda não foi desta vez';
                    msg = passed ? 'Você provou o seu nível: todas as 30 lições foram liberadas.' : `Meta: 95% de precisão e 25 PPM (você fez ${acc}% e ${netWpm} PPM). Siga a trilha ou tente de novo.`;
                    if (passed) Profile.data.unlockAll = true;
                }
                clearTimeout(s.scHintT);
                if (s.mode === 'shortcuts') {
                    passed = acc >= 80 && s.scIdx >= s.scList.length;
                    title = passed ? 'Atalhos dominados!' : 'Rodada encerrada';
                    msg = `${s.scIdx} de ${s.scList.length} atalhos em ${Math.round(mins * 60)} s, com ${acc}% de precisão.`;
                }
                // Cálculo de Recompensa (XP)
                let earnedXp = passed ? Math.max(10, Math.floor((netWpm * 1.5) + (acc > 90 ? (acc - 90) * 10 : 0))) : 5;

                if (s.mode === 'sudden') earnedXp = Math.max(earnedXp, Math.floor(s.correctChars / 4));
                if (s.mode === 'shortcuts') earnedXp = passed ? 20 + s.correctChars * 5 : s.correctChars * 2;

                // Conclusão e Registro Definitivo
                if (passed && lesson) {
                    // O bônus de fase vale só na 1ª aprovação (antes dava para repetir a lição e farmar XP)
                    if (!Profile.data.lessonsCompleted.includes(lesson.id)) {
                        earnedXp += 50;
                        Profile.data.lessonsCompleted.push(lesson.id);
                    }
                }

                if (passed) AudioEngine.playSuccess(); else AudioEngine.playError();

                // Submissão do bloco histórico
                const prevRecord = Profile.data.recordWpm;
                Profile.addXP(earnedXp);
                Profile.registerSession(s.mode === 'shortcuts' ? 0 : netWpm, s.sessionHeatmap, acc, { chars: s.correctChars, combo: s.maxCombo, perfect: passed && acc === 100 && s.correctChars >= 20, noWpm: s.mode === 'shortcuts' });
                if (s.mode !== 'shortcuts' && prevRecord > 0 && netWpm > prevRecord) msg += ' Novo recorde pessoal de PPM!';

                // Badge "Mestre da Técnica": sessão aprovada, com acentos/Shift/AltGr de fato exigidos e sem erros de técnica
                if (passed && s.mode !== 'rush' && s.shiftCharsDone >= 5
                    && s.sessionHeatmap['Technique'] === undefined && s.errorsCount < 5) {
                    Profile.awardBadge(3);
                }

                if (s.mode === 'shortcuts' && passed) { Profile.awardBadge('atalhos');
                    Journey.shortcutsPassed(); if (acc === 100) Profile.awardBadge('atalhos_perfeito'); }
                if (s.mode === 'daily' && acc >= 95) Profile.awardBadge('desafio');
                if (s.mode === 'sudden' && passed) Profile.awardBadge('sobrevivente');
                const rt = document.getElementById('res-trophies');
                rt.innerHTML = '';
                rt.classList.toggle('hidden', !Profile.newTrophies.length);
                if (Profile.newTrophies.length) {
                    rt.appendChild(el('p', 'text-sm text-gray-400 mb-3', 'Troféus conquistados nesta sessão'));
                    const row = el('div', 'grid gap-3 text-left');
                    Profile.newTrophies.forEach(id => row.appendChild(UI.trophyCard(TROPHIES.find(t => t.id === id))));
                    rt.appendChild(row);
                }

                Extras.afterSession(s, passed, acc);

                // Renderizando Informações de Fim de Turno
                document.getElementById('result-title').textContent = title;
                document.getElementById('result-msg').textContent = msg;
                document.getElementById('res-wpm').textContent = (s.mode === 'shortcuts' ? '-' : netWpm);
                document.getElementById('res-acc').textContent = acc + '%';
                document.getElementById('res-chars').textContent = s.correctChars;
                document.getElementById('res-errors').textContent = s.errorsCount;
                document.getElementById('res-xp').textContent = earnedXp;
                document.getElementById('res-gross').textContent = s.mode === 'shortcuts' ? 'Este modo não mede PPM: contam a precisão e o tempo.' : `PPM = (${s.mode === 'rush' ? s.correctChars : Math.max(0, s.correctChars - 1)} ÷ 5) ÷ (${(mins * 60).toFixed(1).replace('.', ',')} s ÷ 60)${s.mode === 'rush' ? '' : '. A 1ª tecla só liga o relógio e não conta'}. Contando também os erros: ${grossWpm} PPM bruta.`;

                // Dinamismo de Fluxo
                const bNext = document.getElementById('btn-next-action');
                if (lesson) {
                    if (!passed) {
                        bNext.textContent = "Tentar Novamente";
                        bNext.onclick = () => this.startLesson(lesson.id);
                    } else if (nextLesson) {
                        bNext.textContent = "Próxima Lição";
                        bNext.onclick = () => this.startLesson(nextLesson.id);
                    } else {
                        // Última lição: antes o botão não fazia nada
                        bNext.textContent = "Ver Trilha de Lições";
                        bNext.onclick = () => UI.showScreen('lessons');
                    }
                } else {
                    const mode = s.mode;
                    bNext.textContent = "Jogar Novamente";
                    bNext.onclick = () => this.startMode(mode);
                }

                // Despejando Estatísticas Locais (Heatmap)
                const hc = document.getElementById('res-heatmap');
                hc.innerHTML = '';
                const errs = Object.entries(s.sessionHeatmap).sort((a, b) => b[1] - a[1]);

                if (errs.length === 0) {
                    const p = document.createElement('p');
                    p.className = (s.errorsCount > 0 ? 'text-orange-300' : 'text-green-400') + ' font-bold text-center col-span-12';
                    p.textContent = s.errorsCount > 0 ? `Você errou ${s.errorsCount} tentativa(s) de atalho. Repita a rodada para fixar.` : 'Digitação Perfeita, Meus Parabéns!';
                    hc.appendChild(p);
                } else {
                    errs.forEach(([code, count]) => {
                        const d = document.createElement('div');
                        d.className = 'heat-cell bg-red-900/60 border border-red-500/30';
                        const label = document.createElement('span');
                        label.className = 'block text-gray-400 text-xs';
                        label.textContent = keyLabel(code);
                        const num = document.createElement('span');
                        num.className = 'text-red-400';
                        num.textContent = `${count}x`;
                        d.append(label, num);
                        hc.appendChild(d);
                    });
                }

                UI.showScreen('results');
            }
        };

        // =======================================================================
        // INICIALIZAÇÃO DE BOOT (ENTRY POINT)
        // =======================================================================
        // A ordem importa: o perfil precisa existir antes da UI e o áudio é criado só sob demanda.
