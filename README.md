# 43.80 SVA-E · Guardias

PWA para el cuadrante, el tablón de cambios y (en fases siguientes) avisos, incidencias y procedimientos de la guardia 43.80 SVA-E.

## Archivos

| Archivo | Para qué sirve |
|---|---|
| `index.html` | Toda la app. Arriba está el bloque `CONFIG` |
| `sw.js` | Funcionamiento sin conexión |
| `manifest.json` + `icons/` | Instalación en el móvil |
| `supabase/schema.sql` | Base de datos, permisos y reglas de los cambios |

## Fase A · Probar en modo demo (sin servidor)

1. El código vive en el repositorio `guardias4380/guardias4380.github.io` (organización `guardias4380`) y sube todos los archivos manteniendo las carpetas.
2. Settings → Pages → Branch `main` / carpeta `/ (root)` → Save.
3. Abre `https://guardias4380.github.io/`.

Con `SUPABASE_URL` vacío la app funciona en **modo demo**: los datos se guardan solo en ese móvil y en «Más» puedes cambiar de usuario para simular a cada compañero. No la compartas todavía como herramienta real: en demo cada móvil tiene su propia copia.

## Fase B · Conectar el servidor (Supabase)

1. Crea cuenta en supabase.com → New project. Región: **West EU (Ireland)** o **Central EU (Frankfurt)**. Guarda la contraseña de la base de datos.
2. SQL Editor → New query → pega `supabase/schema.sql` entero → Run.
3. Authentication → Sign In / Providers → Email: activado. Recomendado: desactivar **Confirm email** (el acceso ya lo controla la aprobación del administrador).
4. Project Settings → API: copia **Project URL** y la clave **anon public**, y pégalas en el bloque `CONFIG` de `index.html`. La clave `anon` puede ir en el código: la seguridad la dan las reglas de la base de datos. **Nunca** pegues la clave `service_role`.
5. Sube `index.html` a GitHub.
6. Abre la app, crea tu cuenta con tu nombre exactamente como aparece en el cuadrante.
7. En el SQL Editor ejecuta (con tu nombre tal como lo registraste):
   ```sql
   update public.perfiles set rol = 'admin', aprobado = true
   where nombre = 'Nombre Apellido';
   ```
8. Entra, ve a Más → Importar cuadrante y carga noviembre.
9. Pasa el enlace a los compañeros. Cada alta aparece en Más → Usuarios para que la apruebes.

### Plan gratuito de Supabase
Si el proyecto pasa 7 días sin ninguna actividad, Supabase lo pausa y hay que reactivarlo desde su panel. Con uso diario no ocurre.

## Fase 2 · Avisos, incidencias, procedimientos y teléfonos
1. Supabase → SQL Editor → New query → pega `supabase/fase2.sql` entero → Run. Se puede repetir sin riesgo.
2. Comprueba en Table Editor que aparecen `avisos`, `incidencias`, `procedimientos` y `contactos`, y en Storage los espacios `fotos` y `procedimientos`.
3. Hasta que no se ejecute, la app funciona igual que en la fase 1 y esas secciones muestran un aviso.

## Fase 3 · Dividir guardias de 24 h en dos turnos de 12 h
1. Supabase → SQL Editor → New query → pega `supabase/fase3.sql` entero → Run. Se puede repetir sin riesgo. No crea tablas.
2. En el detalle de una guardia de 24 h propia aparece «Dividir en diurno + nocturno». Cada mitad se publica en el tablón por separado (ceder o cambiar).
3. Si las dos mitades siguen siendo del mismo titular, «Volver a unir en una guardia de 24 h» lo deshace. El administrador puede hacerlo en cualquier guardia, también en las libres para externos.

### Contraseñas
- Cada usuario puede cambiar la suya en Más → Cambiar mi contraseña.
- Si alguien la olvida: Más → Usuarios → «Generar contraseña temporal». Se la pasas por privado y la cambia al entrar.
- El enlace «He olvidado mi contraseña» por correo solo funciona si se configura un servidor de correo propio (SMTP) en Supabase; el correo gratuito de Supabase solo envía a los miembros del equipo del proyecto y a 2 correos por hora.

## Fichas clínicas (procedimientos propios)
- Viven en la carpeta `fichas/`: un archivo `.md` por ficha y la lista en `fichas/index.json`.
- Se ven en Más → Procedimientos y guías junto a los PDF, con buscador por contenido, y quedan disponibles sin conexión al abrir la app con cobertura.
- Cabecera de cada ficha: `titulo`, `categoria`, `estado` (`borrador` o `validado`), `version`, `fecha`, `palabras` (términos extra para el buscador).
- Formato: `## Sección` (con `## ! Sección` queda abierta y destacada), listas con `-` o `1.`, tablas con `|`, `**negrita**`, `>! alerta roja` y `>i nota informativa`.
- Al validar una ficha: cambiar `estado: validado`, subir la `version` y la `fecha`.

## Importar el cuadrante cada mes
- En Excel, selecciona desde la fila de cabecera hasta el último día (columnas FECHA a NOCTURNO 12 H), copia y pégalo en la app. Se conservan las columnas.
- O sube el `.xlsx` directamente (necesita conexión la primera vez).
- Regla aplicada: nombre en 24 h → las de 12 h no aplican; nombre en una de 12 h → la otra mitad queda libre; día sin nombres → día completo libre para externos.
- Un guion (`-`) en una celda de 12 h indica que ese turno no existe (por ejemplo, el primer día de servicio que solo tiene noche); no se oferta a externos.
- Importar sustituye las guardias de esas fechas y categoría y retira sus ofertas del tablón. Ver la previsualización antes de confirmar.

## Reglas del tablón
- **Ceder**: la primera persona de la misma categoría que acepte se la queda.
- **Cambiar**: los compañeros proponen una guardia suya; quien ofertó elige cuál acepta.
- La aceptación se valida en el servidor en una sola operación: si dos aceptan a la vez, solo una entra.
- No se permiten cambios entre categorías, sobre guardias ya empezadas, ni que dejen a alguien con dos guardias solapadas.
- Todo queda en «Movimientos recientes» y no se puede borrar desde la app.

## Sin conexión
Se consulta el último cuadrante y tablón descargados. Ofertar, aceptar e importar requieren conexión.

## Actualizar la app
`index.html` se actualiza solo la próxima vez que se abre con cobertura. Si cambias `sw.js`, iconos o `manifest.json`, sube `VERSION` en `sw.js` (`sva4380-v2`, `v3`…).

## Guía Rápida de Perfusión (carpeta `perfusion/`)
Copia compilada de github.com/jaacos/guia-perfusion que se abre dentro de la app (Más → Guía Rápida de Perfusión) y funciona sin conexión con su propio service worker.
- Para actualizarla tras cambiar la guía: `bash scripts/actualizar-perfusion.sh`, revisar y hacer commit + push. `perfusion/ORIGEN.txt` indica de qué versión es la copia.
- El script hace además que la guía se guarde entera en la primera apertura (`scripts/instalacion-perfusion.js`).
- El script ajusta otras dos cosas al copiarla: registra su service worker en su carpeta y hace que solo borre sus propias cachés (comparte dominio con la app).


## Curso y simulador de ventilación (carpeta `ventilacion/`)
Página única que se abre dentro de la app (Más → Ventilación con el Monnal T60). Funciona sin conexión tras abrirla una vez con cobertura, con su propio service worker y caché (`t60-`).
- Visible para todo el equipo como versión de prueba para detectar fallos.
- No incluye el apartado «Sin médico» del curso original, pendiente de revisión jurídica.
- No tiene validación clínica: el aviso está en el menú, en la barra y dentro del curso.
- Para actualizarla: sustituir `ventilacion/index.html` conservando el aviso y subir `V` en `ventilacion/sw.js`.
