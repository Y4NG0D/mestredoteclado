        /**
         * ----------------------------------------------------------------------
         * 4. MÓDULOS DE ACESSIBILIDADE E ÁUDIO (A11Y)
         * ----------------------------------------------------------------------
         */
        const A11y = {
            prefs: { contrast: false, font: false, light: false, motion: false },
            synth: window.speechSynthesis,

            /** Restaura a preferência salva (laboratórios: o aluno não precisa reativar a cada aula) */
            init() {
                try {
                    const r = localStorage.getItem(A11Y_KEY);
                    if (r === '1') this.prefs = { contrast: true, font: true, light: false }; // preferência antiga
                    else if (r && r[0] === '{') Object.assign(this.prefs, JSON.parse(r));
                } catch (err) { /* ignorar */ }
                this.apply();
                try { this.applyBlind(localStorage.getItem(BLIND_KEY) === '1'); } catch (err) { this.applyBlind(false); }
                try {
                    // respeita a preferência do sistema por menos movimento, se o aluno ainda não escolheu
                    if (!localStorage.getItem(A11Y_KEY) && window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) { this.prefs.motion = true; this.apply(); }
                } catch (err) { /* ignorar */ }
                AudioEngine.loadPrefs();
            },

            apply() {
                const p = this.prefs;
                document.body.classList.toggle('high-contrast', !!p.contrast);
                document.body.classList.toggle('large-font', !!p.font);
                document.body.classList.toggle('reduce-motion', !!p.motion);
                document.documentElement.classList.toggle('light-theme', !!p.light);
                [['contrast', 'btn-contrast'], ['font', 'btn-font'], ['light', 'btn-theme'], ['motion', 'btn-motion']].forEach(([k, id]) => {
                    const b = document.getElementById(id);
                    if (b) b.setAttribute('aria-pressed', String(!!p[k]));
                });
            },

            toggle(k) {
                this.prefs[k] = !this.prefs[k];
                if (this.prefs[k] && k === 'light') this.prefs.contrast = false;
                if (this.prefs[k] && k === 'contrast') this.prefs.light = false;
                this.apply();
                try { localStorage.setItem(A11Y_KEY, JSON.stringify(this.prefs)); } catch (err) { /* ignorar */ }
            },

            /**
             * Alterna as classes CSS no <body> para transformar a visualização
             */
            toggleHighContrast() { this.toggle('contrast'); },

            /**
             * Utiliza o TTS (Text-to-Speech) nativo do SO para ler a missão atual
             */
            applyBlind(on) {
                this.blind = on;
                document.body.classList.toggle('blind', on);
                document.getElementById('btn-blind').setAttribute('aria-pressed', String(on));
            },

            toggleBlind() {
                this.applyBlind(!this.blind);
                try { localStorage.setItem(BLIND_KEY, this.blind ? '1' : '0'); } catch (err) { /* ignorar */ }
                document.getElementById('hidden-input').focus({ preventScroll: true });
            },

            readInstructions() {
                if (!this.synth || typeof SpeechSynthesisUtterance === 'undefined') return;
                this.synth.cancel(); // Para leituras anteriores pendentes
                const lesson = Engine.state.lessonRef;
                const text = [
                    document.getElementById('game-title').textContent,
                    lesson ? lesson.desc : '',
                    document.getElementById('game-objective').textContent
                ].filter(Boolean).join('. ');
                const utterance = new SpeechSynthesisUtterance(text);
                utterance.lang = 'pt-BR';
                utterance.onend = utterance.onerror = () => AudioEngine.unduck();
                AudioEngine.duck(30000); // a música abaixa enquanto a voz lê
                this.synth.speak(utterance);
            }
        };

        /**
         * Motor de áudio (Tone.js).
         * Os sintetizadores são criados só no primeiro uso (após um gesto do usuário),
         * e qualquer falha (ex: laboratório sem internet e Tone.js não carregado)
         * apenas desliga o som, sem derrubar o resto do jogo.
         */
