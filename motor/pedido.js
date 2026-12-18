/* Motor de pedido · nivel 1 (Esencial): carta → carrito → para llevar / a domicilio → WhatsApp prellenado.
   Sin base de datos. Guarda una copia de prueba en el navegador para el panel de la demo (nivel 2 simulado).
   Requiere: config.js (window.DEMO) y menu.js (window.MENU). Uso: Pedido.pintarCarta('#carta') */
(() => {
  const D = window.DEMO, M = window.MENU;
  const $ = (s, r = document) => r.querySelector(s);
  const esc = t => String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const R = D.modo === 'reserva';   // opt-in (spa, clínicas): sin para llevar/domicilio; reserva por WhatsApp con día y franja
  const plata = c => (R && !c) ? 'A consultar' : '$' + (c / 100).toFixed(2);
  const wa = (n, t) => `https://wa.me/${String(n).replace(/\D/g, '')}?text=${encodeURIComponent(t)}`;
  const marca = t => `<span class="pd-marca">[CONFIRMAR${t ? ': ' + esc(t) : ''}]</span>`;

  const items = new Map(), extras = new Map(M.extras.map(e => [e.id, e]));
  M.categorias.forEach(c => c.items.forEach(i => items.set(i.id, { ...i, conExtras: c.extras })));

  const carrito = [];           // { id, extras: [ids, se repiten por cantidad], cant, quitar: [ingredientes] }
  /* menu.personalizar (opt-in, origen Big Burger): cada burger se arma en una ficha — quitar ingredientes, extras por cantidad, mejora (doble carne) y bebida —
     y cada línea del carrito se puede editar. Sin ese bloque todo funciona como antes (extras con casillas). */
  const P = M.personalizar || null;
  const sinTxt = n => 'Sin ' + n.charAt(0).toLowerCase() + n.slice(1);
  const cuenta = xs => xs.reduce((m, x) => m.set(x, (m.get(x) || 0) + 1), new Map());
  const detalle = l => (l.quitar || []).map(sinTxt).join(', ');
  const extrasTxt = l => [...cuenta(l.extras)].map(([x, k]) => (extras.get(x) || items.get(x)).nombre + (k > 1 ? ' ×' + k : '')).join(', ');
  const precioDe = x => (extras.get(x) || items.get(x)).precio;
  const datos = { tipo: R ? 'reserva' : '', dia: '', franja: 'Mañana', nombre: '', celular: '', retiro: 'Lo antes posible', direccion: '', referencia: '', ubicacion: '', nota: '', sector: '', cuando: 'ahora', hora: '' };
  /* Nivel 3 (Premium): la página activa D.sectores (envío por sector) y D.programar (pedido para más tarde). */
  const sectores = () => Array.isArray(D.sectores) ? D.sectores : null;
  const envioActual = () => {
    if (datos.tipo !== 'domicilio') return 0;
    const sc = sectores(); if (sc) { const x = sc.find(z => z.nombre === datos.sector); return x ? x.costo : null; }
    return D.envio;
  };
  const precioLinea = l => (items.get(l.id).precio + l.extras.reduce((s, x) => s + precioDe(x), 0)) * l.cant;
  const subtotal = () => carrito.reduce((s, l) => s + precioLinea(l), 0);
  const unidades = () => carrito.reduce((s, l) => s + l.cant, 0);

  /* ---------- Carta ---------- */
  const itemHtml = (i, c) => `
              <li class="pd-item${i.foto ? (M.fotos_mini ? ' con-foto mini' : ' con-foto') : ''}">
                ${i.foto ? `<img class="pd-foto" src="${esc(i.foto.src)}" alt="${esc(i.foto.alt)}" width="${esc(i.foto.w)}" height="${esc(i.foto.h)}" loading="lazy">` : ''}
                <div class="pd-info">
                  <h3>${esc(i.nombre)}</h3>
                  ${i.lema ? `<p class="pd-lema">${esc(i.lema)}</p>` : ''}
                  <p class="pd-desc">${i.desc ? esc(i.desc) : c.extras ? marca('ingredientes') : ''}${i.confirmar ? ' ' + marca(i.confirmar) : ''}</p>
                </div>
                <div class="pd-acc">
                  <span class="pd-precio">${plata(i.precio)}</span>
                  <button type="button" class="pd-btn pd-btn-add" data-add="${i.id}" aria-label="Agregar ${esc(i.nombre)}">Agregar</button>
                </div>
              </li>`;
  const temporadaHtml = t => t ? `<div class="pd-temporada${t.foto ? ' con-foto' : ''}" data-reveal>
        ${t.foto ? `<img src="${esc(t.foto)}" alt="${esc(t.alt || t.nombre)}" width="${esc(t.fotoW)}" height="${esc(t.fotoH)}" loading="lazy">` : ''}
        <div><span class="pd-sello">${esc(t.nota)}</span>
        <h3>${esc(t.nombre)}</h3>
        <p>${marca(t.confirmar)}</p></div>
      </div>` : '';
  const titulo = c => `<h2 id="cat-${c.id}"><span class="fino">${esc(c.antes || 'Carta')}</span> <span class="grueso">${esc(c.nombre)}</span></h2>`;

  function pintarCarta(sel) {
    const raiz = $(sel);
    if (M.vista === 'pestanas') pintarPestanas(raiz);
    else raiz.innerHTML = `
      ${M.saltos ? `<nav class="pd-saltos" aria-label="Categorías de la carta">${M.categorias.map(c => `<a href="#cat-${c.id}">${esc(c.nombre)}</a>`).join('')}</nav>` : ''}
      ${temporadaHtml(M.temporada)}
      ${M.categorias.map(c => `
        <section class="pd-cat" aria-labelledby="cat-${c.id}">
          ${titulo(c)}
          <ul class="pd-lista" data-stagger>${c.items.map(i => itemHtml(i, c)).join('')}
          </ul>
        </section>`).join('')}`;
    raiz.addEventListener('click', e => {
      const b = e.target.closest('[data-add]'); if (!b) return;
      const it = items.get(b.dataset.add);
      it.conExtras ? (P ? abrirFicha(it) : abrirExtras(it)) : agregar(it.id, []);
    });
    montarBarra();
  }

  /* Carta larga: menu.vista = "pestanas" → una categoría a la vez, pestaña inicial con los platos marcados destacado:true y buscador */
  function pintarPestanas(raiz) {
    const plano = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
    const dest = M.categorias.flatMap(c => c.items.filter(i => i.destacado).map(i => ({ i, c })));
    const tabs = [...(dest.length ? [{ id: 'destacados', nombre: M.destacados || 'Especialidades', antes: 'La casa recomienda', lista: dest, estrella: true }] : []),
      ...M.categorias.map(c => ({ ...c, lista: c.items.map(i => ({ i, c })) }))];
    let activa = tabs[0].id, q = '';
    raiz.innerHTML = `${temporadaHtml(M.temporada)}
      <div class="pd-barra-carta">
        <label class="pd-buscar"><span class="pd-solo-lector">Buscar un plato</span><input type="search" id="pd-buscar" placeholder="Buscar un plato (ej. camarón, sopa, arroz)" autocomplete="off"></label>
        <div class="pd-tabs" role="tablist" aria-label="Categorías de la carta">${tabs.map(t => `<button type="button" role="tab" class="pd-tab" data-tab="${t.id}">${t.estrella ? '★ ' : ''}${esc(t.nombre)}</button>`).join('')}</div>
      </div>
      <section class="pd-cat" id="pd-panel" aria-live="polite"></section>`;
    const panel = $('#pd-panel', raiz), tabsEl = $('.pd-tabs', raiz);
    const pintar = (subir) => {
      const hay = q.trim();
      tabsEl.querySelectorAll('.pd-tab').forEach(b => { const on = !hay && b.dataset.tab === activa; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); if (on) tabsEl.scrollTo({ left: b.offsetLeft - 16, behavior: 'smooth' }); });
      if (hay) {
        const k = plano(hay), r = M.categorias.flatMap(c => c.items.filter(i => plano(i.nombre + ' ' + (i.desc || '')).includes(k)).map(i => ({ i, c })));
        panel.innerHTML = `<h2 class="pd-res"><span class="grueso">${r.length ? r.length + (r.length === 1 ? ' plato' : ' platos') : 'Sin resultados'}</span></h2>` +
          (r.length ? `<ul class="pd-lista pd-in">${r.map(x => itemHtml(x.i, x.c)).join('')}</ul>` : `<p class="pd-vacio">No encontramos ese plato. Prueba con otra palabra o elige una categoría.</p>`);
      } else {
        const t = tabs.find(x => x.id === activa);
        panel.innerHTML = `${titulo(t)}<ul class="pd-lista pd-in">${t.lista.map(x => itemHtml(x.i, x.c)).join('')}</ul>`;
      }
      if (subir) { const top = raiz.getBoundingClientRect().top; if (top < 0) raiz.scrollIntoView({ block: 'start' }); }
    };
    tabsEl.addEventListener('click', e => { const b = e.target.closest('[data-tab]'); if (!b) return; activa = b.dataset.tab; q = ''; $('#pd-buscar', raiz).value = ''; pintar(true); });
    $('#pd-buscar', raiz).addEventListener('input', e => { q = e.target.value; pintar(false); });
    pintar(false);
  }

  function abrirProducto(id) {
    const it = items.get(id); if (!it) return;
    it.conExtras ? (P ? abrirFicha(it) : abrirExtras(it)) : agregar(it.id, []);
  }

  const claveDe = (id, xs, q) => id + '|' + [...xs].sort().join(',') + '|' + [...(q || [])].sort().join(',');
  function agregar(id, xs, cant = 1, quitar = [], pos = carrito.length) {   // pos: al editar, la línea vuelve a su lugar
    const l = carrito.find(l => claveDe(l.id, l.extras, l.quitar) === claveDe(id, xs, quitar));
    l ? l.cant += cant : carrito.splice(pos, 0, { id, extras: xs, cant, quitar });
    montarBarra(); actualizarBarra(true);
  }

  /* Ficha de la burger (menu.personalizar): n = índice de la línea del carrito cuando se edita. */
  function abrirFicha(it, n = null) {
    const ed = n == null ? null : carrito[n], cfg = { ing: it.ingredientes, mejora: it.mejora, combo: it.combo };   // en la carta: item.ingredientes [{n, fijo, x}], item.mejora, item.combo
    const ing = cfg.ing || [], quitar = new Set(ed ? ed.quitar : []);
    const cant0 = ed ? cuenta(ed.extras) : new Map();
    const xs = new Map(M.extras.filter(e => !e.mejora).map(e => e.id).map(x => [x, cant0.get(x) || 0]));
    let mejora = !!(cfg.mejora && cant0.get(cfg.mejora)), cant = ed ? ed.cant : 1;
    const bebs = !cfg.combo && P.bebida ? P.bebida.opciones.filter(b => items.has(b)) : [];
    let beb = bebs.find(b => cant0.get(b)) || '';
    const elegidas = () => [...[...xs].flatMap(([x, k]) => Array(k).fill(x)), ...(mejora ? [cfg.mejora] : []), ...(beb ? [beb] : [])];
    const total = () => (it.precio + elegidas().reduce((s, x) => s + precioDe(x), 0)) * cant;
    const mj = cfg.mejora && extras.get(cfg.mejora);
    abrirHoja(`
      <h2 class="pd-hoja-tit">${esc(it.nombre)}</h2>
      <p class="pd-sub">${plata(it.precio)}${cfg.combo ? ' · ' + esc(cfg.combo) : ''}</p>
      ${ing.length ? `<h3 class="pd-ficha-tit">${esc(P.quitar || 'Toca lo que no quieres')}</h3>
      <div class="pd-ings">${ing.map((g, i) => g.fijo
        ? `<span class="pd-ing fijo" title="${esc(P.fijo || 'Va siempre')}">${esc(g.n)}${g.x > 1 ? ' ×' + g.x : ''}</span>`
        : `<button type="button" class="pd-ing${quitar.has(g.n) ? ' off' : ''}" data-ing="${i}" aria-pressed="${quitar.has(g.n)}">${esc(g.n)}${g.x > 1 ? ' ×' + g.x : ''}</button>`).join('')}</div>` : ''}
      ${mj ? `<h3 class="pd-ficha-tit">${esc(P.mejora || 'Mejora tu burger')}</h3>
      <label class="pd-op pd-mejora"><input type="checkbox" id="pd-mej" ${mejora ? 'checked' : ''}><span>${esc(mj.nombre)} <b>+${plata(mj.precio)}</b>${mj.desc ? `<small>${esc(mj.desc)}</small>` : ''}</span></label>` : ''}
      <h3 class="pd-ficha-tit">${esc(P.extras_titulo || 'Agrega extras')}</h3>
      <ul class="pd-xs">${[...xs.keys()].map(x => `<li><span>${esc(extras.get(x).nombre)} <b>+${plata(extras.get(x).precio)}</b></span>
        <span class="pd-cant"><button type="button" class="pd-mini" data-xm="${x}" aria-label="Quitar ${esc(extras.get(x).nombre)}">−</button><span data-xn="${x}">${xs.get(x)}</span><button type="button" class="pd-mini" data-xp="${x}" aria-label="Sumar ${esc(extras.get(x).nombre)}">+</button></span></li>`).join('')}</ul>
      ${bebs.length ? `<fieldset class="pd-tipo pd-bebida"><legend>${esc(P.bebida.titulo || '¿Con bebida?')}</legend>
        ${['', ...bebs].map(b => `<label class="pd-op"><input type="radio" name="pd-beb" value="${b}" ${b === beb ? 'checked' : ''}><span>${b ? esc(items.get(b).nombre) + ` <b>+${plata(items.get(b).precio)}</b>` : esc(P.bebida.ninguna || 'Sin bebida')}</span></label>`).join('')}</fieldset>` : ''}
      <div class="pd-ficha-cant"><span>Cantidad</span><span class="pd-cant"><button type="button" class="pd-mini" id="pd-cm" aria-label="Una menos">−</button><span id="pd-cn">${cant}</span><button type="button" class="pd-mini" id="pd-cp" aria-label="Una más">+</button></span></div>
      <button type="button" class="pd-btn pd-btn-full" id="pd-ok">${esc(ed ? P.guardar || 'Guardar cambios' : P.boton || 'Agregar al pedido')} · <span id="pd-tot">${plata(total())}</span></button>`,
      h => {
        const tot = () => { $('#pd-tot', h).textContent = plata(total()); };
        h.querySelectorAll('[data-ing]').forEach(b => b.onclick = () => {
          const g = ing[b.dataset.ing].n; quitar.has(g) ? quitar.delete(g) : quitar.add(g);
          b.classList.toggle('off', quitar.has(g)); b.setAttribute('aria-pressed', quitar.has(g));
        });
        const xn = (x, d) => { xs.set(x, Math.max(0, Math.min(5, xs.get(x) + d))); h.querySelector(`[data-xn="${x}"]`).textContent = xs.get(x); tot(); };
        h.querySelectorAll('[data-xp]').forEach(b => b.onclick = () => xn(b.dataset.xp, 1));
        h.querySelectorAll('[data-xm]').forEach(b => b.onclick = () => xn(b.dataset.xm, -1));
        const m = $('#pd-mej', h); if (m) m.onchange = () => { mejora = m.checked; tot(); };
        h.querySelectorAll('input[name=pd-beb]').forEach(r => r.onchange = () => { beb = r.value; tot(); });
        const cn = d => { cant = Math.max(1, Math.min(10, cant + d)); $('#pd-cn', h).textContent = cant; tot(); };
        $('#pd-cm', h).onclick = () => cn(-1); $('#pd-cp', h).onclick = () => cn(1);
        $('#pd-ok', h).onclick = () => {
          const q = ing.filter(g => quitar.has(g.n)).map(g => g.n);
          if (ed) { carrito.splice(n, 1); }
          agregar(it.id, elegidas(), cant, q, ed ? n : carrito.length);
          ed ? abrirPedido() : h.close();
        };
      });
  }

  /* ---------- Hoja (dialog nativo: foco atrapado y Esc incluidos) ---------- */
  let hoja;
  function abrirHoja(html, alPintar) {
    if (!hoja) {
      hoja = document.createElement('dialog'); hoja.className = 'pd-hoja';
      hoja.addEventListener('click', e => { if (e.target === hoja) hoja.close(); });
      document.body.append(hoja);
    }
    hoja.innerHTML = `<button type="button" class="pd-cerrar" aria-label="Cerrar">×</button>${html}`;
    $('.pd-cerrar', hoja).onclick = () => hoja.close();
    if (!hoja.open) hoja.showModal();
    alPintar && alPintar(hoja);
  }

  function abrirExtras(it) {
    const sel = new Set();
    const total = () => it.precio + [...sel].reduce((s, x) => s + extras.get(x).precio, 0);
    abrirHoja(`
      <h2 class="pd-hoja-tit">${esc(it.nombre)}</h2>
      <p class="pd-sub">¿Le subimos el nivel? Extras opcionales</p>
      <div class="pd-extras">${M.extras.map(x => `
        <label class="pd-chip"><input type="checkbox" value="${x.id}"><span>${esc(x.nombre)} <b>+${plata(x.precio)}</b></span></label>`).join('')}
      </div>
      <button type="button" class="pd-btn pd-btn-full" id="pd-ok">Agregar · <span id="pd-tot">${plata(it.precio)}</span></button>`,
      h => {
        h.querySelectorAll('input').forEach(c => c.onchange = () => { c.checked ? sel.add(c.value) : sel.delete(c.value); $('#pd-tot', h).textContent = plata(total()); });
        $('#pd-ok', h).onclick = () => { agregar(it.id, [...sel]); h.close(); };
      });
  }

  /* ---------- Barra fija inferior ---------- */
  let barra;
  function montarBarra() {
    if (barra) return;
    barra = document.createElement('div'); barra.className = 'pd-barra'; barra.hidden = true;
    barra.innerHTML = `<button type="button" class="pd-btn pd-btn-full" id="pd-ver">
      <span class="pd-cuenta" aria-live="polite"></span><span>${R ? 'Ver reserva' : 'Ver pedido'}</span>${R ? '' : '<span class="pd-sum"></span>'}</button>`;
    document.body.append(barra);
    $('#pd-ver').onclick = abrirPedido;
  }
  function actualizarBarra(salto) {
    barra.hidden = !carrito.length;
    $('.pd-cuenta', barra).textContent = unidades();
    const sm = $('.pd-sum', barra); if (sm) sm.textContent = plata(subtotal());
    if (salto) { const c = $('.pd-cuenta', barra); c.classList.remove('pd-salto'); void c.offsetWidth; c.classList.add('pd-salto'); }
  }

  /* ---------- Revisar pedido + tipo + datos ---------- */
  function abrirPedido() {
    const hayDom = D.domicilio !== false;
    const lineas = carrito.map((l, n) => {
      const it = items.get(l.id);
      return `<li class="pd-linea">
        <div><b>${esc(it.nombre)}</b>${detalle(l) ? `<small class="pd-sin">${esc(detalle(l))}</small>` : ''}${l.extras.length ? `<small>+ ${esc(extrasTxt(l))}</small>` : ''}${P && it.conExtras ? `<button type="button" class="pd-editar" data-editar="${n}">Editar</button>` : ''}</div>
        <div class="pd-cant">
          <button type="button" class="pd-mini" data-menos="${n}" aria-label="Quitar uno de ${esc(it.nombre)}">−</button>
          <span>${l.cant}</span>
          <button type="button" class="pd-mini" data-mas="${n}" aria-label="Sumar uno de ${esc(it.nombre)}">+</button>
        </div>
        <span class="pd-precio">${plata(precioLinea(l))}</span></li>`;
    }).join('');
    /* menu.sugerir = { categoria, titulo }: al revisar el pedido se ofrece esa categoría (ej. bebidas) para sumarla con un toque */
    const sug = !R && M.sugerir ? ((M.categorias.find(c => c.id === M.sugerir.categoria) || {}).items || []) : [];
    const sugHtml = sug.length ? `<div class="pd-sugerir"><p>${esc(M.sugerir.titulo || '¿Le sumas algo más?')}</p><div class="pd-sugerir-fila">${sug.map(i => {
      const n = carrito.filter(l => l.id === i.id).reduce((s, l) => s + l.cant, 0);
      return `<button type="button" class="pd-sug${n ? ' on' : ''}" data-sug="${esc(i.id)}" aria-label="Sumar ${esc(i.nombre)}"><span>${esc(i.nombre)}</span><b>+${plata(i.precio)}</b>${n ? `<i>${n}</i>` : ''}</button>`; }).join('')}</div></div>` : '';
    abrirHoja(`
      <h2 class="pd-hoja-tit">${R ? 'Tu reserva' : 'Tu pedido'}</h2>
      <ul class="pd-lineas">${lineas}</ul>
      ${sugHtml}
      ${R ? '' : `<p class="pd-subtotal">Subtotal <b>${plata(subtotal())}</b></p>`}
      <div id="pd-totales"></div>

      ${R ? '' : `<fieldset class="pd-tipo"><legend>¿Cómo lo quieres?</legend>
        <label class="pd-op"><input type="radio" name="tipo" value="llevar" ${datos.tipo === 'llevar' ? 'checked' : ''}><span>Para llevar<small>Retiras en el local</small></span></label>
        ${hayDom ? `<label class="pd-op"><input type="radio" name="tipo" value="domicilio" ${datos.tipo === 'domicilio' ? 'checked' : ''}><span>A domicilio<small>${D.envio == null ? 'Envío por confirmar' : 'Envío ' + plata(D.envio)}${D.domicilio === 'confirmar' ? ' ' + marca('¿hace domicilio?') : ''}</small></span></label>` : ''}
      </fieldset>`}

      <div class="pd-campos" id="pd-campos"></div>
      <p class="pd-error" id="pd-error" role="alert"></p>
      <button type="button" class="pd-btn pd-btn-full" id="pd-enviar">${R ? 'Reservar por WhatsApp' : 'Enviar pedido por WhatsApp'}</button>`,
      h => {
        h.querySelectorAll('[data-mas]').forEach(b => b.onclick = () => { carrito[b.dataset.mas].cant++; actualizarBarra(); abrirPedido(); });
        h.querySelectorAll('[data-editar]').forEach(b => b.onclick = () => { const l = carrito[b.dataset.editar]; abrirFicha(items.get(l.id), +b.dataset.editar); });
        h.querySelectorAll('[data-sug]').forEach(b => b.onclick = () => { agregar(b.dataset.sug, []); abrirPedido(); });
        h.querySelectorAll('[data-menos]').forEach(b => b.onclick = () => {
          const l = carrito[b.dataset.menos]; l.cant--; if (!l.cant) carrito.splice(b.dataset.menos, 1);
          actualizarBarra(); carrito.length ? abrirPedido() : h.close();
        });
        h.querySelectorAll('input[name=tipo]').forEach(r => r.onchange = () => { datos.tipo = r.value; pintarCampos(h); pintarTotales(h); });
        pintarCampos(h);
        $('#pd-enviar', h).onclick = () => enviar(h);
      });
  }

  function pintarTotales(h) {
    const c = $('#pd-totales', h); if (!c) return;
    const e = envioActual();
    if (datos.tipo !== 'domicilio' || !sectores()) { c.innerHTML = ''; return; }
    const sinCosto = !!datos.sector && e == null;   /* envío por confirmar: el costo se acuerda por WhatsApp */
    c.innerHTML = `<p class="pd-fila">Envío${datos.sector ? ' a ' + esc(datos.sector) : ''} <b>${sinCosto ? 'te lo confirmamos por WhatsApp' : e == null ? 'elige tu sector' : plata(e)}</b></p>
      <p class="pd-subtotal pd-total">${sinCosto ? 'Subtotal <b>' + plata(subtotal()) + ' + envío</b>' : 'Total <b>' + (e == null ? '—' : plata(subtotal() + e)) + '</b>'}</p>`;
  }

  function campo(id, etiqueta, extra = '') {
    return `<label class="pd-campo"><span>${etiqueta}</span><input id="pd-${id}" value="${esc(datos[id])}" ${extra}></label>`;
  }
  function pintarCampos(h) {
    const c = $('#pd-campos', h);
    if (!datos.tipo) { c.innerHTML = ''; return; }
    if (R) {
      c.innerHTML = campo('nombre', 'Tu nombre', 'autocomplete="given-name" required') +
        campo('dia', '¿Qué día prefieres?', 'placeholder="Ej.: viernes o la próxima semana"') +
        `<label class="pd-campo"><span>Horario preferido</span><select id="pd-franja">${['Mañana', 'Tarde', 'Noche'].map(o => `<option ${o === datos.franja ? 'selected' : ''}>${o}</option>`).join('')}</select></label>` +
        campo('nota', 'Nota (opcional)', 'placeholder="Algo que debamos saber"');
      c.querySelectorAll('input, select').forEach(i => i.oninput = i.onchange = () => { datos[i.id.slice(3)] = i.value.trim(); });
      return;
    }
    c.innerHTML = campo('nombre', 'Tu nombre', 'autocomplete="given-name" required') +
      (window.REST ? campo('celular', 'Tu celular', 'type="tel" inputmode="tel" autocomplete="tel" placeholder="09XXXXXXXX" required') : '') +
      (datos.tipo === 'llevar'
        ? `<label class="pd-campo"><span>¿Cuándo pasas?</span><select id="pd-retiro">${['Lo antes posible', 'En 30 minutos', 'En 1 hora'].map(o => `<option ${o === datos.retiro ? 'selected' : ''}>${o}</option>`).join('')}</select></label>`
        : (sectores() ? `<label class="pd-campo"><span>Sector</span><select id="pd-sector"><option value="">Elige tu sector</option>${sectores().map(z => `<option ${z.nombre === datos.sector ? 'selected' : ''} value="${esc(z.nombre)}">${esc(z.nombre)}${z.costo == null ? '' : ' · envío ' + plata(z.costo) + (z.ejemplo ? ' (ejemplo)' : '')}</option>`).join('')}</select></label>` : '') +
          campo('direccion', 'Dirección', 'autocomplete="street-address" required') +
          campo('referencia', 'Referencia (casa, color, junto a…)') +
          `<button type="button" class="pd-btn pd-btn-sec" id="pd-ubi">${datos.ubicacion ? 'Ubicación agregada ✓' : 'Usar mi ubicación'}</button><p class="pd-sub" id="pd-ubi-estado"></p>`) +
      (D.programar ? `<fieldset class="pd-tipo pd-cuando"><legend>¿Para cuándo?</legend>
        <label class="pd-op"><input type="radio" name="cuando" value="ahora" ${datos.cuando === 'ahora' ? 'checked' : ''}><span>Ahora<small>Lo preparamos ya</small></span></label>
        <label class="pd-op"><input type="radio" name="cuando" value="programar" ${datos.cuando === 'programar' ? 'checked' : ''}><span>Más tarde<small>Tú eliges la hora</small></span></label></fieldset>
        ${datos.cuando === 'programar' ? `<label class="pd-campo"><span>Hora</span><input id="pd-hora" type="time" value="${esc(datos.hora)}" required></label>` : ''}` : '') +
      campo('nota', 'Nota para la cocina (opcional)', 'placeholder="Sin cebolla, salsa aparte…"');
    c.querySelectorAll('input:not([type=radio]), select').forEach(i => i.oninput = i.onchange = () => { datos[i.id.slice(3)] = i.value.trim(); if (i.id === 'pd-sector') pintarTotales(h); });
    c.querySelectorAll('input[name=cuando]').forEach(r => r.onchange = () => { datos.cuando = r.value; pintarCampos(h); });
    const u = $('#pd-ubi', h); if (u) u.onclick = () => ubicar(h);
  }

  function ubicar(h) {
    const est = $('#pd-ubi-estado', h);
    if (!navigator.geolocation) { est.textContent = 'Tu navegador no comparte ubicación. Escribe una referencia clara.'; return; }
    est.textContent = 'Buscando tu ubicación…';
    navigator.geolocation.getCurrentPosition(
      p => { datos.ubicacion = `https://maps.google.com/?q=${p.coords.latitude.toFixed(6)},${p.coords.longitude.toFixed(6)}`; est.textContent = 'Listo: el repartidor recibirá el punto en el mapa.'; $('#pd-ubi', h).textContent = 'Ubicación agregada ✓'; },
      () => { est.textContent = 'No se pudo obtener la ubicación. Revisa el permiso del navegador o escribe una referencia.'; },
      { enableHighAccuracy: true, timeout: 10000 });
  }

  function mensaje() {
    if (R) return [D.saludoPedido || `Hola ${D.cliente}, quiero reservar desde la web`, '',
      ...carrito.map(l => `${l.cant} × ${items.get(l.id).nombre}`), '',
      `Nombre: ${datos.nombre}`, datos.dia ? `Día preferido: ${datos.dia}` : null, `Horario preferido: ${datos.franja}`,
      datos.nota ? `Nota: ${datos.nota}` : null].filter(x => x !== null).join('\n');
    const l = carrito.map(l => {
      const it = items.get(l.id);
      return `${l.cant} × ${it.nombre} — ${plata(precioLinea(l))}` + (detalle(l) ? `\n   ${detalle(l)}` : '') + (l.extras.length ? `\n   + ${extrasTxt(l)}` : '');
    }).join('\n');
    const dom = datos.tipo === 'domicilio', e = envioActual();
    const cuenta = !dom ? `Total: ${plata(subtotal())}`
      : e == null ? `Subtotal: ${plata(subtotal())} + envío por confirmar`
      : `Subtotal: ${plata(subtotal())} + envío ${plata(e)} = Total: ${plata(subtotal() + e)}`;
    return [
      D.saludoPedido || `Hola ${D.cliente}, quiero hacer un pedido desde la web`, '', l, '',
      cuenta,
      `Tipo: ${dom ? 'A domicilio' : 'Para llevar'}`,
      D.programar && datos.cuando === 'programar' ? `Programado para las ${datos.hora}` : null,
      dom && datos.sector ? `Sector: ${datos.sector}` : null,
      `Nombre: ${datos.nombre}`,
      dom ? `Dirección: ${datos.direccion}` : `Retiro: ${datos.retiro}`,
      dom && datos.referencia ? `Referencia: ${datos.referencia}` : null,
      dom && datos.ubicacion ? `Ubicación: ${datos.ubicacion}` : null,
      datos.nota ? `Nota: ${datos.nota}` : null
    ].filter(x => x !== null).join('\n');
  }

  /* Módulo de restaurante (window.REST): el pedido queda guardado en la base ANTES de abrir WhatsApp. El total, el envío y el stock los calcula la base;
     las extras viajan como productos aparte (misma cantidad que su burger) para que el dueño vea todo en el dashboard.
     Con menu.personalizar cada burger lleva su número (grupo) y lo que se quitó (detalle), y la caja la muestra con sus cambios. */
  const lineasBase = () => carrito.flatMap((l, i) => {
    const g = P && i < 60 ? { grupo: i + 1 } : {};
    return [{ producto: l.id, cantidad: l.cant, ...g, ...(P && detalle(l) ? { detalle: detalle(l) } : {}) },
      ...[...cuenta(l.extras)].map(([x, k]) => ({ producto: x, cantidad: k * l.cant, ...g }))];
  });
  const horaISO = hhmm => { const [h, m] = hhmm.split(':'); const d = new Date(); const f = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Guayaquil' }).format(d);
    const t = new Date(`${f}T${h.padStart(2, '0')}:${m}:00-05:00`); if (t < d) t.setDate(t.getDate() + 1); return t.toISOString(); };
  async function guardarEnBase() {
    const dom = datos.tipo === 'domicilio';
    return window.REST.rpc('pedido_crear', { p_nombre: datos.nombre, p_telefono: datos.celular, p_canal: datos.tipo, p_sector: dom ? datos.sector : null,
      p_direccion: dom ? [datos.direccion, datos.referencia].filter(Boolean).join(' · ') : null, p_maps: dom && datos.ubicacion ? datos.ubicacion : null,
      p_nota: datos.nota || null, p_programado: D.programar && datos.cuando === 'programar' && datos.hora ? horaISO(datos.hora) : null, p_lineas: lineasBase() });
  }

  async function enviar(h) {
    const err = $('#pd-error', h);
    const falta = R ? (!datos.nombre ? 'Escribe tu nombre para saber de quién es la reserva.' : '') : !datos.tipo ? 'Elige si lo quieres para llevar o a domicilio.'
      : !datos.nombre ? 'Escribe tu nombre para saber de quién es el pedido.'
      : window.REST && !datos.celular ? 'Escribe tu celular para avisarte de tu pedido.'
      : datos.tipo === 'domicilio' && sectores() && !datos.sector ? 'Elige tu sector para calcular el envío.'
      : datos.tipo === 'domicilio' && !datos.direccion ? 'Escribe la dirección de entrega.'
      : D.programar && datos.cuando === 'programar' && !datos.hora ? 'Elige la hora a la que quieres tu pedido.' : '';
    if (falta) { err.textContent = falta; return; }
    err.textContent = '';
    let numero = null, urlWA = '';
    if (window.REST && !R) {
      const btn = $('#pd-enviar', h); btn.disabled = true; btn.textContent = 'Enviando…';
      const w = window.open('', '_blank'); if (w) w.opener = null;     // se abre antes de esperar a la base para que el navegador no bloquee WhatsApp
      try { numero = (await guardarEnBase()).numero; }
      catch (e) { if (w) w.close(); err.textContent = e.message; btn.disabled = false; btn.textContent = 'Enviar pedido por WhatsApp'; return; }
      urlWA = wa(D.waCliente, `Pedido #${numero}\n` + mensaje());
      if (w) w.location.href = urlWA; else window.open(urlWA, '_blank', 'noopener');
    } else { urlWA = wa(D.waCliente, mensaje()); window.open(urlWA, '_blank', 'noopener'); }
    guardarPrueba();
    abrirHoja(`
      <div class="pd-listo" aria-hidden="true">✓</div>
      <h2 class="pd-hoja-tit">${R ? 'Tu reserva se abrió en WhatsApp' : numero ? `Pedido #${numero} recibido` : 'Tu pedido se abrió en WhatsApp'}</h2>
      <p class="pd-sub">${R ? `Envía el mensaje. ${D.corto || D.cliente} te confirma el día y la hora.` : `${numero ? 'Ya lo recibimos. ' : ''}Envía el mensaje de WhatsApp para confirmarlo. ${D.corto || D.cliente} te responde con el tiempo${datos.tipo === 'domicilio' ? (envioActual() == null ? ' y el costo de envío' : ' de entrega') : ' de retiro'}.`}</p>
      <a class="pd-btn pd-btn-sec pd-btn-full" href="${esc(urlWA)}" target="_blank" rel="noopener" style="text-align:center;text-decoration:none">¿No se abrió WhatsApp? Ábrelo aquí</a>
      <button type="button" class="pd-btn pd-btn-full" id="pd-nuevo">${R ? 'Hacer otra reserva' : 'Hacer otro pedido'}</button>`,
      hh => { $('#pd-nuevo', hh).onclick = () => { carrito.length = 0; actualizarBarra(); hh.close(); }; });
  }

  /* Copia local solo para mostrar el panel "lo que ve el negocio" en la presentación (no es la base real). */
  function guardarPrueba() {
    try {
      const k = D.claveDemo, lista = JSON.parse(localStorage.getItem(k) || '[]');
      lista.push({ fecha: new Date().toISOString(), tipo: datos.tipo, total: subtotal(), envio: envioActual() || 0,
        sector: datos.tipo === 'domicilio' ? datos.sector : '', nombre: datos.nombre, dia: datos.dia, franja: datos.franja, nota: datos.nota,
        programado: D.programar && datos.cuando === 'programar' ? datos.hora : '',
        lineas: carrito.map(l => ({ id: l.id, nombre: items.get(l.id).nombre, cant: l.cant, extras: l.extras })) });
      localStorage.setItem(k, JSON.stringify(lista.slice(-50)));
    } catch (e) { /* sin almacenamiento: el pedido igual sale por WhatsApp */ }
  }

  window.Pedido = { pintarCarta, abrirProducto, mensaje, carrito, datos, plata, esc, items };
})();
