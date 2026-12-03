        const LAYOUT_BY_CODE = {};
        ABNT2_LAYOUT.forEach(row => row.forEach(k => { LAYOUT_BY_CODE[k.code] = k; }));

        /** Embaralhamento imparcial (Fisher-Yates). O sort(random) antigo era enviesado. */
        function shuffle(list) {
            const a = [...list];
            for (let i = a.length - 1; i > 0; i--) {
                const j = Math.floor(Math.random() * (i + 1));
                [a[i], a[j]] = [a[j], a[i]];
            }
            return a;
        }

        /** Converte segundos em "mm:ss" (a Corrida de 90s agora mostra 01:30, e não 00:90). */
        function formatTime(totalSeconds) {
            const s = Math.max(0, Math.floor(totalSeconds));
            return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
        }

        /** Shift que deve ser usado: sempre o do lado OPOSTO ao da mão que digita a letra. */
        function oppositeShift(key) {
            return key.hand === 'l' ? 'ShiftRight' : 'ShiftLeft';
        }

        /**
         * Localiza a tecla que produz um caractere.
         * A busca respeita prioridade (principal > Shift > AltGr). Antes, o "/" e o "?"
         * eram achados primeiro como AltGr+Q / AltGr+W e o aluno era obrigado a usar AltGr.
         */
        function findKeyForChar(ch) {
            if (!ch) return null;
            for (const field of ['main', 'shift', 'altgr']) {
                for (const row of ABNT2_LAYOUT) {
                    const k = row.find(x => x.type !== 'ctrl' && x.type !== 'mod' && x[field] === ch);
                    if (k) return { key: k, needShift: field === 'shift', needAltGr: field === 'altgr' };
                }
            }
            return null;
        }

        /**
         * Descreve TUDO o que o aluno precisa pressionar para produzir um caractere.
         * Retorna null para caracteres sem tecla específica (ex: espaço).
         *  - code:       tecla principal (a vogal, no caso de acentos)
         *  - finalShift: Shift (do lado oposto) exigido junto da tecla principal
         *  - altGr:      se exige AltGr
         *  - dead:       entrada do DEAD_KEYS_MAP quando é um caractere acentuado
         *  - deadShift:  Shift exigido na tecla do acento (crase e circunflexo)
         */
        function analyzeChar(ch) {
            if (!ch) return null;
            const dk = DEAD_KEYS_MAP[ch];
            if (dk) {
                const finalKey = LAYOUT_BY_CODE[dk.final];
                return {
                    code: dk.final,
                    finalShift: dk.shiftTarget ? oppositeShift(finalKey) : null,
                    altGr: false,
                    dead: dk,
                    deadShift: dk.shiftDead ? 'ShiftLeft' : null
                };
            }
            const found = findKeyForChar(ch);
            if (!found) return null;
            return {
                code: found.key.code,
                finalShift: found.needShift ? oppositeShift(found.key) : null,
                altGr: found.needAltGr,
                dead: null,
                deadShift: null
            };
        }

        /** Nome legível de uma tecla para o mapa de calor e o tutor. */
        function keyLabel(code) {
            if (code === 'Technique') return 'Técnica';
            if (code === 'Unknown') return '?';
            const k = LAYOUT_BY_CODE[code];
            if (!k) return String(code);
            if (k.main === '') return 'Espaço';
            return k.main.length === 1 ? k.main.toUpperCase() : k.main;
        }

        /**
         * ----------------------------------------------------------------------
         * 3. GESTÃO DE PERFIL E LABORATÓRIO (LOCALSTORAGE + EXPORT/IMPORT)
         * ----------------------------------------------------------------------
         * Arquitetura projetada para computadores compartilhados. O aluno
         * pode exportar seu avanço como um arquivo JSON e levar para casa ou
         * para outro PC no dia seguinte.
         */
