# Guerras Bravas

Juego de artillería por turnos inspirado en la idea de partida de **Worms / Gunbound**, con barras bravas como unidades, un plano de juego **2D con terreno destructible** y una dirección visual **low poly 2.5D**.

Este repositorio reúne el diseño, las referencias visuales y el relevamiento de clubes producidos durante la conversación inicial. Consolidación: **2 de diciembre de 2026**.

![Referencia panorámica aprobada para la dirección visual](assets/referencias/partida-panoramica-v03.png)

## Estado del proyecto

- **Solicitado por el usuario:** terreno destructible, unidades dispersas, barras bravas, objetos de combate, power-ups durante la partida, bonificaciones e inventario compartido por cercanía, choripán, bolsita blanca y cigarros locos.
- **Dirección visual aprobada:** low poly 2.5D, cámara lateral y una vista más alejada con muchas unidades.
- **Propuestas para probar:** reglas precisas, cantidades, estadísticas, arsenal, seis locaciones y secuencia de prototipado. Los valores de balance todavía son hipótesis de diseño.
- **Por definir:** motor, stack, plataformas, modalidad local/online y decisiones de implementación.

La mecánica de inventario vigente en el borrador es **individual con acceso a aliados cercanos**. Los consumibles se usan **antes del primer movimiento, una vez por activación, conservando el ataque**. Ambas propuestas reemplazan reglas anteriores; el cambio está registrado en el historial.

## Documentación

| Documento | Contenido |
|---|---|
| [Índice y guía de lectura](docs/README.md) | Mapa de los documentos y significado de sus estados. |
| [Brief y decisiones](docs/brief-y-decisiones.md) | Requisitos del usuario, propuestas y preguntas abiertas. |
| [Mecánicas](docs/diseno/mecanicas.md) | Turnos, movimiento, puntería, daño, destrucción y victoria. |
| [Armas y herramientas](docs/diseno/armas-y-herramientas.md) | Funciones tácticas del arsenal y sus límites. |
| [Formaciones e inventario](docs/diseno/formaciones-e-inventario.md) | Aguante de la barra, proximidad y préstamo de objetos. |
| [Power-ups y consumibles](docs/diseno/power-ups-y-consumibles.md) | Entregas, choripán, bolsita blanca y cigarros locos. |
| [Locaciones](docs/diseno/locaciones.md) | Seis arenas propuestas y geometría del primer mapa. |
| [Dirección visual](docs/arte/direccion-visual.md) | Cámara, personajes, materiales, colores y legibilidad. |
| [Galería de referencias](docs/arte/referencias.md) | Las siete imágenes originales y su evolución. |
| [Prompts de las referencias](docs/arte/prompts.md) | Prompts conservados y reconstrucciones identificadas. |
| [Prototipo y validación](docs/planificacion/prototipo.md) | Orden de trabajo propuesto y preguntas de prueba. |
| [Evolución del diseño](docs/historial/evolucion.md) | Reglas reemplazadas y cambios entre versiones. |
| [Pedidos del usuario](docs/historial/solicitudes-del-usuario.md) | Alcance y pedidos relevantes de la conversación. |

## Relevamiento de clubes

El relevamiento cubre **414 clubes únicos y 415 participaciones** en las nóminas 2026 de Primera y ascenso. Incluye colores, descripciones de camisetas, estado de verificación y fuentes por club.

| Formato | Archivo |
|---|---|
| Excel | [equipos_argentina_primera_ascenso_2026.xlsx](data/clubes/equipos_argentina_primera_ascenso_2026.xlsx) |
| CSV | [equipos_argentina_primera_ascenso_2026.csv](data/clubes/equipos_argentina_primera_ascenso_2026.csv) |
| JSON | [equipos_argentina_primera_ascenso_2026.json](data/clubes/equipos_argentina_primera_ascenso_2026.json) |
| Texto | [equipos_argentina_primera_ascenso_2026.txt](data/clubes/equipos_argentina_primera_ascenso_2026.txt) |

Hay **317 descripciones de camiseta**, **58 registros con colores y diseño pendiente** y **39 pendientes de ambos datos**. La cobertura de colores es de 375 clubes. Los 153 clubes de las cinco categorías principales tienen descripción. El [alcance y las fuentes del relevamiento](data/clubes/README.md) explican estos estados y la doble participación de Estrella del Sur.

Estos datos son una fotografía de la investigación consultada el 2026-12-02: las categorías corresponden a 2026 y las camisetas describen referencias titulares tradicionales o modelos identificados, no un catálogo comercial uniforme de esa temporada.

## Material visual

Los PNG originales están en [assets/referencias](assets/referencias/). El [manifiesto](assets/referencias/manifest.json) conserva sus nombres de origen, dimensiones y hashes. La vista panorámica es la referencia elegida para la escala del escenario; la cantidad de personajes dibujada no fija el tamaño final de una partida.

## Criterio de continuidad

Antes de implementar, leer el [brief](docs/brief-y-decisiones.md) y las reglas vigentes. Al cambiar una propuesta, actualizar su documento principal y el [historial](docs/historial/evolucion.md). Las reglas de balance deben conservar su condición de propuestas hasta validarlas o confirmarlas explícitamente.
