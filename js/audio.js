        const AudioEngine = {
            enabled: true,
            ready: false,
            failed: false,
            synths: {},
            bgMusic: null,
            chordPattern: null,

            /** Cria os sintetizadores uma única vez. Retorna false se o áudio estiver indisponível. */
            ensure() {
                if (this.ready) return true;
                if (this.failed) return false;
                try {
                    if (typeof Tone === 'undefined') throw new Error('Tone.js não foi carregado');

                    // Som de Tecla (Pequeno e Suave)
                    this.synths.type = new Tone.PolySynth(Tone.Synth, {
                        oscillator: { type: "sine" },
                        envelope: { attack: 0.01, decay: 0.1, sustain: 0, release: 0.1 }
                    }).toDestination();
                    this.synths.type.volume.value = -15;

                    // Som de Erro (Grave e áspero)
                    this.synths.error = new Tone.Synth({
                        oscillator: { type: "sawtooth" },
                        envelope: { attack: 0.01, decay: 0.2, sustain: 0, release: 0.2 }
                    }).toDestination();
                    this.synths.error.volume.value = -10;

                    // Som de Sucesso/Vitória (Acordes agradáveis)
                    this.synths.success = new Tone.PolySynth(Tone.AMSynth).toDestination();
                    this.synths.success.volume.value = -5;

                    // Som individual por tecla: cada tecla = nota da escala pentatônica (soa sempre agradável)
                // + timbre da fileira. Colunas à direita ficam mais agudas; cada fileira soa diferente.
                this.keyNotes = {};
                ABNT2_LAYOUT.forEach((row, r) => {
                    let c = 0;
                    row.forEach(k => {
                        if (k.type === 'ctrl' || k.type === 'mod' || k.code === 'Space') return;
                        const idx = c + r * 2;
                        const semi = [0, 2, 4, 7, 9][idx % 5] + 12 * Math.floor(idx / 5);
                        this.keyNotes[k.code] = { row: r, freq: 130.81 * Math.pow(2, semi / 12) };
                        c++;
                    });
                });
                const timbres = ['fmsine', 'triangle', 'sine', 'fatsine'], vols = [-14, -12, -10, -16];
                this.keySynths = timbres.map((t, i) => {
                    const s = new Tone.PolySynth(Tone.Synth, { oscillator: { type: t }, envelope: { attack: 0.002, decay: 0.14, sustain: 0, release: 0.1 } }).toDestination();
                    s.volume.value = vols[i];
                    return s;
                });
                this.synths.thump = new Tone.MembraneSynth({ octaves: 2, envelope: { attack: 0.001, decay: 0.12, sustain: 0, release: 0.05 } }).toDestination();
                this.synths.thump.volume.value = -14;

                // Sintetizador de Música de Fundo
                    this.bgMusic = new Tone.PolySynth(Tone.Synth, {
                        oscillator: { type: "triangle" },
                        envelope: { attack: 0.5, decay: 0.5, sustain: 0.5, release: 1 }
                    }).toDestination();
                    this.bgMusic.volume.value = -25;
                    this.bgLead = new Tone.Synth({ oscillator: { type: 'sine' }, envelope: { attack: 0.02, decay: 0.3, sustain: 0, release: 0.4 } }).toDestination();
                    this.bgLead.volume.value = -28;

                    this.ready = true;
                    return true;
                } catch (err) {
                    console.warn('Áudio indisponível:', err);
                    this.failed = true;
                    return false;
                }
            },

            /** Executa um som com segurança (respeita o botão mudo e captura erros) */
            play(fn) {
                if (!this.enabled || !this.ensure()) return;
                try {
                    if (Tone.context.state !== 'running') Tone.start();
                    fn();
                } catch (err) {
                    console.warn('Falha ao tocar som:', err);
                }
            },

            /** Cada acerto toca a próxima nota da melodia sorteada (timbre muda conforme a fileira da tecla) */
            playKey(code) {
                this.play(() => {
                    if (code === 'Space') { this.synths.thump.triggerAttackRelease('C2', '16n'); return; }
                    const n = this.keyNotes[code], m = this.melody;
                    const note = m ? m.notes[this.mi++ % m.notes.length] : (n ? n.freq : 'C5');
                    this.keySynths[n ? n.row : 1].triggerAttackRelease(note, '16n');
                });
            },

            /** Sorteia a melodia da partida (nunca repete a anterior) */
            pickMelody() {
                let i;
                do { i = Math.floor(Math.random() * MELODIES.length); } while (i === this.lastMel && MELODIES.length > 1);
                clearTimeout(this.unduckT);
                this.lastMel = i; this.melody = MELODIES[i]; this.mi = 0;
                this.keyShift = this.melody.name === 'Canon em Ré' ? 2 : 0; // fundo na mesma tonalidade da melodia
                UI.notify('♪ Melodia desta partida: ' + this.melody.name);
            },

            /** Música de fundo some enquanto o aluno digita e volta após uma pausa */
            duck(ms = 2500) {
                if (!this.ready || !this.bgLead) return;
                clearTimeout(this.duckT);
                clearTimeout(this.unduckT);
                this.bgMusic.releaseAll(); this.bgLead.triggerRelease(); // corta o que ainda soa: nada de notas do fundo sob a melodia
                this.bgMusic.volume.rampTo(-80, 0.05); this.bgLead.volume.rampTo(-80, 0.05);
                this.duckT = setTimeout(() => this.unduck(), ms);
            },
            unduck() {
                if (!this.ready || !this.bgLead) return;
                clearTimeout(this.duckT);
                this.bgMusic.volume.rampTo(-25, 0.8); this.bgLead.volume.rampTo(-28, 0.8);
            },

            playTrophy() {
                this.play(() => {
                    const t = Tone.now();
                    this.synths.success.triggerAttackRelease(['E5', 'G5', 'C6'], '8n', t);
                    this.synths.success.triggerAttackRelease(['G5', 'C6', 'E6'], '4n', t + 0.15);
                });
            },

            playType() {
                this.play(() => this.synths.type.triggerAttackRelease(["C5", "E5", "G5"][Math.floor(Math.random() * 3)], "32n"));
            },

            playError() {
                this.play(() => this.synths.error.triggerAttackRelease("G2", "16n"));
            },

            playSuccess() {
                this.play(() => this.synths.success.triggerAttackRelease(["C4", "E4", "G4", "C5"], "2n"));
            },

            playLevelUp() {
                this.play(() => {
                    const now = Tone.now();
                    this.synths.success.triggerAttackRelease(["C4", "E4"], "8n", now);
                    this.synths.success.triggerAttackRelease(["F4", "A4"], "8n", now + 0.2);
                    this.synths.success.triggerAttackRelease(["C5", "E5", "G5", "C6"], "2n", now + 0.4);
                });
            },

            startBgMusic() {
                if (this.musicOn === false || !this.unlocked || !this.ensure() || this.chordPattern) return;
                try {
                    Tone.start(); // Requer interação prévia do usuário nos navegadores modernos
                    const chords = [["C3", "E3", "G3"], ["A2", "C3", "E3"], ["F2", "A2", "C3"], ["G2", "B2", "D3"]];
                    let step = 0;

                    this.chordPattern = new Tone.Loop((time) => {
                        const ch = chords[step].map(n => Tone.Frequency(n).transpose(this.keyShift || 0).toNote());
                        this.bgMusic.triggerAttackRelease(ch, "1m", time);
                        const up = ch.map(n => Tone.Frequency(n).transpose(24).toNote());
                        [0, 1, 2, 1, 2, 1].forEach((j, i) => this.bgLead.triggerAttackRelease(up[j], "8n", time + i * Tone.Time("8n").toSeconds() * 1.5));
                        step = (step + 1) % chords.length;
                    }, "1m").start(0);

                    Tone.Transport.bpm.value = 75;
                    Tone.Transport.start();
                } catch (err) {
                    console.warn('Falha ao iniciar a música:', err);
                }
            },

            stopBgMusic() {
                if (!this.ready) return;
                try {
                    if (this.chordPattern) {
                        this.chordPattern.stop();
                        this.chordPattern.dispose();
                        this.chordPattern = null;
                    }
                    Tone.Transport.stop();
                    this.bgMusic.releaseAll(); // corta notas ainda soando
                    this.bgLead.triggerRelease();
                } catch (err) {
                    console.warn('Falha ao parar a música:', err);
                }
            },

            toggleAudio() { this.enabled = !this.enabled; this.savePrefs(); this.syncButtons(); },
            toggleMusic() {
                this.musicOn = this.musicOn === false;
                this.savePrefs(); this.syncButtons();
                if (this.musicOn) this.startBgMusic(); else this.stopBgMusic();
            },
            savePrefs() { try { localStorage.setItem('abnt2_pro_audio', JSON.stringify({ sfx: this.enabled, music: this.musicOn !== false })); } catch (err) { /* ignorar */ } },
            loadPrefs() {
                try {
                    const pr = JSON.parse(localStorage.getItem('abnt2_pro_audio') || 'null');
                    if (pr) { this.enabled = pr.sfx !== false; this.musicOn = pr.music !== false; }
                } catch (err) { /* ignorar */ }
                this.syncButtons();
            },
            syncButtons() {
                const b = document.getElementById('btn-audio-toggle'), m = document.getElementById('btn-music-toggle');
                b.setAttribute('aria-pressed', String(this.enabled));
                b.innerHTML = `<i class="fa-solid fa-${this.enabled ? 'volume-up' : 'volume-xmark'}"></i>`;
                b.classList.toggle('text-red-400', !this.enabled); b.classList.toggle('text-gray-300', this.enabled);
                m.setAttribute('aria-pressed', String(this.musicOn !== false));
                m.classList.toggle('text-red-400', this.musicOn === false); m.classList.toggle('text-gray-300', this.musicOn !== false);
            }
        };

        /**
         * ----------------------------------------------------------------------
         * 5. INTERFACE E MANIPULAÇÃO DO DOM (UI)
         * ----------------------------------------------------------------------
         * Módulo responsável por atualizar HTML, criar teclados dinamicamente
         * e manipular transições de tela do Single Page Application (SPA).
         */
