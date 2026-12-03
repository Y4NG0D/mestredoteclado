# ⌨️ Mestre do Teclado - Plataforma de Letramento Digital

Plataforma web gratuita para **alfabetização e letramento digital** em escolas públicas, EJA e laboratórios de informática. Começou como treino de digitação no padrão **ABNT2** e hoje tem cinco áreas que compartilham o mesmo perfil do aluno. Criada pelo professor **Yan Pereira de Lima**. Uso livre para fins educativos; venda comercial é proibida.

## As 5 áreas
| Área | O que tem |
| --- | --- |
| ⌨️ **Escola do Teclado** | 30 lições, dez dedos, acentos, Shift/AltGr, atalhos do Windows, Corrida, Maratona, Desafios, Texto Livre |
| 🖥️ **Escola da Informática** | Mouse, janelas, arquivos e pastas (módulos 1 a 4) com **Simulador de Computador** |
| 📝 **Escola da Produtividade** | Editor de textos, e-mail, planilhas, apresentações e atalhos (módulos 5, 6, 9, 10, 11, 14, 15) |
| 🌐 **Escola Digital** | Internet, pesquisa escolar, segurança e IA responsável (módulos 7, 8, 12, 13) |
| 👩‍🏫 **Laboratório do Professor** | Turmas, relatórios, CSV, atividades por arquivo (protegido por PIN) |

## Percursos por etapa
Educação Infantil, Ensino Fundamental, Ensino Médio e EJA. Cada percurso muda as recomendações, os textos de treino, a narração e a regra de progressão (velocidade nunca é o único critério: precisão excelente dispensa o PPM mínimo, e Infantil e EJA não exigem PPM).

## Recursos
- **Aprenda antes de praticar:** explicação, demonstração no teclado, prática com dicas, prática sem dicas, aplicação no dia a dia e recomendação do tutor.
- **Jornada da Informática:** 15 módulos, cada um com situação real, conceito e atividade interativa.
- **Laboratório do Teclado** e **Jogo das Letras** (sem tempo, com narração).
- **Portfólio digital**, certificado de conclusão e relatório de desempenho (documentos separados).
- 30 troféus, mapa de calor de erros, tutor adaptativo offline, gráfico de evolução.
- Vários alunos no mesmo computador, com botão de encerrar sessão; exportação/importação de perfil (.json).
- Acessibilidade: tema claro e escuro (variáveis CSS), alto contraste, fonte grande, reduzir movimento, navegação por teclado, leitor de tela com descrição da tecla esperada.
- PWA: funciona offline depois do primeiro acesso.

## 📁 Estrutura (tudo estático, sem build)
```
index.html  sw.js  manifest.webmanifest  icon.svg
css/   style.css  theme-light.css
data/  content.js  journey-data.js      (conteúdo editável: textos, módulos, etapas)
js/    data utils profile a11y audio ui engine   (digitação e base)
       extras students editor sim journey lab teacher home main
```

## 🚀 Publicar no GitHub Pages
1. Envie **todos** os arquivos e pastas acima para a raiz do repositório.
2. **Settings → Pages**: branch `main`, pasta `/ (root)`.
3. Abra `https://SEU-USUARIO.github.io/SEU-REPOSITORIO/` uma vez com internet; depois funciona offline.
4. Ao atualizar qualquer arquivo, aumente a versão em `sw.js` Ex: (`mestre-teclado-v6` → `v7`).

Não abra os módulos soltos: os scripts dependem uns dos outros na ordem do `index.html`.

## 🧑‍🏫 Uso em sala
- Cada aluno cria o seu nome na tela inicial; o progresso fica **neste navegador**. Peça que baixem o `.json` de vez em quando.
- O professor abre o Laboratório (PIN criado no primeiro acesso), vê os alunos do computador e importa `.json` de outros computadores.
- Atividades: o professor exporta `atividades_turma.json`; cada aluno importa na tela inicial.
- O PIN é uma proteção simples contra curiosos; os dados ficam locais.

## ⚠️ Limites conhecidos
O navegador reserva alguns atalhos (Ctrl+W, Alt+F4, tecla Windows), que não podem ser treinados. O simulador é de mentirinha: nenhum arquivo real é tocado.
