# Documentación de Guerras Bravas

**Estado:** diseño consolidado y POC con Three.js + Rapier 2D, modo local y salas online implementadas. **Fecha:** 2026-12-02.

## Cómo leer este material

1. [Brief y decisiones](brief-y-decisiones.md): qué pidió el usuario y qué sigue abierto.
2. [Mecánicas](diseno/mecanicas.md): estructura de la partida.
3. [Armas](diseno/armas-y-herramientas.md), [formaciones](diseno/formaciones-e-inventario.md) y [power-ups](diseno/power-ups-y-consumibles.md): opciones tácticas y reglas actuales.
4. [Locaciones](diseno/locaciones.md), [dirección visual](arte/direccion-visual.md) y [galería](arte/referencias.md): escenario y presentación.
5. [Prototipo](planificacion/prototipo.md): secuencia sugerida para comprobar el núcleo.
6. [Implementación del POC](implementacion/poc.md): alcance jugable, controles, decisiones técnicas, pruebas y publicación automática.
7. [Multijugador, voz y sonido](implementacion/multijugador.md): flujo de sala, autoridad, presentación remota, ranking, SFX y límites de conectividad.

## Estados de las decisiones

| Estado | Significado |
|---|---|
| Requisito del usuario | Pedido explícito que forma parte del alcance. |
| Dirección visual aprobada | Aspecto que el usuario aceptó al revisar las imágenes. |
| Implementado en el POC | Comportamiento que ya existe en el código; sus valores de balance siguen sujetos a prueba. |
| Propuesta para probar | Regla sugerida durante la conversación; puede cambiar al jugar. |
| Pendiente | Decisión todavía no tomada o precisión que falta resolver. |
| Reemplazada | Propuesta anterior conservada por trazabilidad; no es la regla vigente. |

La solicitud de guardar el material en GitHub no convierte automáticamente todos los números o propuestas en decisiones de implementación.

## Fuentes internas

- [Pedidos relevantes del usuario](historial/solicitudes-del-usuario.md).
- [Evolución y reglas reemplazadas](historial/evolucion.md).
- [Prompts y procedencia de las imágenes](arte/prompts.md).
- [Manifiesto de las imágenes originales](../assets/referencias/manifest.json).
- [Datos de clubes, metodología y fuentes externas](../data/clubes/README.md).

## Qué conserva esta consolidación

El contenido entregado durante la conversación está organizado por tema. Se conservan los datos finales y las siete imágenes originales. Las reglas anteriores que cambiaron están identificadas en el historial. Las fuentes del relevamiento siguen dentro de los archivos de datos.

Los PNG son referencias de arte. Después de la consolidación inicial, el usuario pidió construir el POC con Three.js y Rapier y publicarlo automáticamente con cada commit. La [documentación de implementación](implementacion/poc.md), junto con la [guía online](implementacion/multijugador.md), es la referencia del comportamiento actual; los documentos de diseño conservan el alcance más amplio y las hipótesis de balance. Las guías distinguen la implementación de los resultados de verificación disponibles.
