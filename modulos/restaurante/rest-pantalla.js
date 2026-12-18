/* Módulo de restaurante · pantalla en tienda (kiosco). Tablet vertical en el local: el cliente pide solo y paga en caja (estructura de MockaBox).
   Pasos: reposo → menú → tu pedido → confirmación. Tras 90 s sin tocar vuelve a reposo y borra el carrito y los datos.
   La tablet entra UNA vez con su cuenta de Authentication (rol 'pantalla'); la sesión queda guardada en el aparato (REST_PERSISTENTE).
   El pedido va a la caja con pedido_local(): nace pendiente y la base calcula precios y total (§4.5). Todo texto de la base va con esc(). */
(() => {
  const { $, $$, esc, plata, aviso } = window.RUI, R = window.RESTDATA;
  const INACTIVO_MS = 90000, LISTO_MS = 15000;
  /* carrito: una línea por burger armada { clave, n, extras: [claves, se repiten por cantidad], quitar: [ingredientes] }.
     Con RESTDATA.personalizar (origen Big Burger) cada burger se arma en una ficha: quitar ingredientes, extras por cantidad, doble carne y bebida,
     y se puede editar en «Tu pedido». La caja la recibe con su número (grupo) y lo que se quitó (detalle). */
  const carrito = [], P = R.personalizar || null;
  let productos = [], extras = [], todos = [], cat = null, timerInactivo = null, timerListo = null, enviando = false;
  const prod = c => todos.find(x => x.clave === c);
  const cuenta = xs => xs.reduce((m, x) => m.set(x, (m.get(x) || 0) + 1), new Map());
  const sinTxt = n => 'Sin ' + n.charAt(0).toLowerCase() + n.slice(1);
  const detalle = l => (l.quitar || []).map(sinTxt).join(', ');
  const extrasTxt = l => [...cuenta(l.extras)].map(([c, k]) => (prod(c) || { nombre: c }).nombre + (k > 1 ? ' ×' + k : '')).join(', ');
  const precioLinea = l => ((prod(l.clave)?.precio_cent || 0) + l.extras.reduce((s, c) => s + (prod(c)?.precio_cent || 0), 0)) * l.n;
  const claveDe = (c, xs, q) => c + '|' + [...xs].sort().join(',') + '|' + [...(q || [])].sort().join(',');
  const enCarrito = c => carrito.filter(l => l.clave === c).reduce((s, l) => s + l.n, 0);

  /* foto de cada producto: solo la suya (el recorte de la vitrina). La foto de la categoría va en su pestaña, no en cada burger: no se muestra una burger por otra */
  const fotoDe = p => { const v = (R.vitrina || []).find(x => x.id === p.clave); return v ? { src: v.corte, alt: v.alt } : null; };
  const categorias = () => (R.categorias || []).filter(c => productos.some(p => c.ids.includes(p.clave)));

  /* ---------- pasos ---------- */
  function ir(paso) {
    ['reposo', 'menu', 'pedido', 'listo'].forEach(k => { $('#kp-' + k).hidden = k !== paso; });
    clearTimeout(timerListo);
    if (paso === 'reposo') reiniciar();
    if (paso === 'menu') pintarMenu();
    if (paso === 'pedido') pintarPedido();
    if (paso === 'listo') timerListo = setTimeout(() => ir('reposo'), LISTO_MS);
    window.scrollTo(0, 0);
  }
  function reiniciar() { carrito.length = 0; const f = $('#kp-form'); f.reset(); $('#kp-error').hidden = true; cat = null; pintarPie(); }
  function tocar() { clearTimeout(timerInactivo); timerInactivo = setTimeout(() => { if ($('#kp-reposo').hidden) ir('reposo'); }, INACTIVO_MS); }
  ['pointerdown', 'keydown', 'input'].forEach(ev => document.addEventListener(ev, tocar, { passive: true }));
  $$('[data-ir]').forEach(b => b.onclick = () => ir(b.dataset.ir));
  $('#kp-empezar').onclick = async () => { await cargar(); ir('menu'); };

  /* ---------- carta en vivo (precios y agotados vienen de la base) ---------- */
  async function cargar() {
    try { todos = (await window.REST.rpc('carta')).productos; }
    catch (e) { todos = (R.productos || []).map(p => ({ ...p, agotado: false })); aviso('Sin conexión: la carta puede no estar al día.', true); }
    productos = todos.filter(p => p.categoria !== 'extras' && p.categoria !== 'mejoras'); extras = todos.filter(p => p.categoria === 'extras' && !p.agotado);
  }

  function pintarMenu() {
    const cs = categorias(); if (!cat || !cs.some(c => c.id === cat)) cat = cs.length ? cs[0].id : null;
    $('#kp-cats').innerHTML = cs.map(c => { const v = c.corte ? { src: c.corte } : (R.vitrina || []).find(x => c.ids.includes(x.id)), img = v ? (v.src || v.corte) : null;
      return `<button type="button" class="kp-cat" data-cat="${esc(c.id)}" aria-pressed="${c.id === cat}">${img ? `<img src="${esc(img)}" alt="" width="64" height="48">` : ''}<span><b>${esc(c.nombre)}</b>${c.sub ? `<small>${esc(c.sub)}</small>` : ''}</span></button>`; }).join('');
    $$('.kp-cat').forEach(b => b.onclick = () => { cat = b.dataset.cat; pintarMenu(); });
    const c = cs.find(x => x.id === cat), ps = c ? c.ids.map(id => productos.find(p => p.clave === id)).filter(Boolean) : productos;
    $('#kp-grilla').innerHTML = ps.map(p => { const f = fotoDe(p), n = enCarrito(p.clave), ficha = P && p.cuenta_burger;
      return `<article class="kp-prod${p.agotado ? ' agotado' : ''}${f ? '' : ' sin-foto'}">
        ${f ? `<div class="kp-prod-foto"><img src="${esc(f.src)}" alt="${esc(f.alt)}" loading="lazy"></div>` : ''}${p.agotado ? '<span class="kp-agotado">Agotada hoy</span>' : ''}
        <h2>${esc(p.nombre)}</h2>${p.ingredientes ? `<p>${esc(p.ingredientes)}</p>` : ''}
        <div class="kp-prod-pie"><b>${plata(p.precio_cent)}</b>
          ${p.agotado ? '' : ficha ? `<button type="button" class="rest-btn" data-mas="${esc(p.clave)}">${n ? `Otra · <i class="kp-en">${n}</i>` : 'Agregar'}</button>` : n ? `<span class="kp-cant"><button type="button" data-menos="${esc(p.clave)}" aria-label="Quitar uno de ${esc(p.nombre)}">−</button><b>${n}</b><button type="button" data-mas="${esc(p.clave)}" aria-label="Sumar uno de ${esc(p.nombre)}">+</button></span>`
            : `<button type="button" class="rest-btn" data-mas="${esc(p.clave)}">Agregar</button>`}</div></article>`; }).join('');
    $$('[data-mas]', $('#kp-grilla')).forEach(b => b.onclick = () => {
      const p = productos.find(x => x.clave === b.dataset.mas);
      if (p && p.cuenta_burger && P) abrirFicha(p); else if (p && p.cuenta_burger && extras.length) abrirExtras(p); else { sumarSimple(b.dataset.mas, 1); pintarMenu(); } });
    $$('[data-menos]', $('#kp-grilla')).forEach(b => b.onclick = () => { sumarSimple(b.dataset.menos, -1); pintarMenu(); });
    pintarPie();
  }
  /* Extras (carne, queso, tocino…): al agregar una burger se ofrecen en una ventana; van como productos aparte y la base calcula su precio (§4.5) */
  function abrirExtras(p) {
    let d = $('#kp-extras');
    if (!d) { d = document.createElement('dialog'); d.id = 'kp-extras'; d.className = 'kp-extras'; document.body.appendChild(d); }
    const sel = new Set(), total = () => p.precio_cent + [...sel].reduce((s, c) => s + extras.find(x => x.clave === c).precio_cent, 0);
    d.innerHTML = `<h2>${esc(p.nombre)}</h2><p>¿Le subimos el nivel? <small>Extras opcionales</small></p>
      <div class="kp-extras-fila">${extras.map(x => `<label><input type="checkbox" value="${esc(x.clave)}"><span>${esc(x.nombre)}<b>+${plata(x.precio_cent)}</b></span></label>`).join('')}</div>
      <div class="kp-extras-acc"><button type="button" class="rest-btn sec kp-grande" data-x="no">Cancelar</button><button type="button" class="rest-btn kp-grande" data-x="si">Agregar · <span id="kp-x-tot">${plata(p.precio_cent)}</span></button></div>`;
    $$('input', d).forEach(c => c.onchange = () => { c.checked ? sel.add(c.value) : sel.delete(c.value); $('#kp-x-tot', d).textContent = plata(total()); });
    $('[data-x=no]', d).onclick = () => d.close();
    $('[data-x=si]', d).onclick = () => { agregar(p.clave, [...sel], 1, []); d.close(); pintarMenu(); };
    d.showModal();
  }
  /* Ficha de la burger (RESTDATA.personalizar). i = índice de la línea cuando se edita desde «Tu pedido». */
  function abrirFicha(p, i = null) {
    let d = $('#kp-extras');
    if (!d) { d = document.createElement('dialog'); d.id = 'kp-extras'; d.className = 'kp-extras'; document.body.appendChild(d); }
    const ed = i == null ? null : carrito[i], cfg = (P.items || {})[p.clave] || {}, ing = cfg.ing || [];
    const quitar = new Set(ed ? ed.quitar : []), c0 = ed ? cuenta(ed.extras) : new Map();
    const xs = new Map((P.extras || []).map(c => prod(c)).filter(x => x && !x.agotado).map(x => [x.clave, c0.get(x.clave) || 0]));
    const mj = cfg.mejora && prod(cfg.mejora); let mejora = !!(mj && c0.get(mj.clave)), n = ed ? ed.n : 1;
    const bebs = !cfg.combo && P.bebida ? P.bebida.opciones.map(prod).filter(x => x && !x.agotado) : [];
    let beb = (bebs.find(b => c0.get(b.clave)) || {}).clave || '';
    const elegidas = () => [...[...xs].flatMap(([c, k]) => Array(k).fill(c)), ...(mejora ? [mj.clave] : []), ...(beb ? [beb] : [])];
    const total = () => (p.precio_cent + elegidas().reduce((s, c) => s + prod(c).precio_cent, 0)) * n;
    d.innerHTML = `<h2>${esc(p.nombre)}</h2><p>${plata(p.precio_cent)}${cfg.combo ? `<small>${esc(cfg.combo)}</small>` : ''}</p>
      ${ing.length ? `<h3 class="kp-f-tit">${esc(P.quitar || 'Toca lo que no quieres')}</h3><div class="kp-ings">${ing.map((g, k) => g.fijo
        ? `<span class="kp-ing fijo">${esc(g.n)}${g.x > 1 ? ' ×' + g.x : ''}</span>`
        : `<button type="button" class="kp-ing${quitar.has(g.n) ? ' off' : ''}" data-ing="${k}" aria-pressed="${quitar.has(g.n)}">${esc(g.n)}${g.x > 1 ? ' ×' + g.x : ''}</button>`).join('')}</div>` : ''}
      ${mj ? `<h3 class="kp-f-tit">${esc(P.mejora || 'Mejora tu burger')}</h3><div class="kp-extras-fila"><label><input type="checkbox" id="kp-mej" ${mejora ? 'checked' : ''}><span>${esc(mj.nombre)}${mj.ingredientes ? `<small>${esc(mj.ingredientes)}</small>` : ''}<b>+${plata(mj.precio_cent)}</b></span></label></div>` : ''}
      ${xs.size ? `<h3 class="kp-f-tit">${esc(P.extras_titulo || 'Agrega extras')}</h3><ul class="kp-xs">${[...xs.keys()].map(c => `<li><span>${esc(prod(c).nombre)} <b>+${plata(prod(c).precio_cent)}</b></span>
        <span class="kp-cant"><button type="button" data-xm="${esc(c)}" aria-label="Quitar ${esc(prod(c).nombre)}">−</button><b data-xn="${esc(c)}">${xs.get(c)}</b><button type="button" data-xp="${esc(c)}" aria-label="Sumar ${esc(prod(c).nombre)}">+</button></span></li>`).join('')}</ul>` : ''}
      ${bebs.length ? `<h3 class="kp-f-tit">${esc(P.bebida.titulo || '¿Con bebida?')}</h3><div class="kp-bebs">${[{ clave: '', nombre: P.bebida.ninguna || 'Sin bebida' }, ...bebs].map(b =>
        `<label><input type="radio" name="kp-beb" value="${esc(b.clave)}" ${b.clave === beb ? 'checked' : ''}><span>${esc(b.nombre)}${b.clave ? `<b>+${plata(b.precio_cent)}</b>` : ''}</span></label>`).join('')}</div>` : ''}
      <div class="kp-f-cant"><span>Cantidad</span><span class="kp-cant"><button type="button" id="kp-cm" aria-label="Una menos">−</button><b id="kp-cn">${n}</b><button type="button" id="kp-cp" aria-label="Una más">+</button></span></div>
      <div class="kp-extras-acc"><button type="button" class="rest-btn sec kp-grande" data-x="no">Cancelar</button><button type="button" class="rest-btn kp-grande" data-x="si">${esc(ed ? P.guardar || 'Guardar cambios' : P.boton || 'Agregar al pedido')} · <span id="kp-x-tot">${plata(total())}</span></button></div>`;
    const tot = () => { $('#kp-x-tot', d).textContent = plata(total()); };
    $$('[data-ing]', d).forEach(b => b.onclick = () => { const g = ing[b.dataset.ing].n; quitar.has(g) ? quitar.delete(g) : quitar.add(g); b.classList.toggle('off', quitar.has(g)); b.setAttribute('aria-pressed', quitar.has(g)); });
    const xn = (c, k) => { xs.set(c, Math.max(0, Math.min(5, xs.get(c) + k))); $(`[data-xn="${c}"]`, d).textContent = xs.get(c); tot(); };
    $$('[data-xp]', d).forEach(b => b.onclick = () => xn(b.dataset.xp, 1));
    $$('[data-xm]', d).forEach(b => b.onclick = () => xn(b.dataset.xm, -1));
    const m = $('#kp-mej', d); if (m) m.onchange = () => { mejora = m.checked; tot(); };
    $$('input[name=kp-beb]', d).forEach(r => r.onchange = () => { beb = r.value; tot(); });
    const cn = k => { n = Math.max(1, Math.min(10, n + k)); $('#kp-cn', d).textContent = n; tot(); };
    $('#kp-cm', d).onclick = () => cn(-1); $('#kp-cp', d).onclick = () => cn(1);
    $('[data-x=no]', d).onclick = () => d.close();
    $('[data-x=si]', d).onclick = () => {
      if (ed) carrito.splice(i, 1);
      agregar(p.clave, elegidas(), n, ing.filter(g => quitar.has(g.n)).map(g => g.n), ed ? i : carrito.length);
      d.close(); ed ? pintarPedido() : pintarMenu();
    };
    d.showModal(); d.scrollTop = 0;
  }
  function agregar(clave, xs, n, quitar, pos = carrito.length) {   // pos: al editar, la línea vuelve a su lugar
    const l = carrito.find(l => claveDe(l.clave, l.extras, l.quitar) === claveDe(clave, xs, quitar));
    if (l) l.n = Math.min(20, l.n + n); else carrito.splice(pos, 0, { clave, n, extras: xs, quitar });
  }
  /* productos sin ficha (bebidas, o burgers sin personalizar): una línea simple por producto */
  function sumarSimple(clave, d) {
    const i = carrito.findIndex(l => l.clave === clave && !l.extras.length && !(l.quitar || []).length);
    if (i < 0) { if (d > 0) carrito.push({ clave, n: 1, extras: [], quitar: [] }); return; }
    carrito[i].n = Math.max(0, Math.min(20, carrito[i].n + d)); if (!carrito[i].n) carrito.splice(i, 1);
  }
  const lineas = () => carrito.filter(l => prod(l.clave));
  const subtotal = () => lineas().reduce((s, l) => s + precioLinea(l), 0);
  function pintarPie() {
    const n = lineas().reduce((s, l) => s + l.n, 0); $('#kp-pie').hidden = !n;
    $('#kp-n').textContent = n; $('#kp-n-txt').textContent = n === 1 ? 'producto' : 'productos'; $('#kp-sub').textContent = plata(subtotal());
  }

  function pintarPedido() {
    const ls = lineas();
    if (!ls.length) { ir('menu'); return; }
    $('#kp-lineas').innerHTML = ls.map((l, i) => { const p = prod(l.clave), dt = detalle(l), ex = l.extras.length ? extrasTxt(l) : '';
      return `<li><span>${esc(p.nombre)}${dt ? `<small class="kp-l-sin">${esc(dt)}</small>` : ''}${ex ? `<small>+ ${esc(ex)}</small>` : ''}${P && p.cuenta_burger ? `<button type="button" class="kp-editar" data-editar="${i}">Editar</button>` : ''}</span>
        <span class="kp-cant"><button type="button" data-menos="${i}" aria-label="Quitar uno de ${esc(p.nombre)}">−</button><b>${l.n}</b><button type="button" data-mas="${i}" aria-label="Sumar uno de ${esc(p.nombre)}">+</button></span><b>${plata(precioLinea(l))}</b></li>`; }).join('');
    const ln = i => lineas()[i];
    $$('[data-mas]', $('#kp-lineas')).forEach(b => b.onclick = () => { const l = ln(b.dataset.mas); l.n = Math.min(20, l.n + 1); pintarPedido(); });
    $$('[data-menos]', $('#kp-lineas')).forEach(b => b.onclick = () => { const l = ln(b.dataset.menos); l.n--; if (!l.n) carrito.splice(carrito.indexOf(l), 1); pintarPedido(); });
    $$('[data-editar]', $('#kp-lineas')).forEach(b => b.onclick = () => { const l = ln(b.dataset.editar); abrirFicha(prod(l.clave), carrito.indexOf(l)); });
    $('#kp-total').textContent = plata(subtotal());
    /* sugerencia (menu.sugerir, ej. bebidas): fila de un toque antes del nombre */
    const sc = R.sugerir && (R.categorias || []).find(c => c.id === R.sugerir.categoria), caja = $('#kp-sugerir');
    const ps = sc ? sc.ids.map(id => productos.find(p => p.clave === id)).filter(p => p && !p.agotado) : [];
    caja.hidden = !ps.length;
    caja.innerHTML = ps.length ? `<p>${esc(R.sugerir.titulo || '¿Le sumas algo más?')}</p><div class="kp-sug-fila">${ps.map(p => { const n = enCarrito(p.clave);
      return `<button type="button" class="kp-sug${n ? ' on' : ''}" data-sug="${esc(p.clave)}"><span>${esc(p.nombre)}</span><b>+${plata(p.precio_cent)}</b>${n ? `<i>${n}</i>` : ''}</button>`; }).join('')}</div>` : '';
    $$('[data-sug]', caja).forEach(b => b.onclick = () => { sumarSimple(b.dataset.sug, 1); pintarPedido(); });
  }

  /* a la base: cada burger con su grupo y su detalle; sus extras, doble carne y bebida como productos del mismo grupo (la base pone los precios) */
  const lineasBase = () => lineas().flatMap((l, i) => {
    const g = P && i < 60 ? { grupo: i + 1 } : {};
    return [{ producto: l.clave, cantidad: l.n, ...g, ...(P && detalle(l) ? { detalle: detalle(l) } : {}) },
      ...[...cuenta(l.extras)].map(([c, k]) => ({ producto: c, cantidad: k * l.n, ...g }))];
  });

  $('#kp-form').onsubmit = async e => {
    e.preventDefault(); if (enviando) return;
    const f = e.target, err = $('#kp-error'), btn = $('#kp-enviar'); err.hidden = true;
    if (!f.modo.value) { err.textContent = 'Elige comer aquí o para llevar.'; err.hidden = false; return; }
    enviando = true; btn.disabled = true; btn.textContent = 'Enviando…';
    try {
      const r = await window.REST.rpc('pedido_local', { p_nombre: f.nombre.value.trim(), p_modo: f.modo.value, p_nota: [...f.querySelectorAll('input[name=sin]:checked')].map(x => x.value).join(', ') || null,   // «Sin cebolla, Sin tomate» llega a caja como nota para cocina
        p_lineas: lineasBase() });
      $('#kp-numero').textContent = r.numero; $('#kp-pagar').textContent = plata(r.total_cent);
      carrito.length = 0; ir('listo');
    } catch (er) {
      err.textContent = er.message; err.hidden = false;
      if (/agot|stock|disponible/i.test(er.message)) { await cargar(); }
    } finally { enviando = false; btn.disabled = false; btn.textContent = 'Enviar pedido'; }
  };

  /* ---------- salir: mantener presionado el logo del reposo 5 s (solo el personal lo sabe) ---------- */
  let tPres = null;
  $('#kp-logo').addEventListener('pointerdown', e => { e.stopPropagation(); tPres = setTimeout(() => { if (confirm('¿Cerrar la sesión de esta pantalla? Para volver a usarla hay que entrar con la cuenta de la pantalla.')) { window.REST.salir(); location.reload(); } }, 5000); });
  ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => $('#kp-logo').addEventListener(ev, () => clearTimeout(tPres)));

  /* ---------- arranque ---------- */
  function alEntrar() {
    $('#kp-entrada-caja').hidden = true; $('#kp').hidden = false;
    if (P) $('.kp-sin').hidden = true;   // con ficha por burger, lo que se quita va en cada burger y no en una lista general
    const v = (R.vitrina || [])[0]; if (v) $('#kp-foto').innerHTML = `<img src="${esc(v.corte)}" alt="" width="520" height="400">`;
    if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js', { scope: './pantalla' }).catch(() => {});
    cargar(); ir('reposo');
  }
  window.RUI.sesion({ raiz: $('#kp-entrada'), roles: ['pantalla', 'admin'], titulo: 'Activar la pantalla del local', texto: 'Entra una sola vez con la cuenta de la pantalla. La tablet queda lista para que los clientes pidan solos.', alEntrar });
})();
