# Gym Tracker by Josesito23

App personal para registrar entrenamientos de gimnasio desde el celular, con retroalimentación al anotar y análisis del progreso.

**La app se usa aquí:** https://claude.ai/artifact/S28KXhGZ1Au1wrj7H3JgD2

Este repositorio es el respaldo del código y el historial de cambios. La app vive como artifact de Claude porque solo ahí tiene la base de datos (tus sesiones) y los comentarios de Claude. Si abres `index.html` fuera de claude.ai, se ve la app pero no guarda nada en la nube ni puede consultar a Claude.

## Qué hace

- **Hoy:** sugiere la rutina del día (lun pierna A, mar torso B, jue pierna B, vie torso A), con la meta de peso de la semana y lo que hiciste la última vez.
- **Registro por serie:** kg, repeticiones, RIR y tipo (normal, calentamiento, fallo, drop). Temporizador de descanso como en Hevy: cada ejercicio tiene su tiempo (se recuerda para la próxima), parte solo al marcar la serie, ±15 s, y suena y vibra al terminar.
- **Sensaciones por ejercicio:** bombeo, dolor (0 a 10 y zona), variante y notas. Por sesión: gimnasio, energía y horas de sueño.
- **Retroalimentación inmediata:** reglas de reentrada (hasta el 25-12-2026) y doble progresión (desde el 28-12-2026); alerta si hay dolor, sobre todo lumbar.
- **Claude:** comentario por ejercicio, resumen al terminar la sesión y análisis de todo el historial.
- **Progreso:** sesiones por semana (meta 4), series por músculo (meta 10–20) y 1RM estimado (Epley) por ejercicio.
- **Historial:** todas las sesiones, incluido lo importado de Hevy (133 sesiones, oct 2025 a dic 2026).

## Archivos

- `index.html`: la app completa (HTML, CSS y JavaScript en un archivo).
- `tests/`: tests sin dependencias (Node 22 y Python 3). Correr con `sh tests/correr.sh`.
- `INFORME.md`: auditoría del 12-12-2026 con fallas, arreglos y mejoras propuestas.
- `scripts/importar_hevy.py`: convierte el CSV exportado de Hevy en un JSON por sesión, con los nombres de ejercicio de la rutina. Corrige los press con mancuerna que Hevy anotaba como el total de las dos.

## Cómo cambiar algo

1. Edita `index.html` (la rutina está en la constante `RUT` al inicio del script).
2. Pídele a Claude en el proyecto que publique la nueva versión en el artifact. Tus datos no se pierden al republicar.

## Datos

Se guardan en la base de datos del artifact, colección `sesiones` (un documento por sesión) y `analisis`. Solo el dueño puede leerlos y escribirlos.
