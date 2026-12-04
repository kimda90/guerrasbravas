# Multijugador online, voz y sonido

**Fecha:** 2026-12-02. **Estado:** implementación del POC; las condiciones de red y el balance requieren pruebas con jugadores.

[Jugar](https://kimda90.github.io/guerrasbravas/) · [POC y controles](poc.md) · [README](../../README.md) · [Workflow](../../.github/workflows/publish.yml)

## Cómo armar una partida

1. En el menú, elegí **ONLINE** y escribí un apodo de hasta **24 caracteres**. El navegador recuerda el apodo cuando su almacenamiento local está disponible.
2. El anfitrión elige **CREAR SALA**. Comparte el código de **seis caracteres** mediante el botón de copia o leyéndolo a los demás.
3. Los invitados escriben ese código y eligen **UNIRME**. La sala admite **2–4 jugadores**, incluido el anfitrión.
4. Al entrar se asigna un equipo disponible. Cada jugador puede cambiarlo por otro libre; tocar su selección actual la libera. Dos jugadores no pueden quedarse con el mismo equipo, incluso si intentan elegirlo al mismo tiempo.
5. Cada participante marca **ESTOY LISTO**. Puede volver a **NO ESTOY LISTO** antes del comienzo. Cambiar o liberar el equipo desmarca la preparación.
6. Solo el anfitrión ve **EMPEZAR PARTIDA**. Se habilita cuando hay al menos dos jugadores, todos tienen equipos distintos y todos están listos.

Cada jugador controla las cuatro unidades de su equipo. Solo puede enviar acciones para el turno de ese equipo; los demás siguen la jugada y pueden mover su cámara. Las reglas de rotación de unidades, inventario, consumibles y destrucción son las mismas que en local.

**La pausa online no detiene la sala:** abre ayuda y bloquea los controles de quien la abrió, mientras la simulación y el reloj continúan. Para una revancha, el anfitrión elige **VOLVER A LA SALA** al terminar. Las selecciones de equipo permanecen y todos deben marcarse listos nuevamente.

## Autoridad y transporte

La aplicación sigue siendo un sitio estático. El navegador del anfitrión mantiene el mundo de Rapier, los turnos, los inventarios, el terreno, los resultados y la decisión de aceptar o rechazar acciones. Los invitados reproducen los snapshots que reciben: **no ejecutan `Game.update()` ni simulan otra copia de la física**.

| Componente | Responsabilidad |
|---|---|
| [`multiplayer.js`](../../src/multiplayer.js) | Crear/unirse/salir, roster, nombres, equipo exclusivo, preparación, secuencias, heartbeat y transporte PeerJS. |
| [`commands.js`](../../src/commands.js) | Verificar equipo propietario, turno vigente, fase y parámetros antes de actuar sobre `Game`. |
| [`match-frame.js`](../../src/match-frame.js) | Producir snapshots de UI, cuerpos, terreno, eventos, ACK y mensajes de rechazo. |
| [`frame-playback.js`](../../src/frame-playback.js) | Validar y amortiguar la entrega irregular de snapshots para la presentación. |
| [`remote-match.js`](../../src/remote-match.js) | Actualizar modelos y efectos del invitado sin avanzar Rapier. |
| [`main.js`](../../src/main.js) | Conectar controles, autoridad, confirmaciones, reproducción remota y ciclo de sala. |

Los comandos admitidos son movimiento, salto, puntería, disparo, selección de arma o unidad, consumo, colocación de bandera/valla por coordenadas y pasar turno. Cada comando lleva el identificador de turno; el transporte agrega la ronda de partida y una secuencia. La identidad del remitente se obtiene del enlace conectado, no de un campo que el invitado pueda elegir dentro del mensaje.

Se rechazan parámetros fuera de rango, números no finitos, tipos desconocidos, mensajes excesivos, secuencias repetidas y paquetes de partidas anteriores. La comprobación final del turno y equipo se realiza en el anfitrión. Después de procesar un comando, incluso si la jugada no puede ejecutarse —por ejemplo, una plataforma fuera del radio o que intersecta terreno o personajes—, el anfitrión incluye su secuencia en `acks`. El invitado mantiene bloqueadas las acciones pendientes hasta recibir esa confirmación y puede mostrar el motivo mediante `feedback`.

Los espacios de nombres son propios del juego: prefijo de sala `guerras-bravas-v6-` y canal `guerras-bravas-v6`. No se reutilizan canales de Bondis.

### Chat de texto de la sala

Disponible en el lobby antes de cada partida, tanto para jugadores como para espectadores. El anfitrión valida los mensajes `chatSend` y obtiene el remitente de la conexión, sin confiar en nombres ni identificadores enviados por el cliente. Difunde `chatMessage` y entrega `chatHistory` a quienes ingresan. Cada mensaje admite hasta 240 caracteres y se limita a uno cada 400 ms por participante. El historial mantiene los últimos 40 mensajes en memoria, incluido al regresar para la revancha; cada cliente lo limpia al abandonar la sala. Los clientes muestran el texto sin interpretar HTML. No se envían mensajes de texto durante una partida activa.

## Ritmo de red y presentación

| Parámetro | Valor actual |
|---|---|
| Simulación del anfitrión | Paso fijo de 1/60 s. |
| Publicación de snapshots | Objetivo de **20 Hz**, cada 50 ms. |
| Buffer de presentación | **100 ms**, hasta **12 frames**. |
| Extrapolación | Hasta **100 ms** con la última velocidad; luego mantiene la pose calculada. |
| Resincronización | Primer frame, cambio de turno o hueco superior a 750 ms. |
| Límite de entidades validado | 16 unidades; hasta 64 cajas, vallas y zonas por colección. |
| Límite de terreno validado | 20.000 vértices. |

El envío omite snapshots cuando el enlace todavía tiene datos pendientes, para evitar acumular estados visuales que ya quedaron viejos. El reloj de presentación avanza sin retroceder y ajusta suavemente su ritmo frente a variaciones de entrega. Se interpolan posiciones y velocidades; la rotación del proyectil sigue el arco más corto. Los proyectiles distintos, o una nueva instancia que reutilice un identificador tras desaparecer, no se mezclan entre sí.

La UI, la salud, los cambios de terreno, los eventos y las confirmaciones corresponden al snapshot más reciente. El buffer retrasa las poses que se dibujan. La puntería del invitado tiene una previsualización local, pero el resultado del ataque sigue perteneciendo al anfitrión.

Estos mecanismos reducen el efecto de pequeñas ráfagas o variaciones de red. **No garantizan cero jitter ni latencia constante**: puede haber pausas, correcciones visibles o pérdida de conexión. La frecuencia efectiva también depende de la capacidad del dispositivo anfitrión y de que su navegador siga ejecutándose.

## Voz: activación y limpieza

La voz es opcional y empieza **apagada**, incluso si el navegador ya había concedido permiso antes. **Activar voz** solicita únicamente audio, con cancelación de eco; no solicita cámara. El acceso al micrófono depende del permiso del usuario y de un contexto seguro, como HTTPS o un entorno local admitido por el navegador ([documentación de `getUserMedia`](https://developer.mozilla.org/en-US/docs/Web/API/MediaDevices/getUserMedia)).

Solo se establecen llamadas entre participantes que activaron voz. Antes de intercambiar medios se comprueban sala, pertenencia al roster y claves de consentimiento de ambos extremos. Se descartan ofertas ajenas o correspondientes a un consentimiento anterior. El anfitrión coordina el roster; no necesita activar su micrófono para que dos invitados que sí lo hicieron se comuniquen.

| Acción o situación | Resultado |
|---|---|
| Apagar voz | Detiene las pistas locales y cierra las llamadas y audios remotos de ese jugador. |
| Salir o perder la sala | Limpia llamadas, elementos de audio y micrófono. |
| Ocultar la página | Apaga voz; volver a la pestaña no la reactiva automáticamente. |
| Cancelar mientras se solicita permiso | Un permiso que llegue después se descarta y sus pistas se detienen. |
| Desconectar el micrófono | Apaga la voz y muestra una indicación para reactivarla. |
| Reproducción bloqueada por el navegador | Indica tocar la pantalla o pulsar una tecla y reintenta desde esa interacción. |

Volver a la sala para una revancha no obliga a salir de la conversación de voz. El control de voz permanece independiente del silencio de los efectos de sonido. El POC no graba ni almacena audio.

El controlador está en [`voice.js`](../../src/voice.js); las llamadas WebRTC y la negociación de consentimiento están en [`multiplayer.js`](../../src/multiplayer.js).

## Efectos de sonido y ranking

Los SFX se generan con Web Audio en [`audio.js`](../../src/audio.js). Acompañan la interfaz, las entradas y salidas de sala y los eventos de partida. El audio se desbloquea mediante una interacción del usuario y respeta la pérdida de foco o visibilidad.

El botón **Silenciar sonido / Activar sonido** conserva su estado mediante almacenamiento local, cuando está disponible. Ese control afecta los SFX; la captura y las llamadas de voz tienen su propio botón. No hace falta descargar archivos de audio externos.

El botón **Ver ranking de la partida** abre el marcador. También aparece en los resultados finales. Muestra jugador/equipo, unidades **en pie**, **bajas** y **daño causado**, además del estado de desconexión. El ganador ocupa el primer lugar; después se priorizan los equipos vivos, sus unidades y vida restante, el orden de eliminación y los desempates por bajas y daño. La lógica está en `Game.leaderboard()`.

El ranking se calcula para la partida actual y se reinicia al comenzar otra. **No existe backend de ranking global, historial de cuentas ni puntuación acumulada entre sesiones.**

## Continuidad de sala y límites de conectividad

El anfitrión debe **mantener abierta la pestaña y el equipo activo**. Si cierra, recarga o pierde la conexión, los invitados salen de la sala. No hay migración de anfitrión ni recuperación de una partida abandonada. Un invitado que se desconecta pierde su equipo en esa partida; los demás pueden continuar si quedan contendientes.

No se admite ingreso tardío mientras la partida está activa. Para incorporar a otra persona, el anfitrión debe volver a la sala y preparar una nueva partida.

La apertura tiene un timeout aproximado de **15 s**. Un heartbeat cada **5 s** permite retirar enlaces que llevan **20 s** sin actividad. Estos tiempos dependen del planificador del navegador; no se presentan como un plazo exacto bajo suspensión de pestañas o del dispositivo.

La versión publicada usa **PeerJS Cloud** para intercambiar señalización y la configuración ICE predeterminada de PeerJS. El proyecto no administra un servidor de simulación ni infraestructura TURN propia. La señalización permite localizar a los participantes; los datos y medios usan WebRTC, con retransmisión TURN cuando corresponda ([PeerJS: señalización y conectividad](https://peerjs.com/client/faq)).

NAT, VPN, cortafuegos o políticas de red pueden impedir establecer los enlaces. Algunos entornos necesitan una ruta TURN utilizable; bloquear la señalización también impide entrar. Por eso una prueba en la misma máquina no garantiza conectividad entre redes públicas ([restricciones documentadas por PeerJS](https://peerjs.com/client/faq)). Ante un fallo, comprobar que el anfitrión siga conectado, revisar el código y probar otra red son pasos útiles para aislar la causa.

## Pruebas y verificación

Instalación y desarrollo:

```bash
npm ci
npm run dev
```

Pruebas de Node y compilación:

```bash
npm test
npm run build
```

Pruebas de navegador sobre la compilación:

```bash
npx playwright install chromium
npm run test:e2e
```

[`playwright.config.js`](../../playwright.config.js) inicia el preview en `127.0.0.1:4173` y un PeerServer de prueba en `127.0.0.1:4174/peerjs`. Los escenarios online abren varios contextos con `?test=1&peer=local`; esa sustitución de señalización solo está habilitada para localhost. El servidor local vive en [`tests/peer-server.js`](../../tests/peer-server.js), y no se publica en GitHub Pages.

| Prueba | Alcance definido |
|---|---|
| [`multiplayer.test.js`](../../tests/multiplayer.test.js) | Peers simulados: exclusividad de equipos, preparación, identidad, secuencias, paquetes viejos, backpressure, timeouts y consentimiento de voz. |
| [`voice.test.js`](../../tests/voice.test.js) | Permisos, cancelación tardía, dispositivos, reproducción y limpieza. |
| [`frame-playback.test.js`](../../tests/frame-playback.test.js) | Entregas irregulares, límites de extrapolación, frames inválidos y cambios de proyectil/turno. |
| [`network-game.test.js`](../../tests/network-game.test.js) | Autoridad de comandos y correspondencia con el estado real de partida. |
| [`audio.test.js`](../../tests/audio.test.js) | Activación, silencio y ciclo de vida de SFX. |
| [`e2e/multiplayer.spec.js`](../../tests/e2e/multiplayer.spec.js) | Escenarios de varios navegadores con WebRTC real y señalización local; controles, terreno compartido, voz y silencio persistente. |

Los micrófonos del E2E son sintéticos y los permisos se preparan en el contexto de prueba. Esto ejercita el ciclo de voz sin grabar un micrófono real.

**Evidencia de esta revisión, 2026-12-02:** pasaron **43/43 pruebas de Node** y **11/11 escenarios E2E** en [GitHub Actions, ejecución 46982445178](https://github.com/kimda90/guerrasbravas/actions/runs/46982445178), sin reintentos. Los dos escenarios online establecieron conexiones WebRTC reales entre contextos independientes, verificaron la batalla compartida y transmitieron voz con micrófonos sintéticos. Los nueve escenarios de gameplay local también pasaron en el entorno de desarrollo. Ese entorno no pudo enumerar interfaces de red para WebRTC, por lo que la verificación completa se trasladó al runner de CI. Estas pruebas no equivalen a una medición de latencia ni de calidad de voz entre redes públicas.

## Reutilización y referencias

La base de sala autoritativa y consentimiento de voz se tomó de **Carrera de Bondis**, revisión [`f8dd7ddbf021cb56725b2b0f6023dffafac1e3ad`](https://github.com/kimda90/carrera-de-bondis/tree/f8dd7ddbf021cb56725b2b0f6023dffafac1e3ad). Se leyeron y adaptaron `src/multiplayer.js`, `src/voice.js`, `src/group-frame.js` y sus pruebas.

La adaptación cambia las carreras por turnos de artillería: máximo cuatro jugadores, equipo exclusivo, acciones con turno y ACK, snapshots del terreno y cuerpos, y presentación remota sin predicción ni resimulación local. La adaptación inicial omitió el chat de texto, las bocinas y otras señales específicas de Bondis; la revisión v6 incorpora el chat de sala. La voz conserva su negociación de consentimiento y limpieza; el buffer de frames conserva el principio de retraso corto y corrección de reloj, con interpolación propia para unidades y proyectiles.

- [PeerJS: conexiones de datos y medios](https://peerjs.com/client/getting-started).
- [PeerJS: señalización, NAT y TURN](https://peerjs.com/client/faq).
- [MDN: permisos y contextos de `getUserMedia`](https://developer.mozilla.org/en-US/docs/Web/API/MediaDevices/getUserMedia).

### Revisión de turnos y plataformas

El anfitrión conserva la autoridad sobre viento, velocidad de movimiento y acción usada. El estado distingue resolución física de cierre: una vez resuelto el único ataque, el mismo personaje vuelve a jugar durante un máximo de tres segundos de retirada hasta pasar o agotar el reloj. Los invitados reciben viento, tiempo total, acción usada y posiciones/tipo de plataformas en los snapshots. El comando de colocación contiene tipo y coordenadas; el host valida rango, solapamiento, fase, dueño del turno, disponibilidad y una sola acción. Las salas v4 aíslan clientes de compilaciones antiguas. La previsualización de colocación no sustituye esta validación.

El cierre automático se decide en el anfitrión, sin depender del reloj del invitado. El cono de puntería usa los mismos parámetros en ambos clientes; solo el consumible smoke habilita la trayectoria. El namespace v4 requiere recargar todos los clientes antes de crear otra sala.

### Modo espectador

Una sala admite hasta cuatro jugadores activos y cuatro espectadores. Al introducir el código, seleccioná «Entrar como espectador» para acceder a la sala o a una partida en curso. El anfitrión conserva la lista original de equipos para reconstruir las unidades incluso después de una desconexión. Los espectadores reciben los mismos snapshots de terreno y unidades, pueden mover la cámara y consultar el marcador, pero no eligen equipo, no marcan listo, no envían acciones y no cuentan en el ranking. También pueden quedarse para la revancha. Todos los participantes, incluidos los espectadores, pueden activar voluntariamente la voz; el micrófono permanece apagado hasta que se solicite permiso. La red de voz es compartida y no graba conversaciones. Las salas v6 requieren que todos recarguen el juego.
