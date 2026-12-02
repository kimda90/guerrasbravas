# Brief y decisiones

**Consolidación:** 2026-12-02. **Estado:** requisitos explícitos más propuestas de diseño para probar.

## Concepto

Un juego de artillería por turnos inspirado en la referencia de Worms / Gunbound mencionada por el usuario. El espacio jugable es lateral, 2D y destructible; la representación visual usa volumen low poly 2.5D. Las unidades son barras bravas adultas, repartidas entre plataformas, desniveles y cavidades. Se enfrentan con sillas, banderas, palos, armas blancas, pistolas y otros objetos del arsenal propuesto.

El objetivo creativo propuesto es que apuntar, empujar y romper apoyos sean maneras valiosas de sacar ventaja. La escala panorámica deja ver muchas unidades y varias rutas dentro del mismo escenario.

## Requisitos explícitos

| ID | Pedido | Documento principal |
|---|---|---|
| R01 | Relevar equipos argentinos; recortar a Primera y ascenso. | [Datos de clubes](../data/clubes/README.md) |
| R02 | Agregar colores del club y descripción de camisetas. | [Datos de clubes](../data/clubes/README.md) |
| R03 | Juego tipo Worms / Gunbound, 2D con terreno destructible y unidades dispersas. | [Mecánicas](diseno/mecanicas.md) |
| R04 | Usar barras bravas y objetos como sillas, banderas, palos, armas blancas y pistolas. | [Arsenal](diseno/armas-y-herramientas.md) |
| R05 | Dirección visual low poly 2.5D. | [Arte](arte/direccion-visual.md) |
| R06 | Mostrar una versión más alejada con más unidades. El resultado fue aprobado como dirección visual. | [Galería](arte/referencias.md) |
| R07 | Definir mecánicas, locaciones y armas. | [Índice](README.md) |
| R08 | Power-ups que aparezcan durante la partida. | [Power-ups](diseno/power-ups-y-consumibles.md) |
| R09 | Dos o más aliados cercanos potencian características y comparten inventario. | [Formaciones](diseno/formaciones-e-inventario.md) |
| R10 | Agregar bolsita blanca y cigarros locos, además del choripán. | [Consumibles](diseno/power-ups-y-consumibles.md) |
| R11 | Incorporar toda la información producida al repositorio guerrasbravas. | [Inicio](../README.md) |

## Propuestas vigentes para probar

Estas propuestas concretan el brief. Sus valores no fueron confirmados individualmente ni probados en un juego implementado.

| Área | Propuesta actual |
|---|---|
| Control | Cada jugador controla una barra completa y activa un personaje por turno. |
| Escala | 2–4 jugadores, 4 unidades por jugador: 8–16 unidades. La imagen panorámica explora una arena con unas 18 unidades solicitadas al generador, sin fijar el número definitivo. |
| Turnos | 25 segundos para elegir unidad, moverse y actuar. No repetir la unidad anterior mientras haya otra disponible. |
| Vida y victoria | 100 puntos iniciales; gana el último equipo con unidades. |
| Ritmo | Objetivo de 10–15 minutos por partida, sujeto a prueba. |
| Movimiento | Caminar y saltar con presupuesto de distancia, además del reloj. |
| Acción principal | Atacar o usar una herramienta termina el turno; después se resuelven impactos, empujes y caídas. |
| Consumibles | Uno por activación, antes del primer movimiento; conserva la acción principal. |
| Inventario | Individual, con acceso a inventarios de aliados directamente cercanos. |
| Formación | Radio de unas dos alturas de personaje y conexión sin terreno sólido entre unidades. Bonificaciones del 10 % o 15 %, con máximo a partir de tres personajes. |
| Entregas | Cada dos rondas, aviso de una ronda y hasta tres entregas disponibles. |
| Clubes | Capacidades iniciales iguales; colores, camiseta, banderas y presentación aportan identidad. |
| Primera arena | La esquina de la cancha, derivada de la referencia visual aprobada. |
| Cierre | Peligro que asciende desde la parte inferior; se propuso agua para la primera prueba. |

## Cambios ya incorporados al borrador

El pedido de sinergia por cercanía motivó revisar el inventario global de la propuesta inicial. La propuesta actual usa pertenencia individual y préstamo local. Los nuevos consumibles motivaron revisar el costo de acción del choripán: el borrador actual permite consumir antes de moverse y luego atacar.

Las propuestas anteriores se conservan como [reemplazadas](historial/evolucion.md), para evitar que un lector implemente ambas reglas a la vez.

## Decisiones pendientes

### Producto y partida

- Confirmar la cantidad final de jugadores y unidades, y el control de una barra por jugador.
- Definir si la primera entrega jugable será local, online o ambas.
- Elegir motor, stack y plataformas. No se eligieron durante esta conversación.
- Determinar modos adicionales, si fueran necesarios después del núcleo.

### Movimiento, combate y ritmo

- Velocidad, distancia disponible, altura de salto y comportamiento en pendientes.
- Gravedad, relación potencia/distancia, rebotes, rozamiento y duración máxima de resolución física.
- Daño, empuje, radios de explosión y excavación por objeto.
- Cantidades iniciales de munición y distribución entre personajes.
- Diferencias de resistencia entre materiales y precisión de los bordes destructibles.
- Regla exacta de daño de caída y momento de inicio/velocidad del cierre de partida.
- Si el viento forma parte del modo inicial; se propuso como variante visible y constante durante una ronda.

### Formaciones, inventario y entregas

- Convertir el radio visual de proximidad a unidades de mundo y afinar la comprobación de obstáculos.
- Resolver y documentar el momento exacto de cálculo de bonificaciones durante impactos simultáneos.
- Definir cómo se combinan defensa, vulnerabilidad de la bolsita y absorción de la campera.
- Definir el destino de los objetos de una unidad eliminada.
- Resolver qué ocurre con una entrega que pierde accesibilidad o cuando ya hay tres en el mapa.
- Definir el algoritmo de posiciones, la rotación del momento de entrega y la cantidad por tipo.
- Afinar la previsualización de trayectoria de los cigarros frente a rebotes y superficies cambiantes.

Estas preguntas no bloquean el registro del diseño; marcan las precisiones que habrá que cerrar antes de implementar cada sistema.

## Criterio para seguir

El primer prototipo debe demostrar que lanzar resulta entretenido, que la destrucción cambia las decisiones, que distintos objetos tienen usos reales y que la partida conserva ritmo con muchas unidades. Ver la [secuencia sugerida](planificacion/prototipo.md).
