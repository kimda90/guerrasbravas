# Evolución del diseño

**Consolidación:** 2026-12-02. Esta cronología preserva el sentido de la conversación y señala reglas reemplazadas.

## 1. Relevamiento de clubes

El pedido inicial fue listar todos los equipos argentinos. El usuario recortó el alcance a Primera y ascenso, y luego pidió colores y descripciones de camisetas.

El resultado conservado cubre las nóminas 2026 de siete categorías: 414 clubes únicos y 415 participaciones, con fuentes y estados de verificación. Se entregó en Excel, CSV y texto; esta consolidación añade el JSON final usado para generar los entregables. Ver [alcance](../../data/clubes/README.md).

## 2. Concepto y exploración visual

El usuario describió un juego tipo Worms / Gunbound con terreno 2D destructible, barras bravas dispersas y objetos de combate. Pidió referencias low poly 2.5D.

Se produjeron dos series de tres imágenes: vista de partida, personajes/objetos y terreno antes/después. Ambas se conservan como versiones v01 y v02. Las imágenes tienen cámara lateral para el juego y vistas de modelado para los personajes, con materiales mates y caras facetadas.

El usuario pidió luego alejar la cámara y aumentar las unidades. Se produjo `partida-panoramica-v03.png`, que el usuario calificó como «espectacular». Esa aprobación se toma como dirección visual y de escala, sin convertir la cantidad dibujada en una regla de partida. Ver [galería](../arte/referencias.md) y [prompts](../arte/prompts.md).

## 3. Propuesta de diseño v0.1

Al solicitar mecánicas, locaciones y armas, se propuso:

- Un equipo por jugador, 2–4 jugadores y 4 unidades por equipo.
- Un personaje activo por turno, 25 segundos, 100 puntos de vida y objetivo de partidas de 10–15 minutos.
- Daño, empuje y destrucción como fuentes de ventaja.
- Movimiento limitado, puntería por ángulo/potencia, caídas, fuego amigo y cierre desde abajo.
- Nueve objetos ofensivos y herramientas de movilidad, cobertura y curación.
- Seis locaciones con geometrías diferentes.
- Una primera arena y una secuencia de prototipo.

Los números y comportamientos eran propuestas para probar. Dos reglas de esa versión fueron reemplazadas posteriormente:

| Regla v0.1 | Estado | Regla actual propuesta |
|---|---|---|
| Un inventario compartido por toda la barra, sin depender de la distancia. | Reemplazada. | Inventario individual con acceso a vecinos aliados directos. |
| El choripán consumía la acción principal del turno, igual que una herramienta. | Reemplazada. | Un consumible antes del primer movimiento, conservando la acción principal. |

## 4. Pedidos adicionales y propuesta v0.2

El usuario agregó explícitamente:

- Power-ups durante la partida.
- Bonificaciones y uso compartido del inventario cuando dos o más aliados están cerca.
- Bolsita blanca y cigarros locos, además del choripán.

La respuesta propuso «Aguante de la barra», préstamo local de objetos, entregas anunciadas y tres consumibles con funciones diferentes. Las reglas vigentes están en [formaciones](../diseno/formaciones-e-inventario.md) y [power-ups](../diseno/power-ups-y-consumibles.md).

La cercanía, las entregas y los nuevos objetos son requisitos del usuario. Los radios, porcentajes, tiempos y efectos concretos siguen siendo propuestas de diseño.

## 5. Consolidación en el repositorio

El usuario pidió agregar toda la información producida a `kimda90/guerrasbravas`. Se organizó el material por tema, con originales visuales, datos finales, fuentes, historial y una guía de lectura.

El repositorio se encontraba vacío al comenzar la consolidación. No se seleccionó un motor ni se implementó un juego como parte de este pedido.

## 6. POC ejecutable y publicación automática

El usuario pidió: «build the POC using threejs and rapier, setup an action to automatically publish on commit».

Se construyó una aplicación de navegador con Three.js, Rapier 2D y Vite. El alcance inicial usa una arena, 2–4 equipos de cuatro unidades y partida local por turnos. Se implementaron la destrucción del terreno, los once objetos del arsenal, tres consumibles, formaciones, inventario individual con acceso local y entregas periódicas.

El terreno visible y sus colisiones se reconstruyen desde los mismos polígonos tras cada cráter. La documentación técnica registra las decisiones concretas del POC y sus límites. Se agregaron pruebas de reglas, integración física y navegador, junto con un workflow que valida y publica en GitHub Pages al recibir un push a `main`.

La selección del stack es un requisito confirmado. Los números de balance siguen siendo hipótesis para jugar y ajustar. Ver [Implementación del POC](../implementacion/poc.md).

## 7. Feedback de controles y rotación

El usuario pidió rotar la unidad inicial de cada turno, controlar ángulo/potencia/disparo con un gesto de mouse similar al pool, mover la cámara con el botón central y usar la rueda para el zoom.

La unidad inicial ahora sigue el orden circular del plantel de cada equipo, saltea personajes eliminados y continúa después del que efectivamente jugó. Esto reemplaza el comportamiento inicial que alternaba entre las primeras unidades elegibles.

El botón izquierdo mantenido prepara el ataque; el arrastre vertical ajusta el ángulo, el horizontal ajusta la potencia y soltar dispara. Esc, pausa y pérdida de foco cancelan el gesto pendiente. El botón central arrastra el mapa y la rueda controla el zoom sobre la posición del cursor. Se actualizaron las instrucciones y se conservaron los controles de teclado, botones y pantalla táctil.

## 8. Aclaración del gesto de pool

El usuario precisó que la potencia se carga **tirando hacia atrás** desde el clic, mientras subir y bajar ajusta el ángulo, y soltar ejecuta. La [aclaración literal](solicitudes-del-usuario.md#aclaración-del-gesto-de-pool) se conserva junto con el pedido anterior.

Esta corrección reemplaza la interpretación que partía de la potencia anterior y usaba una dirección horizontal fija para aumentarla. Cada carga empieza en **0** y llega hasta **100** según el retroceso: izquierda para un tiro hacia la derecha, derecha para uno hacia la izquierda. Acercarse al punto inicial reduce la carga. El movimiento vertical eleva o baja la trayectoria en cualquiera de las dos orientaciones y no agrega potencia.

Soltar con carga ejecuta una sola acción; soltar en 0 no gasta munición ni termina el turno. Esc cancela la preparación. La rotación de unidades, el arrastre de cámara con botón central y el zoom con rueda conservan sus reglas.

## 9. Dirección elegida por el arrastre

El usuario [reportó que solo podía disparar hacia un lado](solicitudes-del-usuario.md#disparo-hacia-ambos-lados). El gesto pasa a elegir la dirección sin depender de la orientación previa: arrastrar a la izquierda apunta a la derecha y viceversa. La distancia horizontal absoluta carga la potencia de 0 a 100; volver al clic descarga y cruzarlo invierte el tiro sin soltar. El ajuste vertical conserva la elevación al cambiar de lado, y elegir dirección no requiere deslizadores ni teclado.

## 10. Salas online, voz, ranking y sonido

El nuevo pedido amplía el POC con multijugador online tomando como referencia Carrera de Bondis, selección de equipo, voz, ranking de la partida y efectos de sonido. Se adaptó su patrón de anfitrión autoritativo y consentimiento de audio desde la revisión `f8dd7ddbf021cb56725b2b0f6023dffafac1e3ad`.

Se implementaron salas de 2–4 jugadores por código, equipos exclusivos y preparación previa al inicio; el modo local se conserva. El anfitrión simula y valida acciones, y los invitados presentan snapshots con interpolación. La voz empieza apagada y requiere activación explícita. El ranking se limita a la partida y el silencio de SFX se recuerda localmente.

Esto reemplaza el estado anterior que dejaba el online y todo el audio para versiones futuras. No agrega cuentas, ranking global, ingreso tardío ni migración de anfitrión. El alcance, los límites de red y el estado de verificación están en [Multijugador, voz y sonido](../implementacion/multijugador.md).
