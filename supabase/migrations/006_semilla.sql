-- Módulo de restaurante · 006 datos de Big Burger (generado por scripts/migraciones-modulo.py desde clientes/big-burger/cliente.json).
-- Se puede volver a correr: actualiza nombre y precio sin duplicar. Los precios están en centavos.
-- ATENCIÓN: los costos de envío por sector son DE EJEMPLO hasta que el cliente los confirme.
insert into big_burger.productos (clave, nombre, categoria, precio_cent, lema, ingredientes, foto, cuenta_burger, controla_stock, activo, orden) values
  ('roasted-beef', 'Roasted Beef', 'especiales', 1000, 'Combo Full Premium', 'Roast beef, Pan ciabatta, Holandés ×2, Tocino, Labneh ×2, Salsa de la casa ×2, Lechuga, Tomate', null, true, true, true, 0),
  ('pulled-pork', 'Pulled Pork', 'especiales', 1000, 'Combo Full Premium', 'Pulled pork, Pan ciabatta, Holandés, Tocino, Labneh, Salsa de la casa, Lechuga, Tomate', null, true, true, true, 1),
  ('big-gold', 'BIG GOLD', 'especiales', 1000, 'Combo Full Premium', 'Carne 140 g, Pan de papa, Pulled pork, Holandés, Labneh, Tocino, Salsa de la casa, Salsa de tomate', null, true, true, true, 2),
  ('portobello', 'Portobello', 'especiales', 750, 'Especial de la casa', 'Carne 140 g, Pan de papa, Portobello, Tocino, Cheddar, Labneh, Lechuga, Tomate, Salsa de la casa, Salsa de tomate', null, true, true, true, 3),
  ('americana', 'Americana', 'hamburguesas', 500, null, 'Carne 140 g, Pan de papa, Cheddar, Tocino, Cebolla, Lechuga, Tomate, Salsa de la casa, Salsa de tomate', null, true, true, true, 4),
  ('tocino-lovers', 'Tocino Lovers', 'hamburguesas', 700, null, 'Carne 140 g, Pan de papa, Tocino ×4, Cheddar, Lechuga, Tomate, Salsa de la casa, Salsa de tomate', null, true, true, true, 5),
  ('big-maple', 'Big Maple', 'hamburguesas', 600, null, 'Carne 140 g, Pan de papa, Tocino, Cheddar, Maple, Lechuga, Tomate, Salsa de la casa, Salsa de tomate', null, true, true, true, 6),
  ('hawaiian', 'Hawaiian', 'hamburguesas', 550, null, 'Carne 140 g, Pan de papa, Piña, Tocino, Cheddar, Lechuga, Tomate, Salsa de la casa, Salsa de tomate', null, true, true, true, 7),
  ('bacon-cheese', 'Bacon & Cheese', 'hamburguesas', 450, null, 'Carne 140 g, Pan de papa, Tocino, Cheddar, Lechuga, Tomate, Salsa de la casa, Salsa de tomate', null, true, true, true, 8),
  ('bacon', 'Bacon', 'hamburguesas', 400, null, 'Carne 140 g, Pan de papa, Tocino, Lechuga, Tomate, Salsa de la casa, Salsa de tomate', null, true, true, true, 9),
  ('cheddar', 'Cheddar', 'hamburguesas', 350, null, 'Carne 140 g, Pan de papa, Cheddar, Lechuga, Tomate, Salsa de la casa, Salsa de tomate', null, true, true, true, 10),
  ('clasica', 'Clásica', 'hamburguesas', 300, null, 'Carne 140 g, Pan de papa, Lechuga, Tomate, Salsa de la casa, Salsa de tomate', null, true, true, true, 11),
  ('jamaica-500', 'Jamaica 500 ml', 'bebidas', 175, null, null, null, false, false, true, 12),
  ('jamaica-1l', 'Jamaica 1 litro', 'bebidas', 250, null, null, null, false, false, true, 13),
  ('x-cheddar', 'Cheddar extra', 'extras', 100, null, null, null, false, false, true, 14),
  ('x-holandes', 'Holandés extra', 'extras', 100, null, null, null, false, false, true, 15),
  ('x-tocino', 'Tocino extra', 'extras', 100, null, null, null, false, false, true, 16),
  ('x-pina', 'Piña extra', 'extras', 125, null, null, null, false, false, true, 17),
  ('x-labneh', 'Labneh extra', 'extras', 200, null, null, null, false, false, true, 18),
  ('x-portobello', 'Portobello extra', 'extras', 250, null, null, null, false, false, true, 19),
  ('up-doble', 'Doble carne premium', 'mejoras', 200, null, 'Hazla más grande · 2 carnes · 280 g', null, false, false, true, 20)
on conflict (clave) do update set nombre = excluded.nombre, categoria = excluded.categoria, precio_cent = excluded.precio_cent, lema = excluded.lema,
  ingredientes = excluded.ingredientes, foto = excluded.foto, cuenta_burger = excluded.cuenta_burger, controla_stock = excluded.controla_stock, activo = true, orden = excluded.orden;

-- Productos que salieron de la carta: quedan inactivos (no se borran porque las ventas viejas los nombran).
update big_burger.productos set activo = false where clave in ('big-mapple', 'hawaiian-bbq', 'doble-americana', 'bebida-gaseosa', 'bebida-agua', 'bebida-jugo', 'x-carne', 'x-queso');

-- Sin sectores de entrega todavía (solo para llevar). Se agregan después con sector_guardar(nombre, costo_cent, true, orden) o regenerando esta semilla.

-- Primer dueño: crea el usuario en Supabase › Authentication › Add user (o reutiliza el que ya tenga por otro negocio) y luego corre, con su correo.
-- En el proyecto COMPARTIDO el registro público queda encendido a propósito (CLAUDE.md §4.10): no se apaga; el acceso lo da solo la tabla staff de este schema.
--   insert into big_burger.staff (user_id, nombre, rol) select id, 'Dueño', 'admin' from auth.users where lower(email) = lower('CORREO_DEL_DUEÑO');
-- Después el dueño da de alta a sus empleados desde la función equipo_guardar(correo, nombre, 'vendedor').
