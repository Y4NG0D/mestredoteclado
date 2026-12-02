        /**
         * ----------------------------------------------------------------------
         * 1. ESTRUTURAS DE DADOS E CONSTANTES GLOBAIS
         * ----------------------------------------------------------------------
         * Define a base estrutural de dados da aplicação, cobrindo o mapeamento 
         * rigoroso do teclado físico, teclas mortas e o currículo do jogo.
         */

        /**
         * Mapeamento Físico e Visual do Teclado ABNT2 Real (5 fileiras).
         * Utilizado para gerar o DOM dinamicamente e mapear validações de mãos.
         * Cada objeto possui as chaves principais: code, main, shift, altgr, w, finger, hand.
         */
        const ABNT2_LAYOUT = [
            // ==========================================
            // Fileira 1: Esc até Backspace
            // ==========================================
            [
                { 
                    code: "Escape", 
                    main: "Esc", 
                    w: "key-tab", 
                    type: "ctrl" 
                },
                { 
                    code: "Backquote", 
                    main: "'", 
                    shift: "\"", 
                    finger: "finger-l-pinky", 
                    hand: "l" 
                },
                { 
                    code: "Digit1", 
                    main: "1", 
                    shift: "!", 
                    altgr: "¹", 
                    finger: "finger-l-pinky", 
                    hand: "l" 
                },
                { 
                    code: "Digit2", 
                    main: "2", 
                    shift: "@", 
                    altgr: "²", 
                    finger: "finger-l-ring", 
                    hand: "l" 
                },
                { 
                    code: "Digit3", 
                    main: "3", 
                    shift: "#", 
                    altgr: "³", 
                    finger: "finger-l-middle", 
                    hand: "l" 
                },
                { 
                    code: "Digit4", 
                    main: "4", 
                    shift: "$", 
                    altgr: "£", 
                    finger: "finger-l-index", 
                    hand: "l" 
                },
                { 
                    code: "Digit5", 
                    main: "5", 
                    shift: "%", 
                    altgr: "¢", 
                    finger: "finger-l-index", 
                    hand: "l" 
                },
                { 
                    code: "Digit6", 
                    main: "6", 
                    shift: "¨", 
                    altgr: "¬", 
                    finger: "finger-r-index", 
                    hand: "r" 
                },
                { 
                    code: "Digit7", 
                    main: "7", 
                    shift: "&", 
                    finger: "finger-r-index", 
                    hand: "r" 
                },
                { 
                    code: "Digit8", 
                    main: "8", 
                    shift: "*", 
                    finger: "finger-r-middle", 
                    hand: "r" 
                },
                { 
                    code: "Digit9", 
                    main: "9", 
                    shift: "(", 
                    finger: "finger-r-ring", 
                    hand: "r" 
                },
                { 
                    code: "Digit0", 
                    main: "0", 
                    shift: ")", 
                    finger: "finger-r-pinky", 
                    hand: "r" 
                },
                { 
                    code: "Minus", 
                    main: "-", 
                    shift: "_", 
                    finger: "finger-r-pinky", 
                    hand: "r" 
                },
                { 
                    code: "Equal", 
                    main: "=", 
                    shift: "+", 
                    altgr: "§", 
                    finger: "finger-r-pinky", 
                    hand: "r" 
                },
                { 
                    code: "Backspace", 
                    main: "Backspace", 
                    w: "key-backspace", 
                    type: "ctrl" 
                }
            ],
            // ==========================================
            // Fileira 2: Tab até Enter (Metade superior)
            // ==========================================
            [
                { 
                    code: "Tab", 
                    main: "Tab", 
                    w: "key-tab", 
                    type: "ctrl" 
                },
                { 
                    code: "KeyQ", 
                    main: "q", 
                    shift: "Q", 
                    altgr: "/", 
                    finger: "finger-l-pinky", 
                    hand: "l" 
                },
                { 
                    code: "KeyW", 
                    main: "w", 
                    shift: "W", 
                    altgr: "?", 
                    finger: "finger-l-ring", 
                    hand: "l" 
                },
                { 
                    code: "KeyE", 
                    main: "e", 
                    shift: "E", 
                    altgr: "°", 
                    finger: "finger-l-middle", 
                    hand: "l" 
                },
                { 
                    code: "KeyR", 
                    main: "r", 
                    shift: "R", 
                    finger: "finger-l-index", 
                    hand: "l" 
                },
                { 
                    code: "KeyT", 
                    main: "t", 
                    shift: "T", 
                    finger: "finger-l-index", 
                    hand: "l" 
                },
                { 
                    code: "KeyY", 
                    main: "y", 
                    shift: "Y", 
                    finger: "finger-r-index", 
                    hand: "r" 
                },
                { 
                    code: "KeyU", 
                    main: "u", 
                    shift: "U", 
                    finger: "finger-r-index", 
                    hand: "r" 
                },
                { 
                    code: "KeyI", 
                    main: "i", 
                    shift: "I", 
                    finger: "finger-r-middle", 
                    hand: "r" 
                },
                { 
                    code: "KeyO", 
                    main: "o", 
                    shift: "O", 
                    finger: "finger-r-ring", 
                    hand: "r" 
                },
                { 
                    code: "KeyP", 
                    main: "p", 
                    shift: "P", 
                    finger: "finger-r-pinky", 
                    hand: "r" 
                },
                { 
                    code: "BracketLeft", 
                    main: "´", 
                    shift: "`", 
                    type: "dead", 
                    finger: "finger-r-pinky", 
                    hand: "r" 
                },
                { 
                    code: "BracketRight", 
                    main: "[", 
                    shift: "{", 
                    altgr: "ª", 
                    finger: "finger-r-pinky", 
                    hand: "r" 
                },
                { 
                    code: "Enter", 
                    main: "Enter", 
                    w: "key-enter", 
                    type: "ctrl" 
                }
            ],
            // ==========================================
            // Fileira 3: Caps Lock até Colchete ]
            // ==========================================
            [
                { 
                    code: "CapsLock", 
                    main: "Caps", 
                    w: "key-caps", 
                    type: "ctrl" 
                },
                { 
                    code: "KeyA", 
                    main: "a", 
                    shift: "A", 
                    finger: "finger-l-pinky", 
                    hand: "l" 
                },
                { 
                    code: "KeyS", 
                    main: "s", 
                    shift: "S", 
                    finger: "finger-l-ring", 
                    hand: "l" 
                },
                { 
                    code: "KeyD", 
                    main: "d", 
                    shift: "D", 
                    finger: "finger-l-middle", 
                    hand: "l" 
                },
                { 
                    code: "KeyF", 
                    main: "f", 
                    shift: "F", 
                    finger: "finger-l-index", 
                    hand: "l", 
                    bump: true // Marca de repouso tátil
                },
                { 
                    code: "KeyG", 
                    main: "g", 
                    shift: "G", 
                    finger: "finger-l-index", 
                    hand: "l" 
                },
                { 
                    code: "KeyH", 
                    main: "h", 
                    shift: "H", 
                    finger: "finger-r-index", 
                    hand: "r" 
                },
                { 
                    code: "KeyJ", 
                    main: "j", 
                    shift: "J", 
                    finger: "finger-r-index", 
                    hand: "r", 
                    bump: true // Marca de repouso tátil
                },
                { 
                    code: "KeyK", 
                    main: "k", 
                    shift: "K", 
                    finger: "finger-r-middle", 
                    hand: "r" 
                },
                { 
                    code: "KeyL", 
                    main: "l", 
                    shift: "L", 
                    finger: "finger-r-ring", 
                    hand: "r" 
                },
                { 
                    code: "Semicolon", main: "ç", shift: "Ç", 
                    finger: "finger-r-pinky", 
                    hand: "r" 
                },
                { 
                    code: "Quote", 
                    main: "~", 
                    shift: "^", 
                    type: "dead", 
                    finger: "finger-r-pinky", 
                    hand: "r" 
                },
                { 
                    code: "Backslash", 
                    main: "]", 
                    shift: "}", 
                    altgr: "º", 
                    finger: "finger-r-pinky", 
                    hand: "r" 
                }
            ],
            // ==========================================
            // Fileira 4: Shift Esquerdo até Shift Direito
            // ==========================================
            [
                { 
                    code: "ShiftLeft", 
                    main: "Shift", 
                    w: "key-lshift", 
                    type: "mod", 
                    hand: "l" 
                },
                { 
                    code: "IntlBackslash", 
                    main: "\\", 
                    shift: "|", 
                    finger: "finger-l-pinky", 
                    hand: "l" 
                },
                { 
                    code: "KeyZ", 
                    main: "z", 
                    shift: "Z", 
                    finger: "finger-l-pinky", 
                    hand: "l" 
                },
                { 
                    code: "KeyX", 
                    main: "x", 
                    shift: "X", 
                    finger: "finger-l-ring", 
                    hand: "l" 
                },
                { 
                    code: "KeyC", 
                    main: "c", 
                    shift: "C", 
                    altgr: "₢", 
                    finger: "finger-l-middle", 
                    hand: "l" 
                },
                { 
                    code: "KeyV", 
                    main: "v", 
                    shift: "V", 
                    finger: "finger-l-index", 
                    hand: "l" 
                },
                { 
                    code: "KeyB", 
                    main: "b", 
                    shift: "B", 
                    finger: "finger-l-index", 
                    hand: "l" 
                },
                { 
                    code: "KeyN", 
                    main: "n", 
                    shift: "N", 
                    finger: "finger-r-index", 
                    hand: "r" 
                },
                { 
                    code: "KeyM", 
                    main: "m", 
                    shift: "M", 
                    finger: "finger-r-index", 
                    hand: "r" 
                },
                { 
                    code: "Comma", 
                    main: ",", 
                    shift: "<", 
                    finger: "finger-r-middle", 
                    hand: "r" 
                },
                { 
                    code: "Period", 
                    main: ".", 
                    shift: ">", 
                    finger: "finger-r-ring", 
                    hand: "r" 
                },
                { 
                    code: "Slash", 
                    main: ";", 
                    shift: ":", 
                    finger: "finger-r-pinky", 
                    hand: "r" 
                },
                { 
                    code: "IntlRo", 
                    main: "/", 
                    shift: "?", 
                    altgr: "°", 
                    finger: "finger-r-pinky", 
                    hand: "r" 
                },
                { 
                    code: "ShiftRight", 
                    main: "Shift", 
                    w: "key-rshift", 
                    type: "mod", 
                    hand: "r" 
                }
            ],
            // ==========================================
            // Fileira 5: Linha de Espaço
            // ==========================================
            [
                { 
                    code: "ControlLeft", 
                    main: "Ctrl", 
                    w: "key-ctrl", 
                    type: "ctrl" 
                },
                { 
                    code: "MetaLeft", 
                    main: "Win", 
                    w: "key-win", 
                    type: "ctrl" 
                },
                { 
                    code: "AltLeft", 
                    main: "Alt", 
                    w: "key-alt", 
                    type: "ctrl" 
                },
                { 
                    code: "Space", 
                    main: "", 
                    w: "key-space", 
                    finger: "finger-thumb", 
                    hand: "both" 
                },
                { 
                    code: "AltRight", 
                    main: "AltGr", 
                    w: "key-alt", 
                    type: "mod", 
                    hand: "r" 
                },
                { 
                    code: "ContextMenu", 
                    main: "Menu", 
                    w: "key-win", 
                    type: "ctrl" 
                },
                { 
                    code: "ControlRight", 
                    main: "Ctrl", 
                    w: "key-ctrl", 
                    type: "ctrl" 
                }
            ]
        ];

        /**
         * Mapeamento de Combinações Complexas (Dead Keys).
         * Mapeia caracteres que exigem duas ações físicas, como acentos e crase.
         * Crucial para validar a sequência e a mão correta do aluno.
         */
        const DEAD_KEYS_MAP = {
            'á': { dead: 'BracketLeft', final: 'KeyA', shiftTarget: false },
            'é': { dead: 'BracketLeft', final: 'KeyE', shiftTarget: false },
            'í': { dead: 'BracketLeft', final: 'KeyI', shiftTarget: false },
            'ó': { dead: 'BracketLeft', final: 'KeyO', shiftTarget: false },
            'ú': { dead: 'BracketLeft', final: 'KeyU', shiftTarget: false },
            'Á': { dead: 'BracketLeft', final: 'KeyA', shiftTarget: true },
            'É': { dead: 'BracketLeft', final: 'KeyE', shiftTarget: true },
            'Í': { dead: 'BracketLeft', final: 'KeyI', shiftTarget: true },
            'Ó': { dead: 'BracketLeft', final: 'KeyO', shiftTarget: true },
            'Ú': { dead: 'BracketLeft', final: 'KeyU', shiftTarget: true },
            
            // Crase exige que a tecla morta receba um Shift
            'à': { dead: 'BracketLeft', final: 'KeyA', shiftDead: true, shiftTarget: false },
            'À': { dead: 'BracketLeft', final: 'KeyA', shiftDead: true, shiftTarget: true },
            
            'ã': { dead: 'Quote', final: 'KeyA', shiftTarget: false },
            'õ': { dead: 'Quote', final: 'KeyO', shiftTarget: false },
            'ñ': { dead: 'Quote', final: 'KeyN', shiftTarget: false },
            'Ã': { dead: 'Quote', final: 'KeyA', shiftTarget: true },
            'Õ': { dead: 'Quote', final: 'KeyO', shiftTarget: true },
            
            // Circunflexo exige que a tecla morta receba um Shift
            'â': { dead: 'Quote', final: 'KeyA', shiftDead: true, shiftTarget: false },
            'ê': { dead: 'Quote', final: 'KeyE', shiftDead: true, shiftTarget: false },
            'ô': { dead: 'Quote', final: 'KeyO', shiftDead: true, shiftTarget: false },
            'Â': { dead: 'Quote', final: 'KeyA', shiftDead: true, shiftTarget: true },
            'Ê': { dead: 'Quote', final: 'KeyE', shiftDead: true, shiftTarget: true },
            'Ô': { dead: 'Quote', final: 'KeyO', shiftDead: true, shiftTarget: true },
        };

        /**
         * Coleção de textos ricos do Modo 3 (Maratona).
         * Textos desenvolvidos para medir consistência em vocabulário profissional.
         */
        const MARATHON_TEXTS = [
            "A tecnologia na educação transforma o aprendizado e abre horizontes para alunos do ensino noturno.",
            "Digitar com todos os dedos não é apenas questão de velocidade, mas de ergonomia e saúde ocupacional.",
            "A inclusão digital é urgente e necessária para o acesso pleno aos serviços essenciais da cidadania.",
            "O teclado ABNT2 foi desenhado para nossa língua, facilitando a acentuação e a digitação diária.",
            "Dominar as ferramentas de informática tornou-se um requisito vital no mercado de trabalho atual.",
            "Sempre revise seus e-mails. Um texto bem formatado demonstra profissionalismo e dedicação."
        ];

        /**
         * Currículo de Lições Progressivas (30 módulos).
         * A dificuldade escala vagarosamente para atender ao letramento de adultos.
         * Foco massivo na precisão (minAcc) antes de cobrar velocidade (minWpm).
         */
        const CAMPAIGN_LESSONS = [
            { id: 1, title: "Repouso: F e J", desc: "A base de tudo. Coloque os indicadores nos relevos do teclado.", text: "f j f j fj jf ff jj fj jf", minAcc: 90, minWpm: 0 },
            { id: 2, title: "Dedos Médios", desc: "Use os dedos médios para D e K.", text: "d k d k dk kd dd kk dk kd", minAcc: 90, minWpm: 0 },
            { id: 3, title: "Dedos Anelares", desc: "S e L. Sem pressa, sinta o movimento.", text: "s l s l sl ls ss ll sl ls", minAcc: 90, minWpm: 0 },
            { id: 4, title: "Mindinhos na Base", desc: "A e Ç. Os mindinhos alcançam as pontas.", text: "a ç a ç aç ça aa çç aç ça", minAcc: 90, minWpm: 0 },
            { id: 5, title: "As Duas Mãos Juntas", desc: "Todas as teclas de repouso.", text: "asdf jklç fdsa çlkj asdf jklç", minAcc: 95, minWpm: 0 },
            { id: 6, title: "Letras G e H", desc: "Os indicadores esticam para o centro.", text: "fg jh gh hg fgh jhg g h fg jh", minAcc: 90, minWpm: 0 },
            { id: 7, title: "Primeiras Palavras", desc: "Forme palavras na fileira central.", text: "sala fala casa faca cada gata", minAcc: 95, minWpm: 10 },
            { id: 8, title: "O Salto do Indicador Esq.", desc: "Mova o indicador esquerdo para cima (R e T).", text: "fr ft rf tf tr rt frase trato", minAcc: 90, minWpm: 10 },
            { id: 9, title: "O Salto do Indicador Dir.", desc: "Mova o indicador direito para cima (Y e U).", text: "jy ju yj uj yu uy juta yuca", minAcc: 90, minWpm: 10 },
            { id: 10, title: "Subindo os Médios", desc: "Dedos médios nas teclas E e I.", text: "de ki ed ik ei ie dedo kibe", minAcc: 90, minWpm: 10 },
            { id: 11, title: "Subindo os Anelares", desc: "W e O. Alongue a mão.", text: "sw lo ws ol wo ow show solo", minAcc: 90, minWpm: 12 },
            { id: 12, title: "Subindo os Mindinhos", desc: "Q e P. Cuidado para não errar.", text: "aq çp qa pç qp pq aqi pip", minAcc: 90, minWpm: 12 },
            { id: 13, title: "Fileira Superior Completa", desc: "Testando toda a fileira de cima.", text: "qwert poiu y trewq uiop tipo", minAcc: 95, minWpm: 15 },
            { id: 14, title: "Descendo Indicadores", desc: "V, B, N e M. A fileira de baixo.", text: "fv fb jn jm vb nm bota mato", minAcc: 90, minWpm: 12 },
            { id: 15, title: "Descendo Médios e Anelares", desc: "C, X, vírgula e ponto.", text: "dc sx k, l. cx ,. coxa saco.", minAcc: 90, minWpm: 12 },
            { id: 16, title: "Fileira Inferior Completa", desc: "Misturando a fileira de baixo.", text: "zxcvbnm, . banana cama nabo", minAcc: 95, minWpm: 15 },
            { id: 17, title: "Regra do Shift: Mão Direita", desc: "Letra à esq -> Shift à dir.", text: "A S D F Q W E R T Asas Feras", minAcc: 95, minWpm: 10 },
            { id: 18, title: "Regra do Shift: Mão Esquerda", desc: "Letra à dir -> Shift à esq.", text: "J K L Ç Y U I O P Jato Pipa", minAcc: 95, minWpm: 10 },
            { id: 19, title: "Nomes Próprios", desc: "Acentuação mental para nomes.", text: "João Maria Pedro Ana Carlos", minAcc: 95, minWpm: 15 },
            { id: 20, title: "Acento Agudo", desc: "Bate o acento, depois a vogal.", text: "já pé só baú avó café sofá pajé", minAcc: 95, minWpm: 15 },
            { id: 21, title: "O Til (~)", desc: "Sons nasais do Brasil.", text: "mão cão pão romã maçã irmão", minAcc: 95, minWpm: 15 },
            { id: 22, title: "Acento Circunflexo", desc: "Exige o Shift para acionar (^).", text: "avô três português você metrô", minAcc: 90, minWpm: 12 },
            { id: 23, title: "Crase (`)", desc: "Acento grave com o Shift esquerdo.", text: "Fui à escola. Fomos às compras.", minAcc: 90, minWpm: 12 },
            { id: 24, title: "Pontuação Básica", desc: "Ponto de interrogação e exclamação.", text: "Olá! Tudo bem? Sim, tudo ótimo.", minAcc: 95, minWpm: 15 },
            { id: 25, title: "Números (Sem numpad)", desc: "A fileira superior é essencial para notebooks.", text: "12 34 56 78 90 2024 100 50", minAcc: 90, minWpm: 15 },
            { id: 26, title: "Símbolos com Shift", desc: "Porcentagem, parênteses e arroba.", text: "Email: aluno@escola.com (100%)", minAcc: 90, minWpm: 15 },
            { id: 27, title: "Introdução ao AltGr", desc: "Terceira função das teclas.", text: "1º lugar, 2ª série, 30°C graus.", minAcc: 90, minWpm: 12 },
            { id: 28, title: "O E-mail Profissional", desc: "Prática focada no mercado de trabalho.", text: "Prezado(a), envio o relatório anexo.", minAcc: 95, minWpm: 20 },
            { id: 29, title: "Revisão Geral", desc: "Juntando maiúsculas, números e acentos.", text: "O Brasil possui 27 unidades federativas. Você sabia disso?", minAcc: 95, minWpm: 20 },
            { id: 30, title: "Graduação: Mestre", desc: "O desafio final. Velocidade e precisão exigidas.", text: "A linguagem de programação C (criada em 1972) revolucionou a informática. Pratique sempre!", minAcc: 95, minWpm: 30 }
        ];

        /**
         * ----------------------------------------------------------------------
         * 2. CONSTANTES E FUNÇÕES AUXILIARES DO TECLADO
         * ----------------------------------------------------------------------
         * Funções puras compartilhadas pela Engine, pela UI e pelo Perfil.
         */
        const RUSH_SECONDS = 90;
        const STORAGE_KEY = 'abnt2_pro_profile';
        const A11Y_KEY = 'abnt2_pro_a11y';
        const BLIND_KEY = 'abnt2_pro_blind';

        function el(tag, cls, text) {
            const e = document.createElement(tag);
            if (cls) e.className = cls;
            if (text !== undefined) e.textContent = text;
            return e;
        }

        /** 6 melodias de domínio público: cada acerto toca a próxima nota; sorteada a cada partida */
        const MELODIES = [
            { name: 'Ode à Alegria', notes: 'E4 E4 F4 G4 G4 F4 E4 D4 C4 C4 D4 E4 E4 D4 D4 E4 E4 F4 G4 G4 F4 E4 D4 C4 C4 D4 E4 D4 C4 C4'.split(' ') },
            { name: 'Brilha, Brilha, Estrelinha', notes: 'C4 C4 G4 G4 A4 A4 G4 F4 F4 E4 E4 D4 D4 C4 G4 G4 F4 F4 E4 E4 D4 G4 G4 F4 F4 E4 E4 D4'.split(' ') },
            { name: 'Frère Jacques', notes: 'C4 D4 E4 C4 C4 D4 E4 C4 E4 F4 G4 E4 F4 G4 G4 A4 G4 F4 E4 C4 G4 A4 G4 F4 E4 C4 C4 G3 C4'.split(' ') },
            { name: 'Greensleeves', notes: 'A3 C4 D4 E4 F4 E4 D4 B3 G3 A3 B3 C4 A3 A3 G#3 A3 B3 G#3 E3 A3 C4 D4 E4 F4 E4 D4 B3 G3 A3 B3 C4 B3 A3 G#3 F#3 G#3 A3'.split(' ') },
            { name: 'Für Elise', notes: 'E5 D#5 E5 D#5 E5 B4 D5 C5 A4 C4 E4 A4 B4 E4 G#4 B4 C5 E4 E5 D#5 E5 D#5 E5 B4 D5 C5 A4 C4 E4 A4 B4 E4 C5 B4 A4'.split(' ') },
            { name: 'Canon em Ré', notes: 'F#4 E4 D4 C#4 B3 A3 B3 C#4 D4 F#4 A4 G4 F#4 D4 F#4 E4 D4 B3 D4 C#4 D4 F#4 A4 A4 B4 F#4 G4 E4 D4'.split(' ') }
        ];
        const ACCENT_BANK = [
            'A água do café é essencial. O Brasil possui 1º lugar em produção? A pontuação (100%) é §1º na lei ª.',
            'Ação rápida: vovó já fez pão, maçã e café; também comeu limão.',
            'Atenção às crases: vou à escola, volto à noite, fui à feira.',
            'Três avôs foram à reunião. Será que há solução até amanhã?',
            'Use AltGr: 1º lugar, 2ª fase, 30° de calor, §2 da lei.',
            'Ônibus, órgão, músico, café, você, história, número e público levam acento.',
            'Pão de queijo à vontade? Já provei, é ótimo; hoje também faço!',
            'Coração, emoção e lição: palavras com til que todos devem saber.'
        ];
        const RUSH_STARTS = [
            'A digitação rápida requer foco total. O segredo não é a força, mas a memória muscular e a precisão nos toques. Se errar não pare, siga em frente sem olhar para trás.',
            'Quem pratica um pouco todos os dias aprende mais depressa do que quem treina muito só uma vez. Mantenha os dedos nas teclas de apoio e respire com calma.',
            'O teclado é uma ferramenta de trabalho. Com os dez dedos, escrever um e-mail ou um relatório fica rápido, e os olhos descansam para revisar o texto.',
            'Cada letra tem o seu dedo. Com o tempo, a mão aprende o caminho sozinha e o pensamento corre mais depressa do que a digitação.'
        ];
        /** Atalhos que o navegador permite capturar (Ctrl+W, Ctrl+T, Alt+F4 e teclas Windows ficam de fora) */
        const SC = (lvl, name, label, code, desc) => ({ lvl, name, label, code, desc, ctrl: /Ctrl/.test(label), shift: /Shift/.test(label), alt: /Alt/.test(label) });
        const SHORTCUTS = [
            SC(1, 'Copiar', 'Ctrl+C', 'KeyC', 'Copia o que está selecionado.'),
            SC(1, 'Colar', 'Ctrl+V', 'KeyV', 'Cola o que foi copiado ou recortado.'),
            SC(1, 'Recortar', 'Ctrl+X', 'KeyX', 'Remove o selecionado e guarda para colar.'),
            SC(1, 'Desfazer', 'Ctrl+Z', 'KeyZ', 'Volta atrás na última ação.'),
            SC(1, 'Selecionar tudo', 'Ctrl+A', 'KeyA', 'Seleciona todo o conteúdo.'),
            SC(1, 'Salvar', 'Ctrl+S', 'KeyS', 'Salva o arquivo aberto.'),
            SC(1, 'Imprimir', 'Ctrl+P', 'KeyP', 'Abre a janela de impressão.'),
            SC(1, 'Localizar', 'Ctrl+F', 'KeyF', 'Procura uma palavra no documento.'),
            SC(2, 'Refazer', 'Ctrl+Y', 'KeyY', 'Refaz o que foi desfeito.'),
            SC(2, 'Negrito', 'Ctrl+B', 'KeyB', 'Liga ou desliga o negrito.'),
            SC(2, 'Itálico', 'Ctrl+I', 'KeyI', 'Liga ou desliga o itálico.'),
            SC(2, 'Sublinhado', 'Ctrl+U', 'KeyU', 'Liga ou desliga o sublinhado.'),
            SC(2, 'Abrir arquivo', 'Ctrl+O', 'KeyO', 'Abre a janela para escolher um arquivo.'),
            SC(2, 'Substituir', 'Ctrl+H', 'KeyH', 'Troca uma palavra por outra no documento.'),
            SC(2, 'Renomear', 'F2', 'F2', 'Renomeia o arquivo ou pasta selecionado.'),
            SC(2, 'Atualizar', 'F5', 'F5', 'Atualiza a janela ou a página.'),
            SC(3, 'Ir para o início', 'Ctrl+Home', 'Home', 'Leva o cursor ao começo do documento.'),
            SC(3, 'Ir para o fim', 'Ctrl+End', 'End', 'Leva o cursor ao fim do documento.'),
            SC(3, 'Apagar palavra anterior', 'Ctrl+Backspace', 'Backspace', 'Apaga a palavra inteira à esquerda do cursor.'),
            SC(3, 'Selecionar palavra à direita', 'Ctrl+Shift+→', 'ArrowRight', 'Seleciona a próxima palavra.'),
            SC(3, 'Voltar', 'Alt+←', 'ArrowLeft', 'Volta para a tela ou página anterior.'),
            SC(3, 'Selecionar até o início da linha', 'Shift+Home', 'Home', 'Seleciona do cursor até o começo da linha.'),
            SC(3, 'Refazer (alternativo)', 'Ctrl+Shift+Z', 'KeyZ', 'Outra forma de refazer a ação.')
        ];
        const TIER_NAMES = { bronze: 'Bronze', silver: 'Prata', gold: 'Ouro', platinum: 'Platina' };
        const TIER_COLORS = { bronze: '#cd7f32', silver: '#cbd5e1', gold: '#facc15', platinum: '#67e8f9' };

        /** Troféus: p(perfil) devolve [valor atual, meta]. Os de evento (p: ev) são concedidos pelo jogo. */
        const journeyCount = d => Object.entries(d.journey || {}).filter(([k, v]) => /^\d+$/.test(k) && v && v.done).length;
        const ev = () => [0, 1];
        const TROPHIES = [
            { id: 'iniciante', cat: 'Trilha', tier: 'bronze', icon: 'seedling', name: 'Primeiro Toque', desc: 'Conclua a Lição 1.', p: d => [d.lessonsCompleted.includes(1) ? 1 : 0, 1] },
            { id: 'duas_maos', cat: 'Trilha', tier: 'bronze', icon: 'hands', name: 'As Duas Mãos', desc: 'Conclua a Lição 5.', p: d => [d.lessonsCompleted.includes(5) ? 1 : 0, 1] },
            { id: 'meio', cat: 'Trilha', tier: 'silver', icon: 'road', name: 'Meio do Caminho', desc: 'Conclua 15 lições.', p: d => [d.lessonsCompleted.length, 15] },
            { id: 'acentos', cat: 'Trilha', tier: 'silver', icon: 'language', name: 'Dono dos Acentos', desc: 'Conclua a Lição 23 (crase).', p: d => [d.lessonsCompleted.includes(23) ? 1 : 0, 1] },
            { id: 'profissional', cat: 'Trilha', tier: 'gold', icon: 'graduation-cap', name: 'Profissional', desc: 'Conclua as 30 lições.', p: d => [d.lessonsCompleted.length, 30] },
            { id: 'ppm20', cat: 'Velocidade', tier: 'bronze', icon: 'gauge', name: 'Aquecendo', desc: 'Alcance 20 PPM.', p: d => [d.recordWpm, 20] },
            { id: 'ppm40', cat: 'Velocidade', tier: 'silver', icon: 'gauge-high', name: 'Ritmo de Escritório', desc: 'Alcance 40 PPM.', p: d => [d.recordWpm, 40] },
            { id: 'ppm60', cat: 'Velocidade', tier: 'gold', icon: 'bolt', name: 'Dedos Rápidos', desc: 'Alcance 60 PPM.', p: d => [d.recordWpm, 60] },
            { id: 'ppm80', cat: 'Velocidade', tier: 'platinum', icon: 'rocket', name: 'Velocista', desc: 'Alcance 80 PPM.', p: d => [d.recordWpm, 80] },
            { id: 'perfeito', cat: 'Precisão e técnica', tier: 'silver', icon: 'bullseye', name: 'Sem Errar', desc: 'Termine uma sessão com 100% (mínimo 20 caracteres).', p: d => [d.perfectSessions > 0 ? 1 : 0, 1] },
            { id: 'perfeito10', cat: 'Precisão e técnica', tier: 'gold', icon: 'crosshairs', name: 'Cirurgião', desc: 'Faça 10 sessões perfeitas.', p: d => [d.perfectSessions, 10] },
            { id: 'tecnica', cat: 'Precisão e técnica', tier: 'silver', icon: 'arrow-up', name: 'Mestre da Técnica', desc: 'Use Shift, AltGr e acentos corretamente numa sessão, sem erro de técnica.', p: ev },
            { id: 'combo50', cat: 'Combo', tier: 'bronze', icon: 'fire', name: 'Foco Total', desc: '50 acertos seguidos.', p: d => [d.bestCombo, 50] },
            { id: 'combo100', cat: 'Combo', tier: 'silver', icon: 'fire-flame-curved', name: 'Em Chamas', desc: '100 acertos seguidos.', p: d => [d.bestCombo, 100] },
            { id: 'combo200', cat: 'Combo', tier: 'platinum', icon: 'meteor', name: 'Imparável', desc: '200 acertos seguidos.', p: d => [d.bestCombo, 200] },
            { id: 'sess10', cat: 'Constância', tier: 'bronze', icon: 'calendar-check', name: 'Pegando o Jeito', desc: 'Complete 10 sessões.', p: d => [d.totalSessions, 10] },
            { id: 'sess50', cat: 'Constância', tier: 'silver', icon: 'dumbbell', name: 'Treino Firme', desc: 'Complete 50 sessões.', p: d => [d.totalSessions, 50] },
            { id: 'streak3', cat: 'Constância', tier: 'silver', icon: 'calendar-days', name: 'Hábito', desc: 'Pratique em 3 dias seguidos.', p: d => [d.streak, 3] },
            { id: 'streak7', cat: 'Constância', tier: 'gold', icon: 'calendar-week', name: 'Semana Perfeita', desc: 'Pratique em 7 dias seguidos.', p: d => [d.streak, 7] },
            { id: 'chars1k', cat: 'Constância', tier: 'bronze', icon: 'keyboard', name: 'Mil Toques', desc: 'Acerte 1.000 caracteres no total.', p: d => [d.totalChars, 1000] },
            { id: 'chars10k', cat: 'Constância', tier: 'gold', icon: 'infinity', name: 'Dez Mil Toques', desc: 'Acerte 10.000 caracteres no total.', p: d => [d.totalChars, 10000] },
            { id: 'desafio', cat: 'Desafios', tier: 'silver', icon: 'calendar-day', name: 'Desafio do Dia', desc: 'Conclua o Desafio do Dia com 95% ou mais de precisão.', p: ev },
            { id: 'modulo1', cat: 'Jornada', tier: 'bronze', icon: 'laptop', name: 'Primeiro Módulo', desc: 'Conclua 1 módulo da Jornada da Informática.', p: d => [journeyCount(d), 1] },
            { id: 'jornada8', cat: 'Jornada', tier: 'silver', icon: 'compass', name: 'Explorador Digital', desc: 'Conclua 8 módulos da Jornada.', p: d => [journeyCount(d), 8] },
            { id: 'jornada15', cat: 'Jornada', tier: 'gold', icon: 'earth-americas', name: 'Cidadão Digital', desc: 'Conclua os 15 módulos da Jornada.', p: d => [journeyCount(d), 15] },
            { id: 'sim_missao', cat: 'Jornada', tier: 'bronze', icon: 'folder-open', name: 'Mãos na Pasta', desc: 'Conclua uma missão do Simulador de Computador.', p: ev },
            { id: 'editor_doc', cat: 'Jornada', tier: 'bronze', icon: 'pen-nib', name: 'Autor', desc: 'Salve um documento no Portfólio.', p: d => [(d.docs || []).length, 1] },
            { id: 'atalhos', cat: 'Desafios', tier: 'silver', icon: 'rectangle-list', name: 'Atalhista', desc: 'Conclua o modo Atalhos do Windows com 80% ou mais de precisão.', p: ev },
            { id: 'atalhos_perfeito', cat: 'Desafios', tier: 'gold', icon: 'wand-magic-sparkles', name: 'Mestre dos Atalhos', desc: 'Conclua o modo Atalhos sem nenhum erro.', p: ev },
            { id: 'sobrevivente', cat: 'Desafios', tier: 'gold', icon: 'heart', name: 'Sobrevivente', desc: 'Termine a Morte Súbita sem perder as três vidas.', p: ev }
        ];
        const TROPHY_IDS = TROPHIES.map(t => t.id);
        const LEGACY_BADGES = { 1: 'iniciante', 2: 'duas_maos', 3: 'tecnica', 4: 'combo50', 5: 'profissional' };

        const FINGER_NAMES = {
            'finger-l-pinky': 'mindinho esquerdo', 'finger-l-ring': 'anelar esquerdo', 'finger-l-middle': 'médio esquerdo', 'finger-l-index': 'indicador esquerdo',
            'finger-r-index': 'indicador direito', 'finger-r-middle': 'médio direito', 'finger-r-ring': 'anelar direito', 'finger-r-pinky': 'mindinho direito', 'finger-thumb': 'polegar'
        };

        const WORD_BANK = "casa tempo pessoa trabalho escola computador teclado mão coração informação você também está até já café água saúde família número público técnica prática história médico música código gráfico projeto jogo queijo quilo exercício pergunta resposta zebra xícara vizinho fazenda hábito ônibus avô três português lição ação razão órgão sábado fácil difícil útil quinze wifi yoga maçã pão limão janela cidade estudar aprender digitar escrever lugar alegria".split(' ');

        const DAILY_BANK = [
            'Reunião às 14h30 na sala 205, bloco B.',
            'Preço: R$ 49,90 (10% de desconto à vista).',
            'Envie o relatório para financeiro@empresa.com.br até 18/11.',
            'Não deixe para amanhã o que você pode digitar hoje!',
            'Senha segura: use letras, números e símbolos (#, @, !).',
            'A Constituição de 1988 garante o direito à educação.',
            'Quantos quilômetros são 3,5 km em metros? Resposta: 3500 m.',
            'O 1º colocado recebeu 100% da nota; o 2º, 95%.',
            'Ele disse: "Vamos começar agora!"',
            'Cálculo: (12 + 8) * 3 = 60; 60 - 15 = 45.',
            'A pesquisa mostrou 72% de satisfação em 2024.',
            'Tia Zuleide fez quiche de queijo e pão de açúcar.',
            'Acesse www.escola.edu.br/aulas e baixe o material.',
            'Sábado, às 9h: feira de ciências na quadra da escola.'
        ];

        // Palavras usadas para estender indefinidamente o texto da Corrida
        const RUSH_WORDS = "para que não uma com mais por como mas foi ao ele das tem seu sua ou ser quando muito nos já está eu também só pelo pela até isso ela entre era depois sem mesmo aos ter seus quem nas me esse eles estão você tinha foram essa num nem suas meu minha".split(' ');

        // Índice rápido: código físico -> definição da tecla
