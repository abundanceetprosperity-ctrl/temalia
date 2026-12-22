/* Temalia · apuntes.
   Lee un archivo de apuntes (.txt, .md, .docx) en el propio navegador y lo deja con el formato de guion de Temalia:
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
      if (esItem(l)) { cierraP(); items.push(sinItem(l)); return; }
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
    if (file.size > MAX) throw Object.assign(new Error('grande'), { corto: 'Ese archivo es muy grande. Prueba con uno de menos de 400 KB (unas 80 páginas de texto).' });
    let crudo;
    if (/\.pdf$/.test(nom)) throw Object.assign(new Error('pdf'), { corto: 'Los PDF todavía no se leen. Guárdalo como Word (.docx) o texto (.txt), o copia el texto y pégalo.' });
    if (/\.(doc|odt|rtf|pages)$/.test(nom)) throw Object.assign(new Error('formato'), { corto: 'Ese formato aún no se lee. Guárdalo como Word (.docx) o texto (.txt).' });
    try {
      crudo = /\.docx$/.test(nom) ? await leerDocx(file) : await leerTexto(file);
    } catch (e) {
      throw Object.assign(new Error('lectura'), { corto: 'No he podido leer ese archivo. Comprueba que no esté dañado o protegido con contraseña.' });
    }
    const guion = aGuion(crudo);
    if (guion.replace(/[#\s]/g, '').length < 20) throw Object.assign(new Error('sin-texto'), { corto: 'No he encontrado texto en ese archivo.' });
    return { texto: guion, truncado: crudo.length > MAX_CHARS, nombre: file.name };
  }

  return { leer: leer, aGuion: aGuion, ACEPTA: '.txt,.md,.markdown,.docx,text/plain,text/markdown,application/vnd.openxmlformats-officedocument.wordprocessingml.document' };
})();
