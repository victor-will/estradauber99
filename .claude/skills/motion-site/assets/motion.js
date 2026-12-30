/* motion.js: movimento para sites e painéis, sem dependências.
   O HTML já nasce no estado final; o JS só anima a chegada. Sem JS, nada some. */
(function (global) {
  const T = {            // segundos
    pillLead: 0.36, pillTrail: 0.55,
    leave: 0.18, enter: 0.5, stagger: 0.065,
    title: 0.55, count: 1.1, draw: 1.0, cell: 0.4, cellStep: 0.05, shift: 0.38,
  };
  const OUT = 'cubic-bezier(.16,1,.3,1)', IN = 'cubic-bezier(.5,0,.9,.4)';
  const outCubic = p => 1 - Math.pow(1 - p, 3);
  const inOutCubic = p => p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
  const mq = matchMedia('(prefers-reduced-motion: reduce)');
  const reduced = () => mq.matches;

  function tween(dur, ease, step, delay = 0) {
    let id, start;
    const tick = now => {
      start ??= now + delay * 1000;
      const p = Math.min(1, Math.max(0, (now - start) / (dur * 1000)));
      step(ease(p));
      if (p < 1) id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }

  const anim = (el, frames, duration, delay = 0, easing = OUT) =>
    el.animate(frames, { duration: duration * 1000, delay: delay * 1000, easing, fill: 'backwards' });

  /* Pílula que estica: a borda da frente chega antes da de trás.
     box precisa da classe m-pillbox e de um filho .m-pill. */
  function pill(box, { radius = 12 } = {}) {
    const el = box.querySelector(':scope > .m-pill');
    let st = null, target = null, stops = [];
    const edges = t => ({
      t: t.offsetTop, l: t.offsetLeft,
      r: box.clientWidth - t.offsetLeft - t.offsetWidth,
      b: box.clientHeight - t.offsetTop - t.offsetHeight,
    });
    const paint = () => {
      el.style.clipPath = `inset(${st.t}px ${st.r}px ${st.b}px ${st.l}px round ${radius}px)`;
      el.style.visibility = 'visible';
    };
    function to(t, animate = true) {
      target = t;
      stops.forEach(s => s()); stops = [];
      const end = edges(t);
      if (!st || !animate || reduced()) { st = end; return paint(); }
      const from = { ...st };
      const lead = [end.t > from.t ? 'b' : 't', end.l > from.l ? 'r' : 'l'];
      const run = (keys, dur, ease) => stops.push(tween(dur, ease, p => {
        keys.forEach(k => { st[k] = from[k] + (end[k] - from[k]) * p; });
        paint();
      }));
      run(lead, T.pillLead, outCubic);
      run(['t', 'b', 'l', 'r'].filter(k => !lead.includes(k)), T.pillTrail, inOutCubic);
    }
    // Mudança de tamanho reposiciona sem animar.
    new ResizeObserver(() => target && target.offsetWidth && to(target, false)).observe(box);
    return { to };
  }

  /* <b data-count="1284.5" data-decimals="1" data-prefix="R$ " data-suffix="%"> */
  const counters = new WeakMap();
  function count(el, delay = 0) {
    counters.get(el)?.();
    const end = +el.dataset.count, d = +(el.dataset.decimals || 0);
    const nf = new Intl.NumberFormat(document.documentElement.lang || undefined,
      { minimumFractionDigits: d, maximumFractionDigits: d });
    const put = v => { el.textContent = (el.dataset.prefix || '') + nf.format(v) + (el.dataset.suffix || ''); };
    if (reduced()) return put(end);
    put(0);
    counters.set(el, tween(T.count, outCubic, p => put(end * p), delay));
  }

  /* Traço SVG com pathLength="1". data-to="0.64" preenche só parte (medidores). */
  function draw(path, delay = 0) {
    const to = 1 - (+path.dataset.to || 1);
    path.style.strokeDasharray = '1 2';
    path.style.strokeDashoffset = to;
    if (!reduced()) anim(path, [{ strokeDashoffset: 1 }, { strokeDashoffset: to }], T.draw, delay, 'cubic-bezier(.4,0,.1,1)');
  }

  /* Grade que acende na diagonal a partir do canto superior esquerdo. */
  function wave(grid, delay = 0) {
    if (reduced()) return;
    const cols = +grid.dataset.wave;
    [...grid.children].forEach((c, i) => anim(c,
      [{ opacity: 0, transform: 'scale(.82)' }, { opacity: 1, transform: 'none' }],
      T.cell, delay + (Math.floor(i / cols) + i % cols) * T.cellStep));
  }

  function clear(root) {
    root.getAnimations({ subtree: true }).forEach(a => a instanceof CSSTransition || a.cancel());
  }

  /* Entrada: título sobe pela máscara, blocos [data-item] em cascata,
     e os dados de cada bloco começam junto com ele. */
  function enter(root) {
    clear(root);
    const items = [...root.querySelectorAll('[data-item]')];
    if (root.matches('[data-item]')) items.unshift(root);
    const delayOf = el => {
      const i = items.indexOf(el.closest('[data-item]'));
      return i < 0 ? 0 : Math.min(i, 10) * T.stagger;
    };
    if (!reduced()) {
      root.querySelectorAll('.m-title > span').forEach(s => anim(s,
        [{ transform: 'translateY(115%) rotate(4deg)' }, { transform: 'none' }], T.title));
      items.forEach(el => anim(el,
        [{ opacity: 0, transform: 'translateY(22px)' }, { opacity: 1, transform: 'none' }], T.enter, delayOf(el)));
    }
    root.querySelectorAll('[data-count]').forEach(el => count(el, delayOf(el) + .1));
    root.querySelectorAll('[data-draw]').forEach(el => draw(el, delayOf(el) + .2));
    root.querySelectorAll('[data-wave]').forEach(el => wave(el, delayOf(el) + .1));
  }

  /* Troca de telas [data-view="nome"]. Clique rápido: vale sempre o último. */
  function views(root) {
    const all = [...root.querySelectorAll('[data-view]')];
    let turn = 0, wanted = all.find(v => !v.hidden)?.dataset.view;
    return async function go(name) {
      if (name === wanted || !all.some(v => v.dataset.view === name)) return;
      wanted = name;
      const mine = ++turn, from = all.find(v => !v.hidden);
      if (from && !reduced()) {
        await from.animate(
          [{ opacity: 1, filter: 'blur(0)', transform: 'none' }, { opacity: 0, filter: 'blur(8px)', transform: 'translateY(-6px)' }],
          { duration: T.leave * 1000, easing: IN, fill: 'forwards' }).finished.catch(() => {});
        if (mine !== turn) return;
      }
      all.forEach(v => { v.hidden = v.dataset.view !== name; });
      if (from) clear(from);
      enter(all.find(v => !v.hidden));
    };
  }

  /* Muda o layout de uma vez e desliza o elemento da posição antiga até a nova. */
  function shift(el, change) {
    const a = el.getBoundingClientRect();
    change();
    const b = el.getBoundingClientRect();
    if (!reduced()) anim(el, [{ transform: `translate(${a.left - b.left}px,${a.top - b.top}px)` }, { transform: 'none' }], T.shift);
  }

  /* Landing pages: cada [data-reveal] roda enter() uma vez ao aparecer. */
  function reveal(root = document) {
    if (reduced()) return;
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (!e.isIntersecting) return;
      io.unobserve(e.target);
      e.target.style.opacity = '';
      enter(e.target);
    }), { rootMargin: '0px 0px -12% 0px' });
    root.querySelectorAll('[data-reveal]').forEach(s => {
      if (s.getBoundingClientRect().top > innerHeight) s.style.opacity = 0;
      io.observe(s);
    });
  }

  global.Motion = { T, pill, count, draw, wave, enter, views, shift, reveal };
})(window);
