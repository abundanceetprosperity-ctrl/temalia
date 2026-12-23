/* Temalia · apuntes.
   Lee un archivo de apuntes (.txt, .md, .docx, .pdf) en el propio navegador y lo deja con el formato de guion de Temalia:
   «# título», «## capítulo» y un párrafo por escena. El archivo no sale del dispositivo. */
const Apuntes = (() => {
  const MAX = 400 * 1024;      // tamaño máximo del archivo
  const MAX_CHARS = 60000;     // texto máximo que convertimos

  /* ---------- texto plano ---------- */
  async function leerTexto(file) {
    const buf = await file.arrayBuffer();
    try { return new TextDecoder('utf-8', { fatal: true }).decode(buf); }
    catch (e) { return new TextDecoder('windows-1252').decode(buf); }
  }

  /* ---------- .docx (un zip con XML dentro) ---------- */
  async function leerZip(buf, nombre) {
    const dv = new DataView(buf), u8 = new Uint8Array(buf);
    let eocd = -1;
    for (let i = buf.byteLength - 22; i >= Math.max(0, buf.byteLength - 70000); i--) { if (dv.getUint32(i, true) === 0x06054b50) { eocd = i; break; } }
    if (eocd < 0) throw new Error('zip');
    const n = dv.getUint16(eocd + 10, true);
    let p = dv.getUint32(eocd + 16, true);
    for (let k = 0; k < n; k++) {
      if (dv.getUint32(p, true) !== 0x02014b50) break;
      const metodo = dv.getUint16(p + 10, true), csize = dv.getUint32(p + 20, true);
      const ln = dv.getUint16(p + 28, true), le = dv.getUint16(p + 30, true), lc = dv.getUint16(p + 32, true), off = dv.getUint32(p + 42, true);
      const nom = new TextDecoder().decode(u8.subarray(p + 46, p + 46 + ln));
      p += 46 + ln + le + lc;
      if (nom !== nombre) continue;
      const lnl = dv.getUint16(off + 26, true), lel = dv.getUint16(off + 28, true);
      const datos = u8.subarray(off + 30 + lnl + lel, off + 30 + lnl + lel + csize);
      if (metodo === 0) return new TextDecoder().decode(datos);
      if (metodo !== 8) throw new Error('zip');
      const flujo = new Blob([datos]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
      return new Response(flujo).text();
    }
    throw new Error('zip');
  }

  async function leerDocx(file) {
    const xml = await leerZip(await file.arrayBuffer(), 'word/document.xml');
    const doc = new DOMParser().parseFromString(xml, 'application/xml');
    if (doc.getElementsByTagName('parsererror').length) throw new Error('xml');
    const out = [];
    const ps = doc.getElementsByTagName('w:p');
    for (let i = 0; i < ps.length; i++) {
      const p = ps[i];
      const st = p.getElementsByTagName('w:pStyle')[0];
      const estilo = st ? (st.getAttribute('w:val') || '') : '';
      let t = '';
      const walk = (n) => {
        for (let c = n.firstChild; c; c = c.nextSibling) {
          if (c.nodeType !== 1) continue;
          const nm = c.nodeName;
          if (nm === 'w:t') t += c.textContent;
          else if (nm === 'w:tab' || nm === 'w:br') t += ' ';
          else if (nm !== 'w:pPr' && nm !== 'w:rPr') walk(c);
        }
      };
      walk(p);
      t = t.replace(/\s+/g, ' ').trim();
      if (!t) { out.push(''); continue; }
      // «Título» del documento → título del guion; «Título 1, 2, 3…» → capítulos
      if (/^(title|t[ií]tulo|ttulo)$/i.test(estilo)) { out.push('# ' + t); continue; }
      if (/^(heading|t[ií]tulo|ttulo)\s*[1-9]/i.test(estilo)) { out.push('## ' + t); continue; }
      const lista = p.getElementsByTagName('w:numPr').length > 0 || /list|prrafo de lista|p.rrafo de lista/i.test(estilo);
      out.push(lista ? '- ' + t : t);
    }
    return out.join('\n');
  }

  /* ---------- .pdf (con pdf.js de Mozilla, en js/vendor/pdfjs, licencia Apache 2.0) ---------- */
  const MAX_PDF = 25 * 1024 * 1024;   // los PDF pesan más que el texto por las fuentes e imágenes
  const MAX_PAGINAS = 200;
  let pdfjsListo = null;
  const aviso = (msg) => Object.assign(new Error('pdf'), { corto: msg });

  function cargarPdfjs() {
    if (!pdfjsListo) {
      const base = new URL('js/vendor/pdfjs/', document.baseURI).href;
      pdfjsListo = import(base + 'pdf.min.mjs').then((m) => {
        m.GlobalWorkerOptions.workerSrc = base + 'pdf.worker.min.mjs';
        return m;
      }).catch((e) => { pdfjsListo = null; throw aviso('No he podido cargar el lector de PDF. Comprueba tu conexión y vuelve a probar.'); });
    }
    return pdfjsListo;
  }

  // las líneas de una página, en orden de lectura: {t, y, h, x0, x1}
  function lineasDePagina(items) {
    const out = [];
    let cur = null;
    const cierra = () => { if (cur && cur.t.trim()) { cur.t = cur.t.replace(/\s+/g, ' ').trim(); out.push(cur); } cur = null; };
    items.forEach((it) => {
      if (typeof it.str !== 'string') return;
      const x = it.transform[4], y = it.transform[5];
      const h = Math.abs(it.transform[3]) || Math.abs(it.transform[0]) || it.height || 10;
      if (cur && it.str.trim() && Math.abs(y - cur.y) > Math.max(2, Math.min(h, cur.h) * 0.6)) cierra();
      if (!cur) {
        if (!it.str.trim()) { if (it.hasEOL) cierra(); return; }
        cur = { t: '', y: y, h: h, x0: x, x1: x };
      }
      if (cur.t && it.str && !/\s$/.test(cur.t) && !/^\s/.test(it.str) && x - cur.x1 > h * 0.2) cur.t += ' ';
      cur.t += it.str;
      if (it.str.trim()) { cur.x1 = Math.max(cur.x1, x + (it.width || 0)); cur.h = Math.max(cur.h, h); }
      if (it.hasEOL) cierra();
    });
    cierra();
    return out;
  }

  async function leerPdf(file) {
    const pdfjs = await cargarPdfjs();
    const tarea = pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()), isEvalSupported: false, disableFontFace: true, stopAtErrors: false });
    const paginas = [];
    let letras = 0;
    try {
      let doc;
      try { doc = await tarea.promise; } catch (e) {
        if (e && e.name === 'PasswordException') throw aviso('Ese PDF tiene contraseña. Quítasela, o guárdalo como Word (.docx), y vuelve a subirlo.');
        throw e;
      }
      const nPag = Math.min(doc.numPages, MAX_PAGINAS);
      for (let i = 1; i <= nPag; i++) {
        const pg = await doc.getPage(i);
        const tc = await pg.getTextContent();
        const ls = lineasDePagina(tc.items);
        ls.forEach((l) => { letras += l.t.replace(/\s/g, '').length; });
        paginas.push(ls);
        pg.cleanup();
      }
    } finally { try { tarea.destroy(); } catch (e) { /* nada */ } }
    if (letras < 80) throw aviso('Este PDF parece escaneado (son fotos de las páginas) y no tiene texto que se pueda leer. Si tienes el tema en Word, súbelo así, o copia el texto y pégalo.');

    // fuera cabeceras, pies y números de página que se repiten en casi todas las hojas
    const clave = (t) => t.toLowerCase().replace(/\d+/g, '#').replace(/\s+/g, ' ').trim();
    const veces = {};
    paginas.forEach((ls) => {
      const bordes = new Set(ls.slice(0, 2).concat(ls.slice(-2)).map((l) => clave(l.t)));
      bordes.forEach((k) => { veces[k] = (veces[k] || 0) + 1; });
    });
    const repetida = (l, i, ls) => (i < 2 || i >= ls.length - 2) && paginas.length >= 3 && veces[clave(l.t)] >= Math.max(3, paginas.length * 0.4);
    // número de página: solo arriba o abajo del todo y con un valor que encaje (así «1978» no se pierde)
    const numPag = /^(p[áa]g(ina)?\.?\s*)?[-–—]?\s*(\d{1,4})\s*[-–—]?(\s*(de|\/)\s*\d{1,4})?$/i;
    const esNumPag = (l, i, ls) => { const m = numPag.exec(l.t); return !!m && (i === 0 || i === ls.length - 1) && Number(m[3]) <= paginas.length + 20; };
    const limpias = paginas.map((ls) => ls.filter((l, i) => !esNumPag(l, i, ls) && !repetida(l, i, ls)));

    // tamaño de letra del cuerpo (el más usado, contando letras)
    const peso = {};
    limpias.forEach((ls) => ls.forEach((l) => { const k = Math.round(l.h * 2) / 2; peso[k] = (peso[k] || 0) + l.t.length; }));
    const cuerpo = Number(Object.keys(peso).sort((a, b) => peso[b] - peso[a])[0]) || 10;
    const esTitulo = (l) => l.h >= cuerpo * 1.18 && l.t.length <= 140;
    const maxTit = Math.max.apply(null, limpias.flat().filter(esTitulo).map((l) => l.h).concat([0]));

    // une líneas en párrafos: un salto grande, o una línea corta que acaba en punto, cierra el párrafo
    const out = [];
    const PUNTO = /[.:!?…»”)]$/;
    let prev = null, iTit = -1, puestoH1 = false;
    limpias.forEach((ls) => {
      const derecha = Math.max.apply(null, ls.map((l) => l.x1).concat([0]));
      ls.forEach((l, i) => {
        l.der = derecha;
        const misma = i > 0 && ls[i - 1] === prev;
        if (esTitulo(l)) {
          // un título de varias líneas se queda en uno
          if (iTit >= 0 && misma && Math.abs(prev.h - l.h) < 1) { out[iTit] += ' ' + l.t; prev = l; return; }
          const marca = !puestoH1 && l.h >= maxTit - 0.5 && !out.some((x) => x.trim()) ? '# ' : '## ';
          if (marca === '# ') puestoH1 = true;
          out.push('', marca + l.t, '');
          iTit = out.length - 2; prev = l; return;
        }
        iTit = -1;
        if (prev && !esTitulo(prev)) {
          const corta = prev.x1 < prev.der * 0.82 && PUNTO.test(prev.t);
          const salto = misma ? prev.y - l.y : 0;
          const rompe = misma ? (salto > prev.h * 1.75 || salto < 0 || corta) : corta; // entre páginas, solo si el párrafo acabó antes del margen
          if (rompe) out.push('');
          const k = out.length - 1, ult = out[k];
          if (!rompe && ult) {
            // palabra partida con guion al final de la línea
            if (/[a-záéíóúñü]-$/i.test(ult) && /^[a-záéíóúñü]/.test(l.t)) { out[k] = ult.slice(0, -1) + l.t; prev = l; return; }
            // una pregunta tipo test va en una sola línea, y lo que empieza en minúscula sigue la línea anterior
            const seguida = /^\?\s/.test(ult) && !/^\?/.test(l.t) && prev.x1 >= prev.der * 0.82;
            if (seguida || /^[a-záéíóúñü|,;)]/.test(l.t)) { out[k] = ult + ' ' + l.t; prev = l; return; }
          }
        }
        out.push(l.t);
        prev = l;
      });
    });
    return out.join('\n').replace(/\n{3,}/g, '\n\n');
  }

  /* ---------- dejarlo con formato de guion ---------- */
  const FIN = /[.!?…:;,)]$/;
  const esItem = (l) => /^\s*([-•*–—·▪●○]|\d{1,2}[.)])\s+\S/.test(l);
  const sinItem = (l) => l.replace(/^\s*([-•*–—·▪●○]|\d{1,2}[.)])\s+/, '').trim();
  const pareceTitulo = (l) => {
    const t = l.trim();
    return t.length >= 3 && t.length <= 70 && !FIN.test(t) && !/^[a-zñáéíóú]/.test(t) && t.split(/\s+/).length <= 9;
  };

  function aGuion(texto) {
    let t = String(texto || '').replace(/\r/g, '').replace(/ /g, ' ').replace(/[ \t]+/g, ' ');
    if (t.length > MAX_CHARS) t = t.slice(0, MAX_CHARS);
    const lineas = t.split('\n').map((l) => l.trim());
    const tieneMarcas = lineas.some((l) => /^#{1,3}\s+\S/.test(l));
    const bloques = [];          // {tipo:'h1'|'h2'|'p'|'q', t}
    let buf = [], items = [];
    const cierraP = () => { if (buf.length) { bloques.push({ tipo: 'p', t: buf.join(' ').replace(/\s+/g, ' ').trim() }); buf = []; } };
    const cierraL = () => {
      if (!items.length) return;
      bloques.push({ tipo: 'p', t: items.map((x) => (FIN.test(x) ? x : x + '.')).join(' ') });
      items = [];
    };
    lineas.forEach((l, i) => {
      if (!l) { cierraP(); cierraL(); return; }
      const m = /^(#{1,3})\s+(.+)$/.exec(l);
      if (m) { cierraP(); cierraL(); bloques.push({ tipo: m[1].length === 1 ? 'h1' : 'h2', t: m[2].trim() }); return; }
      if (/^\?\s*\S/.test(l)) { cierraP(); cierraL(); bloques.push({ tipo: 'q', t: l }); return; }
      if (esItem(l)) {
        // «1. Introducción» seguido de texto normal es un epígrafe numerado, no una lista
        const sig = lineas.slice(i + 1).find((x) => x);
        if (!tieneMarcas && !items.length && !buf.length && /^\s*\d{1,2}[.)]/.test(l) && pareceTitulo(sinItem(l)) && sig && !esItem(sig) && sig.length > l.length) {
          cierraP(); bloques.push({ tipo: 'h2', t: sinItem(l) }); return;
        }
        cierraP(); items.push(sinItem(l)); return;
      }
      cierraL();
      // sin marcas: una línea corta y sin punto, seguida de texto, es un título
      if (!tieneMarcas && pareceTitulo(l) && !buf.length) {
        const sig = lineas.slice(i + 1).find((x) => x);
        if (sig && (sig.length > l.length || esItem(sig))) { bloques.push({ tipo: 'h2', t: l.replace(/^(tema|cap[ií]tulo|unidad)\s+\d+\s*[:.\-–]\s*/i, '').replace(/^\d+[.)]\s*/, '') }); return; }
      }
      buf.push(l);
    });
    cierraP(); cierraL();

    // un único título al principio pasa a ser el título del guion
    if (!bloques.some((b) => b.tipo === 'h1')) {
      const k = bloques.findIndex((b) => b.tipo === 'h2');
      const hay = bloques.filter((b) => b.tipo === 'h2').length;
      if (k === 0 && hay >= 2 && bloques[1] && bloques[1].tipo === 'h2') bloques[0].tipo = 'h1'; // título seguido de más títulos
      else if (k === 0 && hay >= 3) bloques[0].tipo = 'h1';
    }

    // los párrafos larguísimos se parten por frases para que no queden diapositivas enormes
    const salida = [];
    bloques.forEach((b) => {
      if (b.tipo === 'h1') salida.push('# ' + b.t);
      else if (b.tipo === 'h2') salida.push('## ' + b.t);
      else if (b.tipo === 'q') salida.push(b.t);
      else if (b.t.length > 600) {
        const fr = b.t.match(/[^.!?]+[.!?]+\s*|[^.!?]+$/g) || [b.t];
        let cur = '';
        fr.forEach((f) => { if ((cur + f).length > 420 && cur) { salida.push(cur.trim()); cur = f; } else cur += f; });
        if (cur.trim()) salida.push(cur.trim());
      } else salida.push(b.t);
    });
    return salida.join('\n\n').trim();
  }

  /* ---------- API ---------- */
  async function leer(file) {
    if (!file) throw new Error('vacio');
    const nom = (file.name || '').toLowerCase();
    const esPdf = /\.pdf$/.test(nom) || file.type === 'application/pdf';
    if (esPdf && file.size > MAX_PDF) throw Object.assign(new Error('grande'), { corto: 'Ese PDF es muy grande. Prueba con uno de menos de 25 MB, o súbelo por partes.' });
    if (!esPdf && file.size > MAX) throw Object.assign(new Error('grande'), { corto: 'Ese archivo es muy grande. Prueba con uno de menos de 400 KB (unas 80 páginas de texto).' });
    let crudo;
    if (/\.(doc|odt|rtf|pages)$/.test(nom)) throw Object.assign(new Error('formato'), { corto: 'Ese formato aún no se lee. Guárdalo como Word (.docx), PDF o texto (.txt).' });
    try {
      crudo = esPdf ? await leerPdf(file) : /\.docx$/.test(nom) ? await leerDocx(file) : await leerTexto(file);
    } catch (e) {
      if (e && e.corto) throw e;
      console.warn('Temalia: no se pudo leer el archivo', e);
      throw Object.assign(new Error('lectura'), { corto: 'No he podido leer ese archivo. Comprueba que no esté dañado o protegido con contraseña.' });
    }
    const guion = aGuion(crudo);
    if (guion.replace(/[#\s]/g, '').length < 20) throw Object.assign(new Error('sin-texto'), { corto: 'No he encontrado texto en ese archivo.' });
    return { texto: guion, truncado: crudo.length > MAX_CHARS, nombre: file.name };
  }

  return { leer: leer, aGuion: aGuion, ACEPTA: '.txt,.md,.markdown,.docx,.pdf,text/plain,text/markdown,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document' };
})();
