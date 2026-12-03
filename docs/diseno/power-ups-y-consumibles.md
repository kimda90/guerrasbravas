# Power-ups y consumibles

**Estado:** requisitos del usuario y propuesta de funcionamiento de la revisión 0.2.  
**Fecha:** 2026-12-02.

## 1. Pedido y función táctica

El usuario pidió power-ups que aparezcan durante la partida y agregó una **bolsita blanca** y unos **cigarros locos** al choripán ya propuesto.

Los tipos de entrega, efectos, frecuencias, porcentajes y límites siguientes son propuestas creativas para probar. Los consumibles tienen efectos exagerados propios del juego; no describen efectos ni recomendaciones de consumo en el mundo real.

Las entregas crean objetivos temporales: posiciones a las que conviene llegar, defender o impedir que llegue un rival. Combinadas con las formaciones, generan la decisión de permanecer cerca de aliados o separarse para obtener recursos.

## 2. Aparición y recogida

| Regla | Propuesta inicial |
|---|---|
| Frecuencia | Una entrega cada dos rondas completas. |
| Definición de ronda | Termina cuando todos los equipos del ciclo han jugado. |
| Aviso | La posición y el tipo de entrega se anuncian una ronda antes. |
| Ubicación | Superficies alcanzables repartidas entre distintos sectores del mapa. |
| Presentación | Bolso o cajón que baja con un pequeño paracaídas. |
| Recogida | Al tocarlo, el contenido entra en el inventario de ese personaje. |
| Costo de recoger | No consume el ataque. |
| Límite | Hasta tres entregas disponibles en el mapa. |
| Terreno | Si se rompe su apoyo, la entrega cae y cambia de posición. |

Se propuso rotar sectores y el momento de aparición dentro del orden de turnos para repartir las oportunidades de llegar primero.

El contenido se muestra antes de recogerlo. Esto permite decidir si vale la pena abandonar una posición segura. Cada entrega necesita silueta e icono reconocibles desde la cámara alejada.

La cadencia exacta de la primera entrega, el tratamiento de entregas no recogidas y la selección de posiciones cuando cambia el terreno siguen abiertos.

## 3. Tipos de entrega

| Entrega | Contenido o efecto propuesto | Función |
|---|---|---|
| **Cajón de munición** | Una o varias cargas de un arma indicada. | Recuperar una opción ofensiva agotada. |
| **Bolso de herramientas** | Una bandera de movilidad o una valla. | Abrir una ruta o preparar una posición. |
| **Campera acolchada** | Protección que absorbe los próximos 20 puntos de daño. | Resistir daño; el empuje sigue funcionando normalmente. |
| **Vianda con choripán** | Un consumible de curación. | Recuperar vida de una unidad lastimada. |
| **Bolsita blanca** | Un consumible de movilidad temporal. | Alcanzar un lugar lejano o salir de una posición complicada. |
| **Cigarros locos** | Un consumible de ayuda a la puntería. | Preparar un lanzamiento difícil. |

El momento de activación, acumulación y duración de la protección de la campera aún requiere definición. No se asume que sea un consumible de la misma fase ni que se active automáticamente al recogerla.

## 4. Los tres consumibles

| Consumible | Efecto de juego | Costo o limitación | Situación de uso |
|---|---|---|---|
| **Choripán — «Recuperar fuerzas»** | Recupera 25 puntos de vida, hasta el máximo normal. | Consume una unidad y la oportunidad de usar otro consumible en esa activación. | Mantener en juego un personaje importante. |
| **Bolsita blanca — «Pasado de vueltas»** | Aumenta un 40 % el presupuesto de movimiento durante la activación. | El personaje recibe un 20 % más de daño hasta el próximo turno de su equipo. | Cruzar una zona expuesta, alcanzar una entrega o reunirse con aliados. |
| **Cigarros locos — «En la suya»** | Amplían la previsualización de la trayectoria hasta la primera colisión prevista. | Reducen un 30 % el presupuesto de movimiento durante la activación. | Preparar un lanzamiento preciso desde una posición ya favorable. |

### Choripán

La curación es inmediata y no supera la vida máxima normal. Su función es recuperar a la unidad. No se propuso resucitar personajes eliminados ni aumentar permanentemente su vida máxima.

### Bolsita blanca

La mejora afecta el presupuesto de movimiento. Permite alcanzar posiciones fuera del desplazamiento normal, pero deja una vulnerabilidad durante la respuesta rival.

La propuesta no agrega ataque, acciones adicionales ni una mejora de salto definida. La vulnerabilidad debe ser relevante frente a las armas que producen daño.

### Cigarros locos

La ventaja se concentra en los objetos arrojadizos: ayuda a preparar una trayectoria difícil a cambio de desplazamiento. Aporta poco para una pistola que ya dispara en línea recta.

La previsualización termina en la primera colisión prevista. No se definió una predicción de todos los rebotes, rodamiento, efectos secundarios o futuras caídas del terreno.

## 5. Momento de uso y duración

1. El jugador elige el personaje que va a activar.
2. Puede usar **un consumible**, propio o de un aliado directamente cercano.
3. Debe hacerlo **antes del primer movimiento**.
4. Conserva la acción principal: después puede moverse y atacar o usar una herramienta.

Reglas complementarias:

- Consumir descuenta una unidad del inventario del propietario.
- El consumible y la acción principal pertenecen a la misma activación.
- Los efectos temporales terminan al comenzar el siguiente turno del equipo del usuario del objeto; no esperan a que vuelva a activarse ese mismo personaje.
- El choripán aplica su curación inmediatamente.
- El aumento o reducción de desplazamiento afecta la activación actual.
- Un consumible recogido durante el movimiento queda disponible para una activación posterior.

Usarlos antes de moverse hace efectiva la reducción de movilidad de los cigarros y permite planificar desde el comienzo del turno. El límite de uno por activación evita encadenar los tres consumibles durante una misma acción.

### Cambio respecto de la propuesta anterior

En la primera propuesta, curarse con choripán consumía el turno. La revisión 0.2 reemplaza esa regla por una oportunidad auxiliar de consumible anterior al movimiento, que conserva la acción principal.

## 6. Relación con el inventario y las formaciones

Cada entrega pasa al inventario de quien la recoge. Los aliados pueden acceder a ella mientras cumplan las condiciones de cercanía de [Formaciones e inventario](formaciones-e-inventario.md).

Los consumibles actúan sobre recuperación, movimiento y puntería. Las formaciones mejoran ataque y defensa. Mantener funciones distintas ayuda a que las decisiones no se reduzcan a acumular multiplicadores sobre una sola estadística.

Queda pendiente la fórmula que combina la vulnerabilidad de la bolsita con la defensa de formación y la protección de una campera. No se fijó el orden de aplicación ni si los modificadores son aditivos o multiplicativos.

## 7. Ejemplo de decisión conjunta

Tres aliados permanecen cerca en una terraza. Cada uno está dentro del radio de los otros dos, por lo que acceden al máximo de bonificación y a los tres inventarios. Se anuncia una entrega de munición a cierta distancia.

El jugador puede:

- Mantener la formación y conservar ataque, defensa y opciones de inventario.
- Enviar una unidad a buscar recursos, debilitando temporalmente la formación.
- Usar la bolsita para alcanzar la entrega más rápido, con vulnerabilidad durante la respuesta rival.
- Usar los cigarros para preparar un lanzamiento desde la terraza contra quien se acerque a la entrega.
- Enviar dos unidades en turnos sucesivos para formar una segunda posición de apoyo.

El rival puede intentar separar a uno de los personajes. La nueva posición cambia tanto su acceso a objetos como las bonificaciones disponibles.

## 8. Primera incorporación al prototipo

La primera prueba de estos sistemas incluye:

1. Proximidad con dos niveles de bonificación.
2. Inventario individual y acceso directo a vecinos aliados.
3. Entregas anunciadas de munición y consumibles.
4. Choripán, bolsita blanca y cigarros locos, con un uso por activación.
5. Indicadores de formación, objetos prestados y efectos activos.

El objetivo es comprobar que buscar recursos y permanecer en formación resultan útiles según la situación.

## 9. Decisiones abiertas

- Cuándo cae la primera entrega y cómo se agenda el anuncio previo.
- Distribución de tipos de entrega, cantidades de munición y frecuencia definitiva.
- Cómo se rota el momento de entrega entre turnos sin modificar injustificadamente el orden de juego.
- Selección de posiciones alcanzables y revisión del punto si se destruye el apoyo anunciado.
- Qué ocurre al alcanzar el máximo de tres entregas disponibles.
- Caducidad, destrucción, caída al agua y desaparición de entregas no recogidas.
- Activación, acumulación y duración de la campera acolchada.
- Interacciones de efectos temporales con cambios de formación y eliminación de equipos.
- Valores definitivos de curación, movilidad, vulnerabilidad y protección.

Estas preguntas conservan los límites de lo definido en la conversación. No son sistemas implementados ni decisiones ya aprobadas.

**Revisión de puntería:** sin consumir cigarros locos solo se muestra un cono de potencia, sin predecir la parábola. El consumible habilita la trayectoria balística hasta la primera colisión o el límite del cálculo.
