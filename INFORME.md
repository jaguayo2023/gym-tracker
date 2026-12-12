# Informe de auditoría nocturna — app Entreno

Fecha: 12-12-2026 · Rama: `mejoras-nocturnas` (creada desde `main`, sin push)

## Conclusión

La app funciona y sus cálculos centrales (meta semanal de peso, doble progresión, 1RM de Epley) estaban bien. Encontré **11 fallas reales** en la app y **2 en el importador de Hevy**, y después arreglé una más que pediste (la 15). Las arreglé todas, con un commit y un test por cada una. Ninguna cambia cómo se ve la app ni la estructura de los datos.

**Actualización 12-12-2026, 03:50 (hora de Chile):** leíste el informe y aprobaste los cambios. Además pediste arreglar que una sesión en la que no anotas nada quede como sesión activa: es el arreglo 15. **Todo esto ya está publicado en tu app** (artifact versión `1797058208-1efc`). GitHub todavía no lo tiene: este entorno no me dejó hacer push, así que el código está en la rama `mejoras-nocturnas` del bundle. Las mejoras de la sección 5 y las decisiones de método **no** se implementaron: siguen como recomendación.

Tus datos reales no se tocaron. Los leí una vez desde la base de datos, solo para leer, y trabajé con una copia en el contenedor. Encontré 3 problemas en esos datos que conviene corregir a mano (ver sección 4).

## 1. Cómo revisé

- Leí `index.html` completo (560 líneas) y `scripts/importar_hevy.py`. El artifact publicado es igual al `index.html` de `main`.
- Analicé una copia de tus 135 sesiones: nombres de ejercicios, series sin peso, pesos de mancuernas en el tiempo y RIR.
- No había tests ni linter. Creé tests sin dependencias nuevas:
  - `tests/*.test.js` con `node:test` (Node 22). Cargan el script de `index.html` con un DOM mínimo de mentira.
  - `tests/test_importar_hevy.py` con `unittest` (Python 3) y un CSV de ejemplo inventado.
  - Para correr todo: `sh tests/correr.sh` (24 tests JS y 7 de Python, todos pasan).
- Además abrí la app real en Chromium sin pantalla (Playwright ya venía instalado en el contenedor de trabajo, no lo agregué al proyecto), con una base de datos falsa cargada con la copia de tus datos. Recorrí Hoy, Progreso e Historial, anoté una serie y probé un valor inválido. No hubo errores de JavaScript; el único error fue la fuente de Google, que bloqueé a propósito.
- Para que los tests accedan a las funciones agregué un gancho al final del script (`__ENTRENO_TEST__`). En la app no hace nada.

## 2. Qué encontré y arreglé

| # | Problema | Impacto | Commit |
|---|---|---|---|
| 1 | Las series sin peso (dominadas, fondos, flexiones) no contaban como series efectivas: la regla exigía kg. | Hay 18 series así en tus datos: faltaban en el volumen de espalda, tríceps y pecho, y una sesión solo de dominadas no contaba en la semana. | `e952e98` |
| 2 | Músculo mal asignado: la patada de tríceps contaba como glúteo, el remo al mentón como espalda y la aducción como glúteo. | Volumen por músculo distorsionado si usas esos ejercicios. | `0ce3b05` |
| 3 | Si apretabas **Salir** mientras se guardaba, el último cambio no llegaba a la base de datos. | Pérdida de la última serie o nota. | `e78badb` |
| 4 | Una sesión "en curso" borrada desde Historial volvía a aparecer al recargar, porque quedaba su copia local en el teléfono. | Sesión fantasma que se recrea al tocar "Continuar". | `fb17044` |
| 5 | Tocar dos veces la tarjeta de una rutina creaba dos sesiones. | **Ya te pasó:** hay dos "Torso A" vacías y sin terminar del 12-12. Ahora se continúa la que está abierta. | `699310a` |
| 6 | Sin validación: aceptaba kg negativos, reps con decimales o negativas (y las reps negativas pasaban el control "falta el peso o las reps"), sueño de 30 h; borrar la fecha dejaba la sesión sin fecha. | Datos basura y un Historial roto si la fecha queda vacía. | `c7a8121` |
| 7 | Un documento incompleto (sin ejercicios, ejercicio sin series, sin fecha) hacía caer Historial y Progreso completos. | La app entera dejaba de mostrar datos. | `e7953f2` |
| 8 | Dolor, energía y sueño se insertaban en la página sin escapar. | Un valor raro podía romper la vista. Con tus datos no pasa nada. | `65b1ca7` |
| 9 | El "promedio 8 semanas" de constancia incluía la semana en curso, que siempre va incompleta. | Un lunes el promedio aparecía hasta 0,5 sesiones más bajo de lo real. Ahora usa las 8 semanas completas anteriores. | `dee74fc` |
| 10 | Alerta de dolor sin zona: decía "Es la 2ª vez que anotas molestia en ." y contaba mal. | Mensaje roto. Ahora pide marcar la zona. | `349b9b0` |
| 11 | 1RM con 1 repetición: Epley daba 3% más que lo levantado (100×1 = 103). | Pequeño; solo series de 1 rep. | `3bbb815` |
| 12 | Rendimiento: el historial se copiaba y ordenaba completo en cada cálculo, cientos de veces al abrir Progreso. | Hoy no se nota con 135 sesiones, pero crece con los años. Ahora se reordena solo cuando cambian los datos. | `b105416` |
| 13 | Importador: la corrección de mancuernas anotadas como total solo reconocía `(Mancuerna)` con paréntesis. | Se escapó "Remo con Mancuerna" del 15-11-2026 (64 kg en vez de 32). | `0989e56` |
| 14 | Importador: RPE → RIR con el redondeo de Python, que lleva los .5 al número par (RPE 9,5 daba RIR 0, igual que el fallo; 7,5 daba 2). | Pocas series (solo 14 tuyas traen RPE). | `d5f5e71` |
| 15 | Al tocar una rutina, la sesión se guardaba de inmediato aunque no anotaras nada, y quedaba como "sesión sin terminar". | Pedido por ti. Ahora una sesión se guarda recién cuando anotas algo. Si sales sin anotar nada se descarta, y eso también limpia una sesión vacía que ya estaba guardada cuando la abres y sales. Las sesiones vacías no aparecen en el aviso y "Terminar" sin nada anotado solo avisa. | `ae5837b` |

Además hay tres commits sin cambio de comportamiento:
- `d21ac78`: tests iniciales.
- `744bdf8`: importador ordenado en funciones, con tests. El resultado es idéntico, comparado archivo por archivo. `import-ids.json` ahora se guarda en la carpeta de salida y no en `/home/user`, una ruta que solo existía en el contenedor donde se escribió el script.
- `eaed1a1`: quita formateo de decimales duplicado.

**Efecto en tus números** (promedio semanal, oct-2025 a dic-2026, copia de tus datos): espalda 5,84 → 5,98 series; tríceps 3,76 → 3,81; pecho 7,66 → 7,69. Es poco porque casi no haces ejercicios sin peso. El diagnóstico de fondo no cambia: ningún músculo llega a 10 series por semana.

## 3. Qué no arreglé y por qué

- **Confirmar una serie sin peso.** Para marcar una dominada hay que escribir 0 kg. Arreglarlo cambia la interfaz y cómo se guardan los datos (kg vacío), así que queda como propuesta.
- **"Sube el peso" cuando llegas al tope del rango con RIR 0.** Hoy, si haces 12-12-12 al fallo, la app dice "repite y suma reps" en vez de "sube". Es una decisión de método (¿subir peso después de una serie al fallo?) y te toca a ti. Yo recomendaría subir igual, porque al tope del rango ya cumpliste la doble progresión.
- **Corregir tus datos ya guardados.** Por tu regla no escribí en la base de datos. Ver la sección 4.
- **Dependencias.** No hizo falta ninguna. No hay linter: lo más simple sería ESLint, pero es una dependencia nueva y no la agregué. Los tests ya revisan la sintaxis al cargar el script.
- **Cambio de horario.** Revisé si el cálculo de la semana se desfasa con el horario de verano. En Chile no pasa, porque la semana 1 empieza en horario de verano, así que no lo toqué.

## 4. Problemas en tus datos reales (no los toqué)

1. **Dos sesiones vacías "Torso A" en curso del 12-12-2026** (`app-mxk12gp1` y `app-mxk1abk7`), creadas por el doble toque. Con el arreglo 15 ya no aparecen como sesión activa. Para borrarlas, usa "Borrar" en Historial, o toca Torso A y luego Salir sin anotar nada (repítelo para la segunda).
2. **"Remo con Mancuerna" del 15-11-2026: 64 kg.** Casi seguro es el total de las dos (32 por mancuerna), como el resto de tus press con mancuerna desde octubre. Corrígelo editando esa sesión en Historial.
3. **Dudosos, por revisar tú:** "Curl predicador (mancuerna)" del 03-08-2026 con 28 kg (siempre usabas 14–15) y "Press de Banca (Mancuerna)" del 03-12-2025 con 42 kg (después siempre 28–30). Pueden ser totales anotados antes del 15-10 o pesos reales.

## 5. Mejoras propuestas (no implementadas), por prioridad

Ordenadas por impacto en hipertrofia frente al esfuerzo de hacerlas.

| Prioridad | Mejora | Impacto en hipertrofia | Esfuerzo |
|---|---|---|---|
| 1 | **Volumen semanal en "Hoy" con aviso.** Mostrar cuántas series llevas por músculo esta semana y cuáles no llegarán a 10 si sigues el plan. Tu problema número uno es el volumen bajo (ningún músculo llega a 10), y hoy ese dato solo se ve en Progreso. | Alto | Bajo |
| 2 | **Contar volumen indirecto (media serie).** Por ejemplo, el press de pecho suma 0,5 a tríceps y hombro frontal, y el jalón 0,5 a bíceps. La app ya avisa de esto en texto, pero no lo calcula, así que los brazos aparecen más bajos de lo real. | Alto | Bajo |
| 3 | **Pedir el RIR en cada serie.** Que el selector de RIR quede marcado si falta, o pase al siguiente campo. Solo 14 de ~1.800 series tienen RPE/RIR, y sin RIR la doble progresión no puede decir cuándo subir. | Alto | Bajo |
| 4 | **Permitir series sin peso** (dominadas, fondos) y mostrar su progreso en reps totales. | Medio | Bajo |
| 5 | **Decidir la regla de "sube" con RIR 0** (sección 3). | Medio | Bajo |
| 6 | **Rutina y metas desde una sola fuente.** Hoy la rutina está copiada a mano dentro del código y también en la planilla "Rutina torso-pierna": si cambias una, la otra queda desactualizada. Guardarla en la base de datos de la app y editarla desde ahí. Es un cambio de estructura de datos. | Medio (evita progresar con metas viejas) | Medio |
| 7 | **Metas de volumen por músculo.** Hoy son 10–20 series para todos, y está pendiente que lo revises. Por ejemplo, hombro lateral y posterior conviene llevarlos a 12–16, y gemelos a 8–12 para empezar. | Medio | Bajo |
| 8 | **1RM comparable.** Filtrar por defecto por gimnasio y variante (hoy mezcla máquinas de gimnasios distintos), y para series de más de 12 reps usar el "mejor peso × reps" en vez del 1RM estimado, que pierde precisión. | Medio | Medio |
| 9 | **Alerta de estancamiento.** Marcar un ejercicio que lleva 3 sesiones sin subir peso ni reps y sugerir cambiar la variante o bajar un 10%. | Medio | Medio |
| 10 | **Descansos por ejercicio y aviso al terminar** (vibración o sonido). Hoy son fijos (150 s o 105 s) y solo cambian de color. | Bajo-medio | Bajo |
| 11 | **Mantenimiento:** separar el CSS y el JS de `index.html` en archivos legibles (hoy está todo comprimido en líneas largas), agregar ESLint y un `package.json` con `npm test`. Facilita cambios futuros sin romper cosas. | Indirecto | Medio |

Lo primero que haría: **1, 2 y 3** juntos. Son baratos y atacan el volumen bajo y la falta de RIR, que es lo que hoy limita tu progreso.

## 6. Estado y qué te queda

1. La app ya tiene todos los arreglos. Si notas algo raro, el artifact guarda la versión anterior (`1797056276-8a46`) y se puede volver a ella.
2. Actualiza GitHub para que el respaldo quede igual que la app: `git fetch /ruta/gym-tracker-mejoras-nocturnas.bundle mejoras-nocturnas:mejoras-nocturnas`, luego merge a `main` y push (o pídeme que lo haga y apruebo el push).
3. Corrige a mano los 3 puntos de la sección 4.
4. Decide la regla de "sube" con RIR 0 y si avanzamos con las mejoras 1 a 3.
