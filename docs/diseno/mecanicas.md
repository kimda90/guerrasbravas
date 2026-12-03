# Mecánicas

**Estado:** propuesta de diseño consolidada, revisión 0.2.  
**Fecha de consolidación:** 2026-12-02.  
**Implementación:** este documento describe el juego propuesto; no acredita que exista una implementación jugable.

## 1. Requisitos y propuestas

El usuario pidió un juego inspirado en Worms y Gunbound, con un plano de juego 2D, terreno destructible y unidades repartidas por el escenario. Los personajes son barras bravas que utilizan objetos asociados con su temática. El aspecto solicitado es low poly 2.5D. Después de ver las referencias, el usuario pidió y aprobó una vista más alejada con más unidades.

También pidió power-ups durante la partida y beneficios cuando dos o más aliados están cerca: mejores características y acceso compartido al inventario.

Las reglas de turnos, cifras de balance, condiciones precisas de proximidad y efectos de cada objeto que siguen son **propuestas para probar**, no decisiones numéricas aprobadas por el usuario. El género y la dirección visual solicitados no fijan por sí solos el motor, la plataforma ni la arquitectura multijugador.

## 2. Idea central

> Un juego de artillería por turnos donde ganar depende de apuntar bien, empujar rivales y destruir el terreno que los sostiene.

El humor físico surge de personajes exagerados, sillas volando, caídas y situaciones encadenadas. El daño directo, el desplazamiento y la modificación del escenario deben ofrecer decisiones diferentes.

## 3. Estructura inicial de la partida

| Elemento | Propuesta para la primera prueba |
|---|---|
| Control | Cada jugador controla una barra de varios personajes. |
| Jugadores | De 2 a 4. |
| Unidades | 4 personajes por jugador: entre 8 y 16 en el mapa. |
| Turnos | Un turno por jugador, activando un solo personaje. |
| Elección de unidad | El turno empieza con la siguiente unidad del equipo en orden circular, salteando eliminadas. Se puede cambiar manualmente antes de moverse, consumir o usar la acción principal. |
| Tiempo | 25 segundos para seleccionar, moverse y actuar. |
| Vida | 100 puntos por personaje. |
| Victoria | Gana la última barra con personajes en juego. |
| Duración buscada | Aproximadamente 10–15 minutos; es un objetivo de prueba, no una duración verificada. |
| Identidad del club | Camiseta, colores, banderas y presentación. Capacidades iniciales iguales para todos. |

Una **ronda completa** termina cuando todos los equipos que participan en el ciclo de turnos han jugado. Una **activación** es la oportunidad de actuar de la unidad elegida durante el turno de su equipo.

Tener más unidades proporciona más posiciones desde las que actuar, pero no más turnos por ronda. Un equipo que perdió personajes conserva capacidad de respuesta.

## 4. Secuencia de una activación

1. **Activar el siguiente personaje.** Cada equipo rota por su plantel; la próxima activación continúa después de la unidad que efectivamente jugó. Se puede cambiar manualmente antes de moverse o consumir.
2. **Consumible opcional.** Usar como máximo uno, antes del primer movimiento o acción principal. El uso pertenece a la misma activación que el movimiento y el ataque posteriores.
3. **Reposicionarse.** Caminar y saltar dentro de un límite de tiempo.
4. **Elegir arma o herramienta.** El inventario disponible incluye los objetos propios y los de aliados que estén directamente cerca en ese momento.
5. **Apuntar.** Mantener el botón izquierdo inicia una carga en 0. El arrastre horizontal elige el lado opuesto para el tiro y la distancia al clic determina la potencia. Volver hacia ese punto reduce la carga; cruzarlo invierte el tiro. La dirección del tiro es opuesta al vector completo del arrastre, sin depender del ángulo anterior. Mantener ↑ o ↓ ajusta el ángulo a 70° por segundo.
6. **Ejecutar una acción principal.** Soltar el botón izquierdo con carga ejecuta una vez el ataque o herramienta y termina la intervención del jugador. Soltar en 0 no consume munición ni termina el turno. Esc cancela la preparación. Los deslizadores y el botón de acción siguen disponibles.
7. **Resolver el resultado.** Impactos, daño, empujes, destrucción y caídas. Después, la unidad activa dispone de hasta tres segundos de retirada; si una tecla de movimiento sigue presionada, continúa automáticamente. Pasar turno o agotar el reloj cierra la activación.

El consumible conserva la acción principal. La bandera y la valla son plataformas colocables con el mouse que sí consumen esa acción. Recoger una entrega no consume el ataque. Un consumible recogido después de comenzar a moverse queda disponible para una activación posterior.

La propuesta original terminaba el turno al atacar. La revisión actual permite caminar antes y después del ataque, sin permitir un segundo ataque.

### Movimiento

El movimiento no tiene límite de distancia, solo el reloj. La unidad corre, acelera, frena y puede cambiar de dirección en el aire.

La altura del salto y las aceleraciones se pueden ajustar en la configuración.

## 5. Tres maneras de sacar ventaja

| Recurso táctico | Resultado esperado | Ejemplo |
|---|---|---|
| Daño directo | Reducir la vida de una unidad. | Un ladrillo que acierta al personaje. |
| Empuje | Mover al rival hacia un pozo, una zona expuesta o fuera del mapa. | Una silla contra alguien al borde de una plataforma. |
| Destrucción | Cambiar apoyos, coberturas y rutas para los turnos siguientes. | Un petardo que abre un acceso o rompe el piso. |

La cantidad de daño no debería explicar por sí sola la utilidad de un objeto. Un arma de daño moderado puede ser la mejor elección por su empuje o por la posición del objetivo.

Las formaciones y las entregas agregan otra decisión: permanecer junto a aliados para potenciarse o separarse para ocupar sectores y conseguir recursos.

## 6. Puntería y proyectiles

La propuesta para los objetos arrojadizos incluye:

- Ángulo de lanzamiento y potencia regulables; el POC usa una carga de 0 a 100 basada en la distancia de retroceso desde el clic inicial.
- Gravedad consistente.
- Previsualización corta del inicio de la trayectoria, sin indicar normalmente el punto exacto de caída.
- Comportamientos propios: detenerse, rebotar, rodar o romperse.
- Colisiones con terreno, rivales y aliados.

Los cigarros locos amplían temporalmente la previsualización; su regla figura en [Power-ups y consumibles](power-ups-y-consumibles.md).

El gesto solicitado es similar al pool: tirar el mouse hacia la izquierda elige un tiro hacia la derecha; tirar hacia la derecha elige un tiro hacia la izquierda, sin depender de la orientación previa. Cada clic empieza una carga nueva y el movimiento vertical modifica únicamente la elevación. Ver [controles del POC](../implementacion/poc.md#controles-con-mouse).

### Viento

El viento es visible y cambia al comienzo de cada turno. Su aceleración horizontal se divide por la masa de cada proyectil; los más livianos se desvían más. Los disparos directos y ataques cuerpo a cuerpo no se desvían. La intensidad y las masas son parámetros de balance del POC.

## 7. Terreno destructible

La destrucción modifica la silueta del terreno jugable:

- Un impacto puede abrir un cráter.
- Una pared rota habilita una línea de tiro.
- Un túnel permite actuar desde otra altura.
- Una unidad que pierde el apoyo cae.
- Una conexión estrecha puede cortarse y separar sectores.

La propuesta inicial es **destrucción por recorte de la silueta 2D**. Bordes, fragmentos y superficies internas reciben el acabado low poly de las referencias.

Todas las superficies jugables ocupan el mismo plano lateral. Tribunas, edificios y otros elementos de fondo aportan profundidad visual. La apariencia 3D no implica desplazarse hacia el fondo ni convierte el juego en una escena isométrica.

No se eligió todavía una solución para derrumbes de masas aisladas, resistencia por material o simulación estructural. El requisito es que la forma jugable cambie y que los personajes pierdan apoyo cuando corresponda.

## 8. Caídas, aliados y cierre

### Caídas y eliminación

- Una caída dentro del escenario produce daño según su altura.
- Caer al agua o fuera de los límites elimina a la unidad.
- La bonificación de defensa por cercanía no evita la eliminación por salir del mapa.

La curva de daño de caída y los límites de cada mapa deben definirse durante las pruebas.

### Fuego amigo

La propuesta permite que los ataques afecten a unidades aliadas. La posición propia y la de los compañeros importan al elegir desde dónde y con qué disparar.

### Presión de cierre

Después de cierto tiempo, una zona de peligro asciende desde la parte inferior del escenario. Se anuncia con anticipación y obliga a abandonar refugios bajos. El agua que sube se propuso como primera representación.

El objetivo es evitar finales demasiado largos con unidades escondidas en túneles. No se fijaron el minuto de activación, la velocidad de ascenso ni la representación final en cada locación.

## 9. Cámara e información

La dirección visual aprobada utiliza una vista amplia con muchas unidades pequeñas distribuidas entre superficies, plataformas y cavidades.

El feedback sobre el POC define el control manual: arrastrar con el botón central para desplazar la cámara y usar la rueda para acercar o alejar. El botón de vista general restablece el encuadre. Estos controles están implementados; los movimientos automáticos siguientes se conservan como propuestas futuras.

Como comportamiento de cámara se propuso:

- Vista general para planificar el turno.
- Acercamiento al personaje activo al moverse y apuntar.
- Seguimiento del proyectil.
- Regreso a una vista que permita entender las consecuencias del impacto.

La lectura visual debe distinguir personajes, apoyos y fondo. Colores de camiseta, siluetas claras y fondos de menor contraste ayudan a seguir la acción. El radio de formación se muestra de forma discreta al seleccionar una unidad, junto con los compañeros afectados y los objetos prestados.

## 10. Inventario y acción auxiliar vigentes

La revisión 0.2 reemplaza dos propuestas anteriores:

| Tema | Propuesta anterior | Propuesta vigente |
|---|---|---|
| Inventario | Compartido globalmente por la barra. | Individual, con acceso a los objetos de aliados directamente cercanos. |
| Choripán | Curarse consume el turno. | Un consumible opcional antes del primer movimiento, conservando la acción principal. |

Las reglas completas están en [Formaciones e inventario](formaciones-e-inventario.md) y [Power-ups y consumibles](power-ups-y-consumibles.md). El [arsenal](armas-y-herramientas.md) distingue ataques, herramientas y consumibles.

## 11. Primera prueba jugable propuesta

| Bloque | Alcance inicial |
|---|---|
| Partida | 2 jugadores con 4 personajes cada uno. |
| Escenario | La esquina de la cancha, con distribución fija. |
| Movimiento | Caminar y salto con control aéreo, limitados por el tiempo. |
| Combate | Ángulo, potencia, colisiones, daño y empuje. |
| Destrucción | Cráteres y caída de personajes que pierden el apoyo. |
| Armas y herramientas | Ladrillo, silla, palo, petardo, bandera y pistola. |
| Formaciones | Dos niveles: un aliado cerca y dos o más. |
| Inventario | Propio más acceso directo a vecinos aliados. |
| Entregas | Munición y consumibles anunciados. |
| Consumibles | Choripán, bolsita blanca y cigarros locos. |
| Cámara | Vista general, acercamiento al activo y seguimiento del proyectil. |
| Prueba de escala | Ampliar a 4 jugadores y 16 unidades. |

La primera selección permite probar pegar, empujar, excavar, reposicionarse y aprovechar una línea de tiro. El arsenal completo permanece documentado para conservar las ideas de la conversación.

### Preguntas de prueba

1. ¿Da gusto apuntar y lanzar incluso cuando se falla?
2. ¿Romper el escenario cambia las decisiones siguientes?
3. ¿Se eligen distintos objetos según la situación?
4. ¿Se mantiene el ritmo con muchas unidades?
5. ¿Salir a buscar recursos y permanecer en formación son decisiones útiles según la situación?

La silla se propuso como objeto emblemático; la destrucción genera oportunidades y el posicionamiento decide cómo aprovecharlas.

## 12. Decisiones abiertas

- Confirmar que cada jugador controla una barra completa y cerrar cantidad de jugadores y unidades.
- Elegir plataforma, motor, modalidad local o en red y arquitectura técnica.
- Ajustar tiempos, vida, daño, fuerza de empuje, proyectiles y curva de caída.
- Definir agotamiento del reloj, paso voluntario y empate por eliminación simultánea.
- Precisar aparición inicial y condiciones para evitar unidades aisladas desde el comienzo.
- Ajustar balance del viento y decidir materiales, derrumbes y presión de cierre.
- Validar el costo de movimiento, salto y comportamiento de cámara con el mapa amplio.


### Revisión: turno y HUD compacto

La activación se cierra automáticamente al agotar el reloj; usar la acción principal reduce el tiempo restante a un máximo de 3 segundos. Se esperan los impactos y caídas antes de pasar al siguiente personaje. También se puede pasar voluntariamente desde el selector de unidades integrado al marcador.

El HUD de transmisión está arriba a la izquierda, con los nombres de las unidades. El inventario se abre con clic derecho, I o el botón de inventario y aparece junto a la unidad activa, dentro de los límites de la pantalla. Se cierra al iniciar un ataque o cambiar de unidad. Se retiran los deslizadores y el botón de lanzamiento: apuntar y disparar con arrastre y liberación funciona también en pantalla táctil. El cono crece con la carga, sin predecir la trayectoria; solo el efecto de cigarrillos locos muestra la trayectoria balística. El círculo de aguante usa relleno pulsante de 15 a 30% y los indicadores muestran explícitamente ATK y DEF.

### Revisión de controles v4

- El movimiento no tiene presupuesto de distancia. Después de usar un arma o una herramienta quedan como máximo 3 segundos de control; durante la resolución del impacto se conserva el reloj de retirada. Se pasa automáticamente al siguiente turno cuando se agota.
- A/D o flechas laterales mueven la unidad; Enter (también W) salta. Hay control horizontal durante el salto. ↑/↓ desplazan la mira, incluso si la unidad mira a la izquierda. Mantener Espacio carga hasta 100 y soltar dispara. El arrastre del mouse es inverso en ambos ejes. Escape cancela la carga.
- La bandera se coloca vertical con un clic o a 45° arrastrando de costado. El asta y la tela de los colores del equipo tienen colisionadores físicos y detienen proyectiles; siguen siendo destructibles. La valla permanece estable.
- Las posiciones iniciales se mezclan al comenzar cada partida. Al iniciar cada ronda completa, el anfitrión selecciona nuevas posiciones seguras para todas las unidades vivas sobre el terreno disponible, preservando salud, munición y objetos colocados. Si no hay suficiente superficie segura, conserva la distribución anterior. Los invitados reciben las posiciones autoritativas al cambiar de turno.
- Los consumibles que antes modificaban distancia ahora modifican velocidad: +40% bolsita, −30% cigarrillos. Los demás efectos se conservan. Las salas v4 requieren recargar a todos los participantes.
