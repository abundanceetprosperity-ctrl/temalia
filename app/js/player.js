/* Temalia · motor de visualización.
   Pinta páginas y elementos y hace funcionar preguntas, interacciones y efectos.
   Lo usan el editor, la vista previa, los enlaces compartidos y el archivo descargable. */
(function (g) {
  'use strict';

  const SIZES = { '16:9': [960, 540], '9:16': [540, 960], '1:1': [720, 720] };
  const FONTS = {
    sistema: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
    redonda: 'ui-rounded, "SF Pro Rounded", "Nunito", "Trebuchet MS", sans-serif',
    serif: 'Georgia, Cambria, "Times New Roman", serif',
    mono: 'ui-monospace, Menlo, Consolas, monospace',
    impacto: 'Impact, "Arial Black", sans-serif',
    manuscrita: '"Bradley Hand", "Segoe Print", "Comic Sans MS", cursive'
  };
  const RES_KEY = 'temalia_resultados';

  function h(tag, attrs) {
    const e = document.createElement(tag);
    if (attrs) for (const k in attrs) {
      const v = attrs[k];
      if (v == null || v === false) continue;
      if (k === 'class') e.className = v;
      else if (k === 'style') Object.assign(e.style, v);
      else if (k === 'text') e.textContent = v;
      else if (k.startsWith('on') && typeof v === 'function') e.addEventListener(k.slice(2), v);
      else e.setAttribute(k, v === true ? '' : v);
    }
    for (let i = 2; i < arguments.length; i++) {
      const kids = [].concat(arguments[i]).flat(Infinity);
      for (const kid of kids) {
        if (kid == null || kid === false) continue;
        e.append(kid.nodeType ? kid : document.createTextNode(String(kid)));
      }
    }
    return e;
  }

  const safeUrl = (u) => (/^https?:\/\//i.test(u || '') ? u : null);
  const safeImg = (u) => (/^(data:image\/|https?:\/\/|img\/)/i.test(u || '') ? u : null);
  const norm = (s) => String(s || '').trim().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, ' ');
  const fmt = (s) => Math.floor(s / 60) + ':' + String(Math.max(0, s) % 60).padStart(2, '0');

  function videoEmbed(url) {
    let m;
    if ((m = /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/|youtube\.com\/shorts\/)([\w-]{6,})/.exec(url || ''))) return 'https://www.youtube-nocookie.com/embed/' + m[1];
    if ((m = /vimeo\.com\/(?:video\/)?(\d+)/.exec(url || ''))) return 'https://player.vimeo.com/video/' + m[1];
    return null;
  }
  function sizeOf(c) { return SIZES[(c && c.formato)] || SIZES['16:9']; }
  function fondoCss(f) {
    f = f || {};
    const img = safeImg(f.imagen);
    if (img) return 'center / cover no-repeat url("' + img.replace(/"/g, '%22') + '")';
    if (f.gradiente && f.gradiente.length === 2) return 'linear-gradient(135deg, ' + f.gradiente[0] + ', ' + f.gradiente[1] + ')';
    return f.color || '#ffffff';
  }
  function gradable(el) { return el.type === 'question' && el.q && el.q.modo !== 'encuesta'; }
  function allQuestions(c) {
    const out = [];
    (c.paginas || []).forEach((p) => (p.elementos || []).forEach((e) => { if (e.type === 'question') out.push(e); }));
    return out;
  }

  /* ---------- elementos ---------- */
  function applyBox(n, el) {
    n.style.left = el.x + 'px'; n.style.top = el.y + 'px';
    n.style.width = el.w + 'px'; n.style.height = el.h + 'px';
    n.style.zIndex = el.z || 1;
    if (el.rot) n.style.rotate = el.rot + 'deg';
  }
  function applyLook(n, el, theme) {
    const s = el.style || {}, st = n.style;
    if (s.color) st.color = s.color;
    if (s.bg) st.background = s.bg;
    if (s.fontSize) st.fontSize = s.fontSize + 'px';
    if (s.bold) st.fontWeight = '700';
    if (s.italic) st.fontStyle = 'italic';
    if (s.align) st.textAlign = s.align;
    if (s.radius != null) st.borderRadius = s.radius + 'px';
    if (s.opacity != null) st.opacity = s.opacity;
    if (s.borde) st.border = s.borde + 'px solid ' + (s.bordeColor || '#1E2A32');
    if (s.sombra) st.boxShadow = '0 12px 32px rgba(15, 40, 50, .18)';
    if (s.lineHeight) st.lineHeight = s.lineHeight;
    st.fontFamily = FONTS[s.font || (theme && theme.fuente) || 'sistema'] || FONTS.sistema;
  }

  function renderEl(el, ctx) {
    const n = h('div', { class: 'ch-el ch-' + el.type, 'data-id': el.id });
    applyBox(n, el); applyLook(n, el, ctx.theme);
    const play = ctx.mode === 'play';
    switch (el.type) {
      case 'text':
        n.append(h('div', { class: 'ch-text', text: el.text || '' }));
        break;
      case 'shape':
        if (el.forma === 'circulo') n.style.borderRadius = '50%';
        if (el.forma === 'linea') { n.style.height = Math.max(2, el.h) + 'px'; }
        if (el.text) n.append(h('div', { class: 'ch-text', text: el.text }));
        break;
      case 'image': {
        const src = safeImg(el.src);
        n.append(src ? h('img', { src: src, alt: el.alt || '', draggable: 'false' }) : h('div', { class: 'ch-ph', text: '🖼️ Imagen' }));
        break;
      }
      case 'button':
        n.append(h('div', { class: 'ch-text', text: el.text || 'Botón' }));
        break;
      case 'icon':
        n.append(h('div', { class: 'ch-icon', 'aria-hidden': el.alt ? null : 'true', text: el.text || '⭐', style: { fontSize: Math.round(Math.min(el.w, el.h) * 0.82) + 'px' } }));
        break;
      case 'video': {
        if (el.mp4 && safeUrl(el.mp4)) {
          const po = safeImg(el.poster);
          if (play) { const v = h('video', { src: el.mp4, poster: po || null, muted: true, loop: true, autoplay: true, playsinline: true, 'aria-label': el.alt || 'Vídeo' }); v.muted = true; n.append(v); const pr = v.play && v.play(); if (pr && pr.catch) pr.catch(() => {}); }
          else n.append(po ? h('img', { src: po, alt: el.alt || '', draggable: 'false' }) : h('div', { class: 'ch-ph', text: '▶ Vídeo' }));
          break;
        }
        const src = videoEmbed(el.src);
        const yt = /youtube(?:-nocookie)?\.com\/embed\/([\w-]+)/.exec(src || '');
        const enlace = safeUrl(el.src);
        if (play && src) {
          n.append(h('iframe', { src: src, title: el.alt || 'Vídeo', allow: 'accelerometer; autoplay; encrypted-media; picture-in-picture; fullscreen', allowfullscreen: true, loading: 'lazy' }));
          if (enlace) n.append(h('a', { class: 'ch-vlink', href: enlace, target: '_blank', rel: 'noopener', text: '¿No se ve? Ábrelo en otra pestaña ↗' }));
        } else if (src && yt) {
          n.append(h('img', { src: 'https://i.ytimg.com/vi/' + yt[1] + '/hqdefault.jpg', alt: el.alt || 'Vídeo de YouTube', draggable: 'false', onerror: function () { this.replaceWith(h('div', { class: 'ch-ph', text: '▶ Vídeo de YouTube' })); } }), h('div', { class: 'ch-playbadge', 'aria-hidden': 'true', text: '▶' }));
        } else n.append(h('div', { class: 'ch-ph', text: src ? '▶ Vídeo' : '▶ Pega un enlace de YouTube o Vimeo' }));
        break;
      }
      case 'flip': renderFlip(n, el, ctx); break;
      case 'timer': renderTimer(n, el, ctx); break;
      case 'question': renderQuestion(n, el, ctx); break;
    }
    if (el.alt && el.type !== 'image') n.setAttribute('aria-label', el.alt);
    if (play) {
      if (el.anim && el.anim.tipo && el.anim.tipo !== 'ninguna') {
        n.classList.add('ch-anim-' + el.anim.tipo);
        n.style.animationDelay = (el.anim.retraso || 0) + 's';
      }
      bindActions(n, el, ctx);
    } else if (ctx.mode === 'edit' && el.actions && el.actions.length) {
      n.append(h('span', { class: 'ch-badge', title: 'Tiene interacción', text: '⚡' }));
    }
    if (el.type === 'button' && play && !(el.actions && el.actions.length)) { n.setAttribute('role', 'button'); }
    return n;
  }

  function renderFlip(n, el, ctx) {
    const s = el.style || {};
    const front = h('div', { class: 'ch-flip-face ch-front', text: el.frente || '' });
    const back = h('div', { class: 'ch-flip-face ch-back', text: el.dorso || '' });
    front.style.background = s.bg || '#2B59C3';
    back.style.background = s.bg2 || '#15171C';
    n.style.background = 'transparent'; n.style.boxShadow = 'none';
    n.append(h('div', { class: 'ch-flip-inner' }, front, back));
    if (ctx.mode === 'play') {
      n.tabIndex = 0; n.setAttribute('role', 'button');
      n.setAttribute('aria-label', 'Tarjeta: ' + (el.frente || '') + '. Pulsa para girarla');
      const t = () => { n.classList.toggle('flipped'); };
      n.addEventListener('click', t);
      n.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); t(); } });
    }
  }

  function renderTimer(n, el, ctx) {
    const total = Math.max(1, +el.segundos || 30);
    const num = h('div', { class: 'ch-timer-num', text: fmt(total) });
    n.append(num, h('div', { class: 'ch-timer-hint', text: ctx.mode === 'play' ? 'Pulsa para empezar' : 'Temporizador' }));
    if (ctx.mode !== 'play') return;
    let left = total, iv = null;
    n.tabIndex = 0; n.setAttribute('role', 'timer'); n.setAttribute('aria-live', 'off');
    const hint = n.querySelector('.ch-timer-hint');
    const stop = () => { if (iv) { clearInterval(iv); iv = null; } };
    const tick = () => {
      left--; num.textContent = fmt(left);
      if (left <= 0) { stop(); n.classList.add('done'); hint.textContent = '¡Tiempo! Pulsa para reiniciar'; if (ctx.player) ctx.player.fx('confetti'); }
    };
    const toggle = () => {
      if (left <= 0) { left = total; n.classList.remove('done'); num.textContent = fmt(left); hint.textContent = 'Pulsa para empezar'; return; }
      if (iv) { stop(); hint.textContent = 'En pausa'; } else { iv = setInterval(tick, 1000); hint.textContent = 'Pulsa para pausar'; }
    };
    n.addEventListener('click', toggle);
    n.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(); } });
    if (ctx.cleanups) ctx.cleanups.push(stop);
  }

  /* ---------- preguntas ---------- */
  function shuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

  function renderQuestion(n, el, ctx) {
    const q = el.q || {}, modo = q.modo || 'unica';
    const play = ctx.mode === 'play';
    const P = ctx.player;
    const prev = P && P.answers[el.id];
    const head = h('div', { class: 'ch-q-head' });
    const title = h('div', { class: 'ch-q-title', text: q.enunciado || 'Escribe tu pregunta' });
    const clock = h('div', { class: 'ch-q-clock', hidden: true });
    head.append(title, clock);
    const body = h('div', { class: 'ch-q-body ch-q-' + modo });
    const fb = h('div', { class: 'ch-q-fb', role: 'status' });
    n.append(head, body, fb);
    const opts = q.opciones || [];
    let iv = null;
    const stopClock = () => { if (iv) { clearInterval(iv); iv = null; } };
    if (ctx.cleanups) ctx.cleanups.push(stopClock);

    const show = (ok, msg) => {
      if (modo === 'encuesta') { fb.textContent = q.okMsg || '¡Gracias por tu respuesta!'; fb.className = 'ch-q-fb info'; return; }
      fb.textContent = msg || (ok ? (q.okMsg || '¡Correcto! 🎉') : (q.koMsg || 'No es correcto'));
      fb.className = 'ch-q-fb ' + (ok ? 'ok' : 'ko');
    };
    const lock = () => { n.classList.add('answered'); n.querySelectorAll('button, input').forEach((b) => { b.disabled = true; }); stopClock(); };
    const reveal = () => { body.querySelectorAll('[data-ok="1"]').forEach((b) => b.classList.add('is-ok')); };
    const finish = (ok, respuesta, msg) => {
      if (!P) return;
      P.answer(el, ok, respuesta);
      reveal(); show(ok, msg); lock();
      if (ok && modo !== 'encuesta') P.fx('confetti', 50);
    };
    const checkBtn = (fn) => h('button', { class: 'ch-check', type: 'button', text: 'Comprobar', disabled: !play, onclick: fn });

    if (modo === 'unica' || modo === 'vf' || modo === 'encuesta') {
      const list = modo === 'vf' ? [{ t: 'Verdadero', ok: !!q.vf }, { t: 'Falso', ok: !q.vf }] : opts;
      list.forEach((o) => {
        const b = h('button', { class: 'ch-opt', type: 'button', text: o.t, 'data-ok': modo !== 'encuesta' && o.ok ? '1' : '0', disabled: !play });
        if (play) b.addEventListener('click', () => { b.classList.add('picked'); if (!o.ok && modo !== 'encuesta') b.classList.add('is-ko'); finish(modo === 'encuesta' ? true : !!o.ok, o.t); });
        body.append(b);
      });
    } else if (modo === 'multiple') {
      const boxes = opts.map((o, i) => {
        const inp = h('input', { type: 'checkbox', id: el.id + '_m' + i, disabled: !play });
        const lab = h('label', { class: 'ch-opt ch-optc', 'data-ok': o.ok ? '1' : '0', for: el.id + '_m' + i }, inp, h('span', { text: o.t }));
        body.append(lab);
        return { inp: inp, o: o, lab: lab };
      });
      body.append(checkBtn(() => {
        const ok = boxes.every((b) => b.inp.checked === !!b.o.ok);
        boxes.forEach((b) => { if (b.inp.checked && !b.o.ok) b.lab.classList.add('is-ko'); });
        finish(ok, boxes.filter((b) => b.inp.checked).map((b) => b.o.t).join(' | '));
      }));
    } else if (modo === 'ordenar') {
      let items = play ? shuffle(opts.map((o, i) => ({ t: o.t, i: i }))) : opts.map((o, i) => ({ t: o.t, i: i }));
      if (play && items.length > 1 && items.every((it, k) => it.i === k)) items.push(items.shift());
      const ul = h('ol', { class: 'ch-order' });
      const draw = () => {
        ul.innerHTML = '';
        items.forEach((it, k) => {
          const up = h('button', { type: 'button', class: 'ch-mini', 'aria-label': 'Subir', text: '↑', disabled: !play || k === 0, onclick: () => { [items[k - 1], items[k]] = [items[k], items[k - 1]]; draw(); } });
          const dn = h('button', { type: 'button', class: 'ch-mini', 'aria-label': 'Bajar', text: '↓', disabled: !play || k === items.length - 1, onclick: () => { [items[k + 1], items[k]] = [items[k], items[k + 1]]; draw(); } });
          ul.append(h('li', { class: 'ch-order-item' }, h('span', { text: it.t }), up, dn));
        });
      };
      draw();
      body.append(ul, checkBtn(() => { finish(items.every((it, k) => it.i === k), items.map((it) => it.t).join(' → ')); }));
    } else if (modo === 'huecos') {
      const p = h('div', { class: 'ch-gaps' });
      const inputs = [];
      String(q.texto || 'Escribe un texto con [huecos] entre corchetes.').split(/(\[[^\]]+\])/).forEach((part) => {
        const m = /^\[([^\]]+)\]$/.exec(part);
        if (m) {
          const inp = h('input', { type: 'text', class: 'ch-gap', 'aria-label': 'Hueco', disabled: !play, size: Math.max(4, m[1].length + 1) });
          inputs.push({ inp: inp, ok: m[1] });
          p.append(inp);
        } else p.append(document.createTextNode(part));
      });
      body.append(p, checkBtn(() => {
        let all = true;
        inputs.forEach((x) => { const good = x.ok.split('|').some((v) => norm(v) === norm(x.inp.value)); x.inp.classList.add(good ? 'is-ok' : 'is-ko'); if (!good) { all = false; x.inp.value += ' → ' + x.ok.split('|')[0]; } });
        finish(all, inputs.map((x) => x.inp.value).join(' | '));
      }));
    } else if (modo === 'corta') {
      const inp = h('input', { type: 'text', class: 'ch-short', placeholder: 'Escribe tu respuesta', 'aria-label': 'Tu respuesta', disabled: !play });
      inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); body.querySelector('.ch-check').click(); } });
      body.append(inp, checkBtn(() => {
        const ok = opts.some((o) => norm(o.t) === norm(inp.value));
        finish(ok, inp.value, ok ? null : (q.koMsg || 'No es correcto') + (opts[0] ? ' · Respuesta: ' + opts[0].t : ''));
      }));
    }

    if (!play) return;
    if (prev) { if (modo !== 'encuesta') reveal(); show(prev.ok); lock(); return; }
    const t = +q.tiempo || 0;
    if (t > 0) {
      let left = t; clock.hidden = false; clock.textContent = '⏱ ' + fmt(left);
      iv = setInterval(() => {
        left--; clock.textContent = '⏱ ' + fmt(left);
        if (left <= 5) clock.classList.add('hurry');
        if (left <= 0) { stopClock(); finish(false, '(sin tiempo)', 'Se acabó el tiempo ⏰'); }
      }, 1000);
    }
  }

  /* ---------- interacciones ---------- */
  function bindActions(n, el, ctx) {
    const acts = el.actions || [];
    if (!acts.length) return;
    const P = ctx.player;
    n.classList.add('ch-interactive');
    if (!n.hasAttribute('tabindex')) n.tabIndex = 0;
    if (!n.getAttribute('role')) n.setAttribute('role', acts.every((a) => a.tipo === 'enlace') ? 'link' : 'button');
    if (!n.getAttribute('aria-label')) {
      const t = el.text || el.frente || el.alt;
      if (t) n.setAttribute('aria-label', t);
    }
    acts.forEach((a) => {
      if (a.trigger === 'hover') {
        if (a.tipo === 'tooltip') {
          const on = () => P.tooltip(el, a.valor); const off = () => P.tooltip(null);
          n.addEventListener('mouseenter', on); n.addEventListener('mouseleave', off);
          n.addEventListener('focus', on); n.addEventListener('blur', off);
        } else n.addEventListener('mouseenter', () => run(a, el, P));
      } else {
        n.addEventListener('click', (e) => { e.stopPropagation(); run(a, el, P); });
        n.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); run(a, el, P); } });
      }
    });
  }
  function run(a, el, P) {
    if (!P) return;
    switch (a.tipo) {
      case 'tooltip': P.tooltip(el, a.valor, true); break;
      case 'ventana': P.modal(a.titulo || '', a.valor || ''); break;
      case 'ir': P.go(Math.max(0, (parseInt(a.valor, 10) || 1) - 1)); break;
      case 'siguiente': P.go(P.idx + 1); break;
      case 'anterior': P.go(P.idx - 1); break;
      case 'enlace': { const u = safeUrl(a.valor); if (u) window.open(u, '_blank', 'noopener'); break; }
      case 'confeti': P.fx('confetti'); break;
    }
  }

  /* ---------- páginas ---------- */
  function renderPage(page, creation, ctx) {
    const [W, H] = sizeOf(creation);
    ctx = ctx || {};
    ctx.theme = ctx.theme || (creation.tema || {});
    const pg = h('div', { class: 'ch-page', style: { width: W + 'px', height: H + 'px', background: fondoCss(page && page.fondo) } });
    pg.style.fontFamily = FONTS[ctx.theme.fuente] || FONTS.sistema;
    const els = ((page && page.elementos) || []).slice().sort((a, b) => (a.z || 1) - (b.z || 1));
    els.forEach((el) => pg.append(renderEl(el, ctx)));
    return pg;
  }

  function thumb(creation, i, width) {
    const [W, H] = sizeOf(creation);
    const s = width / W;
    const box = h('div', { class: 'ch-thumb', style: { width: width + 'px', height: Math.round(H * s) + 'px' } });
    const pg = renderPage((creation.paginas || [])[i] || { elementos: [] }, creation, { mode: 'thumb' });
    pg.style.transform = 'scale(' + s + ')';
    pg.style.transformOrigin = '0 0';
    box.append(pg);
    return box;
  }

  /* ---------- efectos ---------- */
  function confetti(canvas, amount) {
    const ctx = canvas.getContext('2d');
    const W = canvas.width = canvas.clientWidth * devicePixelRatio;
    const H = canvas.height = canvas.clientHeight * devicePixelRatio;
    const colors = ['#FFE45C', '#2B59C3', '#15171C', '#8FB0FF', '#ffffff', '#F25C8A'];
    const parts = [];
    for (let i = 0; i < (amount || 140); i++) {
      parts.push({ x: W / 2 + (Math.random() - .5) * W * .3, y: H * .55, vx: (Math.random() - .5) * 18 * devicePixelRatio, vy: (-Math.random() * 20 - 8) * devicePixelRatio, r: (Math.random() * 6 + 4) * devicePixelRatio, c: colors[i % colors.length], a: Math.random() * 6, va: (Math.random() - .5) * .4 });
    }
    let t0 = null;
    const step = (t) => {
      if (!t0) t0 = t;
      const el = t - t0;
      ctx.clearRect(0, 0, W, H);
      parts.forEach((p) => {
        p.vy += .55 * devicePixelRatio; p.x += p.vx; p.y += p.vy; p.vx *= .99; p.a += p.va;
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.a); ctx.fillStyle = p.c;
        ctx.globalAlpha = Math.max(0, 1 - el / 2600);
        ctx.fillRect(-p.r / 2, -p.r / 4, p.r, p.r / 2); ctx.restore();
      });
      if (el < 2600) requestAnimationFrame(step); else ctx.clearRect(0, 0, W, H);
    };
    if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    requestAnimationFrame(step);
  }

  /* ---------- reproductor ---------- */
  function mount(root, creation, opts) {
    opts = opts || {};
    root.innerHTML = '';
    const [W, H] = sizeOf(creation);
    const pages = creation.paginas || [];
    const P = { idx: Math.min(opts.start || 0, Math.max(0, pages.length - 1)), answers: {}, alias: '', creation: creation };
    let cleanups = [], saved = false;

    const stage = h('div', { class: 'ch-stage', style: { width: W + 'px', height: H + 'px' } });
    const viewport = h('div', { class: 'ch-viewport' }, stage);
    const prev = h('button', { class: 'ch-nav ch-prev', type: 'button', 'aria-label': 'Página anterior', text: '‹' });
    const next = h('button', { class: 'ch-nav ch-next', type: 'button', 'aria-label': 'Página siguiente', text: '›' });
    const counter = h('div', { class: 'ch-counter', 'aria-live': 'polite' });
    const bar = h('div', { class: 'ch-progress' }, h('i'));
    const fxc = h('canvas', { class: 'ch-fx', 'aria-hidden': 'true' });
    const draw = h('canvas', { class: 'ch-draw', hidden: true, 'aria-hidden': 'true' });
    const tools = h('div', { class: 'ch-tools' });
    const wrap = h('div', { class: 'ch-player' + (opts.present ? ' present' : '') }, viewport, draw, fxc, prev, next, counter, bar, tools);
    root.append(wrap);

    const fsBtn = h('button', { class: 'ch-tool', type: 'button', title: 'Pantalla completa (F)', 'aria-label': 'Pantalla completa', text: '⛶' });
    fsBtn.onclick = () => toggleFs();
    if (opts.present) {
      const pen = h('button', { class: 'ch-tool', type: 'button', title: 'Dibujar sobre la pantalla (D)', 'aria-label': 'Dibujar', text: '✏️' });
      const clr = h('button', { class: 'ch-tool', type: 'button', title: 'Borrar dibujo (C)', 'aria-label': 'Borrar dibujo', text: '🧽' });
      pen.onclick = () => toggleDraw(); clr.onclick = () => clearDraw();
      tools.append(pen, clr);
    }
    tools.append(fsBtn);
    if (opts.brandLink) tools.append(h('a', { class: 'ch-made', href: opts.brandLink, target: '_blank', rel: 'noopener', text: 'Hecho con Temalia ✦' }));

    function toggleFs() {
      if (document.fullscreenElement) document.exitFullscreen();
      else if (wrap.requestFullscreen) wrap.requestFullscreen().catch(() => {});
    }
    /* dibujo */
    let drawing = false, dctx = null, last = null;
    function sizeDraw() { draw.width = draw.clientWidth * devicePixelRatio; draw.height = draw.clientHeight * devicePixelRatio; dctx = draw.getContext('2d'); dctx.lineCap = 'round'; dctx.lineJoin = 'round'; dctx.strokeStyle = '#2B59C3'; dctx.lineWidth = 5 * devicePixelRatio; }
    function toggleDraw() { draw.hidden = !draw.hidden; wrap.classList.toggle('drawing', !draw.hidden); if (!draw.hidden) sizeDraw(); }
    function clearDraw() { if (dctx) dctx.clearRect(0, 0, draw.width, draw.height); }
    draw.addEventListener('pointerdown', (e) => { drawing = true; last = [e.offsetX * devicePixelRatio, e.offsetY * devicePixelRatio]; draw.setPointerCapture(e.pointerId); });
    draw.addEventListener('pointermove', (e) => { if (!drawing) return; const p = [e.offsetX * devicePixelRatio, e.offsetY * devicePixelRatio]; dctx.beginPath(); dctx.moveTo(last[0], last[1]); dctx.lineTo(p[0], p[1]); dctx.stroke(); last = p; });
    draw.addEventListener('pointerup', () => { drawing = false; });

    /* tooltip / ventana */
    let tip = null;
    P.tooltip = (el, text, toggle) => {
      if (tip && (toggle && tip.dataset.for === (el && el.id))) { tip.remove(); tip = null; return; }
      if (tip) { tip.remove(); tip = null; }
      if (!el || !text) return;
      tip = h('div', { class: 'ch-tooltip', role: 'tooltip', 'data-for': el.id, text: text });
      const below = el.y < 90;
      tip.style.left = Math.min(W - 20, Math.max(20, el.x + el.w / 2)) + 'px';
      tip.style.top = (below ? el.y + el.h + 12 : el.y - 12) + 'px';
      if (below) tip.classList.add('below');
      stage.append(tip);
    };
    P.modal = (titulo, texto) => {
      const close = () => { ov.remove(); wrap.focus(); };
      const btn = h('button', { class: 'ch-modal-x', type: 'button', 'aria-label': 'Cerrar', text: '×', onclick: close });
      const ov = h('div', { class: 'ch-modal-ov', onclick: (e) => { if (e.target === ov) close(); } },
        h('div', { class: 'ch-modal', role: 'dialog', 'aria-modal': 'true', 'aria-label': titulo || 'Información' }, btn,
          titulo ? h('h2', { text: titulo }) : null, h('p', { text: texto })));
      ov.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); close(); } });
      wrap.append(ov); btn.focus();
    };
    P.fx = (kind, amount) => { if (kind === 'confetti') confetti(fxc, amount); };
    P.answer = (el, ok, respuesta) => {
      P.answers[el.id] = { ok: ok, respuesta: respuesta, puntos: ok && gradable(el) ? (+el.q.puntos || 0) : 0, enunciado: el.q.enunciado || '' };
    };

    function fit() {
      const r = viewport.getBoundingClientRect();
      if (!r.width || !r.height) return;
      const s = Math.min(r.width / W, r.height / H);
      stage.style.transform = 'translate(-50%, -50%) scale(' + s + ')';
      if (!draw.hidden) sizeDraw();
    }
    const ro = window.ResizeObserver ? new ResizeObserver(fit) : null;
    if (ro) ro.observe(viewport); else window.addEventListener('resize', fit);

    function render(dir) {
      cleanups.forEach((f) => f()); cleanups = [];
      tip = null;
      stage.innerHTML = '';
      const page = pages[P.idx];
      if (!page) return;
      const pg = renderPage(page, creation, { mode: 'play', player: P, cleanups: cleanups });
      const tr = page.transicion || 'fundido';
      if (tr !== 'ninguna') pg.classList.add('ch-tr-' + tr + (dir < 0 ? '-back' : ''));
      pg.addEventListener('click', () => { if (tip) { tip.remove(); tip = null; } });
      stage.append(pg);
      counter.textContent = (P.idx + 1) + ' / ' + pages.length;
      bar.firstChild.style.width = ((P.idx + 1) / pages.length * 100) + '%';
      prev.disabled = P.idx === 0;
      next.setAttribute('aria-label', P.idx === pages.length - 1 ? 'Terminar' : 'Página siguiente');
      next.classList.toggle('last', P.idx === pages.length - 1);
      if (opts.onPage) opts.onPage(P.idx);
    }
    P.go = (i) => {
      if (i < 0) return;
      if (i >= pages.length) return finish();
      const dir = i >= P.idx ? 1 : -1;
      P.idx = i; render(dir);
    };
    prev.onclick = () => P.go(P.idx - 1);
    next.onclick = () => P.go(P.idx + 1);

    const qs = allQuestions(creation);
    const graded = qs.filter(gradable);
    function finish() {
      const max = graded.reduce((s, e) => s + (+e.q.puntos || 0), 0);
      const pts = Object.values(P.answers).reduce((s, a) => s + (a.puntos || 0), 0);
      const answered = Object.keys(P.answers).length;
      if (qs.length && answered && !saved && !opts.noSave) {
        saved = true;
        const r = { id: Math.random().toString(36).slice(2, 10), creacionId: creation.id || 'sin-id', titulo: creation.titulo || 'Sin título', alias: P.alias || 'Anónimo', fecha: Date.now(), puntos: pts, max: max, respondidas: answered, total: qs.length, respuestas: P.answers };
        try { const all = JSON.parse(localStorage.getItem(RES_KEY) || '[]'); all.push(r); localStorage.setItem(RES_KEY, JSON.stringify(all)); } catch (e) { /* almacenamiento lleno o bloqueado */ }
        if (opts.onResult) opts.onResult(r);
      }
      const pct = max ? Math.round(pts / max * 100) : null;
      const ov = h('div', { class: 'ch-end' },
        h('div', { class: 'ch-end-card' },
          h('div', { class: 'ch-end-emoji', text: pct == null ? '✨' : pct >= 80 ? '🏆' : pct >= 50 ? '🎉' : '💪' }),
          h('h2', { text: pct == null ? '¡Has llegado al final!' : (P.alias ? P.alias + ', ' : '') + (pct >= 50 ? '¡buen trabajo!' : '¡sigue practicando!') }),
          pct == null ? null : h('p', { class: 'ch-end-score' }, h('strong', { text: pts + ' / ' + max }), ' puntos · ' + pct + ' %'),
          qs.length && answered < qs.length ? h('p', { class: 'ch-end-note', text: 'Has respondido ' + answered + ' de ' + qs.length + ' preguntas.' }) : null,
          h('div', { class: 'ch-end-actions' },
            h('button', { type: 'button', class: 'ch-btn-main', text: 'Volver a empezar', onclick: () => { ov.remove(); P.answers = {}; saved = false; P.idx = 0; render(1); } }),
            h('button', { type: 'button', class: 'ch-btn-sec', text: 'Revisar', onclick: () => { ov.remove(); } }))));
      wrap.append(ov);
      if (pct == null || pct >= 50) P.fx('confetti');
      ov.querySelector('button').focus();
    }

    function onKey(e) {
      if (!wrap.isConnected) return;
      const tag = (e.target && e.target.tagName) || '';
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (wrap.querySelector('.ch-modal-ov, .ch-start')) return;
      if (['ArrowRight', 'PageDown'].includes(e.key) || (e.key === ' ' && opts.present)) { e.preventDefault(); P.go(P.idx + 1); }
      else if (['ArrowLeft', 'PageUp'].includes(e.key)) { e.preventDefault(); P.go(P.idx - 1); }
      else if (e.key === 'f' || e.key === 'F') toggleFs();
      else if (opts.present && (e.key === 'd' || e.key === 'D')) toggleDraw();
      else if (opts.present && (e.key === 'c' || e.key === 'C')) clearDraw();
    }
    document.addEventListener('keydown', onKey);

    /* toques en móvil: deslizar */
    let tx = null;
    viewport.addEventListener('touchstart', (e) => { tx = e.touches[0].clientX; }, { passive: true });
    viewport.addEventListener('touchend', (e) => { if (tx == null) return; const dx = e.changedTouches[0].clientX - tx; if (Math.abs(dx) > 60) P.go(P.idx + (dx < 0 ? 1 : -1)); tx = null; });

    render(1);
    requestAnimationFrame(fit);

    if (qs.length && opts.askAlias) {
      const inp = h('input', { type: 'text', maxlength: '40', placeholder: 'Tu nombre o apodo', 'aria-label': 'Tu nombre o apodo' });
      const start = () => { P.alias = inp.value.trim(); ov.remove(); };
      inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') start(); });
      const ov = h('div', { class: 'ch-start' }, h('div', { class: 'ch-end-card' },
        h('div', { class: 'ch-end-emoji', text: '👋' }),
        h('h2', { text: creation.titulo || '¡Hola!' }),
        h('p', { text: 'Hay ' + qs.length + (qs.length === 1 ? ' pregunta' : ' preguntas') + '. Escribe tu nombre para guardar tu resultado (opcional).' }),
        inp, h('div', { class: 'ch-end-actions' }, h('button', { type: 'button', class: 'ch-btn-main', text: 'Empezar', onclick: start }))));
      wrap.append(ov); setTimeout(() => inp.focus(), 50);
    }

    return {
      player: P,
      go: P.go,
      destroy() { cleanups.forEach((f) => f()); document.removeEventListener('keydown', onKey); if (ro) ro.disconnect(); root.innerHTML = ''; }
    };
  }

  g.Chispa = { mount, renderPage, renderEl, thumb, sizeOf, SIZES, FONTS, videoEmbed, safeImg, safeUrl, fondoCss, h, allQuestions, gradable, RES_KEY };
})(window);
