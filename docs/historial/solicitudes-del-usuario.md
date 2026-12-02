# Pedidos relevantes del usuario

**Fuente:** conversación de diseño consolidada el 2026-12-02. Los mensajes repetidos se agrupan; este documento conserva los pedidos sustantivos, no pretende ser una transcripción completa de todos los mensajes o herramientas.

## Relevamiento

> Genera un listado de todos los equipos de futbol que existen en argentina.

> recortemos a solo primera y ascenso

> podrias agregar las colores del club y una descripcion de las camisetas?

Resultado: [datos y fuentes de clubes](../../data/clubes/README.md).

## Brief del juego y referencias

> Estamos haciendo un juego tipo worms gunbound; 2D de terreno destructible con unidades desperdigadas en el espacio. En vez de tanques o gusanos, son barras bravas que se tiran con diferentes objetos usuales en las peleas de barras (sillas, banderas, palos, armas blancas, pistolas, etc).
>
> Ahora necesito algunas imagenes de referencia. Quisiera que sea low poly 2.5D.

Resultado: [dirección visual](../arte/direccion-visual.md) y [referencias](../arte/referencias.md).

## Escala de la cámara

> Podemos hacer una version más alejada en la que hayan más unidades?

Después de recibir la vista panorámica:

> Ok, me parece espectacular.

Esta aceptación corresponde al resultado visual; los números de unidades de la propuesta de juego se mantienen como valores a definir.

## Diseño

> Ahora quiero definir lo siguiente:
>
> - mecanicas
> - locaciones
> - armas

Resultado: documentos de [mecánicas](../diseno/mecanicas.md), [locaciones](../diseno/locaciones.md) y [arsenal](../diseno/armas-y-herramientas.md).

## Sistemas adicionales

> Tengo pedidos más:
>
> - power ups que aparezcan en el transcurso de la partida
> - cuando dos o más unidades del mismo equipo se encuentran cerca se potencian sus caracteristicas (mejor ataque, o mejor defensa, comparten inventario)
> - además del choripan, sumaria una bolsita blanca y unos cigarros locos.

Resultado: [formaciones e inventario](../diseno/formaciones-e-inventario.md), [power-ups y consumibles](../diseno/power-ups-y-consumibles.md).

## Repositorio

> https://github.com/kimda90/guerrasbravas agregá toda la información que produjimos en este repositorio.

La documentación diferencia estos pedidos de las propuestas añadidas para concretarlos. Los números de balance y los efectos exactos no fueron confirmados individualmente.

## POC y publicación

> build the POC using threejs and rapier, setup an action to automatically publish on commit.

Resultado: [POC de navegador con Three.js y Rapier](../implementacion/poc.md), pruebas y workflow de publicación automática en GitHub Pages al subir commits a `main`.

## Feedback del POC

> cada turno deberia arrancar con una unidad diferente e ir rotando.

> angulo, potencia y disparo deberian funcionar con el mouse como en un juego de pool. click para empezar el ataque, drag verticalmente para el angulo, drag horizontal para la potencia.

> click boton del medio para moverse en el mapa, scroll up/down para zoom in/out

Resultado: rotación automática de unidades, ataque por arrastre y control manual de cámara. El POC interpreta soltar el botón izquierdo como ejecución del ataque. Ver [controles con mouse](../implementacion/poc.md#controles-con-mouse).

## Aclaración del gesto de pool

> deberia funcionar como un juego de pool. Clickear, tirar para atras para la potencia, subir y bajar para el angulo, soltar.

La aclaración precisa el gesto anterior: la carga empieza en 0 y depende de tirar horizontalmente hacia atrás desde el clic, en sentido opuesto al tiro. Volver al punto inicial reduce la potencia; el eje vertical ajusta la trayectoria de manera independiente. Soltar con carga ejecuta una vez y soltar en 0 no gasta munición ni termina el turno. Ver [controles con mouse](../implementacion/poc.md#controles-con-mouse).

## Disparo hacia ambos lados

> ahora solo se puede disparar para un lado.

La regla se corrige para que el arrastre elija el lado del tiro desde cualquier orientación previa: izquierda para disparar a la derecha y derecha para disparar a la izquierda. La distancia horizontal carga la potencia; volver al clic descarga y cruzarlo invierte el tiro manteniendo el botón presionado. La elevación ajustada con el eje vertical se conserva al invertir el lado. Ver [controles con mouse](../implementacion/poc.md#controles-con-mouse).

## Multijugador online y audio

**Resumen del pedido; no es una transcripción literal:** incorporar juego online tomando como referencia Carrera de Bondis, con selección de equipo por jugador, voz, ranking de la partida y efectos de sonido.

Resultado implementado: salas de 2–4 jugadores por código, selección exclusiva y preparación, anfitrión autoritativo, presentación remota interpolada, micrófono opcional apagado inicialmente, marcador de la partida y silencio persistente de SFX. La referencia usada es la revisión `f8dd7ddbf021cb56725b2b0f6023dffafac1e3ad` de Bondis. Ver [guía de multijugador](../implementacion/multijugador.md) para controles, arquitectura, límites y verificación; el pedido no se interpreta como cuentas o ranking global.
