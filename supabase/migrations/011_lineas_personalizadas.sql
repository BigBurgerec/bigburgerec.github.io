-- Módulo de restaurante · 011 burgers personalizadas (origen: Big Burger, dic 2026).
-- El cliente quita ingredientes («sin cebolla») y suma extras, doble carne y bebida a CADA burger, y lo puede cambiar en el carrito.
-- Cada línea del pedido trae opcionalmente:
--   grupo   = número de la burger dentro del pedido (1, 2, 3…): une la burger con sus extras, su doble carne y su bebida.
--   detalle = lo que el cliente quitó, en palabras («Sin cebolla, Sin tomate»). Es una nota para cocina: no cambia el precio.
-- Los precios y el total siguen saliendo SOLO de la base (§4.5); el navegador solo manda productos, cantidades, grupo y detalle.
-- Las líneas ya no se funden si son de burgers distintas (antes, dos Clásicas con cambios distintos quedaban en una sola línea).
-- REEMPLAZA de forma explícita (create or replace): _crear_venta con modo, pedidos_pendientes, pedido_resolver y ventas_hoy (todas de 008).
-- Las líneas viejas (sin grupo ni detalle) se siguen leyendo igual.

alter table big_burger.venta_lineas
  add column grupo int check (grupo is null or grupo between 1 and 60),
  add column detalle text check (detalle is null or length(detalle) <= 300);

-- Motor de ventas: valida, calcula con los precios de la base y guarda cada línea con su grupo y su detalle.
-- Tope por producto: la suma del pedido (todas sus burgers) no pasa de config.max_unidades_linea.
create or replace function big_burger._crear_venta(
  p_canal text, p_origen text, p_estado text, p_staff uuid, p_clave text, p_cliente text, p_telefono text, p_sector text,
  p_direccion text, p_maps text, p_nota text, p_programado timestamptz, p_envio int, p_lineas jsonb, p_modo text
) returns bigint language plpgsql security definer set search_path = '' as $$
declare
  d date := big_burger.hoy_ec(); maxl int := (select max_unidades_linea from big_burger.config where id = 1);
  it record; prod big_burger.productos; id_v bigint; tot int := 0; uni int := 0; burg int := 0; num int; lineas jsonb;
begin
  perform pg_advisory_xact_lock(hashtext('big_burger.ventas'));
  begin
    if jsonb_typeof(p_lineas) <> 'array' or jsonb_array_length(p_lineas) not between 1 and 80 then raise exception 'x'; end if;
    if exists (select 1 from jsonb_array_elements(p_lineas) as e (v)
               where jsonb_typeof(e.v) <> 'object' or e.v->>'producto' is null or (e.v->>'cantidad')::int is null
                  or coalesce((e.v->>'grupo')::int, 1) not between 1 and 60 or length(coalesce(e.v->>'detalle', '')) > 300) then
      raise exception 'x';
    end if;
    -- la misma línea repetida (mismo producto, grupo y detalle) se suma; burgers distintas quedan separadas y en el orden del cliente
    select jsonb_agg(jsonb_build_object('producto', producto, 'cantidad', cant, 'grupo', grupo, 'detalle', det) order by primero) into lineas
    from (select producto, grupo, det, sum(cantidad)::int as cant, min(n) as primero
          from (select e.v->>'producto' as producto, (e.v->>'cantidad')::int as cantidad, (e.v->>'grupo')::int as grupo,
                       nullif(trim(coalesce(e.v->>'detalle', '')), '') as det, e.n
                from jsonb_array_elements(p_lineas) with ordinality as e (v, n)) x
          group by producto, grupo, det) g;
    if lineas is null then raise exception 'x'; end if;
  exception when others then
    raise exception 'El pedido no es válido.';
  end;
  if exists (select 1 from jsonb_array_elements(p_lineas) as e (v) where (e.v->>'cantidad')::int < 1) then
    raise exception 'Cada producto lleva entre 1 y % unidades.', maxl;
  end if;
  for it in select producto, sum(cantidad)::int as cantidad from jsonb_to_recordset(lineas) as x (producto text, cantidad int) group by producto loop
    if it.cantidad > maxl then raise exception 'Cada producto lleva entre 1 y % unidades.', maxl; end if;
    select * into prod from big_burger.productos where clave = it.producto and activo;
    if not found then raise exception 'Uno de los productos ya no está disponible.'; end if;
    perform big_burger._hay_stock(it.producto, it.cantidad, d);
    tot := tot + prod.precio_cent * it.cantidad; uni := uni + it.cantidad;
    if prod.cuenta_burger then burg := burg + it.cantidad; end if;
  end loop;
  select coalesce(max(numero), 0) + 1 into num from big_burger.ventas where dia = d;
  insert into big_burger.ventas (dia, numero, canal, origen, modo, estado, clave, staff_id, cliente, telefono, sector, direccion, maps_url, nota, programado,
                                 envio_cent, total_cent, unidades, hamburguesas, resuelto_en)
  values (d, num, p_canal, p_origen, p_modo, p_estado, p_clave, p_staff, p_cliente, p_telefono, p_sector, p_direccion, p_maps, p_nota, p_programado,
          p_envio, tot + p_envio, uni, burg, case when p_estado = 'confirmada' then now() end)
  returning id into id_v;
  insert into big_burger.venta_lineas (venta_id, producto, nombre, cantidad, precio_cent, cuenta_burger, grupo, detalle)
    select id_v, t.producto, p.nombre, t.cantidad, p.precio_cent, p.cuenta_burger, t.grupo, t.detalle
    from (select e.v->>'producto' as producto, (e.v->>'cantidad')::int as cantidad, (e.v->>'grupo')::int as grupo, e.v->>'detalle' as detalle, e.n
          from jsonb_array_elements(lineas) with ordinality as e (v, n)) t
    join big_burger.productos p on p.clave = t.producto
    order by t.n;
  if p_estado = 'confirmada' then perform big_burger._descontar_stock(id_v, p_staff); end if;
  return id_v;
end $$;

-- Pedidos que esperan a la caja: cada línea con su grupo y su detalle, para mostrar cada burger con sus cambios.
create or replace function big_burger.pedidos_pendientes() returns json language plpgsql stable security definer set search_path = '' as $$
begin
  if not big_burger.es_staff() then raise exception 'Solo el personal.'; end if;
  return coalesce((select json_agg(x order by (x->>'id')::bigint) from (
    select json_build_object('id', v.id, 'numero', v.numero, 'canal', v.canal, 'origen', v.origen, 'modo', v.modo, 'cliente', v.cliente, 'telefono', v.telefono,
        'sector', v.sector, 'direccion', v.direccion, 'maps_url', v.maps_url, 'nota', v.nota, 'programado', v.programado, 'envio_cent', v.envio_cent,
        'total_cent', v.total_cent, 'unidades', v.unidades, 'creado', v.creado, 'vencido', big_burger._vencido(v),
        'lineas', (select json_agg(json_build_object('nombre', l.nombre, 'cantidad', l.cantidad, 'producto', l.producto, 'grupo', l.grupo, 'detalle', l.detalle,
                     'cuenta_burger', l.cuenta_burger) order by l.id) from big_burger.venta_lineas l where l.venta_id = v.id)) as x
    from big_burger.ventas v where v.estado = 'pendiente' order by v.id limit 60) t), '[]'::json);
end $$;

create or replace function big_burger.ventas_hoy() returns json language plpgsql stable security definer set search_path = '' as $$
begin
  if not big_burger.es_staff() then raise exception 'Solo el personal.'; end if;
  return coalesce((select json_agg(x order by (x->>'id')::bigint desc) from (
    select json_build_object('id', v.id, 'numero', v.numero, 'canal', v.canal, 'origen', v.origen, 'modo', v.modo, 'cliente', v.cliente, 'estado', v.estado,
        'total_cent', v.total_cent, 'unidades', v.unidades, 'creado', v.creado, 'quien', s.nombre, 'puede_anular', v.estado = 'confirmada' and (big_burger.es_admin()
           or (v.staff_id = auth.uid() and now() - coalesce(v.resuelto_en, v.creado) <= make_interval(mins => (select anular_minutos from big_burger.config where id = 1)))),
        'lineas', (select json_agg(json_build_object('nombre', l.nombre, 'cantidad', l.cantidad, 'producto', l.producto, 'grupo', l.grupo, 'detalle', l.detalle,
                     'cuenta_burger', l.cuenta_burger) order by l.id) from big_burger.venta_lineas l where l.venta_id = v.id)) as x
    from big_burger.ventas v left join big_burger.staff s on s.user_id = v.staff_id
    where v.dia = big_burger.hoy_ec() and v.estado in ('confirmada', 'anulada') and (big_burger.es_admin() or v.staff_id = auth.uid())
    order by v.id desc limit 100) t), '[]'::json);
end $$;
-- Aceptar o rechazar (igual que en 008): el stock se revisa con el total de cada producto, porque ahora un producto puede venir en varias líneas.
create or replace function big_burger.pedido_resolver(p_id bigint, p_accion text) returns void language plpgsql security definer set search_path = '' as $$
declare v big_burger.ventas; l record;
begin
  if not big_burger.es_staff() then raise exception 'Solo el personal.'; end if;
  if p_accion not in ('confirmar', 'rechazar') then raise exception 'Acción no válida.'; end if;
  perform pg_advisory_xact_lock(hashtext('big_burger.ventas'));
  select * into v from big_burger.ventas where id = p_id for update;
  if not found or v.origen not in ('web', 'pantalla') then raise exception 'No existe ese pedido.'; end if;
  if v.estado <> 'pendiente' then raise exception 'Ese pedido ya fue resuelto.'; end if;
  if p_accion = 'rechazar' then
    update big_burger.ventas set estado = 'rechazada', staff_id = auth.uid(), resuelto_en = now() where id = p_id;
    return;
  end if;
  if big_burger._vencido(v) then raise exception 'Este pedido venció: solo se puede rechazar.'; end if;
  for l in select producto, sum(cantidad)::int as cantidad from big_burger.venta_lineas where venta_id = p_id group by producto loop
    perform big_burger._hay_stock(l.producto, l.cantidad, v.dia);
  end loop;
  update big_burger.ventas set estado = 'confirmada', staff_id = auth.uid(), resuelto_en = now() where id = p_id;
  perform big_burger._descontar_stock(p_id, auth.uid());
end $$;

-- create or replace conserva los permisos que ya tenían.
