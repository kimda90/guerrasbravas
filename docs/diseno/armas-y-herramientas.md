# Armas y herramientas

**Estado:** propuesta de arsenal, consolidada con las reglas de la revisión 0.2.  
**Fecha:** 2026-12-02.

## 1. Alcance

El usuario pidió que las unidades fueran barras bravas y que utilizaran objetos de esa temática, mencionando sillas, banderas, palos, armas blancas y pistolas. Los objetos adicionales y sus efectos específicos son propuestas creativas para el juego.

Cada objeto debe resolver un problema distinto: daño, empuje, acceso a una posición, control de un paso, cobertura o modificación del terreno. Los efectos se diseñan para el combate caricaturesco del juego.

Los valores de daño, munición, alcance, radio y velocidad todavía requieren pruebas. La función táctica está más definida que sus estadísticas.

## 2. Arsenal ofensivo propuesto

| Objeto | Comportamiento | Función táctica | Límite propuesto |
|---|---|---|---|
| **Ladrillo** | Lanzamiento parabólico con impacto concentrado. | Ataque básico que premia la puntería. | Poco empuje y efecto mínimo sobre el terreno. |
| **Silla de plástico** | Proyectil relativamente grande que golpea y empuja. | Sacar personajes de plataformas o acercarlos a un borde. | Daño moderado y alcance menor que el ladrillo. |
| **Botella** | Se rompe al impactar y deja una pequeña zona de peligro durante una ronda. | Bloquear temporalmente un paso o desalentar una posición. | Daño bajo; no excava. |
| **Cubierta de rueda** | Rebota y rueda siguiendo las pendientes. | Alcanzar posiciones difíciles mediante rebotes y rodamiento. | Depende de la geometría y puede volver hacia las unidades propias. |
| **Petardo caricaturesco** | Explosión de área que produce un cráter visible. | Romper apoyos, abrir túneles y modificar el escenario. | Munición escasa; su valor principal es la destrucción. |
| **Palo** | Golpe cercano con bastante empuje. | Castigar a quien se acercó o tirar una unidad de un escalón. | Obliga a ponerse al alcance del rival. |
| **Cuchillo** | Ataque de contacto con daño concentrado. | Resolver un enfrentamiento cercano contra una unidad con bastante vida. | Casi no empuja ni modifica el terreno. |
| **Pistola** | Disparo recto que se detiene en el primer obstáculo. | Rematar a un rival expuesto o aprovechar una línea de tiro limpia. | Munición muy escasa, daño moderado y sin excavación. |
| **Bombo** | Onda sonora caricaturesca en un cono corto. | Empujar a varios personajes agrupados. | Poco daño directo y alcance reducido. |

### Silla

La silla se propuso como objeto emblemático del juego. Su silueta debe identificarse durante el vuelo, y su efecto característico es desplazar unidades. Puede ser mejor que un arma de mayor daño cuando el objetivo está cerca de un borde.

### Pistola

La pistola ofrece precisión en línea recta, pero debe conservar razones para utilizar los lanzamientos parabólicos. Su disponibilidad limitada, bloqueo por obstáculos y ausencia de excavación son parte de esa propuesta de balance.

### Bombo

La onda sonora es una interpretación exagerada del objeto para el juego. Una onda visible, banderas que se agitan y varios personajes perdiendo el equilibrio refuerzan su identidad. También permite responder a equipos demasiado agrupados.

### Botella y cubierta

La botella agrega control temporal de una zona. La cubierta depende de pendientes y rebotes, por lo que su utilidad cambia con la locación. Deben definirse las condiciones exactas de daño de la zona, número de impactos y detención del objeto antes de implementarlos.

## 3. Herramientas y consumibles

Todos se eligen desde el inventario, pero no tienen el mismo costo de acción.

| Objeto | Uso propuesto | Costo de acción vigente | Decisión que genera |
|---|---|---|---|
| **Bandera con asta** | Plataforma horizontal temporal para cruzar un hueco; se parte al terminar el turno encima. | Consume la acción principal de la activación. | Invertir el turno en una posición mejor. |
| **Valla** | Colocar cobertura destructible y plataforma estable para caminar y terminar el turno encima. | Consume la acción principal de la activación. | Protegerse de líneas de tiro directas, aunque siga siendo posible lanzar por arriba. |
| **Choripán** | Recuperar 25 puntos de vida hasta el máximo normal. | Un consumible auxiliar antes del primer movimiento; conserva la acción principal. | Recuperarse utilizando la oportunidad de consumible de esa activación. |
| **Bolsita blanca** | Mejorar temporalmente el presupuesto de movimiento, con vulnerabilidad posterior. | Mismo espacio auxiliar de consumible. | Llegar a una posición o entrega a cambio de exposición. |
| **Cigarros locos** | Extender la previsualización de la trayectoria a cambio de movilidad. | Mismo espacio auxiliar de consumible. | Preparar un tiro difícil desde una posición favorable. |

Las estadísticas y duraciones de los tres consumibles están en [Power-ups y consumibles](power-ups-y-consumibles.md). El choripán inicialmente consumía el turno completo; esa propuesta fue reemplazada por la fase auxiliar de consumibles de la revisión 0.2.

La bandera y la valla se colocan con clic dentro de un radio de 4,5 unidades, sin lanzarlas. Ambas consumen la acción principal; luego se conserva el movimiento restante. Solo la bandera se rompe al terminar la activación apoyado sobre ella.

## 4. Disponibilidad e inventario

La propuesta distingue objetos básicos siempre disponibles y objetos especiales con usos limitados. Deben fijarse la lista exacta de básicos y las cantidades iniciales.

En la revisión vigente:

- Cada unidad tiene inventario propio.
- El stock inicial del equipo se distribuye entre sus unidades; no se multiplica por la cantidad de personajes.
- Un personaje puede utilizar objetos de aliados directamente cercanos.
- Cada uso se descuenta del inventario de su propietario.
- El acceso prestado desaparece al salir del radio.
- Compartir objetos no agrega acciones ni duplica munición.

La propuesta anterior de un inventario global del equipo queda reemplazada por las reglas de [Formaciones e inventario](formaciones-e-inventario.md).

Todos los equipos empezarían con el mismo arsenal total en el modo inicial. La camiseta y el club aportan identidad; no se definieron armas exclusivas ni ventajas estadísticas por club.

## 5. Relación entre objetos y locaciones

La geometría debe cambiar qué objeto conviene usar:

- **La popular:** los empujes del palo pueden provocar caídas entre escalones.
- **Bajo la autopista:** las trayectorias rasantes y los rebotes de la cubierta permiten aprovechar espacios con techo bajo.
- **El potrero junto a las vías:** los lanzamientos largos dan valor a la lectura de distancias y al ladrillo.
- **El muelle de la costanera:** la bandera ayuda a cruzar separaciones y la silla amenaza con empujar al agua.
- **La esquina de la cancha:** el petardo puede abrir rutas y líneas de ataque.
- **El playón de bondis:** las rutas sobre techos y las inferiores ofrecen posiciones diferentes para objetos directos y arrojadizos.

## 6. Primera selección para probar

La primera prueba propuesta utiliza seis objetos:

| Objeto | Aspecto que permite probar |
|---|---|
| Ladrillo | Puntería parabólica y daño concentrado. |
| Silla | Empuje desde lejos y amenaza sobre bordes. |
| Palo | Contacto y empuje cercano. |
| Petardo | Daño de área y destrucción. |
| Bandera | Plataforma temporal, frágil al terminar encima. |
| Pistola | Valor de una línea de tiro directa y balance frente a los arrojadizos. |

La revisión 0.2 suma los tres consumibles y el acceso por proximidad. El resto del arsenal permanece como propuesta documentada para futuras pruebas.

## 7. Balance por probar

- Daño directo y de área de cada arma.
- Alcance, masa visual, velocidad y fuerza de empuje.
- Tamaño y forma de los cráteres.
- Resistencia del terreno y la cobertura ante cada objeto.
- Munición inicial y cantidad que devuelve una entrega.
- Rebotes, rodamiento, impactos múltiples y resolución de objetos que no se detienen.
- Duración precisa y condición de daño de la zona de botella.
- Balancear ancho, resistencia y alcance de colocación de la bandera.
- Colocación, tamaño y vida de la valla.
- Interacciones entre daño, defensa de formación, vulnerabilidad y protección.

Estas pruebas deben comprobar que existe una razón para elegir distintos objetos según el escenario y la posición, en lugar de buscar únicamente el mayor número de daño.

