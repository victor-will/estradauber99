---
name: motion-site
description: Cria sites, landing pages, painéis e apps web com movimento coreografado - pílula de menu que estica, troca de tela com desfoque, blocos em cascata, números que contam, gráficos que se desenham e grade que acende na diagonal. Use sempre que o usuário pedir para criar ou refazer um site, página, dashboard ou app web, ou disser "com aquela animação", "animado", "mais fluido", "efeito premium", mesmo sem citar a skill. Não use para vídeo, apresentação ou imagem estática.
---

# Motion Site

O movimento vem pronto em `assets/motion.js` e `assets/motion.css` (sem dependências).
O visual é decidido do zero a cada site. `assets/demo.html` mostra tudo funcionando:
consulte a marcação, mas não copie cores, fontes, textos nem layout.

## Fluxo

1. **Entenda o site**: assunto, público, ação principal e conteúdo real. Só pergunte o que
   não der para deduzir. Não invente depoimentos, clientes nem números apresentados como reais;
   dados de exemplo devem estar identificados.
2. **Defina o visual** a partir do assunto: paleta, uma cor de destaque, fontes, raio e
   espaçamento, em variáveis CSS. Em projeto existente, siga o visual que já está lá.
3. **Construa a página parada primeiro**, completa e boa no celular (390px) e no desktop.
4. **Adicione o movimento**: copie os dois assets para o projeto (ou embuta no HTML, se a
   entrega for um arquivo único) e ligue os atributos abaixo.
5. **Verifique** no navegador com a lista do final.

## Coreografia

Uma troca de tela, em ordem:

| Momento | O que acontece | Tempo |
|---|---|---|
| 0 | Pílula estica até o novo item: frente chega antes, traseira alcança | 0,36s / 0,55s |
| 0 | Tela atual desfoca, some e sobe 6px | 0,18s |
| 0,18s | Título sobe por trás de uma máscara, levemente inclinado | 0,55s |
| 0,18s | Blocos sobem 22px em cascata | 0,5s, 65ms entre eles |
| com o bloco | Números contam do zero | 1,1s |
| com o bloco | Linhas e medidores se desenham | 1,0s |
| com o bloco | Células da grade acendem na diagonal | 50ms por passo |

Os tempos ficam em `Motion.T`. Mude ali, não espalhe durações pelo código.

## Marcação

```html
<nav class="m-pillbox"><span class="m-pill"></span>
  <button data-go="inicio" aria-current="page">Início</button> …</nav>

<main>
  <section data-view="inicio">
    <h1 class="m-title"><span>Início</span></h1>
    <div data-item>
      <b data-count="1284.5" data-decimals="1" data-prefix="R$ ">R$ 1.284,5</b>
      <svg …><path data-draw pathLength="1" d="…"/></svg>
    </div>
    <div data-item><div data-wave="5"><!-- grade de 5 colunas --></div></div>
  </section>
  <section data-view="outra" hidden>…</section>
</main>
```

```js
const menu = Motion.pill(nav, { radius: 12 });
const go = Motion.views(main);
menu.to(botaoAtivo, false);              // posição inicial, sem animar
Motion.enter(telaInicial);
// no clique: atualize aria-current, menu.to(botao), go(botao.dataset.go)
Motion.shift(main, () => app.classList.toggle('recolhido'));  // recolher menu
Motion.reveal();                         // landing page: seções com data-reveal
```

- A cor da pílula é o `background` de `.m-pill`. A pílula serve em qualquer direção:
  menu lateral, barra inferior no celular, abas, seletor segmentado.
- O texto do item ativo precisa contrastar com a pílula; faça a transição de cor em 0,2s.
- `data-to="0.64"` em um `data-draw` preenche só 64% do traço (medidores).
- Não use `vector-effect: non-scaling-stroke` com `data-draw`: quebra o `pathLength`.
- Em landing page, use `data-reveal` nas seções abaixo da dobra e `Motion.enter` no topo.
- React/Vue: chame as funções após a montagem, com refs. Não reescreva em outra
  biblioteca, a menos que o projeto já use uma (GSAP, Framer Motion); aí mantenha os tempos.

## Regras

- O HTML nasce no estado final. Nada de `opacity: 0` no CSS esperando o JS.
- Movimento responde a uma ação ou à chegada do conteúdo. Nada em loop decorativo.
- Uma entrada por tela: não reanime a cada rolagem, nem anime texto corrido.
- Anime só `transform`, `opacity`, `clip-path` e `filter` curto. Nunca `width`, `top` ou `height`.
- Não bloqueie clique durante a animação. O último clique vence.
- `prefers-reduced-motion` já é respeitado pelo motion.js; respeite também no CSS próprio.
- Som, só se pedirem, e desligado por padrão.

## Verificação

- [ ] Capturas no meio (cerca de 100ms e 400ms após o clique) e no fim da transição
- [ ] Três cliques rápidos em itens diferentes terminam na tela certa
- [ ] 390px sem rolagem horizontal; alvos de toque com 44px
- [ ] Movimento reduzido: tudo aparece na hora, com valores finais
- [ ] Foco visível no teclado, sem erros no console
