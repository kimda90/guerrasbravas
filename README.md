# Guerras Bravas

Juego de artillería por turnos inspirado en la idea de partida de **Worms / Gunbound**, con barras bravas como unidades, un plano de juego **2D con terreno destructible** y una dirección visual **low poly 2.5D**.

POC jugable para navegador construido con **Three.js + Rapier 2D**, junto con el diseño, las referencias visuales y el relevamiento de clubes. Última actualización: **2 de diciembre de 2026**.

[**Jugar en el navegador**](https://kimda90.github.io/guerrasbravas/) · [Implementación y controles](docs/implementacion/poc.md) · [Multijugador, voz y sonido](docs/implementacion/multijugador.md) · [Publicación automática](https://github.com/kimda90/guerrasbravas/actions/workflows/publish.yml)

[![Build, test, and publish](https://github.com/kimda90/guerrasbravas/actions/workflows/publish.yml/badge.svg)](https://github.com/kimda90/guerrasbravas/actions/workflows/publish.yml)

![Captura real del POC jugable con tres equipos](docs/implementacion/poc.png)

## Estado del proyecto

- **POC implementado:** partida local para 2–4 equipos y salas online para **2–4 jugadores**, un equipo por jugador y cuatro unidades por equipo. Incluye terreno destructible con colisiones actualizadas, 11 armas/herramientas, tres consumibles, formaciones, préstamo de objetos y entregas durante la partida.
- **Online, voz y sonido:** salas por código, equipos exclusivos, confirmación de preparación, voz opcional por WebRTC, efectos de sonido y ranking de la partida. El anfitrión ejecuta la simulación y valida las acciones.
- **Stack solicitado:** Three.js para la presentación 2.5D y Rapier 2D para la simulación física. Vite genera el sitio estático.
- **Publicación:** los pull requests ejecutan las pruebas completas sin desplegar. Cada push a `main` compila, ejecuta las pruebas y despliega en GitHub Pages; si el árbol Git coincide exactamente con una validación exitosa de un PR del mismo repositorio, se ejecutan las pruebas unitarias y un smoke test de navegador en lugar de repetir todos los E2E.
- **Dirección visual aprobada:** low poly 2.5D, cámara lateral y una vista más alejada con muchas unidades.
- **Alcance actual:** una arena, «La esquina de la cancha», con los modos local y online. Las otras cinco locaciones y la selección de clubes del relevamiento quedan para futuras versiones. El ranking pertenece a cada partida; no hay cuentas ni clasificación global.
- **Propuestas para probar:** los valores de balance están implementados como hipótesis de juego; todavía necesitan partidas de prueba con jugadores.

El inventario es **individual con acceso a aliados cercanos**. Los consumibles se usan **antes del primer movimiento o acción principal, una vez por activación, conservando el ataque**. Ambas reglas están implementadas y reemplazan propuestas anteriores; el cambio está registrado en el historial.

## Jugar online

1. Elegí **ONLINE** y escribí un apodo de hasta 24 caracteres.
2. Una persona elige **CREAR SALA** y comparte el código de seis caracteres. Las demás escriben ese código y eligen **UNIRME**.
3. Cada jugador recibe un equipo libre. Podés elegir otro disponible o tocar tu selección para liberarla; cambiar equipo desmarca la preparación.
4. Todos marcan **ESTOY LISTO**. Con al menos dos jugadores y equipos distintos, el anfitrión puede elegir **EMPEZAR PARTIDA**.
5. Cada persona controla su equipo durante su turno. Al terminar, el anfitrión puede **VOLVER A LA SALA** para preparar otra partida.

La pausa online abre una ayuda local: **la partida y el reloj siguen avanzando**. El anfitrión debe mantener abierta su pestaña; si sale o pierde la conexión, la sala termina. No se puede entrar a una partida en curso y no hay migración de anfitrión.

**Activar voz** solicita permiso para el micrófono. Empieza apagado y las llamadas solo se establecen entre jugadores que activaron voz. Apagarla, salir de la sala u ocultar la página detiene la captura y limpia los audios remotos. El control de **sonido** afecta los SFX por separado y recuerda su estado entre visitas. El botón de ranking muestra unidades en pie, bajas y daño causado; los resultados se reinician con cada partida.

La publicación estática usa **PeerJS Cloud para señalización**. La conectividad WebRTC depende de la red y puede verse afectada por NAT, VPN o cortafuegos; la voz requiere HTTPS o un contexto local compatible. La [guía de multijugador](docs/implementacion/multijugador.md) detalla la arquitectura, los límites y las pruebas.

## Ejecutar el POC

Requiere Node.js 22.12 o superior; el workflow usa Node.js 24.

```bash
npm ci
npm run dev
```

Abrir la dirección que muestra Vite. Para probar la compilación de producción:

```bash
npm test
npm run build
npm run preview
```

Las pruebas de navegador usan el sitio compilado. Playwright inicia el preview y un servidor de señalización local para los escenarios online:

```bash
npx playwright install chromium
npm run test:e2e
```

Los E2E funcionales usan una resolución interna al 50 %, sin sombras ni antialiasing, únicamente con `?test=1&render=fast` en localhost. Mantienen la física, la red, el tamaño del viewport y los controles reales. El smoke test `@production-smoke` conserva la calidad gráfica de producción. CI instala solo Chromium headless y guarda un informe JSON de tiempos por test. Si falta la prueba de validación del árbol Git, se produce un error de API o el merge no tiene dos padres, CI vuelve a ejecutar todos los E2E. La ejecución manual del workflow siempre valida la suite completa.

### Controles

| Acción | Control |
|---|---|
| Mover | A / D o flechas izquierda / derecha |
| Saltar | Enter o W |
| Preparar ataque | Mantener el botón izquierdo sobre el escenario; cada carga empieza en 0 |
| Ángulo | Arrastrar verticalmente: arriba baja la trayectoria y abajo la eleva, mirando a cualquier lado |
| Ajustar ángulo | Mantener flechas arriba / abajo (70° por segundo) |
| Dirección y potencia | Arrastrar a la izquierda elige un tiro a la derecha; arrastrar a la derecha elige un tiro a la izquierda. La distancia desde el clic carga la potencia |
| Usar objeto | Soltar el botón izquierdo con carga; también mantener Espacio y soltar para disparar |
| Cancelar arrastre | Esc |
| Cambiar unidad | Q / E o botones del plantel, antes de moverse o consumir |
| Pausa y ayuda | Esc / P o botón de pausa |
| Mover cámara | Mantener el botón central y arrastrar |
| Zoom | Rueda arriba / abajo; también botones de cámara |
| Restablecer cámara | Botón de vista general |

La potencia va de **0 a 100** y depende de la distancia horizontal respecto del clic inicial. La dirección del tiro es exactamente opuesta al vector del arrastre, sin depender del ángulo previo. Volver al punto inicial descarga el ataque. El arrastre vertical modifica la dirección sin sumar potencia. Soltar con carga 0 no gasta munición ni termina el turno.

Cada equipo empieza sus turnos rotando por sus unidades **1 → 2 → 3 → 4 → 1**, salteando las eliminadas. Si elegís otra unidad manualmente, la rotación siguiente continúa después de la que efectivamente jugó.

En dispositivos táctiles hay botones para moverse y saltar, y arrastre inverso para apuntar y disparar. Cada turno permite moverse y usar un arma o herramienta; el reloj dura 25 segundos. El petardo abre cráteres reales y puede quitar el apoyo a cualquier unidad.

## Documentación

| Documento | Contenido |
|---|---|
| [Índice y guía de lectura](docs/README.md) | Mapa de los documentos y significado de sus estados. |
| [POC: implementación y publicación](docs/implementacion/poc.md) | Lo que ya se puede jugar, arquitectura, decisiones y límites. |
| [Multijugador, voz y sonido](docs/implementacion/multijugador.md) | Salas, autoridad del anfitrión, reproducción remota, voz, ranking, SFX y límites de red. |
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

![Referencia panorámica aprobada para la dirección visual](assets/referencias/partida-panoramica-v03.png)

## Criterio de continuidad

Antes de implementar, leer el [brief](docs/brief-y-decisiones.md) y las reglas vigentes. Al cambiar una propuesta, actualizar su documento principal y el [historial](docs/historial/evolucion.md). Las reglas de balance deben conservar su condición de propuestas hasta validarlas o confirmarlas explícitamente.

### Revisión de jugabilidad e interfaz

Podés caminar antes y después de disparar: un solo ataque o herramienta por turno y movimiento limitado por tiempo. El viento se elige al empezar cada turno y afecta los proyectiles según su masa; la pistola y los golpes de contacto no se desvían. La bandera es una plataforma frágil que se rompe si terminás encima, y la valla es una plataforma resistente que también protege de los tiros. Elegí una herramienta y hacé clic en el mapa dentro del radio visible. Las cajas de suministro se recogen al contacto, sin daño ni empuje de la caja.

El marcador superior izquierdo agrupa tiempo total, tiempo del turno, ronda, viento y salud de los equipos. El botón derecho del mouse o I abre/cierra el inventario flotante (cinco columnas, seis filas); también existe un botón táctil. La cámara sigue suavemente a la unidad activa mientras se mueve o salta, también en partidas online. Arrastrar con el botón central o activar la vista general suspende el seguimiento hasta el próximo turno, cambio de unidad o hasta presionar C o el botón de enfoque. El zoom no interrumpe el seguimiento. Los espectadores conservan la cámara libre y pueden activar el seguimiento con C. El modo online usa un protocolo de salas v4 incompatible con las pestañas antiguas; todos deben recargar antes de crear una sala nueva.

### Revisión: turno y HUD compacto

La activación se cierra automáticamente al agotar el reloj; usar la acción principal reduce el tiempo restante a un máximo de 3 segundos. Se esperan los impactos y caídas antes de pasar al siguiente personaje. También se puede pasar voluntariamente desde el selector de unidades integrado al marcador.

El HUD de transmisión está arriba a la izquierda, con los nombres de las unidades. El inventario se abre con clic derecho, I o el botón de inventario y aparece junto a la unidad activa, dentro de los límites de la pantalla. Se cierra al iniciar un ataque o cambiar de unidad. Se retiran los deslizadores y el botón de lanzamiento: apuntar y disparar con arrastre y liberación funciona también en pantalla táctil. El cono crece con la carga, sin predecir la trayectoria; solo el efecto de cigarrillos locos muestra la trayectoria balística. El círculo de aguante usa relleno pulsante de 15 a 30% y los indicadores muestran explícitamente ATK y DEF.

### Revisión de controles v4

- El movimiento no tiene presupuesto de distancia. Después de usar un arma o una herramienta quedan como máximo 3 segundos de control; durante la resolución del impacto se conserva el reloj de retirada. Se pasa automáticamente al siguiente turno cuando se agota.
- A/D o flechas laterales mueven la unidad; Enter (también W) salta. Hay control horizontal durante el salto. ↑/↓ desplazan la mira, incluso si la unidad mira a la izquierda. Mantener Espacio carga hasta 100 y soltar dispara. El arrastre del mouse es inverso en ambos ejes. Escape cancela la carga.
- La bandera se coloca vertical con un clic o a 45° arrastrando de costado. El asta y la tela de los colores del equipo tienen colisionadores físicos y detienen proyectiles; siguen siendo destructibles. La valla permanece estable.
- Las posiciones de las unidades se mezclan una sola vez al comenzar cada partida. Los cambios de turno y de ronda no reubican a las unidades ni reinician su movimiento. Durante la partida, las posiciones cambian únicamente por movimiento, saltos, impactos y física del terreno. Los invitados reciben las posiciones autoritativas del anfitrión.
- Los consumibles que antes modificaban distancia ahora modifican velocidad: +40% bolsita, −30% cigarrillos. Los demás efectos se conservan. Las salas v4 requieren recargar a todos los participantes.

### Modo espectador

Una sala admite hasta cuatro jugadores activos y cuatro espectadores. Al introducir el código, seleccioná «Entrar como espectador» para acceder a la sala o a una partida en curso. El anfitrión conserva la lista original de equipos para reconstruir las unidades incluso después de una desconexión. Los espectadores reciben los mismos snapshots de terreno y unidades, pueden mover la cámara y consultar el marcador, pero no eligen equipo, no marcan listo, no envían acciones y no cuentan en el ranking. También pueden quedarse para la revancha. Todos los participantes, incluidos los espectadores, pueden activar voluntariamente la voz; el micrófono permanece apagado hasta que se solicite permiso. La red de voz es compartida y no graba conversaciones. Las salas v5 requieren que todos recarguen el juego.
