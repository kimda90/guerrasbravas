# POC jugable: Three.js + Rapier 2D

**Fecha:** 2026-12-02. **Estado:** primera implementación jugable; balance provisional.

[Jugar](https://kimda90.github.io/guerrasbravas/) · [Código](../../src/) · [Workflow](../../.github/workflows/publish.yml)

## Alcance

El POC ofrece dos modos: **local**, compartiendo navegador y dispositivo entre 2–4 equipos, y **online**, con una sala por código para 2–4 jugadores y un equipo exclusivo por persona. Cada equipo tiene cuatro unidades. El modo local inicia con tres equipos y permite elegir la cantidad; en online, la cantidad depende de los jugadores preparados en la sala. «La esquina de la cancha» combina tres masas de terreno, plataformas, cavidades y huecos sobre el agua.

La representación es low poly 2.5D: personajes, objetos y terreno tienen volumen, pero las posiciones y colisiones jugables están en un plano 2D. Los recursos visuales se generan con geometría y materiales de Three.js; no requieren servicios externos, imágenes remotas ni fuentes web.

La conexión online usa servicios de señalización de PeerJS. El flujo de sala, la voz, el ranking, los efectos de sonido y las restricciones de conectividad se describen en [Multijugador, voz y sonido](multijugador.md).

### Sistemas disponibles

| Sistema | Comportamiento actual |
|---|---|
| Partida | 2–4 equipos, cuatro unidades cada uno, 100 puntos de vida por unidad. |
| Sala online | Código de seis caracteres, 2–4 jugadores, selección exclusiva y confirmación de preparación; inicia el anfitrión. |
| Turnos | 25 segundos; el personaje inicial rota 1 → 2 → 3 → 4 → 1 por equipo, salteando eliminados. Se puede cambiar antes de moverse o consumir. |
| Movimiento | Caminar y saltar sin límite de distancia; aceleración, frenado y control aéreo. |
| Artillería | Ángulo de −90° a 270° y potencia de 0 a 100; proyectiles con gravedad, colisiones y empuje. |
| Destrucción | El petardo resta un área circular al terreno y reconstruye sus mallas y colisiones. Las unidades pierden el apoyo si el suelo desaparece. |
| Daño | Impactos, explosiones, caídas, zonas de botella rota y agua. Hay fuego amigo. |
| Formaciones | Un aliado cercano aporta +10 % de ataque y defensa; dos o más aportan +15 %. |
| Inventario | Pertenece a cada unidad; el personaje activo puede usar objetos de sus vecinos aliados directos. |
| Entregas | Una entrega cada dos rondas, anunciada la ronda anterior, hasta tres simultáneas. |
| Cierre | El agua empieza a subir en la ronda 11 y avanza 1,7 unidades por ronda. |
| Victoria | Gana el último equipo con unidades, después de resolver impactos y caídas. Puede haber empate. |
| Interfaz | Español, menú, HUD, inventario, ayuda, pausa, reinicio, zoom y controles táctiles. |
| Ranking | Clasificación de la partida con unidades vivas, bajas, daño y desconexiones; sin backend global. |
| Audio | SFX procedurales, silencio persistente y voz WebRTC opcional, apagada inicialmente. |

## Controles con mouse

El ataque usa un gesto continuo sobre el escenario, con el botón izquierdo mantenido:

1. Presionar fija el punto inicial del gesto y empieza una **carga nueva en 0**, independientemente de la potencia anterior.
2. La dirección del tiro es opuesta al vector completo del arrastre, desde cualquier orientación previa. La longitud del vector carga la potencia entre **0 y 100**: la misma distancia produce la misma potencia a cualquier ángulo.
3. Arrastrar hacia arriba baja la trayectoria y hacia abajo la eleva; también es posible apuntar verticalmente. Volver al punto inicial descarga el tiro.
4. Soltar con carga ejecuta el arma o herramienta **una sola vez**. Soltar en 0 descarta el gesto sin gastar munición ni terminar el turno.
5. Esc cancela el gesto sin ejecutar la acción ni gastar el objeto.

Pausar, perder el foco, cambiar de unidad o terminar el turno también cancela un ataque pendiente. La captura del puntero permite terminar el arrastre aunque el cursor salga del área de la cancha. En online, la ayuda de pausa es local: no detiene la simulación ni el reloj de la sala.

Mantener el **botón central** y arrastrar desplaza la cámara. La **rueda hacia arriba** acerca y **hacia abajo** aleja, tomando como referencia el punto bajo el cursor en cámara libre o la unidad activa durante el seguimiento. El zoom se limita a 0,85–3,2× y el desplazamiento conserva el escenario dentro de límites con margen. El botón de vista general restablece el encuadre.

El teclado usa flechas arriba/abajo para la mira, Espacio para cargar y disparar al soltar, y Enter para saltar, además de los controles táctiles. El clic izquierdo de mouse sobre el mapa inicia el ataque; la selección manual de unidades usa el plantel o Q/E.

La rotación es independiente por equipo y continúa después de la unidad que efectivamente jugó su último turno. Si se selecciona otra manualmente, esa unidad pasa a ser la referencia del próximo turno. Cuando queda un solo personaje, se lo vuelve a activar.

## Armas y herramientas

Los valores numéricos viven en [`src/config.js`](../../src/config.js). Son parámetros de prueba, no un balance final.

| Objeto | Función implementada |
|---|---|
| Ladrillo | Proyectil de precisión, munición ilimitada. |
| Silla | Proyectil con mucho empuje. |
| Petardo | Explosión y cráter de radio 2,7. |
| Palo | Golpe cercano que empuja; usos ilimitados. |
| Cuchillo | Ataque cercano de daño alto. |
| Pistola | Rayo recto que se detiene en la primera colisión. |
| Botella | Impacto y pequeña zona de peligro hasta la ronda siguiente. Cada unidad recibe daño de esa zona una sola vez. |
| Cubierta | Proyectil con rebote; admite tres rebotes en el terreno antes de resolver el impacto. |
| Bombo | Ataque cercano que empuja a varios personajes dentro del alcance y delante del usuario. |
| Bandera | Asta de 2,8 unidades, vertical o inclinada 45°, con bandera de los colores del equipo; 20 de resistencia. Se rompe si la unidad activa acaba su turno encima. |
| Valla | Cobertura y plataforma fija de 1,4 × 1,2 unidades, 45 de resistencia. Permite acabar el turno encima. |

Los proyectiles tienen una duración máxima de siete segundos. El viento horizontal cambia al iniciar cada turno, permanece fijo durante ese turno y acelera cada proyectil según fuerza/masa. La trayectoria local y remota utiliza la misma fórmula. Tras resolver un ataque, la unidad puede usar el movimiento restante; un solo ataque o herramienta por turno. Pasar turno, agotar el reloj o perder la unidad inicia el cierre. Banderas y vallas se colocan por clic en coordenadas libres, a no más de 4,5 unidades del centro de la unidad activa. La partida deja un intervalo de resolución después de la acción y espera que todas las unidades vivas estén apoyadas y con velocidad menor a 0,35 unidades por segundo, durante un máximo de tres segundos adicionales. Así se resuelven las caídas antes de declarar la victoria sin bloquear indefinidamente el turno.

## Formación, préstamo y consumibles

El radio de proximidad es **3,6 unidades de mundo**. El aliado debe estar vivo, ser del mismo equipo y tener un segmento libre de terreno o vallas hasta la unidad activa. La bonificación se calcula por vecinos directos: la cadena A–B–C no permite a A usar el inventario de C si C está fuera de su radio.

Al usar un objeto, se consume primero una existencia propia. Si se presta un objeto, se descuenta del aliado que lo poseía. Se vuelve a comprobar la disponibilidad al ejecutar la acción; alejarse puede hacer desaparecer una opción del inventario accesible. El equipo no hereda los objetos de una unidad eliminada.

Solo se puede usar **un consumible por activación, antes del primer movimiento o acción principal**. Consumir fija la unidad elegida, pero conserva el ataque o herramienta.

| Consumible | Efecto del POC |
|---|---|
| Choripán | Recupera 25 puntos de vida, con máximo de 100; no se puede gastar con vida completa. |
| Bolsita blanca | +40 % de velocidad de movimiento; +20 % de daño de combate recibido hasta el próximo turno del equipo. |
| Cigarros locos | Extiende la previsualización de trayectoria hasta la primera colisión o el límite del cálculo; −30 % de velocidad de movimiento. |

La previsualización es una ayuda balística. No predice rebotes, movimientos futuros de otras unidades ni cambios posteriores del terreno.

El daño de combate combina los factores de forma multiplicativa y redondea antes de aplicar protección:

```text
daño entrante = redondear(daño base × (1 + ataque) × (1 − defensa) × vulnerabilidad)
daño a la vida = máximo(0, daño entrante − protección disponible)
```

La vulnerabilidad vale 1,2 con bolsita y 1 en los demás casos. El daño ambiental omite las bonificaciones de formación y la vulnerabilidad. Una entrega de protección aplica hasta 20 puntos de absorción, sin acumular por encima de 20. La protección se gasta al absorber daño. En una explosión se toma la defensa de todos los objetivos antes de modificar el terreno o eliminar vecinos.

## Entregas

Los tipos rotan entre munición, choripán, bolsita, cigarros, herramientas y protección. El sector se anuncia y la caja cae físicamente desde arriba. La primera aparece en la ronda 2; luego en las rondas 4, 6 y siguientes. Las posiciones siguen una secuencia reproducible entre sectores del mapa, con una posición alternativa si falta terreno.

La munición aporta una silla o un petardo; su contenido queda fijado cuando aparece la caja. Herramientas aporta una bandera. Las demás entregas dan una unidad del consumible indicado o aplican la protección al recogerlas. Cualquier unidad viva puede recoger una caja por contacto, incluso durante la resolución física. Las cajas no colisionan físicamente con las unidades: su contenido se transfiere al primer personaje que toca la caja, sin daño ni impulso causado por ella.

Si ya hay tres cajas, se omite la entrega de esa ronda. Las cajas no recogidas caducan después de cuatro rondas; también desaparecen si caen al agua o salen del escenario. No se recuperan cajas inaccesibles mediante teletransporte.

## Arquitectura

| Archivo | Responsabilidad |
|---|---|
| [`src/main.js`](../../src/main.js) | Inicialización asíncrona de Rapier, entrada de teclado/puntero y bucle de animación. |
| [`src/multiplayer.js`](../../src/multiplayer.js) | Sala PeerJS, equipos, preparación, mensajes, secuencias, desconexiones y transporte de voz. |
| [`src/commands.js`](../../src/commands.js) | Comprobación de equipo y turno antes de ejecutar una acción en el anfitrión. |
| [`src/match-frame.js`](../../src/match-frame.js) | Serialización del estado autoritativo, eventos y confirmaciones de comandos. |
| [`src/frame-playback.js`](../../src/frame-playback.js), [`src/remote-match.js`](../../src/remote-match.js) | Validación e interpolación del estado para los invitados, sin ejecutar otra simulación física. |
| [`src/voice.js`](../../src/voice.js), [`src/audio.js`](../../src/audio.js) | Consentimiento de micrófono, reproducción remota y SFX procedurales. |
| [`src/game.js`](../../src/game.js) | Estado de partida, cuerpos físicos, turnos, arsenal, entregas y resolución de acciones. |
| [`src/terrain.js`](../../src/terrain.js) | Geometría del mapa, resta de cráteres, mallas visibles y colliders. |
| [`src/view.js`](../../src/view.js) | Three.js: cámara, luces, escenario, unidades, objetos y efectos. |
| [`src/ui.js`](../../src/ui.js), [`src/styles.css`](../../src/styles.css) | Interfaz HTML adaptable y controles. |
| [`src/config.js`](../../src/config.js) | Equipos, arsenal, inventarios iniciales y parámetros. |
| [`src/rules.js`](../../src/rules.js) | Reglas puras de formación, inventario, consumibles y daño. |

La simulación avanza a pasos fijos de 1/60 s. Rapier 2D maneja cuerpos, impulsos, gravedad, rayos y colisiones. Los personajes usan cápsulas con rotación bloqueada y detección continua; los proyectiles también usan detección continua. En online, únicamente el anfitrión ejecuta esa simulación: envía snapshots con una frecuencia objetivo de 20 Hz. Los invitados presentan las posiciones con un buffer de 100 ms y extrapolación máxima de 100 ms; después mantienen la última pose calculada hasta recibir datos. Esto amortigua variaciones de entrega, pero no garantiza ausencia de latencia o saltos de corrección.

El terreno se representa como polígonos con posibles huecos. `polygon-clipping` resta el contorno del cráter. La triangulación de ese resultado alimenta tanto la geometría de Three.js como los colliders `trimesh` de Rapier. Después de una modificación se reemplazan las colisiones anteriores y se despiertan los cuerpos. Esto evita tener un cráter visual que conserve un suelo físico invisible.

La estética usa cámaras ortográficas, geometría facetada, materiales mates, sombras y un fondo de cancha/barrio. Los cuatro equipos del POC tienen igual capacidad y patrones de camiseta distintos: franja azul/oro, banda roja, mitades rojinegras y rayas verdiblancas. El relevamiento de clubes permanece disponible en `data/clubes`; todavía no alimenta el selector de equipos.

## Desarrollo y pruebas

Versiones fijadas: Three.js **0.187.0**, Rapier 2D compat **0.21.0**, polygon-clipping **0.15.7**, PeerJS **1.5.5**, Vite **8.4.1** y Playwright **1.65.2**. El servidor `peer` **1.0.2** se usa en desarrollo y pruebas. El lockfile permite instalar el mismo árbol de dependencias con `npm ci`.

```bash
npm ci
npm run dev
```

```bash
npm test
npm run build
npx playwright install chromium
npm run test:e2e
```

- Las pruebas de Node verifican reglas de proximidad, consumo y daño, además de cráteres, pérdida de apoyo y regresiones de la simulación real de Rapier. También cubren sala y validación de mensajes con peers simulados, consentimiento y limpieza de voz, SFX, autoridad de comandos e interpolación de frames.
- Las pruebas locales de Playwright abren la compilación de producción y verifican renderizado, HUD e inventario, consumibles, puntería y cancelación con mouse/teclado, movimiento durante la retirada, seguimiento de cámara, desplazamiento y zoom manual, controles móviles y pausa. El escenario online de batalla verifica el petardo, la reducción y réplica del terreno, el consumo de munición y el avance automático de turno.
- El gancho de inspección `window.__GB_TEST__.snapshot()` solo se expone en desarrollo o con `?test=1`; devuelve estado de lectura para las pruebas.

Los escenarios online de Playwright usan varios contextos de navegador, WebRTC real, un PeerServer local y micrófonos sintéticos. Su alcance y comandos están en la [guía de multijugador](multijugador.md#pruebas-y-verificación). La existencia de esos escenarios no certifica conectividad entre redes públicas; el resultado de cada ejecución debe consultarse en Actions o en la salida local.

Para mantener corta la suite, las variantes matemáticas de puntería y los límites de reglas se prueban en Node; el navegador conserva recorridos representativos de los controles reales. HUD y arranque, controles de teclado y modos de cámara comparten respectivamente una partida por escenario. La rotación completa de unidades y la prohibición de volver a mezclar posiciones comparten diez turnos de simulación; las pruebas de conservación de posiciones/velocidades y de una nueva distribución al reiniciar siguen separadas. Se mantienen independientes los tres escenarios online de batalla, voz y espectador. La suite sigue ejecutándose completa antes de publicar.

Se puede indicar un Chromium ya instalado con `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH`. En CI, Playwright instala su navegador y dependencias. La configuración de pruebas habilita WebGL por software en entornos sin GPU.

## Publicación automática

El workflow [`publish.yml`](../../.github/workflows/publish.yml) se ejecuta al subir commits a `main`, al abrir o actualizar pull requests contra `main`, y manualmente desde Actions.

1. Instala dependencias con `npm ci` usando Node.js 24.
2. Ejecuta las pruebas de Node y compila la aplicación.
3. Instala Chromium y ejecuta las pruebas de navegador sobre `dist`.
4. En pushes a `main`, sube `dist` como artefacto de Pages y despliega en el entorno `github-pages`.

Un fallo de compilación o pruebas bloquea la publicación. Los pull requests validan el cambio sin desplegarlo. El workflow concede `pages: write` e `id-token: write` solamente al job de despliegue; el job de construcción tiene acceso de lectura al repositorio. No requiere secretos de despliegue personalizados.

GitHub Pages debe tener **Settings → Pages → Build and deployment → Source: GitHub Actions**. Es una configuración inicial del repositorio; después, cada push a `main` publica automáticamente. Un commit que solo existe en una máquina local no inicia GitHub Actions hasta subirlo al repositorio.

Vite usa `base: './'`, por lo que los recursos funcionan bajo `/guerrasbravas/` y otros subdirectorios. La URL prevista es **https://kimda90.github.io/guerrasbravas/**.

## Límites de esta versión

- Modos local y online por código. No hay cuentas, matchmaking público, bots, guardado de partidas ni ranking global.
- El anfitrión debe mantener la pestaña abierta. No hay ingreso tardío ni migración de anfitrión; su desconexión termina la sala. La conectividad online depende de PeerJS y de las restricciones de la red.
- Una arena y cuatro identidades de equipo procedurales; el resto de las locaciones y clubes sigue en la documentación de diseño.
- SFX procedurales y voz opcional implementados. Las animaciones, partículas, textos y modelos siguen siendo recursos del POC, sujetos a trabajo de producción y balance.
- Terreno con un único comportamiento físico; la mampostería es visual. Las vallas y banderas quedan fijas en el punto donde se colocan aunque desaparezca el suelo debajo; las banderas se rompen al terminar encima.
- El renderizador necesita WebGL. La compilación incluye el WASM de Rapier; la primera carga es mayor que la de una página HTML sencilla.
- La verificación automatizada cubre el núcleo y regresiones concretas; el balance, la duración real de partidas y el rendimiento en dispositivos de gama baja necesitan pruebas con jugadores.

## Referencias técnicas

- [Instalación de Three.js con npm y Vite](https://threejs.org/manual/pages/installation.html).
- [Inicialización de Rapier para JavaScript](https://rapier.rs/docs/user_guides/javascript/getting_started_js/).
- [Publicación de GitHub Pages con GitHub Actions](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site).

### HUD de partida

En la esquina superior izquierda se muestra el marcador tipo transmisión: logo, ronda, tiempo total transcurrido de la partida, tiempo del turno, viento y salud de los equipos. El reloj del turno no corre durante la resolución de un disparo. Sobre cada personaje se dibujan nombre, vida e indicadores de aguante (uno o dos aliados). El círculo de aguante tiene un trazo visible. El inicio del turno y el cambio manual de unidad activan el seguimiento suave de la unidad activa, incluso cuando camina, salta o se retira. En partidas online, los invitados siguen la posición interpolada del modelo. El arrastre con botón central y la vista general suspenden el seguimiento; C, el botón de enfoque o el próximo turno lo reactivan. El zoom conserva el modo de cámara. Los espectadores tienen cámara libre por defecto. El inventario está en una caja flotante de 30 posiciones ordenadas por categorías y se abre/cierra con clic derecho, I o un botón; las posiciones vacías quedan reservadas. En pantallas pequeñas empieza cerrado para dejar lugar al juego.

### Revisión: turno y HUD compacto

La activación se cierra automáticamente al agotar el reloj; usar la acción principal reduce el tiempo restante a un máximo de 3 segundos. Se esperan los impactos y caídas antes de pasar al siguiente personaje. También se puede pasar voluntariamente desde el selector de unidades integrado al marcador.

El HUD de transmisión está arriba a la izquierda, con los nombres de las unidades. El inventario se abre con clic derecho, I o el botón de inventario y aparece junto a la unidad activa, dentro de los límites de la pantalla. Se cierra al iniciar un ataque o cambiar de unidad. Se retiran los deslizadores y el botón de lanzamiento: apuntar y disparar con arrastre y liberación funciona también en pantalla táctil. El cono crece con la carga, sin predecir la trayectoria; solo el efecto de cigarrillos locos muestra la trayectoria balística. El círculo de aguante usa relleno pulsante de 15 a 30% y los indicadores muestran explícitamente ATK y DEF.

### Revisión de controles v4

- El movimiento no tiene presupuesto de distancia. Después de usar un arma o una herramienta quedan como máximo 3 segundos de control; durante la resolución del impacto se conserva el reloj de retirada. Se pasa automáticamente al siguiente turno cuando se agota.
- A/D o flechas laterales mueven la unidad; Enter (también W) salta. Hay control horizontal durante el salto. ↑/↓ desplazan la mira, incluso si la unidad mira a la izquierda. Mantener Espacio carga hasta 100 y soltar dispara. El arrastre del mouse es inverso en ambos ejes. Escape cancela la carga.
- La bandera se coloca vertical con un clic o a 45° arrastrando de costado. El asta y la tela de los colores del equipo tienen colisionadores físicos y detienen proyectiles; siguen siendo destructibles. La valla permanece estable.
- Las posiciones de las unidades se mezclan una sola vez al comenzar cada partida. Los cambios de turno y de ronda no reubican a las unidades ni reinician su movimiento. Durante la partida, las posiciones cambian únicamente por movimiento, saltos, impactos y física del terreno. Los invitados reciben las posiciones autoritativas del anfitrión.
- Los consumibles que antes modificaban distancia ahora modifican velocidad: +40% bolsita, −30% cigarrillos. Los demás efectos se conservan. Las salas v4 requieren recargar a todos los participantes.

El reloj usa tiempo transcurrido real en vez de depender de la tasa de cuadros; el anfitrión ejecuta pasos físicos de 1/60 s, con un máximo de 0,25 s de simulación por cuadro para evitar una recuperación descontrolada tras una pausa larga. Durante la resolución de un ataque, el anfitrión conserva y actualiza la intención de movimiento para reanudarla durante la retirada. Una pausa local detiene el reloj y la resolución de un ataque conserva los segundos de retirada.

### Ajustes de jugabilidad

La velocidad base es 2,4 unidades por segundo (la mitad de la anterior); el salto conserva su altura. Cada unidad empieza con 20 petardos y recuerda su arma seleccionada. El contacto entre unidades no transmite impulsos: la unidad que camina puede subir por encima de otra si hay espacio y las unidades que caen pueden apoyarse sobre ella. Los impactos de armas mantienen su empuje. Un bip por segundo avisa al jugador activo durante los últimos cinco segundos de control, incluida la retirada.
