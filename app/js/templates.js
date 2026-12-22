/* Temalia · plantillas propias (clase, empresa y eventos). Lienzo 960 × 540. */
const PLANTILLAS = (() => {
  let n = 0;
  const id = () => 'e' + (++n);
  const C = { teal: '#0F5257', teal2: '#17707A', coral: '#FF6B4A', sand: '#FFF6EC', ink: '#1E2A32', sun: '#FFC94A', mist: '#E6EFEF', white: '#ffffff', plum: '#5B3A6E', sky: '#3FB8AF', rose: '#F25C8A', night: '#14212B', coralD: '#D14124' };

  const txt = (text, x, y, w, h, s, extra) => Object.assign({ id: id(), type: 'text', x: x, y: y, w: w, h: h, text: text, style: Object.assign({ fontSize: 22, color: C.ink }, s || {}) }, extra || {});
  const title = (text, x, y, w, h, s) => txt(text, x, y, w, h, Object.assign({ fontSize: 52, bold: true, font: 'redonda', lineHeight: 1.05 }, s || {}));
  const box = (x, y, w, h, bg, s, extra) => Object.assign({ id: id(), type: 'shape', forma: 'rect', x: x, y: y, w: w, h: h, style: Object.assign({ bg: bg, radius: 18 }, s || {}) }, extra || {});
  const circ = (x, y, d, bg, extra) => Object.assign({ id: id(), type: 'shape', forma: 'circulo', x: x, y: y, w: d, h: d, style: { bg: bg } }, extra || {});
  const icon = (e, x, y, size, extra) => Object.assign({ id: id(), type: 'icon', x: x, y: y, w: size, h: size, text: e, style: {} }, extra || {});
  const btn = (text, x, y, w, h, bg, color, actions, s) => ({ id: id(), type: 'button', x: x, y: y, w: w, h: h, text: text, style: Object.assign({ bg: bg, color: color, radius: 999, fontSize: 20, bold: true }, s || {}), actions: actions || [] });
  const next = (x, y, label) => btn(label || 'Siguiente →', x || 760, y || 460, 170, 52, C.coralD, C.white, [{ trigger: 'click', tipo: 'siguiente' }]);
  const q = (modo, enunciado, opciones, extra, box) => Object.assign({ id: id(), type: 'question', x: 80, y: 96, w: 800, h: 400, style: { bg: C.white, radius: 22, color: C.ink, fontSize: 20, sombra: true }, q: Object.assign({ modo: modo, enunciado: enunciado, opciones: opciones || [], puntos: 10, tiempo: 0 }, extra || {}) }, box || {});
  const o = (t, ok) => ({ t: t, ok: !!ok });
  const flip = (fr, dr, x, y, w, h, bg, bg2) => ({ id: id(), type: 'flip', x: x, y: y, w: w, h: h, frente: fr, dorso: dr, style: { bg: bg, bg2: bg2, fontSize: 26, bold: true, radius: 18 } });
  const timer = (s, x, y, d, bg, color) => ({ id: id(), type: 'timer', x: x, y: y, w: d, h: d, segundos: s, style: { bg: bg || C.teal, color: color || C.white, fontSize: 26 } });
  const tip = (t) => [{ trigger: 'hover', tipo: 'tooltip', valor: t }];
  const win = (titulo, t) => [{ trigger: 'click', tipo: 'ventana', titulo: titulo, valor: t }];
  const anim = (el, tipo, retraso) => Object.assign(el, { anim: { tipo: tipo, retraso: retraso || 0 } });
  const page = (fondo, elementos, transicion) => ({ id: 'p' + (++n), fondo: fondo, elementos: elementos, transicion: transicion || 'deslizar' });
  const mk = (pid, nombre, uso, tipo, desc, paginas, fuente) => ({ id: pid, nombre: nombre, uso: uso, tipo: tipo, desc: desc, creacion: { formato: '16:9', tema: { fuente: fuente || 'sistema' }, paginas: paginas } });

  const list = [];

  /* ===== CLASE ===== */
  list.push(mk('leccion-visual', 'Lección visual', 'clase', 'presentacion', 'Explica un tema en 4 pantallas con ventanas de ampliación.', [
    page({ gradiente: [C.teal, C.teal2] }, [
      circ(700, -80, 360, C.coral, { style: { bg: C.coral, opacity: .9 } }),
      circ(820, 360, 160, C.sun),
      anim(icon('🌍', 700, 120, 180), 'rebote', .2),
      anim(txt('UNIDAD 3', 70, 120, 300, 30, { color: C.sun, bold: true, fontSize: 18 }), 'aparecer'),
      anim(title('El ciclo\ndel agua', 66, 160, 560, 150, { color: C.white, fontSize: 68 }), 'subir', .1),
      anim(txt('Descubre cómo viaja el agua por el planeta.', 70, 330, 520, 60, { color: C.mist, fontSize: 22 }), 'subir', .3),
      next(70, 420, 'Empezar →')
    ], 'fundido'),
    page({ color: C.sand }, [
      title('4 etapas', 60, 40, 600, 70, { color: C.teal, fontSize: 44 }),
      txt('Pulsa cada tarjeta para saber más', 62, 104, 600, 30, { fontSize: 18, color: C.teal2 }),
      anim(box(60, 170, 195, 240, C.white, { sombra: true }, { text: '☀️\nEvaporación', style: { bg: C.white, radius: 20, sombra: true, fontSize: 22, bold: true, color: C.ink }, actions: win('Evaporación', 'El sol calienta el agua de mares y ríos, que se convierte en vapor y sube a la atmósfera.') }), 'subir', 0),
      anim(box(275, 170, 195, 240, C.white, {}, { text: '☁️\nCondensación', style: { bg: C.white, radius: 20, sombra: true, fontSize: 22, bold: true, color: C.ink }, actions: win('Condensación', 'Al subir, el vapor se enfría y forma pequeñas gotas: así nacen las nubes.') }), 'subir', .15),
      anim(box(490, 170, 195, 240, C.white, {}, { text: '🌧️\nPrecipitación', style: { bg: C.white, radius: 20, sombra: true, fontSize: 22, bold: true, color: C.ink }, actions: win('Precipitación', 'Cuando las gotas pesan demasiado caen en forma de lluvia, nieve o granizo.') }), 'subir', .3),
      anim(box(705, 170, 195, 240, C.white, {}, { text: '🏞️\nRecogida', style: { bg: C.white, radius: 20, sombra: true, fontSize: 22, bold: true, color: C.ink }, actions: win('Recogida', 'El agua vuelve a ríos, lagos, mares y acuíferos. ¡Y el ciclo empieza otra vez!') }), 'subir', .45),
      next()
    ]),
    page({ color: C.white }, [
      box(0, 0, 360, 540, C.teal, { radius: 0 }),
      anim(icon('💡', 120, 150, 120), 'zoom'),
      txt('¿Sabías que…?', 40, 300, 290, 50, { color: C.sun, fontSize: 30, bold: true, align: 'center' }),
      anim(txt('El 97 % del agua del planeta es salada. Solo un 1 % es agua dulce que podemos usar fácilmente.', 420, 140, 480, 200, { fontSize: 30, color: C.ink, lineHeight: 1.3 }), 'izquierda', .2),
      next()
    ]),
    page({ gradiente: [C.coralD, '#E8512F'] }, [
      title('¡Lo tienes! 🎉', 60, 150, 840, 90, { color: C.white, align: 'center', fontSize: 64 }),
      txt('Ahora explica el ciclo del agua a alguien de tu casa.', 120, 260, 720, 60, { color: C.white, align: 'center', fontSize: 26 }),
      btn('Celebrar', 390, 360, 180, 56, C.teal, C.white, [{ trigger: 'click', tipo: 'confeti' }])
    ], 'zoom')
  ], 'redonda'));

  list.push(mk('quiz-repaso', 'Quiz de repaso', 'clase', 'cuestionario', 'Cinco preguntas variadas con puntuación final.', [
    page({ gradiente: [C.plum, C.teal] }, [
      anim(icon('🧠', 400, 70, 160), 'rebote'),
      title('Quiz de repaso', 80, 250, 800, 80, { color: C.white, align: 'center', fontSize: 58 }),
      txt('5 preguntas · 10 puntos cada una', 80, 330, 800, 40, { color: C.mist, align: 'center' }),
      next(395, 400, '¡Vamos!')
    ], 'fundido'),
    page({ color: C.sand }, [q('unica', '¿Cuál es el planeta más grande del sistema solar?', [o('Saturno'), o('Júpiter', true), o('Neptuno'), o('La Tierra')]), next(760, 470)]),
    page({ color: C.sand }, [q('vf', 'La Luna tiene luz propia.', [], { vf: false, koMsg: 'No: la Luna refleja la luz del Sol.' }), next(760, 470)]),
    page({ color: C.sand }, [q('multiple', '¿Cuáles de estos son mamíferos?', [o('Delfín', true), o('Tiburón'), o('Murciélago', true), o('Pingüino')]), next(760, 470)]),
    page({ color: C.sand }, [q('ordenar', 'Ordena de menor a mayor', [o('Átomo'), o('Célula'), o('Órgano'), o('Organismo')]), next(760, 470)]),
    page({ color: C.sand }, [q('huecos', 'Completa la frase', [], { texto: 'El agua hierve a [100] grados y se congela a [0] grados.' }), next(760, 470, 'Terminar ✓')])
  ], 'redonda'));

  list.push(mk('imagen-interactiva', 'Imagen interactiva: el cuerpo', 'clase', 'imagen', 'Puntos que se iluminan y explican cada parte.', [
    page({ gradiente: ['#E9F6F4', '#FFF6EC'] }, [
      title('Explora el cuerpo humano', 40, 30, 600, 60, { color: C.teal, fontSize: 38 }),
      txt('Pasa el ratón o pulsa en los puntos amarillos', 42, 86, 600, 30, { fontSize: 18, color: C.teal2 }),
      icon('🧍', 330, 120, 400),
      circ(512, 150, 44, 'rgba(255,201,74,.35)', { alt: 'Cerebro', actions: tip('🧠 Cerebro: controla todo el cuerpo y guarda tus recuerdos.') }),
      circ(500, 250, 44, 'rgba(255,201,74,.35)', { alt: 'Corazón', actions: tip('❤️ Corazón: bombea la sangre unas 100.000 veces al día.') }),
      circ(560, 300, 44, 'rgba(255,201,74,.35)', { alt: 'Estómago', actions: tip('🍎 Estómago: empieza a digerir lo que comes.') }),
      circ(470, 420, 44, 'rgba(255,201,74,.35)', { alt: 'Rodilla', actions: tip('🦵 Rodilla: la articulación más grande del cuerpo.') }),
      box(700, 380, 220, 120, C.teal, {}, { text: '¿Listo? Haz el reto', style: { bg: C.teal, color: C.white, radius: 18, fontSize: 20, bold: true }, actions: [{ trigger: 'click', tipo: 'siguiente' }] })
    ]),
    page({ color: C.sand }, [q('unica', '¿Qué órgano bombea la sangre?', [o('El estómago'), o('El corazón', true), o('El cerebro')])])
  ]));

  list.push(mk('tarjetas-vocabulario', 'Tarjetas de vocabulario', 'clase', 'tarjetas', 'Tarjetas que giran: palabra delante, significado detrás.', [
    page({ color: C.teal }, [
      title('Vocabulary · Food', 60, 36, 840, 60, { color: C.white, fontSize: 40 }),
      txt('Pulsa cada tarjeta para darle la vuelta', 62, 96, 600, 30, { color: C.mist, fontSize: 18 }),
      flip('🍎\napple', 'manzana', 60, 160, 190, 150, C.coral, C.sun),
      flip('🍞\nbread', 'pan', 280, 160, 190, 150, C.coral, C.sun),
      flip('🧀\ncheese', 'queso', 500, 160, 190, 150, C.coral, C.sun),
      flip('🥚\negg', 'huevo', 720, 160, 190, 150, C.coral, C.sun),
      flip('🥛\nmilk', 'leche', 170, 340, 190, 150, C.sky, C.sun),
      flip('🍚\nrice', 'arroz', 390, 340, 190, 150, C.sky, C.sun),
      flip('🐟\nfish', 'pescado', 610, 340, 190, 150, C.sky, C.sun)
    ], 'fundido'),
    page({ color: C.sand }, [q('corta', '¿Cómo se dice «queso» en inglés?', [o('cheese')]), next(760, 470, 'Terminar ✓')])
  ], 'redonda'));

  /* ===== EMPRESA ===== */
  list.push(mk('bienvenida-equipo', 'Bienvenida al equipo', 'empresa', 'presentacion', 'Onboarding claro: quiénes somos, cómo trabajamos y primeros pasos.', [
    page({ color: C.night }, [
      box(0, 470, 960, 70, C.coral, { radius: 0 }),
      anim(txt('ONBOARDING', 70, 120, 400, 30, { color: C.sun, bold: true, fontSize: 18 }), 'aparecer'),
      anim(title('¡Bienvenida,\nbienvenido!', 66, 160, 600, 160, { color: C.white, fontSize: 64 }), 'subir', .1),
      anim(txt('Todo lo que necesitas para tu primera semana.', 70, 340, 600, 40, { color: C.mist }), 'subir', .25),
      anim(icon('👋', 700, 130, 200), 'rebote', .3),
      next(720, 400, 'Empezar →')
    ], 'fundido'),
    page({ color: C.white }, [
      title('Nuestros valores', 60, 40, 700, 60, { color: C.teal, fontSize: 42 }),
      anim(box(60, 140, 260, 260, C.mist, {}, { text: '🤝\nConfianza\n\nDecimos lo que pensamos con respeto.', style: { bg: C.mist, radius: 22, fontSize: 20, color: C.ink } }), 'subir'),
      anim(box(350, 140, 260, 260, C.mist, {}, { text: '🚀\nIniciativa\n\nSi ves algo que mejorar, propónlo.', style: { bg: C.mist, radius: 22, fontSize: 20, color: C.ink } }), 'subir', .15),
      anim(box(640, 140, 260, 260, C.mist, {}, { text: '🌱\nAprendizaje\n\nPreguntar es parte del trabajo.', style: { bg: C.mist, radius: 22, fontSize: 20, color: C.ink } }), 'subir', .3),
      next()
    ]),
    page({ color: C.sand }, [
      title('Tu primera semana', 60, 40, 700, 60, { color: C.teal, fontSize: 42 }),
      box(60, 130, 840, 70, C.white, {}, { text: '📅 Lunes — Bienvenida y accesos', style: { bg: C.white, radius: 16, fontSize: 22, color: C.ink, sombra: true }, actions: win('Lunes', 'Recoge tu portátil, configura el correo y conoce a tu equipo a las 10:00.') }),
      box(60, 215, 840, 70, C.white, {}, { text: '🧭 Martes — Herramientas y procesos', style: { bg: C.white, radius: 16, fontSize: 22, color: C.ink, sombra: true }, actions: win('Martes', 'Sesión de 1 hora sobre las herramientas internas y cómo pedimos ayuda.') }),
      box(60, 300, 840, 70, C.white, {}, { text: '☕ Miércoles — Café con tu mentor', style: { bg: C.white, radius: 16, fontSize: 22, color: C.ink, sombra: true }, actions: win('Miércoles', 'Tu mentor te acompañará los primeros 3 meses. Pregunta sin miedo.') }),
      box(60, 385, 840, 70, C.white, {}, { text: '🎯 Viernes — Tu primer objetivo', style: { bg: C.white, radius: 16, fontSize: 22, color: C.ink, sombra: true }, actions: win('Viernes', 'Acordarás con tu responsable un objetivo pequeño para tu primer mes.') }),
      next(760, 470)
    ]),
    page({ gradiente: [C.teal, C.sky] }, [
      title('¿Dudas? Estamos aquí 💬', 60, 190, 840, 80, { color: C.white, align: 'center', fontSize: 50 }),
      txt('Escribe a tu mentor o al canal del equipo.', 60, 280, 840, 40, { color: C.white, align: 'center' })
    ], 'zoom')
  ]));

  list.push(mk('resultados-trimestre', 'Resultados del trimestre', 'empresa', 'infografia', 'Infografía con barras, cifras clave y detalles al pulsar.', [
    page({ color: C.white }, [
      box(0, 0, 960, 110, C.teal, { radius: 0 }),
      title('Resultados T3', 50, 24, 500, 60, { color: C.white, fontSize: 44 }),
      txt('Pulsa cada barra para ver el detalle', 560, 44, 360, 30, { color: C.mist, fontSize: 18, align: 'right' }),
      anim(box(110, 330, 120, 120, C.sky, { radius: 10 }, { alt: 'Julio: 120 mil euros', actions: win('Julio', '120.000 € · +4 % sobre el plan') }), 'subir', 0),
      anim(box(290, 270, 120, 180, C.teal2, { radius: 10 }, { alt: 'Agosto: 180 mil euros', actions: win('Agosto', '180.000 € · campaña de verano') }), 'subir', .15),
      anim(box(470, 200, 120, 250, C.coral, { radius: 10 }, { alt: 'Septiembre: 250 mil euros', actions: win('Septiembre', '250.000 € · récord del año 🚀') }), 'subir', .3),
      txt('Jul', 110, 460, 120, 30, { align: 'center', bold: true }), txt('Ago', 290, 460, 120, 30, { align: 'center', bold: true }), txt('Sep', 470, 460, 120, 30, { align: 'center', bold: true }),
      box(650, 160, 260, 130, C.sand, {}, { text: '550 k€\nfacturación', style: { bg: C.sand, radius: 18, fontSize: 28, bold: true, color: C.teal } }),
      box(650, 310, 260, 130, C.sand, {}, { text: '+18 %\nvs. T2', style: { bg: C.sand, radius: 18, fontSize: 28, bold: true, color: C.coralD } }),
      next(760, 470)
    ]),
    page({ color: C.night }, [
      title('Próximos pasos', 60, 50, 700, 60, { color: C.sun, fontSize: 42 }),
      anim(txt('1. Abrir dos mercados nuevos\n2. Lanzar la versión 2.0\n3. Contratar 4 personas en soporte', 60, 150, 840, 200, { color: C.white, fontSize: 30, lineHeight: 1.6 }), 'izquierda')
    ])
  ]));

  list.push(mk('formacion-seguridad', 'Formación: seguridad digital', 'empresa', 'cuestionario', 'Píldora formativa con preguntas y respuesta inmediata.', [
    page({ gradiente: [C.night, C.teal] }, [
      anim(icon('🔐', 400, 70, 160), 'zoom'),
      title('Seguridad digital en 5 minutos', 80, 250, 800, 80, { color: C.white, align: 'center', fontSize: 44 }),
      next(395, 400, 'Empezar')
    ], 'fundido'),
    page({ color: C.white }, [
      title('Regla de oro', 60, 50, 700, 60, { color: C.teal, fontSize: 40 }),
      txt('Si un correo te mete prisa, pide contraseñas o trae un enlace raro… para y compruébalo antes de hacer clic.', 60, 140, 560, 200, { fontSize: 28, lineHeight: 1.35 }),
      anim(icon('🎣', 680, 130, 200), 'rebote'),
      next(760, 470)
    ]),
    page({ color: C.sand }, [q('unica', 'Te llega un correo del «banco» pidiendo tu contraseña. ¿Qué haces?', [o('Responder con la contraseña'), o('Hacer clic en el enlace para comprobar'), o('No responder y avisar a soporte', true)], { okMsg: '¡Exacto! Ningún banco te pide la contraseña por correo.' }), next(760, 470)]),
    page({ color: C.sand }, [q('vf', 'Usar la misma contraseña en todas partes es seguro si es larga.', [], { vf: false, koMsg: 'Si se filtra en un sitio, sirve para todos. Usa un gestor de contraseñas.' }), next(760, 470)]),
    page({ color: C.sand }, [q('multiple', '¿Qué señales indican un correo sospechoso?', [o('Remitente con dominio extraño', true), o('Urgencia exagerada', true), o('Firma de tu compañero habitual'), o('Faltas de ortografía', true)]), next(760, 470, 'Terminar ✓')])
  ]));

  list.push(mk('linea-tiempo-proyecto', 'Línea de tiempo del proyecto', 'empresa', 'linea', 'Hitos de un proyecto con detalles en cada punto.', [
    page({ color: C.sand }, [
      title('Hoja de ruta 2027', 60, 40, 800, 60, { color: C.teal, fontSize: 42 }),
      box(80, 290, 800, 8, C.teal, { radius: 4 }),
      anim(circ(100, 266, 56, C.coral, { text: 'Q1', style: { bg: C.coralD, color: C.white, bold: true, fontSize: 20 }, actions: win('Q1 · Descubrimiento', 'Entrevistas con 30 clientes y prototipo.') }), 'zoom', 0),
      anim(circ(330, 266, 56, C.coral, { text: 'Q2', style: { bg: C.coralD, color: C.white, bold: true, fontSize: 20 }, actions: win('Q2 · Construcción', 'Primera versión con las 3 funciones clave.') }), 'zoom', .15),
      anim(circ(560, 266, 56, C.coral, { text: 'Q3', style: { bg: C.coralD, color: C.white, bold: true, fontSize: 20 }, actions: win('Q3 · Lanzamiento', 'Lanzamiento público y campaña.') }), 'zoom', .3),
      anim(circ(790, 266, 56, C.sun, { text: 'Q4', style: { bg: C.sun, color: C.ink, bold: true, fontSize: 20 }, actions: win('Q4 · Crecimiento', 'Nuevos mercados y versión móvil.') }), 'zoom', .45),
      txt('Descubrir', 60, 340, 140, 30, { align: 'center', bold: true }), txt('Construir', 290, 340, 140, 30, { align: 'center', bold: true }), txt('Lanzar', 520, 340, 140, 30, { align: 'center', bold: true }), txt('Crecer', 750, 340, 140, 30, { align: 'center', bold: true }),
      txt('Pulsa cada hito para ver el detalle', 60, 420, 840, 30, { align: 'center', fontSize: 18, color: C.teal2 })
    ])
  ]));

  /* ===== EVENTOS ===== */
  list.push(mk('programa-evento', 'Programa del evento', 'eventos', 'presentacion', 'Agenda interactiva con ponentes y horarios.', [
    page({ gradiente: [C.plum, C.rose] }, [
      anim(txt('12 · 13 MARZO', 70, 110, 400, 30, { color: C.sun, bold: true, fontSize: 20 }), 'aparecer'),
      anim(title('Encuentro\nCreativo 2027', 66, 150, 620, 170, { color: C.white, fontSize: 66 }), 'subir', .1),
      anim(icon('🎤', 690, 140, 200), 'rebote', .3),
      next(70, 400, 'Ver programa →')
    ], 'fundido'),
    page({ color: C.white }, [
      title('Programa', 60, 34, 400, 60, { color: C.plum, fontSize: 42 }),
      txt('Pulsa cada sesión', 62, 92, 400, 30, { fontSize: 18, color: C.plum }),
      box(60, 140, 840, 64, C.sand, {}, { text: '09:30 · Bienvenida y café ☕', style: { bg: C.sand, radius: 14, fontSize: 22, color: C.ink, align: 'left' }, actions: win('Bienvenida', 'Recogida de acreditaciones en el hall principal.') }),
      box(60, 218, 840, 64, C.sand, {}, { text: '10:00 · Charla inaugural 🎤', style: { bg: C.sand, radius: 14, fontSize: 22, color: C.ink }, actions: win('Charla inaugural', 'Cómo contar historias que la gente recuerda. Sala 1.') }),
      box(60, 296, 840, 64, C.sand, {}, { text: '12:00 · Talleres en paralelo 🛠️', style: { bg: C.sand, radius: 14, fontSize: 22, color: C.ink }, actions: win('Talleres', 'Elige entre diseño, vídeo o escritura. Plazas limitadas.') }),
      box(60, 374, 840, 64, C.sand, {}, { text: '14:00 · Comida y networking 🥗', style: { bg: C.sand, radius: 14, fontSize: 22, color: C.ink }, actions: win('Comida', 'En la terraza. Hay opciones vegetarianas y sin gluten.') }),
      next(760, 466)
    ]),
    page({ color: C.night }, [
      title('Nos vemos allí ✨', 60, 180, 840, 80, { color: C.white, align: 'center', fontSize: 54 }),
      btn('Cómo llegar', 380, 300, 200, 56, C.sun, C.ink, [{ trigger: 'click', tipo: 'ventana', titulo: 'Cómo llegar', valor: 'Metro línea 3, parada Centro. Parking gratuito para asistentes.' }])
    ], 'zoom')
  ], 'redonda'));

  list.push(mk('concurso-preguntas', 'Concurso de preguntas', 'eventos', 'juego', 'Trivial con cuenta atrás para animar cualquier evento.', [
    page({ color: C.night }, [
      circ(-60, -60, 240, C.coral), circ(800, 380, 240, C.sky),
      anim(title('¿Quién sabe más?', 80, 170, 800, 90, { color: C.sun, align: 'center', fontSize: 64 }), 'rebote'),
      txt('20 segundos por pregunta', 80, 270, 800, 40, { color: C.white, align: 'center' }),
      next(395, 360, '¡A jugar!')
    ], 'zoom'),
    page({ color: C.night }, [q('unica', '¿En qué año llegó el ser humano a la Luna?', [o('1959'), o('1969', true), o('1979'), o('1989')], { tiempo: 20 }, { style: { bg: C.white, radius: 22, color: C.ink, fontSize: 22, sombra: true } }), next(760, 470)], 'zoom'),
    page({ color: C.night }, [q('unica', '¿Cuántos lados tiene un hexágono?', [o('5'), o('6', true), o('7'), o('8')], { tiempo: 20 }, { style: { bg: C.white, radius: 22, color: C.ink, fontSize: 22, sombra: true } }), next(760, 470)], 'zoom'),
    page({ color: C.night }, [q('vf', 'El océano Pacífico es el más grande del mundo.', [], { vf: true, tiempo: 20 }, { style: { bg: C.white, radius: 22, color: C.ink, fontSize: 22, sombra: true } }), next(760, 470, 'Ver resultado')], 'zoom')
  ], 'redonda'));

  list.push(mk('encuesta-satisfaccion', 'Encuesta de satisfacción', 'eventos', 'encuesta', 'Recoge opiniones al terminar una sesión o evento.', [
    page({ gradiente: [C.teal2, C.teal] }, [
      title('¿Qué te ha parecido?', 80, 170, 800, 80, { color: C.white, align: 'center', fontSize: 54 }),
      txt('3 preguntas rápidas · 1 minuto', 80, 260, 800, 40, { color: C.white, align: 'center' }),
      next(395, 340, 'Empezar')
    ], 'fundido'),
    page({ color: C.sand }, [q('encuesta', '¿Cómo valoras el evento?', [o('😍 Excelente'), o('🙂 Bien'), o('😐 Regular'), o('🙁 Mejorable')]), next(760, 470)]),
    page({ color: C.sand }, [q('encuesta', '¿Qué parte te gustó más?', [o('Las charlas'), o('Los talleres'), o('El networking'), o('La organización')]), next(760, 470)]),
    page({ color: C.sand }, [q('encuesta', '¿Volverías el año que viene?', [o('Sí, seguro'), o('Puede'), o('No')]), next(760, 470, 'Enviar ✓')])
  ]));

  list.push(mk('escape-room', 'Escape room: la caja fuerte', 'eventos', 'juego', 'Resuelve pistas para abrir la caja fuerte. Ideal para dinámicas de grupo.', [
    page({ color: C.night }, [
      anim(icon('🔒', 380, 60, 200), 'rebote'),
      title('La caja fuerte', 80, 270, 800, 80, { color: C.sun, align: 'center', fontSize: 58 }),
      txt('Tenéis 3 pistas. Resolvedlas para conseguir el código.', 80, 350, 800, 40, { color: C.white, align: 'center' }),
      next(395, 420, 'Entrar')
    ], 'fundido'),
    page({ color: '#22313B' }, [
      txt('PISTA 1', 60, 40, 300, 30, { color: C.sun, bold: true }),
      q('corta', 'Tengo agujas pero no coso, tengo números pero no soy un teléfono. ¿Qué soy?', [o('reloj'), o('un reloj'), o('el reloj')], { okMsg: '¡Bien! Primer número: 4' }, { style: { bg: C.white, radius: 22, color: C.ink, fontSize: 22 } }),
      timer(120, 840, 20, 100, C.coral, C.white),
      next(760, 470)
    ]),
    page({ color: '#22313B' }, [
      txt('PISTA 2', 60, 40, 300, 30, { color: C.sun, bold: true }),
      q('unica', '¿Qué número sigue? 2, 4, 8, 16, …', [o('18'), o('24'), o('32', true), o('20')], { okMsg: '¡Sí! Segundo número: 3' }, { style: { bg: C.white, radius: 22, color: C.ink, fontSize: 22 } }),
      next(760, 470)
    ]),
    page({ color: '#22313B' }, [
      txt('PISTA 3', 60, 40, 300, 30, { color: C.sun, bold: true }),
      q('huecos', 'Completa el refrán', [], { texto: 'Más vale [tarde] que [nunca].', okMsg: '¡Perfecto! Último número: 7' }, { style: { bg: C.white, radius: 22, color: C.ink, fontSize: 22 } }),
      next(760, 470)
    ]),
    page({ gradiente: [C.sun, C.coral] }, [
      anim(icon('🔓', 380, 60, 200), 'zoom'),
      title('Código: 4 · 3 · 7', 80, 280, 800, 80, { color: C.night, align: 'center', fontSize: 58 }),
      btn('¡Abrir la caja!', 370, 390, 220, 58, C.night, C.white, [{ trigger: 'click', tipo: 'confeti' }])
    ], 'zoom')
  ], 'impacto'));

  list.push(mk('presentacion-limpia', 'Presentación limpia', 'empresa', 'presentacion', 'Base sobria para cualquier presentación de trabajo.', [
    page({ color: C.white }, [
      box(0, 0, 18, 540, C.coral, { radius: 0 }),
      title('Título de tu presentación', 70, 180, 760, 120, { color: C.ink, fontSize: 56 }),
      txt('Subtítulo · Nombre · Fecha', 72, 310, 600, 40, { color: C.teal2 }),
      next(760, 460)
    ], 'fundido'),
    page({ color: C.white }, [
      title('Idea principal', 70, 50, 700, 60, { color: C.teal, fontSize: 40 }),
      txt('• Primer punto clave\n• Segundo punto clave\n• Tercer punto clave', 72, 140, 520, 220, { fontSize: 28, lineHeight: 1.6 }),
      box(640, 140, 260, 260, C.mist, {}, { text: '📊\nAñade aquí\nun dato', style: { bg: C.mist, radius: 22, fontSize: 24, color: C.teal, bold: true } }),
      next(760, 460)
    ]),
    page({ color: C.teal }, [title('Gracias', 70, 200, 820, 100, { color: C.white, fontSize: 72, align: 'center' })], 'zoom')
  ]));

  return list;
})();

const USOS = { clase: { n: 'Clase', e: '🎒', d: 'Lecciones, repasos y juegos para el aula' }, empresa: { n: 'Empresa', e: '💼', d: 'Formación, onboarding y presentaciones' }, eventos: { n: 'Eventos', e: '🎪', d: 'Concursos, agendas y encuestas' } };
const TIPOS = { presentacion: 'Presentación', cuestionario: 'Cuestionario', juego: 'Juego', infografia: 'Infografía', imagen: 'Imagen interactiva', tarjetas: 'Tarjetas', linea: 'Línea de tiempo', encuesta: 'Encuesta' };
