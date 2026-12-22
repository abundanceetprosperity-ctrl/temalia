/* Temalia · banco de fotos y vídeos (Pexels y Pixabay).
   Cada persona pega sus claves gratuitas; se guardan solo en su navegador y nunca viajan en las copias. */
const Medios = (() => {
  const h = Chispa.h;
  let keys = { pexels: '', pixabay: '' };
  let cargadas = false;

  async function cargar() {
    if (cargadas) return keys;
    try { keys = Object.assign(keys, await DB.getSet('medios', {})); } catch (e) { /* nada */ }
    cargadas = true;
    return keys;
  }
  async function guardar() { try { await DB.setSet('medios', { pexels: keys.pexels, pixabay: keys.pixabay }); } catch (e) { /* nada */ } }
  const hayClave = () => !!(keys.pexels || keys.pixabay);

  async function getJson(url, headers) {
    const r = await fetch(url, headers ? { headers: headers } : undefined);
    if (!r.ok) throw new Error(r.status === 401 || r.status === 403 ? 'clave' : 'http ' + r.status);
    return r.json();
  }

  async function pexels(q, tipo, n) {
    const H = { Authorization: keys.pexels };
    if (tipo === 'video') {
      const d = await getJson('https://api.pexels.com/videos/search?per_page=' + n + '&orientation=landscape&query=' + encodeURIComponent(q), H);
      return (d.videos || []).map((v) => {
        const fs = (v.video_files || []).filter((f) => f.file_type === 'video/mp4' && f.width && f.width <= 1920).sort((a, b) => Math.abs(a.width - 1280) - Math.abs(b.width - 1280));
        return fs[0] ? { tipo: 'video', thumb: v.image, src: fs[0].link, poster: v.image, autor: (v.user && v.user.name) || 'Pexels', enlace: v.url, fuente: 'Pexels' } : null;
      }).filter(Boolean);
    }
    const d = await getJson('https://api.pexels.com/v1/search?per_page=' + n + '&orientation=landscape&locale=es-ES&query=' + encodeURIComponent(q), H);
    return (d.photos || []).map((p) => ({ tipo: 'foto', thumb: p.src.medium, src: p.src.large2x || p.src.large, autor: p.photographer, enlace: p.url, fuente: 'Pexels', alt: p.alt || '' }));
  }

  async function pixabay(q, tipo, n) {
    if (tipo === 'video') {
      const d = await getJson('https://pixabay.com/api/videos/?key=' + encodeURIComponent(keys.pixabay) + '&per_page=' + Math.max(3, n) + '&lang=es&q=' + encodeURIComponent(q));
      return (d.hits || []).map((v) => {
        const f = (v.videos && (v.videos.medium || v.videos.small || v.videos.large)) || null;
        const th = v.picture_id ? 'https://i.vimeocdn.com/video/' + v.picture_id + '_640x360.jpg' : '';
        return f && f.url ? { tipo: 'video', thumb: th, src: f.url, poster: th, autor: v.user, enlace: v.pageURL, fuente: 'Pixabay' } : null;
      }).filter(Boolean);
    }
    const d = await getJson('https://pixabay.com/api/?key=' + encodeURIComponent(keys.pixabay) + '&image_type=photo&orientation=horizontal&safesearch=true&per_page=' + Math.max(3, n) + '&lang=es&q=' + encodeURIComponent(q));
    return (d.hits || []).map((p) => ({ tipo: 'foto', thumb: p.webformatURL, src: p.largeImageURL || p.webformatURL, autor: p.user, enlace: p.pageURL, fuente: 'Pixabay', alt: p.tags || '' }));
  }

  const https = (u) => (u || '').replace(/^http:\/\//, 'https://');
  // DOMParser crea un documento inerte: ni siquiera carga imágenes ni ejecuta nada del texto que viene de fuera
  const sinHtml = (t) => (new DOMParser().parseFromString(String(t || ''), 'text/html').body.textContent || '').trim();

  /* NASA: imágenes y vídeos de dominio público en su mayoría. Sin clave. */
  async function nasa(q, tipo, n) {
    const d = await getJson('https://images-api.nasa.gov/search?page_size=' + n + '&media_type=' + (tipo === 'video' ? 'video' : 'image') + '&q=' + encodeURIComponent(q));
    const its = ((d.collection && d.collection.items) || []).filter((i) => i.data && i.data[0] && i.links && i.links[0]).slice(0, n);
    const aut = (m) => m.photographer || m.secondary_creator || m.center || 'NASA';
    if (tipo !== 'video') return its.map((i) => { const m = i.data[0]; const th = https(i.links[0].href); return { tipo: 'foto', thumb: th, src: th.replace('~thumb', '~medium'), autor: aut(m), enlace: 'https://images.nasa.gov/details/' + encodeURIComponent(m.nasa_id), fuente: 'NASA', alt: m.title || '' }; });
    const vs = await Promise.all(its.map(async (i) => {
      const m = i.data[0];
      try {
        const a = await getJson('https://images-api.nasa.gov/asset/' + encodeURIComponent(m.nasa_id));
        const mp4 = ((a.collection && a.collection.items) || []).map((x) => https(x.href)).filter((u) => /\.mp4$/i.test(u));
        const f = ['~medium', '~mobile', '~small', '~large'].map((k) => mp4.find((u) => u.indexOf(k) > -1)).find(Boolean) || mp4[0];
        const th = https(i.links[0].href);
        return f ? { tipo: 'video', thumb: th, src: f, poster: th, autor: aut(m), enlace: 'https://images.nasa.gov/details/' + encodeURIComponent(m.nasa_id), fuente: 'NASA', alt: m.title || '' } : null;
      } catch (e) { return null; }
    }));
    return vs.filter(Boolean);
  }

  /* Wikimedia Commons: millones de ficheros libres. Sin clave. Los vídeos son .webm. */
  async function wikimedia(q, tipo, n) {
    const v = tipo === 'video';
    const d = await getJson('https://commons.wikimedia.org/w/api.php?action=query&format=json&origin=*&generator=search&gsrnamespace=6&gsrlimit=' + n +
      '&gsrsearch=' + encodeURIComponent(q + (v ? ' filetype:video' : ' filetype:bitmap')) +
      '&prop=' + (v ? 'videoinfo&viprop=' : 'imageinfo&iiprop=') + 'url%7Cmime%7Cextmetadata' + (v ? '&viurlwidth=1280' : '&iiurlwidth=1280'));
    return Object.values((d.query && d.query.pages) || {}).sort((a, b) => (a.index || 0) - (b.index || 0)).map((p) => {
      const i = (p.videoinfo || p.imageinfo || [])[0];
      if (!i) return null;
      const md = i.extmetadata || {};
      const art = sinHtml(md.Artist && md.Artist.value).slice(0, 60) || 'Wikimedia Commons';
      const lic = (md.LicenseShortName && md.LicenseShortName.value) || '';
      const autor = art + (lic ? ' (' + lic + ')' : '');
      const alt = sinHtml(md.ImageDescription && md.ImageDescription.value).slice(0, 120) || p.title.replace(/^File:/, '');
      if (v) return /^video\//.test(i.mime) ? { tipo: 'video', thumb: https(i.thumburl || ''), src: https(i.url), poster: https(i.thumburl || ''), autor: autor, enlace: i.descriptionurl, fuente: 'Wikimedia', alt: alt } : null;
      return /^image\/(jpeg|png|webp|gif)/.test(i.mime) ? { tipo: 'foto', thumb: https(i.thumburl || i.url), src: https(i.thumburl || i.url), autor: autor, enlace: i.descriptionurl, fuente: 'Wikimedia', alt: alt } : null;
    }).filter(Boolean);
  }

  /* Openverse: fotos con licencia abierta de muchos sitios. Sin clave. Solo fotos. */
  async function openverse(q, tipo, n) {
    if (tipo === 'video') return [];
    const d = await getJson('https://api.openverse.org/v1/images/?mature=false&page_size=' + n + '&q=' + encodeURIComponent(q));
    return (d.results || []).map((p) => ({ tipo: 'foto', thumb: p.thumbnail || p.url, src: https(p.url), autor: (p.creator || 'Autor desconocido') + (p.license ? ' (CC ' + p.license.toUpperCase() + (p.license_version ? ' ' + p.license_version : '') + ')' : ''), enlace: p.foreign_landing_url, fuente: 'Openverse', alt: p.title || '' }));
  }

  const BANCOS = {
    pexels: { nombre: 'Pexels', clave: 'pexels', f: pexels },
    pixabay: { nombre: 'Pixabay', clave: 'pixabay', f: pixabay },
    nasa: { nombre: 'NASA', f: nasa },
    wikimedia: { nombre: 'Wikimedia', f: wikimedia },
    openverse: { nombre: 'Openverse', f: openverse }
  };

  /* Busca en los bancos. fuente: 'todos' (los de clave que tengas + los libres) o el nombre de uno. */
  async function buscar(q, tipo, fuente, n) {
    await cargar();
    n = n || 12;
    const ids = (fuente && BANCOS[fuente]) ? [fuente] : Object.keys(BANCOS);
    const jobs = [];
    ids.forEach((id) => {
      const b = BANCOS[id];
      if (b.clave && !keys[b.clave]) return;
      jobs.push(b.f(q, tipo, n).catch((e) => { throw Object.assign(new Error(b.nombre + ': ' + e.message), { prov: b.nombre }); }));
    });
    if (!jobs.length) throw new Error('sin-clave');
    const res = await Promise.allSettled(jobs);
    const listas = res.filter((r) => r.status === 'fulfilled').map((r) => r.value);
    if (!listas.length) throw res[0].reason;
    // alternar los resultados de los distintos bancos para que haya variedad
    const out = [];
    for (let i = 0; i < n * ids.length; i++) listas.forEach((l) => { if (l[i]) out.push(l[i]); });
    return out.slice(0, n);
  }

  /* Convierte un resultado en un elemento de Temalia (a pantalla completa o en caja). */
  function elemento(it, o) {
    o = o || {};
    const w = o.w || 560, hh = o.h || 315;
    const base = { w: w, h: hh, x: o.x, y: o.y, alt: (it.alt ? it.alt + '. ' : '') + (it.tipo === 'video' ? 'Vídeo' : 'Foto') + ' de ' + it.autor + ' en ' + it.fuente, style: { radius: o.radius == null ? 12 : o.radius } };
    if (o.z != null) base.z = o.z;
    if (it.tipo === 'video') return Object.assign(base, { type: 'video', mp4: it.src, poster: it.poster || '', src: '' });
    return Object.assign(base, { type: 'image', src: it.src });
  }
  const credito = (it) => it.fuente + ' · ' + it.autor;

  /* Pixabay no permite enlazar sus fotos para siempre: hay que descargarlas.
     Al elegir una foto de Pixabay se baja, se reduce y se guarda dentro de la creación.
     Los vídeos de Pixabay sí se pueden incrustar. El resto de bancos permite usar su enlace. */
  async function preparar(it) {
    if (!it || it.fuente !== 'Pixabay' || it.tipo !== 'foto' || /^data:/.test(it.src)) return it;
    const r = await fetch(it.src);
    if (!r.ok) throw new Error('descarga');
    const bmp = await createImageBitmap(await r.blob());
    const k = Math.min(1, 1280 / Math.max(bmp.width, bmp.height));
    const c = document.createElement('canvas');
    c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
    c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
    return Object.assign({}, it, { src: c.toDataURL('image/jpeg', 0.82) });
  }

  /* Ventana de búsqueda. onPick(item) se llama al elegir un resultado. */
  async function abrir(onPick, opts) {
    opts = opts || {};
    await cargar();
    const tipoSel = h('select', { class: 'inp', 'aria-label': 'Tipo' }, h('option', { value: 'foto', text: '🖼️ Fotos' }), h('option', { value: 'video', text: '🎬 Vídeos' }));
    if (opts.tipo) tipoSel.value = opts.tipo;
    const fuenteSel = h('select', { class: 'inp', 'aria-label': 'Banco' }, h('option', { value: 'todos', text: 'Todos los bancos' }), h('option', { value: 'pexels', text: 'Pexels (clave)' }), h('option', { value: 'pixabay', text: 'Pixabay (clave)' }), h('option', { value: 'nasa', text: 'NASA' }), h('option', { value: 'wikimedia', text: 'Wikimedia' }), h('option', { value: 'openverse', text: 'Openverse (solo fotos)' }));
    const q = h('input', { class: 'inp', type: 'search', placeholder: 'Qué quieres buscar: nubes, oficina, playa…', 'aria-label': 'Búsqueda', value: opts.q || '' });
    const out = h('div', { class: 'med-grid', role: 'list' });
    const msg = h('p', { class: 'small', role: 'status', 'aria-live': 'polite' });
    const kp = h('input', { class: 'inp', type: 'password', placeholder: 'Clave de Pexels', value: keys.pexels || '', 'aria-label': 'Clave de Pexels', autocomplete: 'off' });
    const kx = h('input', { class: 'inp', type: 'password', placeholder: 'Clave de Pixabay', value: keys.pixabay || '', 'aria-label': 'Clave de Pixabay', autocomplete: 'off' });
    const saveKeys = () => { keys.pexels = kp.value.trim(); keys.pixabay = kx.value.trim(); guardar(); };
    kp.addEventListener('change', saveKeys); kx.addEventListener('change', saveKeys);
    const claves = h('details', { class: 'med-keys' },
      h('summary', { text: '🔑 Claves opcionales de Pexels y Pixabay (solo se guardan en tu navegador)' }),
      h('p', { class: 'small' }, 'NASA, Wikimedia y Openverse funcionan sin clave. Pexels y Pixabay dan una clave gratis: ', h('a', { href: 'https://www.pexels.com/api/', target: '_blank', rel: 'noopener', text: 'Pexels' }), ' · ', h('a', { href: 'https://pixabay.com/api/docs/', target: '_blank', rel: 'noopener', text: 'Pixabay' }), '.'), kp, kx);
    const go = async () => {
      saveKeys();
      if (!q.value.trim()) return;
      out.innerHTML = '';
      msg.textContent = 'Buscando…';
      try {
        const res = await buscar(q.value.trim(), tipoSel.value, fuenteSel.value, 12);
        msg.textContent = res.length ? res.length + ' resultados. Pulsa uno para usarlo (el crédito se añade solo).' : 'No he encontrado nada. Prueba con otra palabra, mejor en inglés (o con otro banco).';
        res.forEach((it) => out.append(h('button', { class: 'med-it', role: 'listitem', title: 'Usar este ' + (it.tipo === 'video' ? 'vídeo' : 'foto'), onclick: async () => {
          App.closeModal();
          try { onPick(await preparar(it)); } catch (e) { App.toast('No he podido descargar esa foto de Pixabay. Prueba con otra o con otro banco.', 5200); }
        } },
          h('img', { src: it.thumb, alt: '', loading: 'lazy' }), h('span', { class: 'med-cr', text: (it.tipo === 'video' ? '🎬 ' : '') + credito(it) }))));
      } catch (e) {
        if (e.message === 'sin-clave') { claves.open = true; msg.textContent = 'Ese banco necesita una clave gratuita: pégala abajo, o elige NASA, Wikimedia u Openverse, que no la piden.'; return; }
        msg.textContent = /clave/.test(e.message) ? 'Esa clave no ha funcionado. Revísala.' : 'No he podido conectar con el banco (' + e.message + '). Dentro de una página de Claude las búsquedas pueden estar bloqueadas; en tu propia web funcionan.';
      }
    };
    q.addEventListener('keydown', (e) => { if (e.key === 'Enter') go(); });
    App.modal('Buscar foto o vídeo', h('div', { class: 'med' },
      h('div', { class: 'med-bar' }, q, tipoSel, fuenteSel, h('button', { class: 'btn primary', onclick: go }, 'Buscar')), msg, out, claves), { wide: true });
    setTimeout(() => q.focus(), 50);
  }

  return { abrir: abrir, buscar: buscar, elemento: elemento, credito: credito, preparar: preparar, cargar: cargar, hayClave: hayClave };
})();
