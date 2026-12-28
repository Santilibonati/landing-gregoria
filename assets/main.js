(() => {
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const raiz = document.documentElement;
  const limitar = (n, a, b) => Math.min(b, Math.max(a, n));

  /* ---------- Cortina de entrada ----------
     Espera a que cargue la portada: como mínimo lo que tarda en llenarse el logo, como máximo 5 segundos. */
  const MINIMO = quieto ? 300 : 2200;
  const levantar = () => setTimeout(() => {
    raiz.classList.remove('cargando');
    setTimeout(() => $('.cortina')?.remove(), 1400);
  }, Math.max(0, MINIMO - performance.now()));
  if (document.readyState === 'complete') levantar();
  else {
    addEventListener('load', levantar, { once: true });
    setTimeout(levantar, 5000);
  }

  /* ---------- Horario (minutos desde las 00:00, hora de Argentina) ----------
     Para cambiarlo: 0 = domingo, 1 = lunes, ... 6 = sábado.
     Actualizar también el texto de la sección "Visitanos" en index.html. */
  const largo = [8 * 60, 23 * 60 + 30];
  const HORARIO = [largo, [16 * 60, 23 * 60], largo, largo, largo, largo, largo];
  const hora = m => `${Math.floor(m / 60)}${m % 60 ? ':' + String(m % 60).padStart(2, '0') : ''}`;

  const actualizarEstado = () => {
    const ahora = new Date(Date.now() - 3 * 3600e3); // Argentina: UTC-3 todo el año
    const d = ahora.getUTCDay();
    const m = ahora.getUTCHours() * 60 + ahora.getUTCMinutes();
    const [abre, cierra] = HORARIO[d];
    const abierto = m >= abre && m < cierra;
    const el = $('.estado');
    el.classList.toggle('abierto', abierto);
    el.textContent = abierto ? `Abierto ahora, hasta las ${hora(cierra)}`
      : m < abre ? `Hoy abrimos a las ${hora(abre)}`
      : `Mañana abrimos a las ${hora(HORARIO[(d + 1) % 7][0])}`;
    $$('.visita__horas').forEach(f => f.classList.toggle('hoy', f.dataset.dias.includes(d)));
  };
  actualizarEstado();
  setInterval(actualizarEstado, 60e3);

  /* ---------- Títulos por palabra ---------- */
  if (!quieto) $$('[data-ver] h2').forEach(t => {
    let i = 0;
    [...t.childNodes].filter(n => n.nodeType === 3).forEach(n => {
      const f = document.createDocumentFragment();
      n.textContent.split(/(\s+)/).forEach(p => {
        if (!p.trim()) { if (p) f.append(' '); return; }
        const a = document.createElement('span'), b = document.createElement('span');
        a.className = 'pal'; b.textContent = p; b.style.setProperty('--i', i++);
        a.append(b); f.append(a);
      });
      n.replaceWith(f);
    });
  });

  /* ---------- Entradas al hacer scroll ---------- */
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('visto'); io.unobserve(e.target); }
  }), { rootMargin: '0px 0px -12% 0px' });
  $$('[data-ver]').forEach(el => io.observe(el));

  /* ---------- El día en Gregoria ---------- */
  const dia = $('.dia'), marco = $('.dia__marco'), reloj = $('.reloj');
  const momentos = $$('.momento'), saltos = $$('.dia__control button');
  const apaisadoBajo = matchMedia('(max-height: 480px)');
  const fijar = () => raiz.classList.toggle('fijo', !quieto && !apaisadoBajo.matches);
  fijar();
  apaisadoBajo.addEventListener('change', fijar);
  let actual = -1;
  const HORAS = [480, 750, 1050, 1260, 1410]; // hora del reloj al empezar cada momento

  const pintarDia = () => {
    if (!raiz.classList.contains('fijo')) return;
    const r = dia.getBoundingClientRect();
    if (r.top > innerHeight || r.bottom < 0) return;
    const p = limitar(-r.top / (r.height - innerHeight), 0, 1) * momentos.length;
    const i = Math.min(Math.floor(p), momentos.length - 1);
    const min = Math.round((HORAS[i] + (HORAS[i + 1] - HORAS[i]) * (p - i)) / 5) * 5;
    reloj.textContent = `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`;
    if (i === actual) return;
    actual = i;
    momentos.forEach((m, k) => { m.classList.toggle('on', k === i); m.classList.toggle('antes', k < i); });
    saltos.forEach((b, k) => k === i ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current'));
    marco.classList.toggle('noche', i === momentos.length - 1);
  };
  saltos.forEach((b, k) => b.addEventListener('click', () => {
    const tramo = (dia.offsetHeight - innerHeight) / momentos.length;
    scrollTo({ top: dia.getBoundingClientRect().top + scrollY + tramo * (k + .35) });
  }));

  /* ---------- Menú en celular y tablet ---------- */
  const cabecera = $('.barra'), botonMenu = $('.barra__menu');
  const abrirMenu = si => {
    cabecera.classList.toggle('abierta', si);
    raiz.classList.toggle('menu-abierto', si);
    botonMenu.setAttribute('aria-expanded', si);
    $$('main, footer').forEach(el => { el.inert = si; });
  };
  botonMenu.addEventListener('click', () => abrirMenu(!cabecera.classList.contains('abierta')));
  $$('a', cabecera).forEach(a => a.addEventListener('click', () => abrirMenu(false)));
  addEventListener('keydown', e => {
    if (e.key === 'Escape' && cabecera.classList.contains('abierta')) { abrirMenu(false); botonMenu.focus(); }
  });
  matchMedia('(max-width: 860px)').addEventListener('change', () => abrirMenu(false));

  /* ---------- Scroll: barra, título de portada, río ---------- */
  const barra = $('.barra'), portada = $('.portada'), rio = $('.rio');
  const profundidad = [[$('.esquina__foto > div'), .07], [$('.cartel'), .05]];
  let previo = scrollY, pedido = false;
  const alScroll = () => {
    pedido = false;
    const y = scrollY;
    barra.classList.toggle('solida', y > portada.offsetHeight - 80);
    if (Math.abs(y - previo) > 6) {
      barra.classList.toggle('oculta', y > previo && y > innerHeight * .5);
      previo = y;
    }
    if (!quieto) {
      if (y < portada.offsetHeight) portada.style.setProperty('--s', Math.min(y, portada.offsetHeight - innerHeight));
      profundidad.forEach(([el, k]) => {
        const b = el.getBoundingClientRect();
        if (b.top > innerHeight || b.bottom < 0) return;
        const c = (b.top + b.height / 2 - innerHeight / 2) / (innerHeight / 2 + b.height / 2);
        el.firstElementChild.style.setProperty('--p', `${(el.matches('.cartel') ? 0 : -b.height * k) - c * b.height * k}px`);
      });
      const r = rio.getBoundingClientRect();
      if (r.top < innerHeight && r.bottom > 0) {
        const c = (r.top + r.height / 2 - innerHeight / 2) / (innerHeight / 2 + r.height / 2);
        $('img', rio).style.setProperty('--p', -c * r.height * .055);
      }
    }
    pintarDia();
  };
  const pedir = () => { if (!pedido) { pedido = true; requestAnimationFrame(alScroll); } };
  addEventListener('scroll', pedir, { passive: true });
  addEventListener('resize', pedir);
  alScroll();

  /* ---------- Carta: la mesa que gira ---------- */
  const mesa = $('.mesa'), zona = $('.mesa__platos'), info = $('.mesa__info'), fantasma = $('.mesa__fantasma');
  const todos = $$('.plato'), categorias = $$('.carta__tabs button');
  let platos = [], activo = 0, reloj2 = 0, mesaVisible = false, encima = false;

  const ubicar = (corrido = 0) => {
    const chico = innerWidth <= 860;
    const R = innerWidth * (chico ? 1.05 : .62), paso = (chico ? 36 : 24) * Math.PI / 180, n = platos.length;
    platos.forEach((p, i) => {
      let d = i - activo;
      if (d > n / 2) d -= n;
      if (d < -n / 2) d += n;
      d += corrido;
      const a = d * paso, lejos = Math.abs(d);
      p.style.transform = `translate(${Math.sin(a) * R}px, ${(1 - Math.cos(a)) * R}px) rotate(${d * 50}deg) scale(${1 - Math.min(lejos, 1) * .42})`;
      p.style.zIndex = 10 - Math.round(lejos);
      p.style.opacity = lejos > 2.3 ? 0 : '';
      p.tabIndex = Math.round(lejos) > 2 ? -1 : 0;
    });
  };
  /* nombre de fondo: la letra más grande que entra completa, en uno o dos renglones */
  const regla = document.createElement('canvas').getContext('2d');
  const escribir = nombre => {
    regla.font = '700 100px Jost, "Century Gothic", sans-serif';
    const ancho = t => regla.measureText(t.toUpperCase()).width / 100 + t.length * .03; // .03 = letter-spacing
    fantasma.style.fontSize = '';
    const libre = mesa.clientWidth * .92, alto = parseFloat(getComputedStyle(fantasma).fontSize); // alto = --n
    const p = nombre.split(' ');
    const opciones = p.map((_, k) => k ? [p.slice(0, k).join(' '), p.slice(k).join(' ')] : [nombre]);
    const medir = o => Math.min(libre / Math.max(...o.map(ancho)), alto / o.length);
    const mejor = opciones.reduce((a, b) => medir(b) > medir(a) ? b : a);
    fantasma.replaceChildren(...mejor.map(t => Object.assign(document.createElement('span'), { textContent: t })));
    fantasma.style.fontSize = `${medir(mejor)}px`;
  };
  const servir = i => {
    activo = (i + platos.length) % platos.length;
    const p = platos[activo], nombre = $('img', p).alt;
    platos.forEach(o => o === p ? o.setAttribute('aria-current', 'true') : o.removeAttribute('aria-current'));
    $('h3', info).textContent = nombre;
    escribir(nombre);
    $('p', info).textContent = p.dataset.detalle;
    info.classList.remove('cambia'); void info.offsetWidth; info.classList.add('cambia');
    ubicar();
  };
  const elegir = k => {
    categorias.forEach((b, i) => b.setAttribute('aria-pressed', i === k));
    const lista = categorias[k].parentElement;
    lista.scrollTo({ left: categorias[k].offsetLeft - lista.offsetLeft - 20, behavior: quieto ? 'auto' : 'smooth' });
    platos = todos.filter(p => +p.dataset.categoria === k);
    todos.forEach(p => {
      const fuera = !platos.includes(p);
      p.classList.toggle('fuera', fuera);
      if (fuera) { p.style.transform = 'translateY(60%) rotate(-90deg) scale(.3)'; p.style.opacity = ''; }
    });
    servir(0);
  };
  const girarSola = () => {
    clearInterval(reloj2);
    if (!quieto && mesaVisible && !encima) reloj2 = setInterval(() => servir(activo + 1), 4200);
  };
  categorias.forEach((b, k) => b.addEventListener('click', () => { elegir(k); girarSola(); }));
  new IntersectionObserver(([e]) => { mesaVisible = e.isIntersecting; girarSola(); }, { threshold: .3 }).observe(mesa);
  ['pointerenter', 'focusin'].forEach(ev => mesa.addEventListener(ev, e => { if (e.pointerType !== 'touch') { encima = true; girarSola(); } }));
  ['pointerleave', 'focusout'].forEach(ev => mesa.addEventListener(ev, () => { encima = false; girarSola(); }));
  zona.addEventListener('keydown', e => {
    const s = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (s) { e.preventDefault(); servir(activo + s); platos[activo].focus({ preventScroll: true }); }
  });
  let origen = null, tiron = 0;
  zona.addEventListener('pointerdown', e => { if (e.button === 0) { origen = e.clientX; tiron = 0; } });
  addEventListener('pointermove', e => {
    if (origen === null) return;
    tiron = e.clientX - origen;
    if (Math.abs(tiron) > 6) { zona.classList.add('arrastrando'); ubicar(tiron / (innerWidth * (innerWidth <= 860 ? .62 : .25))); }
  });
  const soltar = () => {
    if (origen === null) return;
    origen = null;
    if (!zona.classList.contains('arrastrando')) return;
    zona.classList.remove('arrastrando');
    const giro = Math.round(-tiron / (innerWidth * (innerWidth <= 860 ? .62 : .25)));
    servir(activo + (giro || (Math.abs(tiron) > 50 ? -Math.sign(tiron) : 0)));
    girarSola();
  };
  addEventListener('pointerup', soltar);
  addEventListener('pointercancel', soltar);
  todos.forEach(p => p.addEventListener('click', () => { if (Math.abs(tiron) <= 6) servir(platos.indexOf(p)); }));
  const reescribir = () => escribir($('img', platos[activo]).alt);
  addEventListener('resize', () => { ubicar(); reescribir(); });
  elegir(0);
  document.fonts.load('700 100px Jost').then(reescribir);

  /* ---------- Cinta de Instagram ---------- */
  const cinta = $('.feed__cinta'), fotos = $$('li', cinta);
  const escalar = () => {
    const c = cinta.scrollLeft + cinta.clientWidth / 2;
    fotos.forEach(f => {
      const d = Math.abs(f.offsetLeft - cinta.offsetLeft + f.offsetWidth / 2 - c) / f.offsetWidth;
      f.firstElementChild.style.setProperty('--e', 1 - Math.min(d, 1) * .14);
    });
  };
  const centrar = i => { cinta.scrollLeft = fotos[i].offsetLeft - cinta.offsetLeft - (cinta.clientWidth - fotos[i].offsetWidth) / 2; };
  centrar(Math.floor(fotos.length / 2));
  if (!quieto) { cinta.addEventListener('scroll', () => requestAnimationFrame(escalar), { passive: true }); addEventListener('resize', escalar); escalar(); }

  let desde = null, movido = 0;
  cinta.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse' && e.button === 0) { desde = [e.clientX, cinta.scrollLeft]; movido = 0; } });
  addEventListener('pointermove', e => {
    if (!desde) return;
    movido = Math.abs(e.clientX - desde[0]);
    if (movido > 4) { cinta.classList.add('arrastrando'); cinta.scrollLeft = desde[1] - (e.clientX - desde[0]); }
  });
  addEventListener('pointerup', () => {
    if (!desde) return;
    desde = null;
    if (!cinta.classList.contains('arrastrando')) return;
    const c = cinta.scrollLeft + cinta.clientWidth / 2;
    const cerca = fotos.reduce((a, f) => Math.abs(f.offsetLeft - cinta.offsetLeft + f.offsetWidth / 2 - c) < Math.abs(a.offsetLeft - cinta.offsetLeft + a.offsetWidth / 2 - c) ? f : a);
    cinta.scrollTo({ left: cerca.offsetLeft - cinta.offsetLeft - (cinta.clientWidth - cerca.offsetWidth) / 2, behavior: quieto ? 'auto' : 'smooth' });
    setTimeout(() => cinta.classList.remove('arrastrando'), 450);
  });
  cinta.addEventListener('dragstart', e => e.preventDefault());
  cinta.addEventListener('click', e => { if (movido > 4) { e.preventDefault(); movido = 0; } }, true);
})();
