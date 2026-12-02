        document.addEventListener('DOMContentLoaded', () => {
            Students.init();
            Profile.load();
            A11y.init();
            UI.init();
            Engine.init();
            Platform.mountAll();
            Stages.apply();
            UI.showScreen(Students.activeId() ? 'home' : 'students');
            // GitHub Pages (https): registra o service worker (cache das bibliotecas, funciona offline depois do 1º acesso)
            if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
            // Aviso amigável se as bibliotecas externas não carregaram (rede da escola bloqueando CDN)
            window.addEventListener('load', () => {
                if (typeof tailwind === 'undefined') {
                    const b = document.createElement('div');
                    b.setAttribute('role', 'alert');
                    b.style.cssText = 'position:fixed;left:0;right:0;bottom:0;z-index:99;background:#7c2d12;color:#fff;padding:10px 14px;font:14px sans-serif;text-align:center';
                    b.textContent = 'Os estilos não carregaram (sem internet ou CDN bloqueada). Conecte-se uma vez e recarregue: depois a página funciona offline.';
                    document.body.appendChild(b);
                }
            });
            // Pausa a música quando a aba fica em segundo plano
            document.addEventListener('visibilitychange', () => {
                if (typeof Tone === 'undefined' || !AudioEngine.chordPattern) return;
                try { if (document.hidden) Tone.Transport.pause(); else Tone.Transport.start(); } catch (err) { /* ignorar */ }
            });
            // Navegadores só liberam áudio após um gesto do usuário: o 1º toque/tecla liga a música
            ['pointerdown', 'keydown'].forEach(ev => document.addEventListener(ev, () => { AudioEngine.unlocked = true; AudioEngine.startBgMusic(); }, { once: true }));
        });
