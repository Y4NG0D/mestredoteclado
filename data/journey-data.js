/* Jornada da Informática: 15 módulos. Cada módulo tem situação real, conceito e atividade prática interativa.
   area: info = Escola da Informática | prod = Escola da Produtividade | digital = Escola Digital
   Tipos de atividade (ver js/journey.js): quiz, classify, order, mouse, sim, editor, site, email, sheet, shortcuts, multi, project */

const AREAS = {
    info: { label: 'Escola da Informática', icon: '🖥️', blurb: 'Mouse, janelas, arquivos e pastas.' },
    prod: { label: 'Escola da Produtividade', icon: '📝', blurb: 'Textos, e-mail, planilhas e apresentações.' },
    digital: { label: 'Escola Digital', icon: '🌐', blurb: 'Pesquisa, segurança e inteligência artificial.' }
};

const JOURNEY = [
    { n: 1, area: 'info', icon: '🖥️', title: 'Conhecendo o computador',
      scenario: 'Você ganhou um computador usado de um parente e quer saber para que serve cada peça antes de ligar.',
      concept: 'O computador é formado por partes que recebem informações (teclado, mouse), processam (gabinete) e mostram resultados (monitor, caixas de som, impressora).',
      act: { type: 'quiz', rounds: [
        { q: '🖥️ Para que serve o monitor?', o: ['Guardar os arquivos', 'Mostrar imagens e textos', 'Imprimir folhas'], a: 1, why: 'O monitor é a tela: mostra o que o computador está fazendo.' },
        { q: '⌨️ O teclado serve para...', o: ['Escrever letras, números e comandos', 'Ouvir música', 'Ligar na internet'], a: 0, why: 'Cada tecla envia uma letra, número ou comando.' },
        { q: '🖱️ O mouse serve para...', o: ['Aumentar o volume', 'Apontar, clicar e arrastar na tela', 'Armazenar fotos'], a: 1, why: 'O ponteiro na tela se move junto com o mouse.' },
        { q: '🗄️ O gabinete (CPU) é...', o: ['O cérebro que processa tudo', 'A caixa de som', 'O teclado sem fio'], a: 0, why: 'Dentro dele ficam o processador, a memória e o disco.' },
        { q: '🖨️ Quando preciso de uma cópia no papel, uso...', o: ['O monitor', 'A impressora', 'O mouse'], a: 1, why: 'A impressora passa o que está na tela para o papel.' },
        { q: '💾 Um pendrive serve para...', o: ['Levar arquivos de um computador para outro', 'Limpar a tela', 'Esfriar o gabinete'], a: 0, why: 'É uma memória pequena que se conecta na porta USB.' }
      ] } },
    { n: 2, area: 'info', icon: '🖱️', title: 'Mouse e interação',
      scenario: 'Para usar qualquer programa você precisa clicar, dar dois cliques e arrastar com segurança.',
      concept: 'Clique seleciona. Duplo clique (dois cliques rápidos) abre. Arrastar é segurar o botão, mover e soltar. Sem pressa e sem tempo: o objetivo é treinar a coordenação.',
      act: { type: 'mouse', rounds: [
        { kind: 'click', emoji: '🎈', say: 'Clique no balão.' },
        { kind: 'click', emoji: '⭐', say: 'Clique na estrela.' },
        { kind: 'dbl', emoji: '📁', say: 'Dê dois cliques rápidos na pasta. (Com teclado: Enter.)' },
        { kind: 'drag', emoji: '🍎', target: '🧺', say: 'Arraste a maçã até a cesta. (Com teclado: Enter.)' },
        { kind: 'drag', emoji: '📄', target: '🗑️', say: 'Arraste o papel até a lixeira. (Com teclado: Enter.)' },
        { kind: 'dbl', emoji: '🎵', say: 'Dê dois cliques na música. (Com teclado: Enter.)' }
      ] } },
    { n: 3, area: 'info', icon: '🪟', title: 'Sistema operacional',
      scenario: 'Você abriu o computador da escola e a tela está cheia de ícones e janelas. Como se orientar?',
      concept: 'O sistema operacional (como o Windows) organiza a área de trabalho, as janelas e os programas. Janelas se abrem, se movem pela barra de título e se fecham no botão X.',
      act: { type: 'sim', missions: ['janelas'] } },
    { n: 4, area: 'info', icon: '📁', title: 'Arquivos e pastas',
      scenario: 'A secretaria pediu que você organize os trabalhos do ano e jogue fora um rascunho.',
      concept: 'Arquivos guardam informações (textos, fotos). Pastas agrupam arquivos. Você pode criar, renomear, copiar, mover e excluir. O que é excluído vai para a Lixeira e pode ser restaurado.',
      act: { type: 'sim', missions: ['minha-escola', 'organizar'] } },
    { n: 5, area: 'prod', icon: '⌨️', title: 'Digitação de textos',
      scenario: 'O professor pediu um pequeno texto sobre o seu dia, para a turma conhecer você.',
      concept: 'Um texto bem escrito começa com letra maiúscula, usa pontuação e termina com ponto. Use Backspace para apagar, Enter para novo parágrafo.',
      act: { type: 'editor', task: 'Escreva um texto sobre o seu dia (pelo menos 25 palavras). Comece com letra maiúscula e termine com ponto final.', docTitle: 'Meu dia', checks: ['words25', 'capital', 'endsDot'] } },
    { n: 6, area: 'prod', icon: '📝', title: 'Editor de textos',
      scenario: 'Você vai criar o aviso de uma festa da comunidade. Ele precisa chamar atenção e ficar organizado.',
      concept: 'Editores como Word, Writer e Google Docs permitem formatar: negrito (Ctrl+B), itálico (Ctrl+I), alinhamento, listas e cores.',
      act: { type: 'editor', task: 'Crie o aviso: título em NEGRITO e CENTRALIZADO, uma lista com os itens da festa (comida, música, brincadeiras) e uma palavra em itálico.', docTitle: 'Aviso da festa', checks: ['bold', 'center', 'list', 'italic'] } },
    { n: 7, area: 'digital', icon: '🌐', title: 'Internet',
      scenario: 'Você precisa descobrir o horário de funcionamento da biblioteca da sua cidade.',
      concept: 'O navegador abre sites por endereços (URLs). Links levam de uma página a outra. O botão Voltar retorna à página anterior.',
      act: { type: 'site' } },
    { n: 8, area: 'digital', icon: '🔎', title: 'Pesquisa escolar',
      scenario: 'Você pesquisou "população do Brasil" e apareceram vários resultados. Em quais confiar?',
      concept: 'Fontes confiáveis têm autoria, data, citam referências e vêm de instituições conhecidas (governo, universidades, jornais sérios). Cuidado com sensacionalismo e pedidos de compartilhar.',
      act: { type: 'classify', prompt: 'Classifique cada resultado da pesquisa.', cats: ['Confiável', 'Duvidosa'], items: [
        { t: 'ibge.gov.br: "Dados oficiais do último Censo Demográfico".', c: 0, why: 'Site de governo, com dados oficiais.' },
        { t: 'Blog "Verdades Escondidas": "URGENTE! Compartilhe antes que apaguem!"', c: 1, why: 'Sensacionalista e sem autoria nem fontes.' },
        { t: 'Universidade federal (.edu.br): artigo com autor, data e referências.', c: 0, why: 'Tem autoria, data e fontes citadas.' },
        { t: 'Mensagem de WhatsApp sem autor: "Médicos odeiam este truque".', c: 1, why: 'Sem autoria, sem fonte e com apelo exagerado.' },
        { t: 'Jornal conhecido: reportagem assinada, com data e links para os dados.', c: 0, why: 'Reportagem assinada e com fontes.' },
        { t: 'Anúncio: "Pesquisa escolar pronta por R$ 9,90".', c: 1, why: 'É propaganda, não é fonte de informação.' }
      ] } },
    { n: 9, area: 'prod', icon: '✉️', title: 'E-mail',
      scenario: 'Você encontrou uma vaga e precisa enviar o seu currículo por e-mail para a empresa.',
      concept: 'Um e-mail tem destinatário (Para), assunto, mensagem e, se preciso, anexos. Cumprimente, seja claro e educado, e confira o anexo antes de enviar.',
      act: { type: 'email', to: 'vaga@empresa.com.br', files: ['curriculo.docx', 'foto_festa.jpg', 'receita_bolo.txt'], attach: 'curriculo.docx' } },
    { n: 10, area: 'prod', icon: '📊', title: 'Planilhas',
      scenario: 'Você quer saber se o salário do mês dá para pagar as despesas da casa.',
      concept: 'A planilha tem colunas (A, B...), linhas (1, 2...) e células (B2). Fórmulas começam com = e calculam sozinhas: =SOMA(B2:B5) soma, =B7-B6 subtrai.',
      act: { type: 'sheet' } },
    { n: 11, area: 'prod', icon: '📽️', title: 'Apresentações',
      scenario: 'Você vai apresentar um seminário sobre o meio ambiente e precisa organizar os slides.',
      concept: 'Uma boa apresentação tem poucos textos por slide, imagens que ajudam e uma ordem clara: título, introdução, desenvolvimento, conclusão e fontes.',
      act: { type: 'multi', parts: [
        { type: 'order', prompt: 'Coloque os slides na ordem certa.', items: ['Título: Cuidando do Meio Ambiente', 'Introdução: por que o tema importa', 'Desenvolvimento: lixo, água e energia', 'Conclusão: o que podemos fazer', 'Fontes e agradecimentos'], hint: 'Começa pelo título e termina pelas fontes.' },
        { type: 'quiz', rounds: [
          { q: 'Qual slide é mais fácil de ler?', o: ['Um parágrafo enorme com letra pequena', 'Três tópicos curtos e uma imagem', 'Só imagens, sem nenhuma palavra'], a: 1, why: 'Poucas palavras e uma imagem ajudam o público.' },
          { q: 'Qual combinação de cores facilita a leitura?', o: ['Letra amarela em fundo branco', 'Letra escura em fundo claro', 'Letra cinza em fundo cinza'], a: 1, why: 'O contraste entre letra e fundo é essencial.' }
        ] }
      ] } },
    { n: 12, area: 'digital', icon: '🔒', title: 'Segurança digital',
      scenario: 'No computador da escola, você vai entrar no seu e-mail e no site do banco da sua família.',
      concept: 'Senhas longas e diferentes protegem suas contas. Golpistas pedem senhas e códigos por mensagem, ligação ou links falsos. Sempre saia da conta em computador compartilhado.',
      act: { type: 'classify', prompt: 'Cada situação é segura ou arriscada?', cats: ['Segura', 'Arriscada'], items: [
        { t: 'Usar a mesma senha em todos os sites.', c: 1, why: 'Se descobrirem uma, acessam todas as suas contas.' },
        { t: 'Criar uma senha longa, com letras, números e símbolos.', c: 0, why: 'Senhas longas e variadas são mais difíceis de descobrir.' },
        { t: 'Alguém liga e pede o código que chegou por SMS.', c: 1, why: 'Código por SMS é segredo seu. Golpistas pedem esse código.' },
        { t: 'Site do banco com cadeado e endereço oficial digitado por você.', c: 0, why: 'Digitar o endereço oficial evita sites falsos.' },
        { t: 'Mensagem: "Você ganhou um prêmio! Clique e informe seus dados".', c: 1, why: 'Prêmio surpresa é o golpe mais comum.' },
        { t: 'Sair da conta ao terminar de usar um computador compartilhado.', c: 0, why: 'Assim a próxima pessoa não acessa a sua conta.' }
      ] } },
    { n: 13, area: 'digital', icon: '🤖', title: 'Ferramentas de IA',
      scenario: 'Você pediu a uma ferramenta de inteligência artificial um texto para a escola, e ela escreveu coisas que você não conhece.',
      concept: 'IA como ChatGPT e Gemini ajuda a ter ideias e revisar textos, mas pode errar e inventar. Confira em fontes confiáveis, escreva com suas palavras e nunca digite dados pessoais.',
      act: { type: 'quiz', rounds: [
        { q: 'A IA escreveu: "O Brasil tem 50 estados." O que você faz?', o: ['Copio, pois a IA nunca erra', 'Confiro em uma fonte confiável (o Brasil tem 26 estados e o DF)', 'Peço para a IA confirmar a si mesma'], a: 1, why: 'A IA pode errar. A conferência é sua responsabilidade.' },
        { q: 'Posso digitar meu CPF e endereço no chat da IA?', o: ['Sim, é só um chat', 'Não, dados pessoais não devem ser compartilhados', 'Só se a IA pedir'], a: 1, why: 'Dados pessoais podem ser guardados e usados indevidamente.' },
        { q: 'Qual é o melhor uso da IA em um trabalho escolar?', o: ['Copiar tudo e entregar', 'Pedir ideias, depois escrever com minhas palavras e conferir', 'Pedir para fazer o trabalho inteiro'], a: 1, why: 'A IA é apoio; o aprendizado e a autoria são seus.' },
        { q: 'Uma resposta da IA parece muito segura e bem escrita. Isso garante que está certa?', o: ['Sim', 'Não, ela pode escrever errado com muita confiança', 'Só se tiver números'], a: 1, why: 'Texto bonito não é prova de verdade.' }
      ] } },
    { n: 14, area: 'prod', icon: '⚡', title: 'Atalhos e produtividade',
      scenario: 'Você precisa copiar um parágrafo, colar em outro documento e salvar. Com atalhos, é muito mais rápido.',
      concept: 'Atalhos combinam teclas: Ctrl+C copia, Ctrl+V cola, Ctrl+X recorta, Ctrl+Z desfaz, Ctrl+S salva. No Word em português alguns atalhos mudam (ex.: negrito é Ctrl+N).',
      act: { type: 'multi', parts: [
        { type: 'quiz', rounds: [
          { q: 'Qual atalho COPIA o texto selecionado?', o: ['Ctrl+V', 'Ctrl+C', 'Ctrl+Z'], a: 1, why: 'C de Copiar.' },
          { q: 'Errei sem querer. Qual atalho DESFAZ?', o: ['Ctrl+Z', 'Ctrl+S', 'Ctrl+A'], a: 0, why: 'Ctrl+Z volta atrás na última ação.' },
          { q: 'Qual atalho seleciona TUDO?', o: ['Ctrl+T', 'Ctrl+A', 'Ctrl+P'], a: 1, why: 'A de "all" (tudo). No Word em português também funciona Ctrl+T.' }
        ] },
        { type: 'shortcuts' }
      ] } },
    { n: 15, area: 'prod', icon: '🏁', title: 'Projeto final',
      scenario: 'Você vai juntar tudo: escrever, formatar e guardar um trabalho completo sobre um assunto que você gosta.',
      concept: 'Um bom trabalho tem título, texto organizado em parágrafos, uma lista com os pontos principais e boa formatação. Salve no Portfólio para ter sempre à mão.',
      act: { type: 'project' } }
];
