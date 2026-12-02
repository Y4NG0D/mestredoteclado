/* Laboratório do Teclado: explore qualquer tecla (clicando ou apertando), veja Shift/Ctrl/Alt/AltGr em ação
   e teste combinações. Jogo das Letras: associação figura + primeira letra, sem tempo e sem pontuação de pressão. */

const KEY_INFO = {
    ShiftLeft: ['Shift', 'Segure para escrever letras MAIÚSCULAS e o símbolo de cima da tecla. Use o Shift do lado oposto ao da tecla que vai apertar.'],
    ShiftRight: ['Shift', 'Segure para escrever letras MAIÚSCULAS e o símbolo de cima da tecla. Use o Shift do lado oposto ao da tecla que vai apertar.'],
    CapsLock: ['Caps Lock', 'Trava as letras em MAIÚSCULAS até você apertar de novo. A luz do teclado acende.'],
    Enter: ['Enter', 'Confirma uma ação ou pula para a linha de baixo.'],
    Backspace: ['Backspace', 'Apaga o caractere que está à ESQUERDA do cursor.'],
    Delete: ['Delete', 'Apaga o caractere que está à DIREITA do cursor.'],
    Tab: ['Tab', 'Pula para o próximo campo de um formulário ou avança o texto.'],
    Space: ['Espaço', 'Separa as palavras. Use o polegar.'],
    ControlLeft: ['Ctrl', 'Usada em atalhos: Ctrl+C copia, Ctrl+V cola, Ctrl+Z desfaz.'],
    ControlRight: ['Ctrl', 'Usada em atalhos: Ctrl+C copia, Ctrl+V cola, Ctrl+Z desfaz.'],
    AltLeft: ['Alt', 'Usada em atalhos e menus, como Alt+Tab para trocar de janela.'],
    AltRight: ['AltGr', 'Abre o terceiro símbolo de algumas teclas: º, ª, §, ¢. Fica à direita da barra de espaço e é apertada com o polegar direito.'],
    Escape: ['Esc', 'Cancela ou fecha o que está aberto.'],
    MetaLeft: ['Windows', 'Abre o menu Iniciar do Windows.'],
    MetaRight: ['Windows', 'Abre o menu Iniciar do Windows.'],
    ContextMenu: ['Menu', 'Abre o menu de opções do item selecionado (igual ao clique com o botão direito).']
};

const Lab = {
    demo: { t: 'Escola', sel: false, clip: '', hist: [], bold: false, msg: 'Experimente um atalho.' },

    mount() {
        mkScreen('lab'); mkScreen('hunt');
        UI.onShow.lab = () => this.render();
        UI.onShow.hunt = () => this.renderHunt();
        window.addEventListener('keydown', e => this.onKey(e));
    },

    active(id) { const s = document.getElementById('screen-' + id); return !!s && s.classList.contains('active-screen'); },

    describe(code) {
        if (KEY_INFO[code]) return { name: KEY_INFO[code][0], text: KEY_INFO[code][1], say: KEY_INFO[code][0] + '. ' + KEY_INFO[code][1] };
        const k = LAYOUT_BY_CODE[code];
        if (!k) return { name: code, text: 'Tecla especial.', say: code };
        const parts = [`Digita "${k.main}".`];
        if (k.shift) parts.push(`Com Shift: "${k.shift}".`);
        if (k.altgr) parts.push(`Com AltGr: "${k.altgr}".`);
        const f = FINGER_NAMES[k.finger];
        if (f) parts.push(`Dedo: ${f}.`);
        const name = String(k.main).length === 1 ? String(k.main).toUpperCase() : k.main;
        return { name: 'Tecla ' + name, text: parts.join(' '), say: `Tecla ${name}. ${parts.join(' ')}` };
    },

    select(code) {
        const d = this.describe(code);
        document.querySelectorAll('#lab-keyboard .key.active').forEach(k => k.classList.remove('active'));
        const node = document.getElementById('lab-key-' + code);
        if (node) node.classList.add('active');
        this.info.textContent = '';
        this.info.append(el('strong', 'block text-lg', d.name), document.createTextNode(d.text));
        this.say = d.say;
        AudioEngine.playKey(code);
    },

    /* demonstração de combinações com um texto de exemplo */
    act(code) {
        const D = this.demo, push = () => D.hist.push({ t: D.t, bold: D.bold });
        if (code === 'KeyA') { D.sel = true; D.msg = 'Tudo selecionado (o texto ficou destacado).'; }
        else if (code === 'KeyC') { D.clip = D.sel ? D.t : ''; D.msg = D.clip ? `Copiado: "${D.clip}". O texto continua aqui.` : 'Nada selecionado: primeiro use Ctrl+A.'; }
        else if (code === 'KeyX') { if (!D.sel) D.msg = 'Nada selecionado: primeiro use Ctrl+A.'; else { push(); D.clip = D.t; D.t = ''; D.sel = false; D.msg = `Recortado: "${D.clip}". O texto saiu daqui e está na área de transferência.`; } }
        else if (code === 'KeyV') { if (!D.clip) D.msg = 'Nada copiado ainda.'; else { push(); D.t += D.clip; D.sel = false; D.msg = 'Colado! O texto copiado apareceu.'; } }
        else if (code === 'KeyZ') { const h = D.hist.pop(); if (h) { D.t = h.t; D.bold = h.bold; D.msg = 'Desfeito: voltou ao que era antes.'; } else D.msg = 'Não há nada para desfazer.'; }
        else if (code === 'KeyB') { push(); D.bold = !D.bold; D.msg = D.bold ? 'Negrito ligado.' : 'Negrito desligado.'; }
        else return false;
        this.drawDemo();
        return true;
    },

    drawDemo() {
        const D = this.demo, box = document.getElementById('lab-demo-text');
        if (!box) return;
        box.innerHTML = '';
        const sp = el(D.sel && D.t ? 'mark' : 'span', D.bold ? 'font-bold text-2xl' : 'text-2xl', D.t || '(vazio)');
        box.appendChild(sp);
        document.getElementById('lab-demo-msg').textContent = D.msg;
        document.getElementById('lab-demo-clip').textContent = 'Área de transferência: ' + (D.clip ? `"${D.clip}"` : 'vazia');
    },

    onKey(e) {
        if (this.active('lab')) {
            if (['Tab', 'F5', 'F12'].includes(e.code)) return;
            e.preventDefault();
            if (e.ctrlKey && this.act(e.code)) return;
            this.select(e.code);
        } else if (this.active('hunt')) this.huntKey(e);
    },

    render() {
        const s = document.getElementById('screen-lab');
        s.innerHTML = '';
        s.appendChild(backBtn('home'));
        s.appendChild(el('h2', 'text-3xl font-bold mb-2', 'Laboratório do Teclado'));
        s.appendChild(el('p', 'text-gray-400 mb-4', 'Aperte qualquer tecla do seu teclado, ou clique em uma tecla da tela, para ver o nome, a função e o dedo certo.'));
        const kb = el('div', 'keyboard-container mb-4');
        kb.id = 'lab-keyboard';
        s.appendChild(kb);
        UI.renderKeyboard('lab-keyboard', 'lab-key-');
        kb.setAttribute('aria-hidden', 'false');
        kb.querySelectorAll('.key').forEach(k => { k.style.cursor = 'pointer'; k.onclick = () => this.select(k.id.replace('lab-key-', '')); });
        this.info = el('div', BTN.CARD + ' mb-2 min-h-[5rem]', 'Aperte uma tecla para ver aqui o que ela faz.');
        this.info.setAttribute('aria-live', 'polite');
        s.appendChild(this.info);
        s.appendChild(btn('🔊 Ouvir', BTN.S + ' mb-6', () => Voice.say(this.say || 'Aperte uma tecla.')));

        s.appendChild(el('h3', 'text-xl font-bold mb-2', 'Experimente as combinações'));
        const demo = el('div', BTN.CARD + ' mb-6');
        const txt = el('div', 'p-3 bg-gray-900 rounded mb-2'); txt.id = 'lab-demo-text';
        const msg = el('p', 'text-green-400 min-h-[1.5rem]'); msg.id = 'lab-demo-msg'; msg.setAttribute('aria-live', 'polite');
        const clip = el('p', 'text-sm text-gray-400'); clip.id = 'lab-demo-clip';
        const row = el('div', 'flex flex-wrap gap-2 mt-3');
        [['Ctrl+A', 'KeyA', 'Selecionar tudo'], ['Ctrl+C', 'KeyC', 'Copiar'], ['Ctrl+X', 'KeyX', 'Recortar'], ['Ctrl+V', 'KeyV', 'Colar'], ['Ctrl+Z', 'KeyZ', 'Desfazer'], ['Ctrl+B', 'KeyB', 'Negrito']].forEach(([l, c, n]) => {
            const b = btn(`${l} ${n}`, BTN.S, () => this.act(c));
            row.appendChild(b);
        });
        demo.append(txt, msg, clip, row, el('p', 'text-xs text-gray-500 mt-3', 'Dica: com o teclado, mantenha Ctrl apertada e aperte A, C, X, V, Z ou B.'));
        s.appendChild(demo);
        this.drawDemo();

        const notes = el('div', BTN.CARD + ' text-sm text-gray-200 space-y-2');
        notes.append(el('h3', 'text-lg font-bold', 'Para não confundir'),
            el('p', '', 'Ctrl é a tecla dos atalhos (Ctrl+C, Ctrl+V). Alt abre menus e troca de janela (Alt+Tab). AltGr, à direita da barra de espaço, abre o terceiro símbolo das teclas (º, ª, §).'),
            el('p', '', 'O teclado numérico (à direita, nos computadores de mesa) tem os mesmos números da fileira de cima, mas é mais rápido para somar contas. Ele só escreve números se a luz Num Lock estiver acesa.'));
        s.appendChild(notes);
    },

    /* ------------------------------------------------ Jogo das Letras */
    hunt() { UI.showScreen('hunt'); },

    renderHunt() {
        const s = document.getElementById('screen-hunt');
        s.innerHTML = '';
        s.appendChild(backBtn('home'));
        s.appendChild(el('h2', 'text-3xl font-bold mb-2', 'Jogo das Letras'));
        s.appendChild(el('p', 'text-gray-400 mb-4', 'Qual é a primeira letra? Aperte a tecla no teclado ou toque na letra. Sem pressa, sem tempo.'));
        const name = (Profile.data.name || '').trim();
        const pool = shuffle([...HUNT_ITEMS]).slice(0, 7);
        if (name) { const f = name.normalize('NFD').replace(/[\u0300-\u036f]/g, '')[0].toLowerCase(); if (/[a-z]/.test(f)) pool.push(['🙂', name, f]); }
        this.hs = { pool, i: 0, wrong: 0, lock: false };
        this.hbox = el('div', BTN.CARD + ' text-center');
        s.appendChild(this.hbox);
        this.drawHunt();
    },

    drawHunt() {
        const H = this.hs, box = this.hbox;
        box.innerHTML = '';
        if (H.i >= H.pool.length) {
            box.append(el('p', 'text-6xl mb-3', '🎉'), el('p', 'text-2xl font-bold mb-4', 'Parabéns! Você encontrou todas as letras!'));
            box.appendChild(btn('Jogar de novo', BTN.P, () => this.renderHunt()));
            Profile.addXP(10); Profile.save();
            return;
        }
        const [emoji, word, letter] = H.pool[H.i];
        const say = `Qual é a primeira letra de ${word}?`;
        box.append(el('p', 'text-sm text-gray-400 mb-2', `${H.i + 1} de ${H.pool.length}`), el('p', 'text-8xl mb-2', emoji), el('p', 'text-3xl font-bold mb-2', word));
        const fb = el('p', 'text-xl min-h-[2rem] mb-3', say); fb.id = 'hunt-fb'; fb.setAttribute('aria-live', 'polite');
        box.appendChild(fb);
        Voice.maybe(say);
        const row = el('div', 'flex flex-wrap justify-center gap-2');
        'abcdefghijklmnopqrstuvwxyz'.split('').forEach(l => {
            const b = btn(l.toUpperCase(), 'w-12 h-12 text-xl rounded bg-gray-700 hover:bg-gray-600 text-gray-100 font-bold', () => this.answer(l));
            b.setAttribute('aria-label', 'Letra ' + l.toUpperCase());
            row.appendChild(b);
        });
        box.append(row, btn('🔊 Ouvir', BTN.S + ' mt-4', () => Voice.say(say)));
    },

    huntKey(e) {
        if (!this.hs || e.ctrlKey || e.altKey || e.metaKey) return;
        const k = e.key.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
        if (/^[a-z]$/.test(k)) { e.preventDefault(); this.answer(k); }
    },

    answer(l) {
        const H = this.hs;
        if (!H || H.lock || H.i >= H.pool.length) return;
        const [, word, letter] = H.pool[H.i], fb = document.getElementById('hunt-fb');
        if (l === letter) {
            H.lock = true;
            AudioEngine.playKey('Key' + l.toUpperCase());
            fb.className = 'text-xl min-h-[2rem] mb-3 text-green-400';
            fb.textContent = `Muito bem! ${word} começa com ${letter.toUpperCase()}.`;
            Voice.maybe(fb.textContent);
            setTimeout(() => { H.i++; H.wrong = 0; H.lock = false; if (this.active('hunt')) this.drawHunt(); }, 1100);
        } else {
            H.wrong++;
            fb.className = 'text-xl min-h-[2rem] mb-3 text-yellow-300';
            fb.textContent = H.wrong >= 2 ? `Quase! Dica: a letra é ${letter.toUpperCase()}.` : 'Tente outra letra.';
        }
    }
};
