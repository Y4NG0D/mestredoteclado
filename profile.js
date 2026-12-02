        const Profile = {
            data: null,
            newTrophies: [],

            /** Perfil novo e vazio */
            defaults() {
                return {
                    xp: 0,
                    level: 1,
                    nextLevelXp: 100,
                    lessonsCompleted: [],
                    recordWpm: 0,
                    avgAcc: 0, accSum: 0, name: '', group: '', history: [], stage: '', learnFirst: true, journey: {}, docs: [], fs: null, assigned: [], assignedDone: {},
                    totalSessions: 0,
                    errorHeatmap: {},
                    badges: [], trophies: {}, totalChars: 0, bestCombo: 0, perfectSessions: 0, streak: 0, lastDay: '', unlockAll: false
                };
            },

            /**
             * Valida e normaliza qualquer objeto vindo do localStorage ou de um arquivo importado.
             * Garante tipos corretos (evita travamentos) e descarta lixo ou conteúdo malicioso.
             */
            sanitize(raw) {
                const d = this.defaults();
                if (!raw || typeof raw !== 'object') return d;

                const num = (v, min, fallback) => (Number.isFinite(v) && v >= min) ? v : fallback;
                d.level = Math.floor(num(raw.level, 1, 1));
                d.nextLevelXp = Math.floor(num(raw.nextLevelXp, 1, 100));
                d.xp = num(raw.xp, 0, 0);
                if (d.xp >= d.nextLevelXp) d.xp = 0;
                d.recordWpm = num(raw.recordWpm, 0, 0);
                d.avgAcc = Math.min(100, num(raw.avgAcc, 0, 0));
                d.accSum = num(raw.accSum, 0, 0);
                d.name = typeof raw.name === 'string' ? raw.name.replace(/[<>]/g, '').slice(0, 40) : '';
                d.group = typeof raw.group === 'string' ? raw.group.replace(/[<>]/g, '').slice(0, 40) : '';
                d.history = Array.isArray(raw.history) ? raw.history.filter(x => x && Number.isFinite(x.w) && Number.isFinite(x.a)).map(x => ({ w: Math.min(400, Math.max(0, x.w)), a: Math.min(100, Math.max(0, x.a)) })).slice(-30) : [];
                d.totalSessions = Math.floor(num(raw.totalSessions, 0, 0));
                d.totalChars = Math.floor(num(raw.totalChars, 0, 0));
                d.stage = STAGES[raw.stage] ? raw.stage : '';
                d.learnFirst = raw.learnFirst !== false;
                const isDay = v => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v);
                if (raw.journey && typeof raw.journey === 'object') {
                    for (const [k, v] of Object.entries(raw.journey).slice(0, 60)) {
                        if (/^(\d{1,2}|sim_[a-z-]{1,20})$/.test(k) && v && typeof v === 'object') d.journey[k] = { done: v.done === true, score: Math.min(100, Math.max(0, Math.floor(Number(v.score) || 0))), date: isDay(v.date) ? v.date : '' };
                    }
                }
                if (Array.isArray(raw.docs)) {
                    d.docs = raw.docs.slice(0, 30).filter(x => x && typeof x === 'object').map(x => ({
                        id: /^d[a-z0-9]{1,20}$/.test(x.id) ? x.id : 'd' + Math.random().toString(36).slice(2, 8),
                        title: String(x.title || 'Sem título').replace(/[<>]/g, '').slice(0, 60), html: Editor.clean(x.html), updated: isDay(x.updated) ? x.updated : ''
                    }));
                }
                d.fs = raw.fs && typeof raw.fs === 'object' ? Sim.cleanFS(raw.fs) : null;
                if (Array.isArray(raw.assigned)) d.assigned = raw.assigned.slice(0, 30).map(x => Assign.clean(x)).filter(Boolean);
                if (raw.assignedDone && typeof raw.assignedDone === 'object') {
                    for (const [k, v] of Object.entries(raw.assignedDone).slice(0, 60)) { if (/^[a-z0-9]{3,24}$/.test(k) && isDay(v)) d.assignedDone[k] = v; }
                }
                d.bestCombo = Math.floor(num(raw.bestCombo, 0, 0));
                d.perfectSessions = Math.floor(num(raw.perfectSessions, 0, 0));
                d.streak = Math.floor(num(raw.streak, 0, 0));
                d.lastDay = (typeof raw.lastDay === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw.lastDay)) ? raw.lastDay : '';
                d.unlockAll = raw.unlockAll === true;
                if (raw.trophies && typeof raw.trophies === 'object') {
                    for (const [k, v] of Object.entries(raw.trophies)) {
                        if (TROPHY_IDS.includes(k)) d.trophies[k] = (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v)) ? v : '';
                    }
                }

                const validIds = CAMPAIGN_LESSONS.map(l => l.id);
                if (Array.isArray(raw.lessonsCompleted)) {
                    d.lessonsCompleted = [...new Set(raw.lessonsCompleted.filter(id => validIds.includes(id)))];
                }
                if (Array.isArray(raw.badges)) {
                    raw.badges.forEach(b => { const id = LEGACY_BADGES[b]; if (id && d.trophies[id] === undefined) d.trophies[id] = ''; }); // migra medalhas antigas
                }
                if (raw.errorHeatmap && typeof raw.errorHeatmap === 'object') {
                    for (const [k, v] of Object.entries(raw.errorHeatmap)) {
                        if (k.length <= 30 && Number.isFinite(v) && v > 0) d.errorHeatmap[k] = Math.floor(v);
                    }
                }
                return d;
            },

            /**
             * Carrega o perfil salvo no navegador (se existir).
             * Nunca lança erro: JSON corrompido ou localStorage bloqueado viram perfil novo.
             */
            load() {
                this.data = this.defaults();
                try {
                    const saved = localStorage.getItem(Students.key());
                    if (saved) this.data = this.sanitize(JSON.parse(saved));
                } catch (err) {
                    console.warn('Perfil salvo ilegível; iniciando um novo.', err);
                }
                this.checkBadges(true); // silencioso: sem som nem aviso durante a abertura
            },

            /**
             * Persiste os dados na memória do navegador e atualiza a interface
             */
            save() {
                try {
                    if (Students.activeId()) localStorage.setItem(Students.key(), JSON.stringify(this.data));
                } catch (err) {
                    console.warn('Não foi possível salvar (armazenamento bloqueado ou cheio).', err);
                }
                UI.updateProfileView();
            },

            /**
             * Adiciona Pontos de Experiência (XP) e calcula aumento de Nível
             * @param {number} amount Quantidade de XP ganha
             * @returns {boolean} True se o aluno subiu de nível
             */
            addXP(amount) {
                if (amount <= 0) return false;
                this.data.xp += amount;
                let leveledUp = false;

                // Laço para permitir múltiplos level-ups se necessário
                while (this.data.xp >= this.data.nextLevelXp) {
                    this.data.xp -= this.data.nextLevelXp;
                    this.data.level++;
                    this.data.nextLevelXp = Math.floor(this.data.nextLevelXp * 1.5);
                    leveledUp = true;
                }

                this.save();
                if (leveledUp) AudioEngine.playLevelUp();
                return leveledUp;
            },

            /**
             * Grava as estatísticas de uma sessão concluída (Corrida, Lição ou Maratona)
             * @param {number} wpm Velocidade atingida
             * @param {Object} sessionErrors Dicionário de teclas erradas na sessão
             * @param {number} acc Porcentagem de precisão
             */
            registerSession(wpm, sessionErrors, acc, extra = {}) {
                if (wpm > this.data.recordWpm) {
                    this.data.recordWpm = wpm;
                }

                // Mescla os erros da sessão no Heatmap global do perfil
                for (const key in sessionErrors) {
                    this.data.errorHeatmap[key] = (this.data.errorHeatmap[key] || 0) + sessionErrors[key];
                }

                // Nova Precisão Média (média ponderada pelo número de sessões)
                if (acc !== undefined) {
                    this.data.totalSessions = (this.data.totalSessions || 0) + 1;
                    const currentAvg = this.data.avgAcc || 0;
                    // Soma acumulada: evita o erro de arredondar a média a cada sessão
                    if (!this.data.accSum) this.data.accSum = currentAvg * (this.data.totalSessions - 1);
                    this.data.accSum += acc;
                    this.data.avgAcc = Math.round((this.data.accSum / this.data.totalSessions) * 10) / 10;
                }

                const d = this.data;
                if (!extra.noWpm) d.history = (d.history || []).concat({ w: wpm, a: acc === undefined ? 100 : acc }).slice(-30);
                d.totalChars += extra.chars || 0;
                d.bestCombo = Math.max(d.bestCombo, extra.combo || 0);
                if (extra.perfect) d.perfectSessions++;
                const dk = x => x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0');
                const now = new Date(), today = dk(now), yest = new Date(now);
                yest.setDate(yest.getDate() - 1);
                if (d.lastDay !== today) { d.streak = d.lastDay === dk(yest) ? d.streak + 1 : 1; d.lastDay = today; }
                this.checkBadges(); // não-silencioso: avisa o aluno dos troféus
                this.save();
            },

            /**
             * Concede uma conquista/medalha ao jogador se ele ainda não tiver
             * @param {number} badgeId Identificador da medalha (1 a 5)
             * @param {boolean} silent Se true, não toca som, não avisa e não salva (o chamador salva)
             */
            awardBadge(id, silent = false) {
                id = LEGACY_BADGES[id] || id;
                if (!TROPHY_IDS.includes(id) || this.data.trophies[id] !== undefined) return;
                this.data.trophies[id] = new Date().toISOString().slice(0, 10);
                if (silent) return;
                this.newTrophies.push(id);
                this.save();
                AudioEngine.playTrophy();
                UI.notify('Troféu: ' + TROPHIES.find(t => t.id === id).name);
            },

            /** Concede todos os troféus cuja meta já foi atingida */
            checkBadges(silent = false) {
                TROPHIES.forEach(t => {
                    const [cur, max] = t.p(this.data);
                    if (cur >= max) this.awardBadge(t.id, silent);
                });
            },

            /** Para quem já digita: libera ou bloqueia a trilha inteira de lições */
            toggleUnlockAll() {
                if (!this.data.unlockAll) { Engine.startMode('placement'); return; } // precisa provar no teste
                if (confirm('Voltar à trilha guiada? As lições ainda não concluídas serão bloqueadas de novo.')) {
                    this.data.unlockAll = false;
                    this.save();
                }
            },

            /**
             * Transforma os dados em JSON e aciona o download para o aluno
             */
            editIdentity() {
                const n = prompt('Nome do aluno:', this.data.name || '');
                if (n === null) return;
                const g = prompt('Turma (ex.: EJA noite):', this.data.group || '');
                this.data.name = n.replace(/[<>]/g, '').trim().slice(0, 40);
                this.data.group = (g || '').replace(/[<>]/g, '').trim().slice(0, 40);
                this.save();
                Students.syncMeta();
                Stages.apply();
            },

            /** Relatório/certificado: monta uma página só para impressão e abre a janela de impressão */
            printCertificate(type = 'report') { Reports.print(this.data, type); },

            exportData() {
                const blob = new Blob([JSON.stringify(this.data, null, 2)], { type: 'application/json' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                const slug = [this.data.name, this.data.group].filter(Boolean).join('_').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-zA-Z0-9]+/g, '_').toLowerCase();
                a.download = slug ? `${slug}.json` : `mestre_teclado_perfil_n${this.data.level}.json`;
                document.body.appendChild(a);
                a.click();
                a.remove();
                setTimeout(() => URL.revokeObjectURL(url), 1000);
            },

            /**
             * Lê um arquivo JSON fornecido pelo aluno e substitui o perfil atual
             */
            importData(event) {
                const input = event.target;
                const file = input.files[0];
                if (!file) return;

                if (file.size > 1000000) {
                    alert('Arquivo grande demais para ser um perfil do Mestre do Teclado.');
                    input.value = '';
                    return;
                }

                const reader = new FileReader();
                reader.onload = (e) => {
                    try {
                        const imported = JSON.parse(e.target.result);
                        if (!imported || typeof imported !== 'object' || !Number.isFinite(imported.xp)) {
                            throw new Error('Formato inesperado');
                        }
                        if (!confirm('Isso vai substituir o progresso salvo neste computador. Continuar?')) return;
                        this.data = this.sanitize(imported);
                        this.checkBadges(true);
                        this.save();
                        alert('Perfil carregado com sucesso!');
                    } catch (err) {
                        alert('Arquivo inválido. Certifique-se de que é um perfil do Mestre do Teclado.');
                    }
                };
                // Limpa o campo para permitir importar o MESMO arquivo outra vez
                reader.onloadend = () => { input.value = ''; };
                reader.readAsText(file);
            }
        };
