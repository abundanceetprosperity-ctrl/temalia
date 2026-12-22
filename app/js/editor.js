/* Temalia · editor de creaciones */
const Editor = (() => {
  const h = Chispa.h;
  const EMOJIS = '⭐ ✨ 🔥 💡 🎯 🚀 🏆 🎉 ❤️ 👍 👋 ✅ ❌ ❓ ❗ 📌 📅 ⏰ 📊 📈 💬 🧠 📚 ✏️ 🎒 🏫 🌍 🌱 ☀️ 🌧️ 🎤 🎵 🎬 📷 💼 🤝 🛠️ 🔒 🔓 🧩 🎲 🎮 🍎 🐟 🐶 🐱 🦊 🚗 ✈️ 🏠 🔑 💰 🎁'.split(' ');
  const SWATCHES = ['#15171C', '#2B59C3', '#8FB0FF', '#FFE45C', '#D14124', '#F25C8A', '#FFC94A', '#5B3A6E', '#1E2A32', '#14212B', '#FFF6EC', '#E6EFEF', '#ffffff'];
  const GRADS = [['#2B59C3', '#1F47A6'], ['#FFE45C', '#FFC94A'], ['#5B3A6E', '#F25C8A'], ['#3FB8AF', '#0F5257'], ['#14212B', '#0F5257'], ['#E9F6F4', '#FFF6EC']];
  const QTYPES = { unica: 'Opción única', multiple: 'Opción múltiple', vf: 'Verdadero o falso', ordenar: 'Ordenar', huecos: 'Rellenar huecos', corta: 'Respuesta corta', encuesta: 'Encuesta (sin nota)' };
  const ACCIONES = { tooltip: 'Mostrar etiqueta', ventana: 'Abrir ventana', siguiente: 'Página siguiente', anterior: 'Página anterior', ir: 'Ir a la página…', enlace: 'Abrir enlace web', confeti: 'Lanzar confeti' };
  const ANIMS = { ninguna: 'Sin animación', aparecer: 'Aparecer', subir: 'Subir', izquierda: 'Desde la izquierda', zoom: 'Zoom', rebote: 'Rebote' };
  const TRANS = { fundido: 'Fundido', deslizar: 'Deslizar', vertical: 'Vertical', zoom: 'Zoom', ninguna: 'Ninguna' };

  let C, root, pageIdx = 0, selId = null, hist = [], fut = [], saveT = null, scale = 1, panel = 'texto', kit = null, banco = [], onKeyRef = null, ro = null;
  let els = {};

  const page = () => C.paginas[pageIdx];
  const sel = () => (selId ? page().elementos.find((e) => e.id === selId) : null);
  const nextZ = () => page().elementos.reduce((m, e) => Math.max(m, e.z || 1), 0) + 1;

  /* ---------- historial y guardado ---------- */
  function checkpoint() { hist.push(JSON.stringify(C)); if (hist.length > 80) hist.shift(); fut = []; updUndo(); }
  function undo() { if (!hist.length) return; fut.push(JSON.stringify(C)); C = JSON.parse(hist.pop()); fixIdx(); full(); save(); }
  function redo() { if (!fut.length) return; hist.push(JSON.stringify(C)); C = JSON.parse(fut.pop()); fixIdx(); full(); save(); }
  function fixIdx() { pageIdx = Math.min(pageIdx, C.paginas.length - 1); if (selId && !sel()) selId = null; }
  function updUndo() { if (els.undo) { els.undo.disabled = !hist.length; els.redo.disabled = !fut.length; } }
  function save() {
    els.status.textContent = 'Guardando…'; els.status.className = 'ed-status busy';
    clearTimeout(saveT);
    saveT = setTimeout(async () => {
      C.actualizada = Date.now();
      try { await DB.put(C); els.status.textContent = 'Guardado ✓'; els.status.className = 'ed-status'; }
      catch (e) { els.status.textContent = 'No se pudo guardar'; els.status.className = 'ed-status err'; }
      updA11yBadge();
    }, 350);
  }
  /* cambio desde el panel de propiedades: un paso de deshacer por campo */
  let fieldDirty = false;
  function edit(fn, opts) {
    if (!fieldDirty) { checkpoint(); fieldDirty = true; }
    fn();
    renderCanvas(); if (opts && opts.props) renderProps(); if (opts && opts.pages) renderPages();
    save();
  }
  function act(fn, opts) { checkpoint(); fn(); full(opts); save(); }

  /* ---------- montaje ---------- */
  async function open(container, id) {
    root = container;
    C = await DB.get(id);
    if (!C) { location.hash = '#/panel'; App.toast('No encontré esa creación'); return; }
    kit = await DB.getSet('marca', null);
    banco = await DB.getSet('banco', []);
    pageIdx = 0; selId = null; hist = []; fut = [];
    build();
    full();
    onKeyRef = onKey;
    document.addEventListener('keydown', onKeyRef);
    if (sessionStorage.getItem('temalia_tip')) { sessionStorage.removeItem('temalia_tip'); setTimeout(() => App.toast('Consejo: haz doble clic en cualquier texto para cambiarlo ✏️', 5000), 400); }
  }
  function close() {
    if (onKeyRef) document.removeEventListener('keydown', onKeyRef);
    onKeyRef = null;
    if (ro) { ro.disconnect(); ro = null; }
    const ae = document.activeElement;
    if (ae && ae.isContentEditable) ae.blur();
    clearTimeout(saveT);
    if (C) { C.actualizada = Date.now(); DB.put(C); }
    C = null;
  }

  function build() {
    root.innerHTML = '';
    els.title = h('input', { class: 'ed-title', value: C.titulo || 'Sin título', 'aria-label': 'Título de la creación', maxlength: '80' });
    els.title.addEventListener('input', () => { C.titulo = els.title.value; save(); });
    els.undo = h('button', { class: 'icon-btn', title: 'Deshacer (Ctrl+Z)', 'aria-label': 'Deshacer', text: '↶', onclick: undo });
    els.redo = h('button', { class: 'icon-btn', title: 'Rehacer (Ctrl+Mayús+Z)', 'aria-label': 'Rehacer', text: '↷', onclick: redo });
    els.status = h('span', { class: 'ed-status', text: 'Guardado ✓' });
    els.a11y = h('button', { class: 'btn ghost sm', onclick: showA11y }, '♿ Revisar ', h('span', { class: 'pill', text: '0' }));
    const top = h('header', { class: 'ed-top' },
      h('a', { href: '#/panel', class: 'ed-back', title: 'Volver a mi panel', 'aria-label': 'Volver a mi panel' }, App.logo(28)),
      els.title, els.undo, els.redo, els.status, h('div', { class: 'grow' }),
      els.a11y,
      h('button', { class: 'btn ghost sm', onclick: () => { location.hash = '#/ver/' + C.id + '?p=' + pageIdx; } }, '👁 Vista previa'),
      h('button', { class: 'btn ghost sm', title: 'Aprender, practicar y examen', onclick: () => { location.hash = '#/estudiar/' + C.id; } }, '📚 Estudiar'),
      h('button', { class: 'btn ghost sm', onclick: () => { location.hash = '#/presentar/' + C.id; } }, '▶ Presentar'),
      h('button', { class: 'btn primary sm', onclick: () => App.share(C) }, '↗ Compartir'));

    const rail = h('nav', { class: 'ed-rail', 'aria-label': 'Insertar' });
    [['texto', 'T', 'Texto'], ['elementos', '◆', 'Elementos'], ['preguntas', '?', 'Preguntas'], ['piezas', '⚡', 'Piezas'], ['fondo', '▧', 'Fondo'], ['marca', '✦', 'Mi marca']].forEach(([k, ic, lab]) => {
      rail.append(h('button', { class: 'rail-btn' + (panel === k ? ' on' : ''), 'data-k': k, onclick: () => { panel = k; renderDrawer(); rail.querySelectorAll('.rail-btn').forEach((b) => b.classList.toggle('on', b.dataset.k === k)); } }, h('span', { class: 'rail-ic', text: ic }), h('span', { text: lab })));
    });
    els.drawer = h('aside', { class: 'ed-drawer' });
    els.stage = h('div', { class: 'ed-stage' });
    els.wrap = h('div', { class: 'ed-canvas-wrap' }, els.stage);
    els.pages = h('div', { class: 'ed-pages', 'aria-label': 'Páginas' });
    els.props = h('aside', { class: 'ed-props', 'aria-label': 'Propiedades' });
    els.props.addEventListener('change', () => { fieldDirty = false; });
    els.props.addEventListener('focusout', () => { fieldDirty = false; });
    const center = h('section', { class: 'ed-center' }, els.wrap, els.pages);
    root.append(h('div', { class: 'ed' }, top, h('div', { class: 'ed-main' }, rail, els.drawer, center, els.props)));
    ro = new ResizeObserver(fit); ro.observe(els.wrap);
    bindStage();
  }

  function full() { renderDrawer(); renderCanvas(); renderPages(); renderProps(); updUndo(); updA11yBadge(); }

  function fit() {
    const [W, H] = Chispa.sizeOf(C);
    const r = els.wrap.getBoundingClientRect();
    scale = Math.min((r.width - 40) / W, (r.height - 40) / H);
    els.stage.style.width = W + 'px'; els.stage.style.height = H + 'px';
    els.stage.style.transform = 'translate(-50%, -50%) scale(' + scale + ')';
  }

  /* ---------- lienzo ---------- */
  function renderCanvas() {
    els.stage.innerHTML = '';
    const pg = Chispa.renderPage(page(), C, { mode: 'edit' });
    pg.classList.add('ed-page');
    els.stage.append(pg);
    const s = sel();
    if (s) {
      const node = pg.querySelector('[data-id="' + s.id + '"]');
      if (node) {
        node.classList.add('sel');
        ['nw', 'ne', 'sw', 'se', 'e', 's'].forEach((d) => node.append(h('span', { class: 'ed-h h-' + d, 'data-h': d })));
      }
    }
    fit();
  }

  function bindStage() {
    let drag = null;
    els.wrap.addEventListener('pointerdown', (e) => {
      if (e.target.isContentEditable) return;
      const ae = document.activeElement;
      if (ae && ae.isContentEditable && els.stage.contains(ae)) ae.blur();
      const handle = e.target.closest('.ed-h');
      const node = e.target.closest('.ch-el');
      if (!node && !handle) { if (selId) { selId = null; renderCanvas(); renderProps(); } return; }
      const id = (handle ? handle.closest('.ch-el') : node).dataset.id;
      const el = page().elementos.find((x) => x.id === id);
      if (!el) return;
      e.preventDefault();
      if (selId !== id) { selId = id; renderCanvas(); renderProps(); }
      const n = els.stage.querySelector('[data-id="' + id + '"]');
      drag = { mode: handle ? handle.dataset.h : 'move', sx: e.clientX, sy: e.clientY, x: el.x, y: el.y, w: el.w, h: el.h, el: el, n: n, moved: false };
    });
    els.wrap.addEventListener('pointermove', (e) => {
      if (!drag) return;
      const dx = (e.clientX - drag.sx) / scale, dy = (e.clientY - drag.sy) / scale;
      if (!drag.moved && Math.abs(dx) + Math.abs(dy) < 2) return;
      if (!drag.moved) { checkpoint(); drag.moved = true; try { els.wrap.setPointerCapture(e.pointerId); } catch (err) { /* sin captura */ } }
      const el = drag.el, [W, H] = Chispa.sizeOf(C);
      const snap = (v) => (e.altKey ? v : Math.round(v / 5) * 5);
      if (drag.mode === 'move') {
        let nx = snap(drag.x + dx), ny = snap(drag.y + dy);
        const cx = nx + el.w / 2, cy = ny + el.h / 2;
        let gx = false, gy = false;
        if (Math.abs(cx - W / 2) < 8) { nx = W / 2 - el.w / 2; gx = true; }
        if (Math.abs(cy - H / 2) < 8) { ny = H / 2 - el.h / 2; gy = true; }
        el.x = Math.round(nx); el.y = Math.round(ny);
        els.stage.classList.toggle('guide-x', gx); els.stage.classList.toggle('guide-y', gy);
      } else {
        const m = drag.mode;
        let x = drag.x, y = drag.y, w = drag.w, hh = drag.h;
        if (m.includes('e')) w = drag.w + dx;
        if (m.includes('s')) hh = drag.h + dy;
        if (m.includes('w')) { w = drag.w - dx; x = drag.x + dx; }
        if (m.includes('n')) { hh = drag.h - dy; y = drag.y + dy; }
        if (e.shiftKey && m.length === 2) { const r = drag.w / drag.h; if (w / hh > r) hh = w / r; else w = hh * r; if (m.includes('n')) y = drag.y + drag.h - hh; if (m.includes('w')) x = drag.x + drag.w - w; }
        el.w = Math.max(16, Math.round(snap(w))); el.h = Math.max(16, Math.round(snap(hh)));
        el.x = Math.round(snap(x)); el.y = Math.round(snap(y));
      }
      Object.assign(drag.n.style, { left: el.x + 'px', top: el.y + 'px', width: el.w + 'px', height: el.h + 'px' });
      if (el.type === 'icon') drag.n.querySelector('.ch-icon').style.fontSize = Math.round(Math.min(el.w, el.h) * 0.82) + 'px';
    });
    const end = () => {
      if (!drag) return;
      const moved = drag.moved; drag = null;
      els.stage.classList.remove('guide-x', 'guide-y');
      if (moved) { renderCanvas(); renderProps(); renderPages(); save(); }
    };
    els.wrap.addEventListener('pointerup', end);
    els.wrap.addEventListener('pointercancel', end);
    els.wrap.addEventListener('dblclick', (e) => {
      const node = e.target.closest('.ch-el');
      if (!node) return;
      const el = page().elementos.find((x) => x.id === node.dataset.id);
      if (!el || !['text', 'shape', 'button'].includes(el.type)) { if (el && el.type === 'question') App.toast('Edita la pregunta en el panel de la derecha →'); return; }
      let t = node.querySelector('.ch-text');
      if (!t) { t = h('div', { class: 'ch-text' }); node.append(t); }
      t.setAttribute('contenteditable', 'plaintext-only');
      if (t.contentEditable !== 'plaintext-only') t.setAttribute('contenteditable', 'true');
      t.focus();
      document.getSelection().selectAllChildren(t);
      t.addEventListener('blur', () => {
        const v = t.innerText.replace(/\n$/, '');
        if (v !== (el.text || '')) { checkpoint(); el.text = v; save(); }
        renderCanvas(); renderProps(); renderPages();
      }, { once: true });
      t.addEventListener('keydown', (ev) => { if (ev.key === 'Escape') { ev.preventDefault(); t.blur(); } ev.stopPropagation(); });
    });
  }

  function onKey(e) {
    const tag = e.target.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || e.target.isContentEditable) return;
    if (document.querySelector('.modal-ov')) return;
    const mod = e.metaKey || e.ctrlKey;
    if (mod && e.key.toLowerCase() === 'z') { e.preventDefault(); e.shiftKey ? redo() : undo(); return; }
    if (mod && e.key.toLowerCase() === 'y') { e.preventDefault(); redo(); return; }
    const s = sel();
    if (!s) return;
    if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); removeSel(); }
    else if (mod && e.key.toLowerCase() === 'd') { e.preventDefault(); duplicateSel(); }
    else if (e.key === 'Escape') { selId = null; renderCanvas(); renderProps(); }
    else if (e.key.startsWith('Arrow')) {
      e.preventDefault();
      const d = e.shiftKey ? 10 : 1;
      act(() => { if (e.key === 'ArrowLeft') s.x -= d; if (e.key === 'ArrowRight') s.x += d; if (e.key === 'ArrowUp') s.y -= d; if (e.key === 'ArrowDown') s.y += d; });
    }
  }
  function removeSel() { act(() => { C.paginas[pageIdx].elementos = page().elementos.filter((x) => x.id !== selId); selId = null; }); }
  function duplicateSel() { const s = sel(); if (!s) return; act(() => { const c = clone(s); c.id = uid(); c.x += 20; c.y += 20; c.z = nextZ(); page().elementos.push(c); selId = c.id; }); }

  /* ---------- insertar ---------- */
  function add(el) {
    const [W, H] = Chispa.sizeOf(C);
    el.id = uid();
    if (el.x == null) el.x = Math.round(W / 2 - el.w / 2);
    if (el.y == null) el.y = Math.round(H / 2 - el.h / 2);
    el.z = nextZ();
    act(() => { page().elementos.push(el); selId = el.id; });
  }
  const tile = (label, sub, onclick, cls) => h('button', { class: 'tile ' + (cls || ''), onclick: onclick }, h('strong', { text: label }), sub ? h('span', { text: sub }) : null);

  function renderDrawer() {
    const d = els.drawer; d.innerHTML = '';
    const sec = (t) => h('h3', { class: 'dr-h', text: t });
    if (panel === 'texto') {
      d.append(sec('Texto'),
        h('button', { class: 'txt-preset t1', onclick: () => add({ type: 'text', w: 620, h: 80, text: 'Título', style: { fontSize: 56, bold: true, color: '#1E2A32', font: 'redonda' } }) }, 'Título'),
        h('button', { class: 'txt-preset t2', onclick: () => add({ type: 'text', w: 520, h: 54, text: 'Subtítulo', style: { fontSize: 32, bold: true, color: '#2B59C3' } }) }, 'Subtítulo'),
        h('button', { class: 'txt-preset t3', onclick: () => add({ type: 'text', w: 460, h: 90, text: 'Escribe aquí tu texto. Haz doble clic para editarlo.', style: { fontSize: 22, color: '#1E2A32' } }) }, 'Párrafo de texto'),
        h('button', { class: 'txt-preset t4', onclick: () => add({ type: 'shape', forma: 'rect', w: 420, h: 90, text: 'Texto destacado', style: { bg: '#FFC94A', radius: 16, fontSize: 28, bold: true, color: '#1E2A32' } }) }, 'Texto destacado'),
        h('button', { class: 'txt-preset t5', onclick: () => add({ type: 'text', w: 520, h: 140, text: '• Primer punto\n• Segundo punto\n• Tercer punto', style: { fontSize: 26, color: '#1E2A32', lineHeight: 1.5 } }) }, '• Lista'),
        h('p', { class: 'hint', text: 'Consejo: haz doble clic sobre un texto del lienzo para escribir.' }));
    } else if (panel === 'elementos') {
      const fileIn = h('input', { type: 'file', accept: 'image/*', hidden: true });
      fileIn.addEventListener('change', async () => { const f = fileIn.files[0]; if (!f) return; const src = await App.readImage(f); add({ type: 'image', w: 360, h: 240, src: src, alt: '', style: { radius: 12 } }); App.toast('Imagen añadida. Recuerda escribir su descripción (accesibilidad).'); });
      const urlIn = h('input', { type: 'url', placeholder: 'https://… (imagen)', class: 'inp' });
      const vidIn = h('input', { type: 'url', placeholder: 'Enlace de YouTube o Vimeo', class: 'inp' });
      d.append(sec('Formas'),
        h('div', { class: 'grid3' },
          tile('▬', 'Rectángulo', () => add({ type: 'shape', forma: 'rect', w: 260, h: 160, style: { bg: '#3FB8AF', radius: 0 } })),
          tile('▢', 'Redondeado', () => add({ type: 'shape', forma: 'rect', w: 260, h: 160, style: { bg: '#2B59C3', radius: 24 } })),
          tile('●', 'Círculo', () => add({ type: 'shape', forma: 'circulo', w: 180, h: 180, style: { bg: '#FFE45C' } })),
          tile('―', 'Línea', () => add({ type: 'shape', forma: 'linea', w: 300, h: 6, style: { bg: '#1E2A32', radius: 3 } })),
          tile('◉', 'Botón', () => add({ type: 'button', w: 200, h: 56, text: 'Botón', style: { bg: '#D14124', color: '#ffffff', radius: 999, fontSize: 20, bold: true }, actions: [] })),
          tile('◌', 'Punto activo', () => add({ type: 'shape', forma: 'circulo', w: 48, h: 48, alt: 'Punto de información', style: { bg: 'rgba(255,201,74,.45)' }, actions: [{ trigger: 'hover', tipo: 'tooltip', valor: 'Escribe aquí la explicación' }] }))),
        sec('Fotos y vídeos gratis'),
        h('button', { class: 'btn primary block', onclick: () => Medios.abrir((it) => {
          add(Medios.elemento(it));
          add({ type: 'shape', forma: 'rect', w: 460, h: 28, x: 20, y: C ? Chispa.sizeOf(C)[1] - 48 : 480, text: 'Crédito: ' + Medios.credito(it), style: { bg: '#1E2A32', color: '#ffffff', radius: 8, fontSize: 14 }, actions: Chispa.safeUrl(it.enlace) ? [{ trigger: 'click', tipo: 'enlace', valor: it.enlace }] : [] });
        }) }, '🔎 Buscar foto o vídeo (NASA, Wikimedia, Pexels…)'),
        h('p', { class: 'hint', text: 'NASA, Wikimedia y Openverse no piden clave; Pexels y Pixabay sí (gratis). El crédito del autor se añade solo.' }),
        sec('Imagen'),
        h('button', { class: 'btn block', onclick: () => fileIn.click() }, '⬆ Subir imagen'), fileIn,
        h('div', { class: 'row' }, urlIn, h('button', { class: 'btn sm', onclick: () => { if (!Chispa.safeImg(urlIn.value)) return App.toast('Pega un enlace que empiece por https://'); add({ type: 'image', w: 360, h: 240, src: urlIn.value, alt: '', style: { radius: 12 } }); } }, 'Añadir')),
        sec('Vídeo'),
        h('div', { class: 'row' }, vidIn, h('button', { class: 'btn sm', onclick: () => { if (!Chispa.videoEmbed(vidIn.value)) return App.toast('Ese enlace no parece de YouTube o Vimeo'); add({ type: 'video', w: 480, h: 270, src: vidIn.value, alt: 'Vídeo', style: { radius: 12 } }); } }, 'Añadir')),
        sec('Iconos'),
        h('div', { class: 'emoji-grid' }, EMOJIS.map((em) => h('button', { class: 'emoji', text: em, 'aria-label': 'Icono ' + em, onclick: () => add({ type: 'icon', w: 110, h: 110, text: em, style: {} }) }))));
    } else if (panel === 'preguntas') {
      d.append(sec('Añadir pregunta'), h('div', { class: 'qlist' }, Object.keys(QTYPES).map((k) => h('button', { class: 'qbtn', onclick: () => add(newQuestion(k)) }, h('span', { class: 'qic', text: { unica: '◉', multiple: '☑', vf: '✓✗', ordenar: '↕', huecos: '▭', corta: '✎', encuesta: '📊' }[k] }), QTYPES[k]))));
      d.append(sec('Banco de preguntas'));
      if (!banco.length) d.append(h('p', { class: 'hint', text: 'Guarda preguntas desde su panel de propiedades para reutilizarlas en otras creaciones.' }));
      banco.forEach((b) => d.append(h('button', { class: 'bank-item', title: 'Insertar esta pregunta', onclick: () => add({ type: 'question', w: 800, h: 400, style: { bg: '#ffffff', radius: 22, color: '#1E2A32', fontSize: 20, sombra: true }, q: clone(b.q) }) }, h('small', { text: QTYPES[b.q.modo] || '' }), h('span', { text: b.q.enunciado || '(sin enunciado)' }))));
    } else if (panel === 'piezas') {
      d.append(sec('Piezas interactivas'),
        h('div', { class: 'grid2' },
          tile('🃏 Tarjeta', 'Gira al pulsar', () => add({ type: 'flip', w: 240, h: 180, frente: 'Delante', dorso: 'Detrás', style: { bg: '#2B59C3', bg2: '#15171C', fontSize: 26, bold: true, radius: 18 } })),
          tile('⏱ Temporizador', 'Cuenta atrás', () => add({ type: 'timer', w: 130, h: 130, segundos: 60, style: { bg: '#15171C', color: '#ffffff', fontSize: 26 } })),
          tile('→ Siguiente', 'Botón de avance', () => add({ type: 'button', w: 180, h: 54, text: 'Siguiente →', style: { bg: '#D14124', color: '#fff', radius: 999, fontSize: 20, bold: true }, actions: [{ trigger: 'click', tipo: 'siguiente' }] })),
          tile('← Anterior', 'Botón de vuelta', () => add({ type: 'button', w: 180, h: 54, text: '← Anterior', style: { bg: '#EEF0F5', color: '#15171C', radius: 999, fontSize: 20, bold: true }, actions: [{ trigger: 'click', tipo: 'anterior' }] })),
          tile('🪟 Ventana', 'Más información', () => add({ type: 'button', w: 200, h: 56, text: 'ℹ Saber más', style: { bg: '#2B59C3', color: '#fff', radius: 999, fontSize: 20, bold: true }, actions: [{ trigger: 'click', tipo: 'ventana', titulo: 'Título', valor: 'Escribe aquí el contenido de la ventana.' }] })),
          tile('🎉 Confeti', 'Celebración', () => add({ type: 'button', w: 190, h: 56, text: '🎉 ¡Celebrar!', style: { bg: '#FFC94A', color: '#1E2A32', radius: 999, fontSize: 20, bold: true }, actions: [{ trigger: 'click', tipo: 'confeti' }] }))),
        h('p', { class: 'hint', text: 'A cualquier elemento le puedes poner una interacción desde el panel de la derecha → «Interacción».' }));
    } else if (panel === 'fondo') {
      const fileIn = h('input', { type: 'file', accept: 'image/*', hidden: true });
      fileIn.addEventListener('change', async () => { const f = fileIn.files[0]; if (!f) return; const src = await App.readImage(f, 1920); act(() => { page().fondo = { imagen: src }; }); });
      const setBg = (f) => act(() => { page().fondo = f; });
      d.append(sec('Color de fondo'), h('div', { class: 'sw-grid' }, SWATCHES.map((c) => h('button', { class: 'sw', style: { background: c }, 'aria-label': 'Fondo ' + c, onclick: () => setBg({ color: c }) }))),
        h('label', { class: 'lab' }, 'Otro color ', colorInput((page().fondo || {}).color || '#ffffff', (v) => edit(() => { page().fondo = { color: v }; }, { pages: true }))),
        sec('Degradados'), h('div', { class: 'sw-grid' }, GRADS.map((g) => h('button', { class: 'sw', style: { background: 'linear-gradient(135deg,' + g[0] + ',' + g[1] + ')' }, 'aria-label': 'Degradado', onclick: () => setBg({ gradiente: g }) }))),
        sec('Imagen de fondo'), h('button', { class: 'btn block', onclick: () => fileIn.click() }, '⬆ Subir imagen de fondo'), fileIn,
        h('button', { class: 'btn ghost block', onclick: () => act(() => { C.paginas.forEach((p) => { p.fondo = clone(page().fondo || {}); }); }) }, 'Aplicar este fondo a todas las páginas'));
    } else if (panel === 'marca') {
      if (!kit) {
        d.append(sec('Mi marca'), h('p', { class: 'hint', text: 'Aún no has creado tu kit de marca: tus colores, tu tipografía y tu logo. Es gratis.' }), h('a', { class: 'btn primary block', href: '#/marca' }, 'Crear mi kit de marca'));
      } else {
        d.append(sec('Mis colores'), h('div', { class: 'sw-grid' }, kit.colores.map((c) => h('button', { class: 'sw', style: { background: c }, title: 'Usar como fondo de página', onclick: () => act(() => { page().fondo = { color: c }; }) }))),
          h('p', { class: 'hint', text: 'Tus colores también aparecen en cada selector de color del panel derecho.' }),
          sec('Tipografía'), h('p', { class: 'kit-font', style: { fontFamily: Chispa.FONTS[kit.fuente] }, text: 'Aa — ' + App.FONT_NAMES[kit.fuente] }),
          kit.logo ? h('div', {}, sec('Logo'), h('img', { src: kit.logo, alt: 'Tu logo', class: 'kit-logo' }), h('button', { class: 'btn block', onclick: () => add({ type: 'image', w: 140, h: 80, src: kit.logo, alt: 'Logo', style: { radius: 0 } }) }, 'Añadir logo a esta página')) : '',
          h('button', { class: 'btn primary block', onclick: applyKit }, '✦ Aplicar mi marca a toda la creación'),
          h('p', { class: 'hint', text: 'Pone tu tipografía en toda la creación y tu logo en la esquina de cada página.' }));
      }
    }
  }
  function applyKit() {
    act(() => {
      C.tema = Object.assign({}, C.tema, { fuente: kit.fuente });
      C.paginas.forEach((p) => p.elementos.forEach((e) => { if (e.style && e.style.font) delete e.style.font; }));
      if (kit.logo) {
        const [W] = Chispa.sizeOf(C);
        C.paginas.forEach((p) => {
          p.elementos = p.elementos.filter((e) => !e.kitLogo);
          p.elementos.push({ id: uid(), type: 'image', kitLogo: true, x: W - 130, y: 16, w: 110, h: 50, src: kit.logo, alt: 'Logo', z: 999, style: { radius: 0 } });
        });
      }
    });
    App.toast('Marca aplicada ✦');
  }
  function newQuestion(modo) {
    const base = { type: 'question', w: 800, h: 400, style: { bg: '#ffffff', radius: 22, color: '#1E2A32', fontSize: 20, sombra: true }, q: { modo: modo, enunciado: '', opciones: [], puntos: 10, tiempo: 0 } };
    const q = base.q;
    if (modo === 'unica') { q.enunciado = '¿Cuál es la respuesta correcta?'; q.opciones = [{ t: 'Opción A', ok: true }, { t: 'Opción B' }, { t: 'Opción C' }, { t: 'Opción D' }]; }
    if (modo === 'multiple') { q.enunciado = 'Marca todas las correctas'; q.opciones = [{ t: 'Correcta 1', ok: true }, { t: 'Incorrecta' }, { t: 'Correcta 2', ok: true }]; }
    if (modo === 'vf') { q.enunciado = 'Escribe una afirmación'; q.vf = true; }
    if (modo === 'ordenar') { q.enunciado = 'Ordena los elementos'; q.opciones = [{ t: 'Primero' }, { t: 'Segundo' }, { t: 'Tercero' }]; }
    if (modo === 'huecos') { q.enunciado = 'Completa la frase'; q.texto = 'Madrid es la [capital] de España.'; }
    if (modo === 'corta') { q.enunciado = '¿Cuál es la respuesta?'; q.opciones = [{ t: 'respuesta' }]; }
    if (modo === 'encuesta') { q.enunciado = '¿Qué opinas?'; q.opciones = [{ t: 'Me encanta' }, { t: 'Está bien' }, { t: 'No me convence' }]; }
    return base;
  }

  /* ---------- páginas ---------- */
  function renderPages() {
    const p = els.pages; p.innerHTML = '';
    C.paginas.forEach((pg, i) => {
      const t = h('button', { class: 'pg' + (i === pageIdx ? ' on' : ''), 'aria-label': 'Página ' + (i + 1), 'aria-current': i === pageIdx ? 'true' : null, onclick: () => { pageIdx = i; selId = null; full(); } }, Chispa.thumb(C, i, 120), h('span', { class: 'pg-n', text: i + 1 }));
      p.append(t);
    });
    p.append(h('button', { class: 'pg add', title: 'Añadir página', 'aria-label': 'Añadir página', onclick: () => act(() => { C.paginas.splice(pageIdx + 1, 0, { id: uid(), fondo: clone(page().fondo || { color: '#ffffff' }), elementos: [], transicion: page().transicion || 'deslizar' }); pageIdx++; selId = null; }) }, '+'));
    const on = p.querySelector('.on'); if (on) on.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }

  /* ---------- panel de propiedades ---------- */
  function field(label, input, hint) { return h('label', { class: 'fld' }, h('span', { class: 'fld-l', text: label }), input, hint ? h('small', { text: hint }) : null); }
  function num(val, on, attrs) { const i = h('input', Object.assign({ type: 'number', class: 'inp', value: val }, attrs || {})); i.addEventListener('input', () => { if (i.value !== '') on(+i.value); }); return i; }
  function txtIn(val, on, ph, multi) { const i = h(multi ? 'textarea' : 'input', { class: 'inp', placeholder: ph || '', rows: multi ? 3 : null }); i.value = val || ''; i.addEventListener('input', () => on(i.value)); return i; }
  function select(val, opts, on) { const s = h('select', { class: 'inp' }, Object.keys(opts).map((k) => h('option', { value: k, selected: k === String(val) }, opts[k]))); s.addEventListener('change', () => on(s.value)); return s; }
  function colorInput(val, on) {
    const toHex = (v) => (/^#[0-9a-f]{6}$/i.test(v || '') ? v : /^#[0-9a-f]{3}$/i.test(v || '') ? '#' + v.slice(1).split('').map((c) => c + c).join('') : '#ffffff');
    const i = h('input', { type: 'color', value: toHex(val), class: 'col' });
    i.addEventListener('input', () => on(i.value));
    return i;
  }
  function colorRow(val, on) {
    const swatches = (kit ? kit.colores : []).concat(['#ffffff', '#15171C', '#2B59C3', '#FFE45C', '#C4321A']).slice(0, 9);
    const ci = colorInput(val, on);
    return h('div', { class: 'col-row' }, ci, swatches.map((c) => h('button', { class: 'sw xs', style: { background: c }, 'aria-label': 'Color ' + c, onclick: (e) => { e.preventDefault(); ci.value = c; checkpoint(); on(c); fieldDirty = false; } })));
  }
  function toggle(label, val, on) { const i = h('input', { type: 'checkbox', checked: !!val }); i.addEventListener('change', () => on(i.checked)); return h('label', { class: 'chk' }, i, label); }
  const group = (title, ...kids) => h('details', { class: 'grp', open: true }, h('summary', { text: title }), h('div', { class: 'grp-b' }, kids));

  function renderProps() {
    const p = els.props; p.innerHTML = '';
    const s = sel();
    if (!s) return renderPageProps(p);
    const st = s.style || (s.style = {});
    const NAMES = { text: 'Texto', shape: 'Forma', image: 'Imagen', button: 'Botón', icon: 'Icono', video: 'Vídeo', question: 'Pregunta', flip: 'Tarjeta que gira', timer: 'Temporizador' };
    p.append(h('div', { class: 'props-head' }, h('strong', { text: NAMES[s.type] || 'Elemento' }),
      h('div', { class: 'props-acts' },
        h('button', { class: 'icon-btn', title: 'Traer al frente', 'aria-label': 'Traer al frente', text: '⬆', onclick: () => act(() => { s.z = nextZ(); }) }),
        h('button', { class: 'icon-btn', title: 'Enviar al fondo', 'aria-label': 'Enviar al fondo', text: '⬇', onclick: () => act(() => { page().elementos.forEach((e) => { e.z = (e.z || 1) + 1; }); s.z = 1; }) }),
        h('button', { class: 'icon-btn', title: 'Duplicar (Ctrl+D)', 'aria-label': 'Duplicar', text: '⧉', onclick: duplicateSel }),
        h('button', { class: 'icon-btn danger', title: 'Borrar (Supr)', 'aria-label': 'Borrar elemento', text: '🗑', onclick: removeSel }))));

    /* contenido */
    const content = [];
    if (['text', 'shape', 'button'].includes(s.type)) content.push(field('Texto', txtIn(s.text, (v) => edit(() => { s.text = v; }), '', true)));
    if (s.type === 'icon') content.push(field('Icono (emoji)', txtIn(s.text, (v) => edit(() => { s.text = v; }))));
    if (s.type === 'image') {
      const fi = h('input', { type: 'file', accept: 'image/*', hidden: true });
      fi.addEventListener('change', async () => { if (fi.files[0]) { const src = await App.readImage(fi.files[0]); act(() => { s.src = src; }); } });
      content.push(h('button', { class: 'btn block sm', onclick: () => fi.click() }, 'Cambiar imagen'), fi);
    }
    if (s.type === 'video' && s.mp4) content.push(h('p', { class: 'hint', text: 'Clip del banco de vídeos: se reproduce solo, en bucle y sin sonido.' }));
    else if (s.type === 'video') content.push(field('Enlace del vídeo', txtIn(s.src, (v) => edit(() => { s.src = v; }), 'YouTube o Vimeo')));
    if (s.type === 'flip') content.push(field('Cara delantera', txtIn(s.frente, (v) => edit(() => { s.frente = v; }), '', true)), field('Cara trasera', txtIn(s.dorso, (v) => edit(() => { s.dorso = v; }), '', true)));
    if (s.type === 'timer') content.push(field('Segundos', num(s.segundos || 60, (v) => edit(() => { s.segundos = Math.max(1, v); }), { min: 1, max: 3600 })));
    if (content.length) p.append(group('Contenido', content));
    if (s.type === 'question') p.append(questionEditor(s));

    /* estilo */
    const style = [];
    if (s.type !== 'image' && s.type !== 'video') {
      if (s.type !== 'icon') style.push(field(s.type === 'flip' ? 'Color delantero' : 'Fondo', colorRow(st.bg, (v) => edit(() => { st.bg = v; }))));
      if (s.type === 'flip') style.push(field('Color trasero', colorRow(st.bg2, (v) => edit(() => { st.bg2 = v; }))));
      if (s.type === 'text' && st.bg) style.push(h('button', { class: 'link-btn', onclick: () => act(() => { delete st.bg; }) }, 'Quitar fondo'));
      if (!['shape'].includes(s.type) || s.text) style.push(field('Color del texto', colorRow(st.color || '#1E2A32', (v) => edit(() => { st.color = v; }))));
    }
    if (['text', 'shape', 'button', 'question', 'flip', 'timer'].includes(s.type)) {
      style.push(h('div', { class: 'row2' },
        field('Tamaño', num(st.fontSize || 22, (v) => edit(() => { st.fontSize = Math.max(8, v); }), { min: 8, max: 200 })),
        field('Tipografía', select(st.font || '', Object.assign({ '': 'La de la creación' }, App.FONT_NAMES), (v) => edit(() => { if (v) st.font = v; else delete st.font; })))),
      h('div', { class: 'row-btns' },
        h('button', { class: 'tg' + (st.bold ? ' on' : ''), title: 'Negrita', onclick: () => act(() => { st.bold = !st.bold; }) }, h('b', { text: 'N' })),
        h('button', { class: 'tg' + (st.italic ? ' on' : ''), title: 'Cursiva', onclick: () => act(() => { st.italic = !st.italic; }) }, h('i', { text: 'K' })),
        ['left', 'center', 'right'].map((a) => h('button', { class: 'tg' + ((st.align || (s.type === 'text' ? 'left' : 'center')) === a ? ' on' : ''), title: { left: 'Izquierda', center: 'Centro', right: 'Derecha' }[a], onclick: () => act(() => { st.align = a; }) }, { left: '⇤', center: '↔', right: '⇥' }[a]))));
    }
    if (!(s.type === 'shape' && s.forma === 'circulo') && s.type !== 'timer') style.push(field('Esquinas redondeadas', range(st.radius || 0, 0, 120, (v) => edit(() => { st.radius = v; }))));
    style.push(field('Opacidad', range(st.opacity == null ? 100 : Math.round(st.opacity * 100), 10, 100, (v) => edit(() => { st.opacity = v / 100; }))));
    style.push(h('div', { class: 'row2' }, toggle('Sombra', st.sombra, (v) => act(() => { st.sombra = v; })), toggle('Borde', st.borde, (v) => act(() => { st.borde = v ? 3 : 0; }))));
    p.append(group('Estilo', style));

    /* posición */
    p.append(group('Posición y tamaño',
      h('div', { class: 'row4' },
        field('X', num(s.x, (v) => edit(() => { s.x = v; }))), field('Y', num(s.y, (v) => edit(() => { s.y = v; }))),
        field('Ancho', num(s.w, (v) => edit(() => { s.w = Math.max(10, v); }))), field('Alto', num(s.h, (v) => edit(() => { s.h = Math.max(10, v); })))),
      field('Giro (grados)', range(s.rot || 0, -180, 180, (v) => edit(() => { s.rot = v; }))),
      h('button', { class: 'link-btn', onclick: () => { const [W, H] = Chispa.sizeOf(C); act(() => { s.x = Math.round(W / 2 - s.w / 2); s.y = Math.round(H / 2 - s.h / 2); }); } }, 'Centrar en la página')));

    /* interacción */
    if (s.type !== 'question') {
      const list = h('div', { class: 'acts' });
      (s.actions || []).forEach((a, i) => {
        const valor = [];
        if (a.tipo === 'tooltip') valor.push(txtIn(a.valor, (v) => edit(() => { a.valor = v; }), 'Texto de la etiqueta', true));
        if (a.tipo === 'ventana') valor.push(txtIn(a.titulo, (v) => edit(() => { a.titulo = v; }), 'Título de la ventana'), txtIn(a.valor, (v) => edit(() => { a.valor = v; }), 'Contenido', true));
        if (a.tipo === 'ir') valor.push(select(a.valor || '1', Object.fromEntries(C.paginas.map((_, k) => [String(k + 1), 'Página ' + (k + 1)])), (v) => edit(() => { a.valor = v; })));
        if (a.tipo === 'enlace') valor.push(txtIn(a.valor, (v) => edit(() => { a.valor = v; }), 'https://…'));
        list.append(h('div', { class: 'act' },
          h('div', { class: 'row2' },
            select(a.trigger || 'click', { click: 'Al pulsar', hover: 'Al pasar por encima' }, (v) => act(() => { a.trigger = v; })),
            select(a.tipo, ACCIONES, (v) => act(() => { a.tipo = v; if (v === 'ir') a.valor = '1'; }))),
          valor,
          h('button', { class: 'link-btn danger', onclick: () => act(() => { s.actions.splice(i, 1); }) }, 'Quitar interacción')));
      });
      p.append(group('⚡ Interacción', list, h('button', { class: 'btn sm block', onclick: () => act(() => { (s.actions || (s.actions = [])).push({ trigger: 'click', tipo: 'ventana', titulo: 'Título', valor: 'Escribe aquí el contenido.' }); }) }, '+ Añadir interacción')));
    }

    /* animación */
    const an = s.anim || {};
    p.append(group('Animación de entrada',
      h('div', { class: 'row2' },
        field('Efecto', select(an.tipo || 'ninguna', ANIMS, (v) => act(() => { s.anim = Object.assign({}, s.anim, { tipo: v }); }))),
        field('Retraso (s)', num(an.retraso || 0, (v) => edit(() => { s.anim = Object.assign({}, s.anim, { retraso: Math.max(0, v) }); }), { step: 0.1, min: 0, max: 10 })))));

    /* accesibilidad */
    p.append(group('♿ Accesibilidad', field(s.type === 'image' ? 'Descripción de la imagen' : 'Descripción para lectores de pantalla', txtIn(s.alt, (v) => edit(() => { s.alt = v; }), s.type === 'image' ? 'Ej.: Niña leyendo un libro en el parque' : 'Opcional', true), s.type === 'image' ? 'Obligatoria para que todo el mundo entienda la imagen.' : null)));
  }
  function range(val, min, max, on) {
    const out = h('output', { text: val });
    const i = h('input', { type: 'range', min: min, max: max, value: val, class: 'rng' });
    i.addEventListener('input', () => { out.textContent = i.value; on(+i.value); });
    return h('div', { class: 'rng-row' }, i, out);
  }

  function questionEditor(s) {
    const q = s.q;
    const kids = [];
    kids.push(field('Tipo', select(q.modo, QTYPES, (v) => act(() => { const nq = newQuestion(v).q; nq.enunciado = q.enunciado || nq.enunciado; nq.puntos = q.puntos; nq.tiempo = q.tiempo; s.q = nq; }))));
    kids.push(field('Pregunta', txtIn(q.enunciado, (v) => edit(() => { q.enunciado = v; }), 'Escribe la pregunta', true)));
    if (q.modo === 'vf') kids.push(field('Respuesta correcta', select(q.vf ? 'v' : 'f', { v: 'Verdadero', f: 'Falso' }, (v) => act(() => { q.vf = v === 'v'; }))));
    if (q.modo === 'huecos') kids.push(field('Texto con huecos', txtIn(q.texto, (v) => edit(() => { q.texto = v; }), '', true), 'Pon entre [corchetes] las palabras que hay que escribir. Varias válidas: [color|colour].'));
    if (['unica', 'multiple', 'ordenar', 'corta', 'encuesta'].includes(q.modo)) {
      const hint = { unica: 'Marca la correcta', multiple: 'Marca todas las correctas', ordenar: 'Escríbelas en el orden correcto: se mezclarán al jugar', corta: 'Respuestas que se aceptan (sin importar mayúsculas ni tildes)', encuesta: 'Opciones de la encuesta' }[q.modo];
      const list = h('div', { class: 'opts' });
      q.opciones.forEach((o, i) => {
        const mark = q.modo === 'unica' ? h('input', { type: 'radio', name: 'ok_' + s.id, checked: !!o.ok, 'aria-label': 'Correcta', onchange: () => act(() => { q.opciones.forEach((x, k) => { x.ok = k === i; }); }) })
          : q.modo === 'multiple' ? h('input', { type: 'checkbox', checked: !!o.ok, 'aria-label': 'Correcta', onchange: (e) => act(() => { o.ok = e.target.checked; }) }) : h('span', { class: 'opt-n', text: q.modo === 'ordenar' ? (i + 1) + '.' : '•' });
        list.append(h('div', { class: 'opt-row' }, mark, txtIn(o.t, (v) => edit(() => { o.t = v; }), 'Opción ' + (i + 1)), h('button', { class: 'icon-btn sm', 'aria-label': 'Quitar opción', text: '×', onclick: () => act(() => { q.opciones.splice(i, 1); }) })));
      });
      kids.push(h('div', { class: 'fld' }, h('span', { class: 'fld-l', text: hint }), list, q.opciones.length < 8 ? h('button', { class: 'link-btn', onclick: () => act(() => { q.opciones.push({ t: 'Nueva opción' }); }) }, '+ Añadir opción') : null));
    }
    if (q.modo !== 'encuesta') {
      kids.push(h('div', { class: 'row2' },
        field('Puntos', num(q.puntos || 0, (v) => edit(() => { q.puntos = Math.max(0, v); }), { min: 0, max: 1000 })),
        field('Tiempo (s)', num(q.tiempo || 0, (v) => edit(() => { q.tiempo = Math.max(0, v); }), { min: 0, max: 600 }), '0 = sin límite')));
      kids.push(field('Mensaje si acierta', txtIn(q.okMsg, (v) => edit(() => { q.okMsg = v; }), '¡Correcto! 🎉')));
      kids.push(field('Mensaje si falla', txtIn(q.koMsg, (v) => edit(() => { q.koMsg = v; }), 'No es correcto')));
    } else kids.push(field('Mensaje de agradecimiento', txtIn(q.okMsg, (v) => edit(() => { q.okMsg = v; }), '¡Gracias por tu respuesta!')));
    kids.push(h('button', { class: 'btn sm block', onclick: async () => { banco.unshift({ id: uid(), q: clone(q), fecha: Date.now() }); await DB.setSet('banco', banco); App.toast('Guardada en tu banco de preguntas 📚'); if (panel === 'preguntas') renderDrawer(); } }, '📚 Guardar en el banco de preguntas'));
    return group('Pregunta', kids);
  }

  function renderPageProps(p) {
    const pg = page();
    p.append(h('div', { class: 'props-head' }, h('strong', { text: 'Página ' + (pageIdx + 1) + ' de ' + C.paginas.length })),
      group('Página',
        h('div', { class: 'row-btns wrap' },
          h('button', { class: 'btn sm', onclick: () => act(() => { const c = clone(pg); c.id = uid(); c.elementos.forEach((e) => { e.id = uid(); }); C.paginas.splice(pageIdx + 1, 0, c); pageIdx++; }) }, '⧉ Duplicar'),
          h('button', { class: 'btn sm', disabled: pageIdx === 0, onclick: () => act(() => { const [x] = C.paginas.splice(pageIdx, 1); C.paginas.splice(pageIdx - 1, 0, x); pageIdx--; }) }, '← Mover'),
          h('button', { class: 'btn sm', disabled: pageIdx === C.paginas.length - 1, onclick: () => act(() => { const [x] = C.paginas.splice(pageIdx, 1); C.paginas.splice(pageIdx + 1, 0, x); pageIdx++; }) }, 'Mover →'),
          h('button', { class: 'btn sm danger', disabled: C.paginas.length < 2, onclick: () => App.confirm('¿Borrar la página ' + (pageIdx + 1) + '?', () => act(() => { C.paginas.splice(pageIdx, 1); pageIdx = Math.max(0, pageIdx - 1); })) }, '🗑 Borrar')),
        field('Transición al entrar', select(pg.transicion || 'fundido', TRANS, (v) => act(() => { pg.transicion = v; }))),
        h('button', { class: 'link-btn', onclick: () => act(() => { C.paginas.forEach((x) => { x.transicion = pg.transicion || 'fundido'; }); }) }, 'Usar esta transición en todas'),
        field('Color de fondo', colorRow((pg.fondo || {}).color || '#ffffff', (v) => edit(() => { pg.fondo = { color: v }; }, { pages: true })))),
      group('Creación',
        field('Formato', select(C.formato || '16:9', { '16:9': 'Horizontal 16:9', '9:16': 'Móvil 9:16', '1:1': 'Cuadrado 1:1' }, (v) => act(() => { C.formato = v; }))),
        field('Tipografía general', select((C.tema || {}).fuente || 'sistema', App.FONT_NAMES, (v) => act(() => { C.tema = Object.assign({}, C.tema, { fuente: v }); })))),
      h('div', { class: 'tips' }, h('strong', { text: 'Atajos' }), h('p', { text: 'Doble clic: editar texto · Supr: borrar · Ctrl+D: duplicar · Flechas: mover (Mayús = 10) · Mayús al redimensionar: mantener proporción · Alt: sin imán' })));
  }

  /* ---------- accesibilidad ---------- */
  function updA11yBadge() { if (!els.a11y) return; const n = A11y.check(C).length; const pill = els.a11y.querySelector('.pill'); pill.textContent = n; pill.className = 'pill ' + (n ? 'warn' : 'ok'); }
  function showA11y() {
    const issues = A11y.check(C);
    const body = issues.length ? h('ul', { class: 'a11y-list' }, issues.map((it) => h('li', {}, h('button', { class: 'a11y-item', onclick: () => { App.closeModal(); pageIdx = it.page; selId = it.elId; full(); } }, h('span', { class: 'a11y-ic', text: it.icon }), h('span', {}, h('strong', { text: it.msg }), h('small', { text: 'Página ' + (it.page + 1) + ' · ' + it.fix }))))))
      : h('div', { class: 'a11y-ok' }, h('div', { text: '✅', style: { fontSize: '48px' } }), h('p', { text: 'Todo en orden. Tu creación se puede leer bien, también con lectores de pantalla y con poca visión.' }));
    App.modal('♿ Revisión de accesibilidad', [h('p', { class: 'muted', text: 'Revisamos textos alternativos, contraste de colores, tamaño de letra y elementos interactivos sin descripción.' }), body]);
  }

  return { open, close };
})();

/* Revisión de accesibilidad: reglas simples y explicables */
const A11y = (() => {
  function hex(c) {
    if (!c || typeof c !== 'string') return null;
    let m = /^#([0-9a-f]{3})$/i.exec(c);
    if (m) c = '#' + m[1].split('').map((x) => x + x).join('');
    m = /^#([0-9a-f]{6})$/i.exec(c);
    if (m) { const n = parseInt(m[1], 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
    m = /^rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)$/i.exec(c);
    if (m && (m[4] == null || +m[4] > 0.8)) return [+m[1], +m[2], +m[3]];
    return null;
  }
  function lum(rgb) { const a = rgb.map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * a[0] + 0.7152 * a[1] + 0.0722 * a[2]; }
  function ratio(a, b) { const l1 = lum(a), l2 = lum(b); return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05); }
  function pageBg(p) { const f = p.fondo || {}; if (f.imagen) return null; if (f.gradiente) return hex(f.gradiente[0]); return hex(f.color || '#ffffff'); }
  /* color de la forma que queda justo debajo del centro del texto, si la hay */
  function under(p, e) {
    const cx = e.x + e.w / 2, cy = e.y + e.h / 2, list = p.elementos || [];
    const idx = list.indexOf(e);
    let best = null, bestZ = -Infinity;
    list.forEach((o, k) => {
      if (o === e || !['shape', 'button'].includes(o.type)) return;
      const z = (o.z || 1) * 10000 + k, ez = (e.z || 1) * 10000 + idx;
      if (z > ez) return;
      if (cx < o.x || cx > o.x + o.w || cy < o.y || cy > o.y + o.h) return;
      const c = hex((o.style || {}).bg);
      if (c && z > bestZ) { best = c; bestZ = z; }
    });
    return best;
  }
  function check(C) {
    const out = [];
    C.paginas.forEach((p, i) => {
      (p.elementos || []).forEach((e) => {
        const st = e.style || {};
        const push = (icon, msg, fix) => out.push({ page: i, elId: e.id, icon: icon, msg: msg, fix: fix });
        if (e.type === 'image' && !(e.alt || '').trim()) push('🖼️', 'Imagen sin descripción', 'Escribe qué muestra en «Accesibilidad».');
        if (e.type === 'video' && !(e.alt || '').trim()) push('🎬', 'Vídeo sin título', 'Añade una descripción en «Accesibilidad».');
        const hasText = (['text', 'button'].includes(e.type) && (e.text || '').trim()) || (e.type === 'shape' && (e.text || '').trim());
        if (hasText) {
          const fg = hex(st.color || '#1E2A32');
          const bg = hex(st.bg) || (e.type === 'text' ? (under(p, e) || pageBg(p)) : null);
          if (fg && bg) {
            const r = ratio(fg, bg), big = (st.fontSize || 22) >= 24 || ((st.fontSize || 22) >= 19 && st.bold);
            if (r < (big ? 3 : 4.5)) push('🌗', 'Poco contraste (' + r.toFixed(1) + ':1)', 'Oscurece el texto o aclara el fondo. Mínimo ' + (big ? '3' : '4,5') + ':1.');
          }
          if ((st.fontSize || 22) < 14) push('🔎', 'Texto muy pequeño (' + st.fontSize + ' px)', 'Usa al menos 14 px para que se lea bien.');
        }
        if (e.actions && e.actions.length && !hasText && !(e.alt || '').trim() && e.type !== 'image' && e.type !== 'icon') push('⚡', 'Elemento interactivo sin descripción', 'Escribe qué hace en «Accesibilidad».');
        if (e.type === 'question' && !(e.q && (e.q.enunciado || '').trim())) push('❓', 'Pregunta sin enunciado', 'Escribe la pregunta.');
      });
    });
    return out;
  }
  return { check: check, ratio: ratio, hex: hex };
})();
