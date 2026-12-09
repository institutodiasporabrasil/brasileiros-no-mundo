# Brasileiros no Mundo

Painéis da estimativa de brasileiros residentes no exterior, um por ano-base, segundo o
Ministério das Relações Exteriores. Painéis independentes, publicados pelo GitHub Pages em
https://institutodiasporabrasil.github.io/brasileiros-no-mundo/ (não fazem parte do menu do hub).

**[Ver o painel](./index.html)**

## Como está organizado

- `referencias/`: os painéis originais de cada edição (um HTML por ano-base). São a fonte de
  tudo: dados, campos, filtros, gráficos, textos e notas.
- `index.html` (ano-base mais recente) e `<ano>.html` (demais anos): páginas **geradas** a partir de
  `referencias/` pelo script abaixo. Não edite estes arquivos à mão.
- `assets/painel.css`: o visual padrão dos painéis do Instituto (mesmas cores e componentes do painel `brasileiros-eua`,
  com tema claro e escuro), aplicado às classes dos painéis originais.
- `assets/painel.js`: o que é comum a todas as páginas:
  - as cores dos gráficos seguem o tema;
  - o botão de tema;
  - o seletor de **ano-base**, que abre a página do ano escolhido e mantém o `?embed=1`;
  - as seções (01, 02, 03…) começam fechadas e abrem pela seta ou todas de uma vez;
  - a barra de filtros fica presa no topo;
  - se a página for colocada num iframe (ou aberta com `?embed=1`), esconde logo e título e informa
    a altura à página que a contém (`idb-dashboard-height`); aberta sozinha, nada muda.
- `scripts/montar-paginas.mjs`: script Node, sem dependências, que gera as páginas.

## O que o script muda em cada painel original

Só a "casca". Os dados, os textos e o código dos gráficos ficam como estão:

1. tira o CSS próprio e liga `assets/painel.css` e `assets/painel.js`;
2. troca o logo embutido em base64 por `logo.png`/`logo-dark.png` e acrescenta o botão de tema;
3. transforma a barra de ferramentas na barra de filtros, com o seletor de ano-base, e põe o botão
   "Abrir todas as seções" logo abaixo dos quadros de totais, antes da seção 01;
4. troca as cores fixas dos gráficos pelas cores do tema e acrescenta `idbRedesenhar()`, que
   refaz os gráficos quando o tema muda.

## Acrescentar ou atualizar um ano-base

1. Ponha o painel novo (feito no mesmo modelo dos demais) em `referencias/`. O ano-base é lido
   da linha "ano-base AAAA" do cabeçalho.
2. Rode `node scripts/montar-paginas.mjs`. O ano mais recente vira `index.html`, e o seletor de
   ano de todas as páginas é refeito.
3. Confira localmente (`python -m http.server` na pasta) e publique.
