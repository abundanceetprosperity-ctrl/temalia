/* Temalia · del tema a la lección.
   Convierte un tema escrito con epígrafes (líneas «## Epígrafe», párrafos = partes)
   en una lección: portada, epígrafes, una diapositiva por parte, preguntas tipo test y un repaso con huecos. */
const Guion = (() => {
  const C = { teal: '#15171C', teal2: '#2A2D36', coral: '#FFE45C', coralD: '#2B59C3', coralD2: '#1F47A6', sand: '#FFFCF0', ink: '#15171C', sun: '#FFE45C', mist: '#EEF0F5', white: '#ffffff' };
  const uid = () => Math.random().toString(36).slice(2, 10);
  const WPM = 150;

  function palabras(t) { return (String(t).match(/\S+/g) || []).length; }

  /* Parte un párrafo en escenas de unas pocas frases. */
  function trocear(par, modo) {
    const frases = (par.match(/[^.!?¡¿…]+[.!?…]+["»”)]*|[^.!?]+$/g) || [par]).map((s) => s.trim()).filter(Boolean);
    if (modo === 'parrafo') return [par.trim()];
    const max = modo === 'frase' ? 1 : 2;
    const out = [];
    for (let i = 0; i < frases.length; i += max) out.push(frases.slice(i, i + max).join(' '));
    return out;
  }

  /* «? ¿Pregunta? | opción | *correcta | opción» */
  function pregunta(linea) {
    const partes = linea.replace(/^\?\s*/, '').split('|').map((x) => x.trim()).filter(Boolean);
    if (partes.length < 3) return null;
    const ops = partes.slice(1).map((t) => ({ t: t.replace(/^\*\s*/, ''), ok: /^\*/.test(t) }));
    if (!ops.some((o) => o.ok)) return null;
    return { enunciado: partes[0], opciones: ops };
  }

  function escenasDe(texto, modo) { return parse(texto, modo).caps.reduce((a, c) => a.concat(c.escenas), []); }

  /* Palabras para buscar una foto o vídeo de una escena. */
  const VACIAS = new Set('porque cuando entonces también durante mientras aunque sobre hasta desde donde cada todos todas estas estos esas esos nuestro nuestra puede pueden hacer tiene tienen será están había'.split(' '));
  function consulta(escena, tema) {
    const ps = (escena.match(/[A-Za-zÁÉÍÓÚÜÑáéíóúüñ]{5,}/g) || []).filter((w) => !VACIAS.has(w.toLowerCase())).sort((a, b) => b.length - a.length).slice(0, 2);
    return ((tema ? tema + ' ' : '') + ps.join(' ')).trim() || tema || 'naturaleza';
  }

  function parse(texto, modo) {
    const lineas = String(texto || '').replace(/\r/g, '').split('\n');
    let titulo = '';
    const caps = [{ nombre: '', escenas: [] }];
    const preguntas = [];
    let buf = [];
    const flush = () => {
      if (!buf.length) return;
      const par = buf.join(' ').replace(/\s+/g, ' ').trim();
      buf = [];
      if (par) trocear(par, modo).forEach((e) => caps[caps.length - 1].escenas.push(e));
    };
    lineas.forEach((l) => {
      const t = l.trim();
      if (/^#\s+/.test(t) && !/^##/.test(t)) { flush(); if (!titulo) titulo = t.replace(/^#\s+/, ''); return; }
      if (/^\?/.test(t)) { flush(); const q = pregunta(t); if (q) preguntas.push(q); return; }
      if (/^##\s*/.test(t)) { flush(); caps.push({ nombre: t.replace(/^##\s*/, ''), escenas: [] }); return; }
      if (!t) { flush(); return; }
      buf.push(t);
    });
    flush();
    const limpios = caps.filter((c) => c.escenas.length || c.nombre);
    return { titulo: titulo, caps: limpios, preguntas: preguntas };
  }

  /* Elige una palabra con peso para esconderla en un hueco. */
  function hueco(frase) {
    const ps = (frase.match(/[A-Za-zÁÉÍÓÚÜÑáéíóúüñ]{6,}/g) || []);
    if (!ps.length) return null;
    const w = ps.sort((a, b) => b.length - a.length)[0];
    return { w: w, texto: frase.replace(w, '[' + w + ']') };
  }

  function fuente(len) { return len < 70 ? 40 : len < 130 ? 32 : len < 210 ? 26 : 22; }

  function build(texto, opts) {
    opts = opts || {};
    const modo = opts.modo || 'frases';
    const g = parse(texto, modo);
    const total = g.caps.reduce((a, c) => a + c.escenas.length, 0);
    if (!total) return null;
    const palabrasTot = palabras(texto);
    const mins = Math.max(1, Math.round(palabrasTot / WPM));
    const titulo = opts.titulo || g.titulo || 'Mi tema';
    let n = 0;
    const eid = () => 'g' + (++n) + uid();
    const txt = (text, x, y, w, h, s) => ({ id: eid(), type: 'text', x: x, y: y, w: w, h: h, text: text, style: Object.assign({ fontSize: 22, color: C.ink }, s || {}) });
    const shape = (x, y, w, h, bg, s) => ({ id: eid(), type: 'shape', forma: 'rect', x: x, y: y, w: w, h: h, style: Object.assign({ bg: bg, radius: 18 }, s || {}) });
    const circ = (x, y, d, bg) => ({ id: eid(), type: 'shape', forma: 'circulo', x: x, y: y, w: d, h: d, style: { bg: bg } });
    const btn = (text, x, y, w, bg, color, actions) => ({ id: eid(), type: 'button', x: x, y: y, w: w, h: 52, text: text, style: { bg: bg, color: color, radius: 999, fontSize: 20, bold: true }, actions: actions || [{ trigger: 'click', tipo: 'siguiente' }] });
    const next = (label) => btn(label || 'Siguiente →', 750, 466, 170, C.coralD, C.white);
    const back = () => btn('← Anterior', 40, 466, 160, C.mist, C.teal, [{ trigger: 'click', tipo: 'anterior' }]);
    const pag = (fondo, elementos, tr) => ({ id: uid(), fondo: fondo, elementos: elementos, transicion: tr || 'deslizar' });
    const paginas = [];

    paginas.push(pag({ gradiente: [C.teal, C.teal2] }, [
      circ(690, -90, 380, C.coral), circ(820, 380, 150, C.sun),
      txt('TEMA PARA ESTUDIAR', 70, 110, 520, 30, { color: C.sun, bold: true, fontSize: 18 }),
      txt(titulo, 66, 150, 620, 190, { color: C.white, bold: true, fontSize: titulo.length > 28 ? 52 : 66, font: 'redonda', lineHeight: 1.05 }),
      txt(total + ' partes · ' + g.caps.filter((c) => c.nombre).length + ' epígrafes · unos ' + mins + ' min de lectura', 70, 360, 560, 36, { color: C.mist, fontSize: 22 }),
      btn('Empezar →', 70, 420, 190, C.coralD, C.white)
    ], 'fundido'));

    let k = 0, cap = 0;
    const escenas = [];
    g.caps.forEach((c) => {
      if (c.nombre) {
        cap++;
        paginas.push(pag({ gradiente: [C.coralD, C.coralD2] }, [
          txt('EPÍGRAFE ' + cap, 80, 170, 600, 30, { color: C.white, bold: true, fontSize: 20 }),
          Object.assign(txt(c.nombre, 76, 210, 800, 150, { color: C.white, bold: true, fontSize: c.nombre.length > 30 ? 48 : 64, font: 'redonda', lineHeight: 1.05 }), { rol: 'capitulo' }),
          back(), next()
        ], 'zoom'));
      }
      c.escenas.forEach((e) => {
        k++;
        escenas.push(e);
        const med = opts.medios && opts.medios[k - 1];
        if (med) {
          const f2 = e.length < 90 ? 30 : e.length < 170 ? 26 : 22;
          const banda = e.length < 90 ? 120 : e.length < 170 ? 150 : 190;
          const m = Object.assign(opts.elemento(med, { x: 0, y: 0, w: 960, h: 540, radius: 0 }), { id: eid() });
          const cr = opts.credito(med);
          paginas.push(pag({ color: C.ink }, [
            m,
            shape(0, 0, 960, banda, C.teal, { radius: 0 }),
            Object.assign(txt(e, 36, 14, 888, banda - 28, { color: C.white, fontSize: f2, bold: true, lineHeight: 1.25 }), { rol: 'escena' }),
            txt('Parte ' + k + ' de ' + total + (c.nombre ? ' · ' + c.nombre : ''), 36, banda + 8, 420, 26, { color: C.white, fontSize: 14, bold: true, bg: C.ink })
          ].concat(cr ? [Object.assign(shape(20, 500, 560, 26, C.ink, { radius: 8, color: C.white, fontSize: 14 }), { text: cr }, /^https:\/\//.test(med.enlace || '') ? { actions: [{ trigger: 'click', tipo: 'enlace', valor: med.enlace }] } : {})] : [], [back(), next()]), 'fundido'));
          return;
        }
        const claro = k % 2 === 1;
        const f = fuente(e.length);
        paginas.push(pag({ color: claro ? C.sand : C.white }, [
          shape(0, 0, 14, 540, claro ? C.coralD : C.teal, { radius: 0 }),
          txt('Parte ' + k + ' de ' + total + (c.nombre ? ' · ' + c.nombre : ''), 70, 44, 780, 28, { color: C.teal, bold: true, fontSize: 17 }),
          Object.assign(txt(e, 70, 100, 820, 330, { color: C.ink, fontSize: f, lineHeight: 1.35 }), { rol: 'escena' }),
          back(), next()
        ], k % 3 === 0 ? 'fundido' : 'deslizar'));
      });
    });

    if (g.preguntas.length) {
      paginas.push(pag({ gradiente: [C.coralD, C.coralD2] }, [
        txt('TEST', 80, 170, 600, 30, { color: C.white, bold: true, fontSize: 20 }),
        txt('Preguntas tipo test', 76, 210, 800, 150, { color: C.white, bold: true, fontSize: 58, font: 'redonda', lineHeight: 1.05 }),
        back(), next('Empezar →')
      ], 'zoom'));
      g.preguntas.forEach((p, i) => {
        const multi = p.opciones.filter((o) => o.ok).length > 1;
        const qEl = { id: eid(), type: 'question', x: 80, y: 96, w: 800, h: 400, style: { bg: C.white, radius: 22, color: C.ink, fontSize: 22, sombra: true }, q: { modo: multi ? 'multiple' : 'unica', enunciado: p.enunciado, opciones: p.opciones, puntos: 10, tiempo: 0 } };
        paginas.push(pag({ color: C.sand }, [qEl, i === g.preguntas.length - 1 && opts.repaso === false ? next('Terminar ✓') : next()]));
      });
    }
    if (opts.repaso !== false) {
      const cand = escenas.map((e) => ({ e: e, h: hueco(e) })).filter((x) => x.h && x.e.length > 40 && x.e.length < 260);
      const paso = Math.max(1, Math.floor(cand.length / 3));
      const elegidas = [];
      for (let i = 0; i < cand.length && elegidas.length < 3; i += paso) elegidas.push(cand[i]);
      const preguntas = elegidas.map((x) => ({
        id: eid(), type: 'question', x: 80, y: 96, w: 800, h: 400,
        style: { bg: C.white, radius: 22, color: C.ink, fontSize: 22, sombra: true },
        q: { modo: 'huecos', enunciado: 'Completa la frase del tema', opciones: [], texto: x.h.texto, puntos: 10, tiempo: 0 }
      }));
      preguntas.forEach((q, i) => paginas.push(pag({ color: C.sand }, [q, i === preguntas.length - 1 ? next('Terminar ✓') : next()])));
    }

    paginas.push(pag({ gradiente: [C.teal, C.teal2] }, [
      txt('¡Tema terminado! 🎉', 60, 160, 840, 90, { color: C.white, bold: true, fontSize: 60, align: 'center', font: 'redonda' }),
      txt('Ahora repásalo en el modo estudio: escúchalo, practica con tarjetas, haz el simulacro y el examen oral.', 140, 270, 680, 90, { color: C.mist, fontSize: 24, align: 'center' }),
      btn('Celebrar', 390, 390, 180, C.coralD, C.white, [{ trigger: 'click', tipo: 'confeti' }])
    ], 'zoom'));

    return { id: uid(), titulo: titulo, formato: '16:9', tema: { fuente: 'redonda' }, carpeta: '', creada: Date.now(), actualizada: Date.now(), paginas: paginas, _resumen: { escenas: total, capitulos: cap, minutos: mins } };
  }

  /* Temas de ejemplo. Texto comprobado con la Constitución Española de 1978; las preguntas solo usan lo que dice el texto. */
  const TEMAS = [
    { id: 'ce-preliminar', titulo: 'La Constitución de 1978: Título Preliminar', resumen: 'Elaboración, estructura y artículos 1 a 9.', texto: [
      '# La Constitución de 1978: Título Preliminar',
      '',
      '## Elaboración y estructura',
      'Las Cortes Generales aprobaron la Constitución el 31 de octubre de 1978. El pueblo español la ratificó en referéndum el 6 de diciembre de 1978.',
      'El Rey la sancionó el 27 de diciembre y se publicó en el Boletín Oficial del Estado el 29 de diciembre de 1978. Entró en vigor ese mismo día.',
      'Tiene un preámbulo, un título preliminar y diez títulos, con 169 artículos. Se completa con cuatro disposiciones adicionales, nueve transitorias, una derogatoria y una final.',
      '',
      '## Artículo 1: el Estado y sus valores',
      'Según el artículo 1, España se constituye en un Estado social y democrático de Derecho. Propugna como valores superiores de su ordenamiento jurídico la libertad, la justicia, la igualdad y el pluralismo político.',
      'La soberanía nacional reside en el pueblo español, del que emanan los poderes del Estado. La forma política del Estado español es la Monarquía parlamentaria.',
      '',
      '## Artículos 2 a 5: unidad, lenguas, bandera y capital',
      'El artículo 2 dice que la Constitución se fundamenta en la indisoluble unidad de la Nación española. Reconoce y garantiza el derecho a la autonomía de las nacionalidades y regiones que la integran y la solidaridad entre todas ellas.',
      'El artículo 3 establece que el castellano es la lengua española oficial del Estado. Todos los españoles tienen el deber de conocerla y el derecho a usarla. Las demás lenguas españolas son también oficiales en sus Comunidades Autónomas, de acuerdo con sus Estatutos.',
      'El artículo 4 regula la bandera de España: tres franjas horizontales, roja, amarilla y roja, siendo la amarilla de doble anchura que cada una de las rojas. El artículo 5 fija la capital del Estado en la villa de Madrid.',
      '',
      '## Artículos 6 a 9: partidos, sindicatos, Fuerzas Armadas y legalidad',
      'El artículo 6 dice que los partidos políticos expresan el pluralismo político, concurren a la formación y manifestación de la voluntad popular y son instrumento fundamental para la participación política.',
      'El artículo 7 señala que los sindicatos de trabajadores y las asociaciones empresariales contribuyen a la defensa y promoción de los intereses económicos y sociales que les son propios.',
      'Según el artículo 8, las Fuerzas Armadas están constituidas por el Ejército de Tierra, la Armada y el Ejército del Aire. Tienen como misión garantizar la soberanía e independencia de España, defender su integridad territorial y el ordenamiento constitucional.',
      'El artículo 9 dice que los ciudadanos y los poderes públicos están sujetos a la Constitución y al resto del ordenamiento jurídico. Su apartado 3 garantiza el principio de legalidad, la jerarquía normativa, la publicidad de las normas, la seguridad jurídica y la interdicción de la arbitrariedad de los poderes públicos, entre otros principios.',
      '',
      '? ¿Qué día se ratificó la Constitución en referéndum? | 31 de octubre de 1978 | *6 de diciembre de 1978 | 27 de diciembre de 1978 | 29 de diciembre de 1978',
      '? ¿Cuántos artículos tiene la Constitución? | 159 | *169 | 179 | 196',
      '? Según el artículo 1, ¿cuál de estos NO es un valor superior del ordenamiento jurídico? | La libertad | La justicia | *La solidaridad | El pluralismo político',
      '? ¿Cuál es la forma política del Estado español? | República federal | *Monarquía parlamentaria | Monarquía absoluta | República presidencialista',
      '? ¿Qué artículo regula la bandera de España? | El artículo 2 | El artículo 3 | *El artículo 4 | El artículo 5',
      '? ¿Qué garantiza el artículo 9.3, entre otros principios? | La indisoluble unidad de la Nación | *La interdicción de la arbitrariedad de los poderes públicos | La oficialidad del castellano | La misión de las Fuerzas Armadas'
    ].join('\n') },
    { id: 'ce-corona', titulo: 'La Corona: Título II de la Constitución', resumen: 'El Rey, la sucesión, sus funciones y el refrendo.', texto: [
      '# La Corona: Título II de la Constitución',
      '',
      '## El Rey, Jefe del Estado',
      'El Título II de la Constitución regula la Corona en los artículos 56 a 65. Según el artículo 56, el Rey es el Jefe del Estado, símbolo de su unidad y permanencia.',
      'El Rey arbitra y modera el funcionamiento regular de las instituciones. Asume la más alta representación del Estado español en las relaciones internacionales.',
      'La persona del Rey es inviolable y no está sujeta a responsabilidad. Sus actos están siempre refrendados y, sin ese refrendo, carecen de validez.',
      '',
      '## La sucesión',
      'El artículo 57 establece que la Corona de España es hereditaria en los sucesores de Don Juan Carlos I de Borbón. La sucesión sigue el orden regular de primogenitura y representación.',
      'Siempre se prefiere la línea anterior a las posteriores. En la misma línea, el grado más próximo al más remoto. En el mismo grado, el varón a la mujer, y en el mismo sexo, la persona de más edad a la de menos.',
      'El Príncipe heredero tiene la dignidad de Príncipe de Asturias desde su nacimiento o desde que se produzca el hecho que origine el llamamiento.',
      '',
      '## Funciones del Rey',
      'El artículo 62 enumera las funciones del Rey. Entre ellas están sancionar y promulgar las leyes, convocar y disolver las Cortes Generales y convocar elecciones, y convocar a referéndum en los casos previstos en la Constitución.',
      'También le corresponde proponer el candidato a Presidente del Gobierno, nombrar y separar a los miembros del Gobierno a propuesta de su Presidente y el mando supremo de las Fuerzas Armadas.',
      'El Rey ejerce el derecho de gracia con arreglo a la ley, que no podrá autorizar indultos generales.',
      '',
      '## El refrendo',
      'Según el artículo 64, los actos del Rey son refrendados por el Presidente del Gobierno y, en su caso, por los Ministros competentes.',
      'La propuesta y el nombramiento del Presidente del Gobierno, y la disolución prevista en el artículo 99, son refrendados por el Presidente del Congreso. De los actos del Rey son responsables las personas que los refrenden.',
      '',
      '? ¿Qué artículos de la Constitución regulan la Corona? | Del 1 al 9 | *Del 56 al 65 | Del 66 al 96 | Del 97 al 107',
      '? Según el artículo 56, la persona del Rey… | Responde ante las Cortes Generales | *Es inviolable y no está sujeta a responsabilidad | Responde ante el Gobierno | Es elegida por el Congreso',
      '? ¿Qué dignidad tiene el Príncipe heredero? | Duque de Madrid | *Príncipe de Asturias | Infante de España',
      '? ¿Quién refrenda la propuesta y el nombramiento del Presidente del Gobierno? | El Presidente del Senado | *El Presidente del Congreso | El Ministro de Justicia | El Presidente del Tribunal Constitucional',
      '? Según el artículo 62, el derecho de gracia… | Permite indultos generales | *No puede autorizar indultos generales | Lo ejerce el Gobierno sin el Rey | No aparece en la Constitución'
    ].join('\n') }
  ];
  const EJEMPLO = TEMAS[0].texto;

  return { parse: parse, build: build, escenasDe: escenasDe, consulta: consulta, EJEMPLO: EJEMPLO, TEMAS: TEMAS };
})();
