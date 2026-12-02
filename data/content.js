/* Conteúdo pedagógico editável: etapas de ensino, textos contextualizados e bancos de atividades.
   Textos de digitação usam só caracteres que o teclado ABNT2 digita. */

const STAGES = {
    infantil: { label: 'Educação Infantil', icon: '🧸', relaxSpeed: true, voice: true, blurb: 'Brincar com teclado e mouse, sem pressa e sem tempo.', rec: ['hunt', 'lab', 'mod2', 'sim'] },
    fund: { label: 'Ensino Fundamental', icon: '🚀', relaxSpeed: false, voice: false, blurb: 'Estudar, pesquisar e escrever com autonomia.', rec: ['keyboard', 'mod1', 'texts', 'mod7'] },
    medio: { label: 'Ensino Médio', icon: '🎓', relaxSpeed: false, voice: false, blurb: 'Produtividade, estudo e preparo para o trabalho.', rec: ['keyboard', 'editor', 'mod10', 'mod13'] },
    eja: { label: 'EJA - Jovens e Adultos', icon: '🤝', relaxSpeed: true, voice: false, blurb: 'Computador no dia a dia: do primeiro clique ao currículo.', rec: ['mod2', 'keyboard', 'sim', 'texts'] }
};

const STAGE_TEXTS = {
    infantil: [
        { title: 'Frases curtas', t: 'O gato bebe leite. O sapo pula alto. Eu gosto de bola. O sol brilha.' },
        { title: 'Os animais', t: 'O pato nada no lago. A vaca come capim. O porco vive na lama. A casa tem sala.' }
    ],
    fund: [
        { title: 'Uma pequena história', t: 'Era uma vez um coelho curioso que morava perto de um rio. Todos os dias ele corria pela mata e fazia novos amigos.' },
        { title: 'Animais', t: 'O leão é um mamífero. Ele vive na savana e caça em grupo. Os filhotes aprendem com a mãe.' },
        { title: 'Sistema Solar', t: 'O Sol é uma estrela. Os planetas giram em torno dele. A Terra é o terceiro planeta e tem água líquida.' },
        { title: 'Meu dia na escola', t: 'Hoje eu cheguei cedo à escola. Estudei Matemática e Português. No recreio, brinquei com meus colegas.' }
    ],
    medio: [
        { title: 'Currículo profissional', t: 'Objetivo: atuar na área administrativa. Formação: Ensino Médio completo. Experiência: atendimento ao cliente e organização de documentos. Conhecimentos: Word, Excel e internet.' },
        { title: 'Relatório de estudo', t: 'Neste relatório, apresento os resultados da pesquisa sobre consumo de água na escola. Foram entrevistados 40 alunos e 8 funcionários. A conclusão indica que 70% dos entrevistados desperdiçam água.' },
        { title: 'E-mail formal', t: 'Prezados senhores, venho por meio desta solicitar informações sobre a vaga de estágio anunciada. Meu currículo segue em anexo. Fico à disposição para uma entrevista. Atenciosamente, Maria Silva.' }
    ],
    eja: [
        { title: 'Receita de bolo', t: 'Bolo de fubá: 2 xícaras de fubá, 1 xícara de açúcar, 3 ovos, 1 xícara de leite e 1 colher de fermento. Misture tudo e asse por 40 minutos.' },
        { title: 'Lista de compras', t: 'Lista de compras: arroz 5 kg, feijão 2 kg, óleo 1 litro, café 500 g, leite 6 litros, sabão em pó e frutas da estação.' },
        { title: 'Currículo simples', t: 'Nome: Maria Souza. Telefone: (86) 99999-1234. Objetivo: vaga de auxiliar de serviços gerais. Experiência: 3 anos em limpeza e cozinha. Disponibilidade: horário integral.' },
        { title: 'Despesas da casa', t: 'Despesas do mês: aluguel R$ 600,00, luz R$ 95,00, água R$ 40,00, mercado R$ 450,00. Total: R$ 1.185,00. Renda: R$ 1.500,00. Sobra: R$ 315,00.' },
        { title: 'E-mail com currículo', t: 'Bom dia! Meu nome é José Lima e tenho interesse na vaga de auxiliar administrativo. Envio meu currículo em anexo. Agradeço a atenção. Atenciosamente, José Lima.' },
        { title: 'Formulário online', t: 'Nome completo: Ana Paula Ferreira. Data de nascimento: 12/05/1985. Endereço: Rua das Flores, 120, Centro. Telefone: (86) 98888-4321.' }
    ]
};

const SUBJECT_TEXTS = [
    { subj: 'Português', title: 'Pontuação', t: 'A vírgula separa ideias; o ponto final encerra a frase. Você gosta de ler? Sim, adoro histórias de aventura!' },
    { subj: 'Português', title: 'Acentuação', t: 'O avô comprou café, açúcar e pão. Ninguém sabia que a lição era tão difícil.' },
    { subj: 'Matemática', title: 'Operações', t: 'Calcule: 25 + 17 = 42; 100 - 36 = 64; 8 * 7 = 56; 81 / 9 = 9. Metade de 50 é 25.' },
    { subj: 'Matemática', title: 'Porcentagem', t: 'Um produto de R$ 200,00 com 15% de desconto custa R$ 170,00. Dez por cento de 80 é igual a 8.' },
    { subj: 'Geografia', title: 'Estados e capitais', t: 'Piauí: Teresina. Maranhão: São Luís. Ceará: Fortaleza. Bahia: Salvador. Pernambuco: Recife.' },
    { subj: 'Geografia', title: 'Regiões', t: 'O Brasil tem cinco regiões: Norte, Nordeste, Centro-Oeste, Sudeste e Sul. Cada uma tem clima e cultura próprios.' },
    { subj: 'História', title: 'Descobrimento', t: 'Em 1500, os portugueses chegaram ao território que hoje é o Brasil. Antes deles, povos indígenas já viviam aqui.' },
    { subj: 'História', title: 'Independência', t: 'A Independência do Brasil foi proclamada em 7 de setembro de 1822, às margens do rio Ipiranga.' },
    { subj: 'Ciências', title: 'Corpo humano', t: 'O coração bombeia o sangue. Os pulmões levam o oxigênio ao corpo. O cérebro comanda os movimentos e os pensamentos.' },
    { subj: 'Ciências', title: 'Meio ambiente', t: 'Reciclar ajuda o planeta. Separe papel, plástico, vidro e metal. Economizar água e energia protege o meio ambiente.' },
    { subj: 'Educação Financeira', title: 'Receitas e despesas', t: 'Receita é o dinheiro que entra; despesa é o dinheiro que sai. Guardar 10% do salário todo mês forma uma reserva.' },
    { subj: 'Educação Financeira', title: 'Planejamento', t: 'Antes de comprar, pergunte: eu preciso disso? Cabe no meu orçamento? Anote os gastos para saber para onde vai o dinheiro.' }
];

/* Jogo das letras: figura + palavra, o aluno aperta a primeira letra (sem tempo, sem pontuação de pressão) */
const HUNT_ITEMS = [
    ['🍎', 'Maçã', 'm'], ['🐱', 'Gato', 'g'], ['🏠', 'Casa', 'c'], ['⚽', 'Bola', 'b'], ['🌞', 'Sol', 's'], ['🐟', 'Peixe', 'p'],
    ['🦋', 'Borboleta', 'b'], ['🍌', 'Banana', 'b'], ['🚗', 'Carro', 'c'], ['🌳', 'Árvore', 'a'], ['🐶', 'Cachorro', 'c'], ['🍇', 'Uva', 'u'],
    ['🌙', 'Lua', 'l'], ['🚲', 'Bicicleta', 'b'], ['✈️', 'Avião', 'a'], ['🐘', 'Elefante', 'e'], ['🍓', 'Morango', 'm'], ['🦁', 'Leão', 'l']
];
