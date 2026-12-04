import { CONSUMABLES, ITEMS, RULES, TEAMS, WEAPONS, PLATFORMS } from './config.js';

const paths = {
  brick: '<path d="m3 9 13-4 6 4-13 5zM3 9v10l6 4V14m13-5v10L9 23m5-14 5 3"/>',
  chair: '<path d="M7 15V3h12v12M5 15h16v3H5zM7 18l-2 6m14-6 2 6M10 6v6m3-6v6m3-6v6"/>',
  firecracker: '<path d="m7 12 8-5 7 11-8 5zM11 9 9 6c-2-4 4-5 3-2M17 3l2-2m1 5 3-1M9 14l7-4m-4 9 7-4"/>',
  stick: '<path d="m5 24-3-3L17 2l5 4zM6 19l3 2m4-13 4 3"/>',
  knife: '<path d="m10 16 4 4C25 9 24 2 24 2S16 4 10 16ZM10 16l-7 7 3 3 8-7m-6-5 8 8"/>',
  pistol: '<path d="M3 6h21v7H13l-3 10H4l3-10H3zM12 13h6v5h-7m-5-9h15m-2-5v2"/>',
  bottle: '<path d="M11 2h6v7l3 4v11H8V13l3-4zM11 5h6M8 16h12m-9 3h6"/>',
  tire: '<ellipse cx="14" cy="14" rx="10" ry="12"/><ellipse cx="14" cy="14" rx="4" ry="6"/><path d="m7 5 3 2m-6 4 4 1m-4 6 4-1m0 8 3-3m10-2-3-2m6-4-4-1m2-7-3 3"/>',
  drum: '<ellipse cx="14" cy="8" rx="10" ry="5"/><path d="M4 8v13c0 6 20 6 20 0V8M5 13l5 11 4-10 5 10 4-11M7 6l14 5m-2-9-7 9"/>',
  flag: '<path d="M5 26V2m0 1c8-6 11 5 20-1v13c-9 6-12-5-20 1M7 9c7-3 10 5 16 1"/>',
  barrier: '<path d="M3 9h22v10H3zM7 19l-2 7m16-7 2 7M3 16l7-7m0 10 10-10m-1 10 6-6"/>',
  choripan: '<path d="M5 20C-2 14 13-1 20 5l5 5c6 7-8 20-14 15zM7 19 20 7M10 22 23 10M4 13l3 3m3-9 3 3m3-6 2 3"/>',
  bag: '<path d="M8 4h13l-2 5 6 15H3L9 9zM8 4l1-2h11l1 2M9 9h10M9 20l5-7 5 7z"/>',
  smoke: '<path d="m3 23 19-6 2 5-19 6zM17 19l2 5M21 13c6-4-4-5 1-10M14 14c5-4-3-6 1-11"/>',
  arrow: '<path d="M4 14h19m-7-7 7 7-7 7"/>',
  shared: '<path d="M6 22 22 6M9 6h13v13"/>',
  cursor: '<path d="m5 3 19 12-10 2-3 10z"/>',
  left: '<path d="m18 5-9 9 9 9M9 14h15"/>',
  right: '<path d="m10 5 9 9-9 9M19 14H4"/>',
  jump: '<path d="M4 23h20M14 20V4m-7 7 7-7 7 7"/>',
  pause: '<path d="M9 5v18m10-18v18"/>',
  play: '<path d="m9 4 16 10L9 24z"/>',
  plus: '<path d="M14 5v18M5 14h18"/>',
  minus: '<path d="M5 14h18"/>',
  focus: '<circle cx="14" cy="14" r="8"/><path d="M14 2v5m0 14v5M2 14h5m14 0h5"/><circle cx="14" cy="14" r="2"/>',
  inventory: '<path d="M3 3h22v22H3zM3 10h22M3 18h22M10 3v22M18 3v22"/>',
  overview: '<path d="M4 11V4h7m6 0h7v7M4 17v7h7m6 0h7v-7M9 14h10m-5-5v10"/>',
  shield: '<path d="M4 4h20v10c0 6-10 12-10 12S4 20 4 14zM9 14l4 4 7-8"/>',
  people: '<circle cx="10" cy="8" r="4"/><path d="M2 25v-4c0-8 16-8 16 0v4M19 5a4 4 0 0 1 0 8m2 4c4 0 6 3 6 7"/>',
  package: '<path d="m3 8 11-5 11 5-11 6zM3 8v14l11 5 11-5V8M14 14v13M8 5l11 5v6"/>',
  restart: '<path d="M5 9a10 10 0 1 1-1 9M4 2v8h8"/>',
  help: '<circle cx="14" cy="14" r="11"/><path d="M10 10c0-5 9-5 9 0 0 3-5 3-5 6m0 4v1"/>',
  copy: '<rect x="9" y="8" width="15" height="17" rx="2"/><path d="M19 8V3H4v17h5"/>',
  check: '<path d="m5 14 6 6L24 6"/>',
  close: '<path d="m7 7 14 14M21 7 7 21"/>',
  mic: '<rect x="10" y="3" width="8" height="14" rx="4"/><path d="M6 12v2a8 8 0 0 0 16 0v-2M14 22v4m-5 0h10"/>',
  micOff: '<path d="m3 3 22 22M10 10v3a4 4 0 0 0 7 3M10 5a4 4 0 0 1 8 1v6M6 12v2a8 8 0 0 0 14 5m2-7v2M14 22v4m-5 0h10"/>',
  sound: '<path d="M3 10h5l7-6v20l-7-6H3zM19 9c4 3 4 7 0 10m3-13c7 5 7 11 0 16"/>',
  soundOff: '<path d="M3 10h5l7-6v20l-7-6H3zM20 10l7 8m0-8-7 8"/>',
  ranking: '<path d="M3 15h7v11H3zM10 9h8v17h-8zM18 18h7v8h-7zM11 3h6m-3-2v4"/>',
};

export function icon(name, className = '') {
  return `<svg class="icon ${className}" viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name] || paths.package}</svg>`;
}

function escapeHTML(value) {
  return String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function countLabel(count) {
  return count === Infinity || count === '∞' ? '∞' : String(Math.max(0, Number(count) || 0));
}

function percent(value) {
  const n = Number(value) || 0;
  return Math.round(Math.abs(n) <= 1 ? n * 100 : n);
}

function text(element, value) {
  const next = String(value ?? '');
  if (element.textContent !== next) element.textContent = next;
}

function mediaControls(primary = false) {
  return `<div class="media-controls"><button ${primary ? 'id="voice-button"' : ''} class="media-button voice-button" data-voice-toggle aria-label="Activar voz" aria-pressed="false" hidden><span class="media-icon">${icon('micOff')}</span><span class="media-label">Activar voz</span></button><button ${primary ? 'id="sound-button"' : ''} class="icon-button sound-button" data-sound-toggle aria-label="Silenciar sonido" aria-pressed="false" title="Silenciar sonido">${icon('sound')}</button></div>`;
}

function weaponButton(id) {
  const item = ITEMS[id];
  return `<button class="weapon-button" data-weapon="${id}" aria-label="${item.name}" title="${escapeHTML(item.description)}"><span class="weapon-count">0</span>${icon(id)}<span class="weapon-label">${item.name}</span><span class="borrowed-marker" title="Objeto de un aliado cercano" aria-hidden="true">${icon('shared')}</span></button>`;
}

function consumableButton(id) {
  const item = ITEMS[id];
  return `<button class="consumable-button weapon-button" data-consume="${id}" aria-label="Usar ${item.name}" title="${escapeHTML(item.description)}"><span class="consumable-count">0</span>${icon(id)}<span class="weapon-label">${item.name}</span></button>`;
}

const inventoryRows = [
  ['Cuerpo a cuerpo', ['stick', 'knife', 'drum']],
  ['Proyectiles', ['brick', 'chair', 'firecracker', 'bottle', 'tire']],
  ['Disparo directo', ['pistol']],
  ['Herramientas', ['flag', 'barrier']],
  ['Consumibles', ['choripan', 'bag', 'smoke']],
  ['Reserva', []],
];

function inventoryMarkup() {
  return inventoryRows.map(([label, ids]) => `<div class="inventory-row"><span class="inventory-category">${label}</span><div class="inventory-slots">${Array.from({ length: 5 }, (_, i) => ids[i] ? (CONSUMABLES.some(item => item.id === ids[i]) ? consumableButton(ids[i]) : weaponButton(ids[i])) : '<span class="inventory-empty" aria-hidden="true"></span>').join('')}</div></div>`).join('');
}

const helpMarkup = `
  <div class="help-shot">
    <strong>${icon('cursor')} ELEGÍ EL LADO CON EL ARRASTRE</strong>
    <p>Mantené el botón izquierdo. Arrastrá a la izquierda para disparar a la derecha, o a la derecha para disparar a la izquierda. Más recorrido horizontal, más carga. Cruzá el punto inicial para invertir el disparo. Tirá hacia arriba para apuntar hacia abajo, y hacia abajo para apuntar hacia arriba. Soltá para lanzar; en cero no dispara.</p>
    <span><kbd>ESC</kbd> cancela el disparo</span>
  </div>
  <div class="help-grid">
    <div><kbd>BOTÓN CENTRAL</kbd><span>Mantené y arrastrá para mover la cámara</span></div>
    <div><kbd>RUEDA</kbd><span>Acercar o alejar la cámara</span></div><div><kbd>BOTÓN DERECHO</kbd><span>Mostrar u ocultar inventario</span></div>
    <div><span class="key-pair"><kbd>A</kbd><kbd>D</kbd></span><span>Moverte</span></div>
    <div><kbd>ENTER</kbd><span>Saltar</span></div><div><kbd>↑ ↓</kbd><span>Mover la mira</span></div><div><kbd>ESPACIO</kbd><span>Mantené para cargar; soltá para disparar</span></div>
  </div>
  <p class="help-alternative">En pantalla táctil, arrastrá y soltá sobre el mapa para atacar. Usá las flechas para moverte. El tiempo limita el movimiento. Después de atacar o colocar una herramienta quedan hasta 3 segundos para moverte.</p>
  <p class="help-note">Los personajes de tu barra rotan automáticamente en cada turno. Acercate a tus aliados para compartir objetos. Los consumibles se usan antes de moverte o atacar. Podés correr y saltar sin límite de distancia durante el turno. Para una valla, hacé clic en un espacio cercano válido. Para una bandera, hacé clic para colocarla vertical o arrastrá hacia un costado para inclinarla 45°. No termines sobre una bandera.</p>
`;

export class GameUI {
  constructor(callbacks) {
    this.callbacks = callbacks;
    this.ready = false;
    this.state = null;
    this.rosterUnits = [];
    this.selectedTeamCount = 3;
    this.mode = 'local';
    this.room = null;
    this.voiceState = 'off';
    this.voiceMessage = '';
    this.soundMuted = false;
    this.leaderboardOpen = false;
    this.inventoryOpen = false;
    this.inventoryTurn = null;
    this.leaderboardMarkup = '';
    this.app = document.getElementById('app');
    this.app.innerHTML = `
      <div class="game-shell" data-phase="menu">
        <div id="game-canvas-container" class="viewport" aria-label="Campo de juego"></div>
        <div class="scene-vignette" aria-hidden="true"></div>

        <header class="topbar">
          <div class="broadcast-header"><div class="brand"><span class="brand-shield">${icon('chair')}</span><span>GUERRAS<br><b>BRAVAS</b></span></div>
          <div class="match-clocks" hidden><div class="round-display"><span>RONDA</span><strong id="round-number">01</strong></div><div class="match-clock"><span>PARTIDA</span><strong id="match-elapsed">00:00</strong></div><div class="timer" aria-label="Tiempo restante"><span>TURNO</span><strong id="turn-seconds">25</strong></div><div class="wind-clock"><span>VIENTO</span><strong id="wind-value">—</strong></div></div>
          <div class="scoreboard" aria-label="Equipos" hidden>
            ${TEAMS.map(team => `<div class="team-card" data-team="${team.id}" style="--team-color:${team.color};--team-accent:${team.accent}">
              <span class="team-crest" data-pattern="${team.pattern}" aria-hidden="true"></span>
              <div class="team-info"><div class="team-line"><strong class="team-name">${team.name}</strong><strong class="team-short">${team.short}</strong><span class="team-alive">4</span></div><div class="team-health"><span></span></div></div>
            </div>`).join('')}
          </div>
          <section class="turn-controls" aria-label="Turno actual" hidden>
            <div class="turn-meta"><span id="turn-status-label">TU TURNO</span><span id="turn-owner"></span><span id="action-status"></span></div>
            <div class="turn-roster-row"><div class="roster" aria-label="Personajes del equipo activo">${Array.from({ length: RULES.unitsPerTeam }, (_, i) => `<button class="roster-button" data-roster-index="${i}" aria-label="Personaje ${i + 1}"><span></span><i></i></button>`).join('')}</div><button id="skip-button" class="skip-button" title="Pasar turno" aria-label="Pasar turno">PASAR ${icon('arrow')}</button></div>
            <div class="turn-inventory-row"><button id="inventory-toggle" class="inventory-toggle" aria-controls="inventory-panel" aria-expanded="false">${icon('inventory')}<span>INVENTARIO</span><kbd>CLIC DER.</kbd></button><span id="selected-item-label"></span></div>
            <div id="match-room-info" class="match-room-info" hidden><button id="copy-match-code" class="match-code" title="Copiar código de sala" aria-label="Copiar código de sala"><span>SALA</span> <b id="match-room-code"></b> ${icon('copy')}</button><span id="match-spectator-count"></span></div>
            <span id="formation-label" class="sr-only"></span><span class="effect-label" hidden></span>
          </section>
          </div><div class="top-actions" hidden><button id="pause-button" class="icon-button" aria-label="Pausar y ver controles" title="Pausar y ver controles">${icon('pause')}</button></div>
          <div class="menu-location"><span class="status-dot"></span> LA ESQUINA DE LA CANCHA</div>
          <div class="session-tools">${mediaControls(true)}<button id="leaderboard-button" class="icon-button" aria-label="Ver ranking de la partida" aria-expanded="false" title="Ranking de la partida" hidden>${icon('ranking')}</button></div>
        </header>

        <section class="menu-panel" aria-labelledby="game-title">
          <p class="eyebrow"><span></span> ARTILLERÍA DE BARRIO · POR TURNOS</p>
          <h1 id="game-title">GUERRAS<br><span>BRAVAS</span></h1>
          <p class="menu-tagline">La cancha queda chica.</p>
          <p class="menu-copy">Juntá a tu barra. Elegí tu jugada.<br>Hacé volar todo lo demás.</p>
          <div class="mode-picker" role="tablist" aria-label="Modo de juego"><button id="local-mode-button" role="tab" aria-selected="true" aria-controls="local-menu" data-mode="local">LOCAL <span>Mismo dispositivo</span></button><button id="online-mode-button" role="tab" aria-selected="false" aria-controls="online-menu" data-mode="online">ONLINE <span>Cada uno en su cancha</span></button></div>
          <div id="local-menu" role="tabpanel" aria-labelledby="local-mode-button">
          <fieldset class="team-picker"><legend>¿CUÁNTAS BARRAS JUEGAN?</legend>
            ${[2, 3, 4].map(n => `<label class="team-option"><input type="radio" name="team-count" value="${n}" ${n === 3 ? 'checked' : ''}><span><strong>${n}</strong><small>${n * RULES.unitsPerTeam} personajes</small></span></label>`).join('')}
          </fieldset>
          <button id="play-button" class="play-button" disabled aria-label="Jugar"><span>PREPARANDO CANCHA…</span>${icon('arrow')}</button>
          <p class="ready-note"><span class="loading-dot"></span><span id="ready-note">Un momento: acomodando las sillas.</span></p>
          </div>
          <div id="online-menu" role="tabpanel" aria-labelledby="online-mode-button" hidden>
            <label class="field-label" for="player-name">¿CÓMO TE LLAMAN?</label><input id="player-name" class="menu-input" type="text" maxlength="24" autocomplete="nickname" placeholder="Tu apodo" aria-label="Tu nombre de jugador">
            <button id="create-room-button" class="play-button" type="button" disabled><span>CREAR SALA</span>${icon('plus')}</button>
            <div class="join-divider"><span>O ENTRÁ CON UN CÓDIGO</span></div>
            <form id="join-room-form" class="join-room-form"><input id="join-code" class="menu-input code-input" type="text" maxlength="6" minlength="6" pattern="[A-Z0-9]{6}" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="ABC123" aria-label="Código de sala de 6 caracteres" required><button id="join-room-button" type="submit" class="join-button" disabled>UNIRME ${icon('arrow')}</button></form>
            <label class="spectator-option"><input type="checkbox" id="join-spectator"><span><strong>Entrar como espectador</strong><small>Mirá la partida en vivo, con chat de voz opcional.</small></span></label>
            <p id="online-status" class="online-status" role="status" aria-live="polite">De 2 a 4 jugadores y hasta 4 espectadores.</p>
          </div>
          <div class="menu-controls"><span class="menu-shot mouse-only"><b>CLIC IZQUIERDO</b> Mantené y arrastrá: el tiro va al lado opuesto.</span><span class="menu-camera mouse-only">↑↓ ángulo · Soltá para lanzar · Botón central: cámara · Rueda: zoom</span><span class="mouse-only"><kbd>A</kbd><kbd>D</kbd> moverte</span><span class="mouse-only"><kbd>ENTER</kbd> saltar · <kbd>ESPACIO</kbd> cargar y soltar</span><span class="touch-only">Arrastrá y soltá sobre el mapa. Usá las flechas para moverte.</span></div>
          <p class="menu-footnote">Mismo dispositivo. Los personajes rotan en cada turno.</p>
        </section>

        <section class="lobby-panel" aria-labelledby="lobby-title" hidden>
          <div class="lobby-heading"><div><p class="eyebrow">SALA ONLINE · 2–4 JUGADORES</p><h2 id="lobby-title">SE ARMA<br>LA PREVIA.</h2></div><div class="room-code-box"><label for="room-code-display">CÓDIGO DE SALA</label><div><input id="room-code-display" readonly aria-label="Código de la sala"><button id="copy-room-button" class="icon-button" aria-label="Copiar código de sala" title="Copiar código">${icon('copy')}</button></div><span>Pasáselo a tu barra.</span></div></div>
          <div class="lobby-section-heading"><h3>QUIÉNES JUEGAN</h3><span id="lobby-player-count">1 / 4</span></div>
          <div id="lobby-players" class="lobby-players"></div>
          <div id="spectator-section" hidden><div class="lobby-section-heading"><h3>TRIBUNA · ESPECTADORES</h3><span id="lobby-spectator-count">0 / 4</span></div><div id="lobby-spectators" class="lobby-spectators"></div></div>
          <div id="team-selection"><div class="lobby-section-heading"><h3>ELEGÍ TU BARRA</h3><span>Un equipo por jugador</span></div>
          <div class="lobby-teams">${TEAMS.map(team => `<button class="lobby-team" data-lobby-team="${team.id}" style="--team-color:${team.color};--team-accent:${team.accent}" aria-pressed="false"><span class="team-crest" data-pattern="${team.pattern}" aria-hidden="true"></span><span><strong>${team.name}</strong><small>Disponible</small></span><span class="team-selection-mark">${icon('check')}</span></button>`).join('')}</div>
          <p class="team-release-note">Tocá otra vez tu equipo para liberarlo y cambiar de barra.</p></div>
          <p id="lobby-status" class="lobby-status" role="status" aria-live="polite">Elegí equipo y avisá cuando estés listo.</p>
          <div class="lobby-start-actions"><button id="ready-button" class="ready-button" disabled>${icon('check')}<span>ESTOY LISTO</span></button><button id="start-online-button" class="play-button" disabled><span>EMPEZAR PARTIDA</span>${icon('arrow')}</button><p id="host-start-note" hidden>El anfitrión empieza cuando todos estén listos.</p></div>
          <section class="lobby-chat" aria-labelledby="lobby-chat-title">
            <div class="lobby-section-heading"><h3 id="lobby-chat-title">CHAT DE LA SALA</h3><span>Antes de jugar</span></div>
            <div id="lobby-chat-log" class="lobby-chat-log" role="log" aria-live="polite" aria-label="Mensajes de la sala" tabindex="0"><p class="lobby-chat-empty">Todavía no hay mensajes. Saludá a tu barra.</p></div>
            <form id="lobby-chat-form" class="lobby-chat-form">
              <input id="lobby-chat-input" type="text" maxlength="240" autocomplete="off" placeholder="Escribí un mensaje…" aria-label="Mensaje de chat" disabled required>
              <button id="lobby-chat-send" type="submit" class="join-button" disabled>ENVIAR</button>
            </form>
            <p id="lobby-chat-feedback" role="status" aria-live="polite"></p>
          </section>
          <div class="lobby-footer"><p id="lobby-voice-status">Voz opcional. Activala cuando quieras.</p><button id="leave-room-button" class="text-button">Salir de la sala</button></div>
        </section>

        <div class="match-hud" hidden>
          <svg id="attack-pullback" class="attack-pullback" aria-hidden="true" hidden><line id="pullback-line"/><circle id="pullback-anchor" r="4"/><circle id="pullback-handle" r="9"/></svg>
          <div class="delivery-notice" hidden>${icon('package')}<span></span></div>

          <div class="camera-controls" aria-label="Cámara"><button class="icon-button" data-camera="in" aria-label="Acercar cámara" title="Acercar">${icon('plus')}</button><button class="icon-button" data-camera="out" aria-label="Alejar cámara" title="Alejar">${icon('minus')}</button><button class="icon-button" data-camera="overview" aria-label="Ver todo el mapa" title="Vista general">${icon('overview')}</button><button class="icon-button" data-camera="focus" aria-label="Centrar unidad activa" title="Centrar unidad activa (C)">${icon('focus')}</button></div>
          <p class="rotate-hint">Mejor en horizontal</p>

          <div class="touch-pad" aria-label="Movimiento táctil"><button data-move="-1" aria-label="Mover a la izquierda">${icon('left')}</button><button data-move="1" aria-label="Mover a la derecha">${icon('right')}</button><button class="jump-button" aria-label="Saltar">${icon('jump')}</button></div>
          <div class="keyboard-hint"><span><b>CLIC IZQUIERDO</b> Arrastrá: tiro al lado opuesto · Soltá para lanzar</span><span>Botón central: cámara · Rueda: zoom</span><span><kbd>A</kbd><kbd>D</kbd> mover <kbd>ENTER</kbd> saltar · <kbd>ESPACIO</kbd> disparar</span></div>
          <div id="attack-gesture" class="attack-gesture" role="status" aria-live="polite" hidden><strong id="pullback-direction">← Arrastrá a izquierda o derecha →</strong><span class="gesture-charge"><output id="pullback-charge" aria-label="Carga" aria-live="off">0%</output> CARGA</span><i aria-hidden="true">·</i><span>↑↓ Ángulo inverso</span><i aria-hidden="true">·</i><span id="pullback-release">Sin carga no hay disparo</span><i aria-hidden="true">·</i><span>Esc cancela</span></div>

          <aside class="arsenal-panel" id="inventory-panel" aria-label="Inventario" hidden>
            <div class="inventory-heading"><strong>INVENTARIO</strong><button class="icon-button" id="close-inventory" aria-label="Ocultar inventario">${icon('close')}</button></div>
            <div class="arsenal-heading"><div><strong id="weapon-name">Ladrillo</strong><span id="weapon-tag">PUNTERÍA</span></div><p id="weapon-description">Un tiro preciso.</p><p id="weapon-details"></p></div>
            <span class="consumable-caption sr-only">Consumibles antes de moverte o atacar</span>
            <div class="inventory-grid">${inventoryMarkup()}</div>
          </aside>
        </div>

        <aside id="leaderboard-panel" class="leaderboard-panel" aria-labelledby="leaderboard-title" hidden><div class="leaderboard-heading"><div><p class="eyebrow">ESTA PARTIDA</p><h2 id="leaderboard-title">EL MARCADOR</h2></div><button id="close-leaderboard-button" class="icon-button" aria-label="Cerrar ranking">${icon('close')}</button></div><div id="match-leaderboard"></div><p class="leaderboard-note">En pie · bajas · daño causado</p></aside>

        <section class="modal-layer pause-layer" role="dialog" aria-modal="true" aria-labelledby="pause-title" hidden><div class="modal-card">
          <div class="modal-media-controls">${mediaControls()}</div><p id="pause-eyebrow" class="eyebrow">TIEMPO MUERTO</p><h2 id="pause-title" tabindex="-1">LA PREVIA</h2><p id="pause-description" class="modal-subtitle">Tomate un segundo. La cancha espera.</p>${helpMarkup}
          <div class="modal-actions"><button id="resume-button" class="play-button"><span>VOLVER A LA CANCHA</span>${icon('play')}</button><button id="new-game-button" class="text-button">Nueva partida</button><button id="pause-menu-button" class="text-button">Volver al menú</button><button id="pause-leave-room-button" class="text-button" hidden>Salir de la sala</button></div>
        </div></section>
        <section class="modal-layer victory-layer" role="dialog" aria-modal="true" aria-labelledby="victory-title" hidden><div class="modal-card victory-card">
          <div class="modal-media-controls">${mediaControls()}</div><span class="victory-symbol">${icon('flag')}</span><p class="eyebrow">SE TERMINÓ LA DISCUSIÓN</p><h2 id="victory-title" tabindex="-1"><span id="winner-intro">GANÓ</span><br><span id="winner-name">LA BARRA</span></h2><p id="victory-subtitle" class="modal-subtitle">La cancha tiene dueño. Por ahora.</p>
          <div class="result-ranking"><h3>RESULTADOS DE LA PARTIDA</h3><div id="result-leaderboard"></div></div>
          <button id="restart-button" class="play-button"><span>OTRA PARTIDA</span>${icon('restart')}</button><button id="result-menu-button" class="text-button">Volver al menú</button><button id="return-lobby-button" class="play-button" hidden><span>VOLVER A LA SALA</span>${icon('restart')}</button><p id="result-waiting" class="result-waiting" hidden>El anfitrión puede volver a la sala para preparar la revancha.</p><button id="result-leave-room-button" class="text-button" hidden>Salir de la sala</button>
        </div></section>
        <div class="toast" role="status" aria-live="polite" hidden></div>
        <section class="error-panel" role="alert" hidden><strong>No pudimos preparar la cancha.</strong><p></p><button id="reload-button" class="play-button"><span>REINTENTAR</span>${icon('restart')}</button></section>
      </div>`;

    this.shell = this.app.querySelector('.game-shell');
    this.viewport = this.app.querySelector('.viewport');
    this.elements = Object.fromEntries([...this.app.querySelectorAll('[id]')].map(el => [el.id, el]));
    this.menu = this.app.querySelector('.menu-panel');
    this.lobby = this.app.querySelector('.lobby-panel');
    this.hud = this.app.querySelector('.match-hud');
    this.pauseLayer = this.app.querySelector('.pause-layer');
    this.victoryLayer = this.app.querySelector('.victory-layer');
    this.toastElement = this.app.querySelector('.toast');
    this.teamCards = [...this.app.querySelectorAll('.team-card')];
    this.rosterButtons = [...this.app.querySelectorAll('.roster-button')];
    this.weaponButtons = [...this.app.querySelectorAll('[data-weapon]')];
    this.consumableButtons = [...this.app.querySelectorAll('[data-consume]')];
    this.lobbyTeamButtons = [...this.app.querySelectorAll('[data-lobby-team]')];
    this.voiceButtons = [...this.app.querySelectorAll('[data-voice-toggle]')];
    this.soundButtons = [...this.app.querySelectorAll('[data-sound-toggle]')];
    this.bindEvents();
    this.updateLayout();
  }

  bindEvents() {
    const c = this.callbacks;
    this.app.querySelectorAll('[data-mode]').forEach(button => button.addEventListener('click', () => this.setMode(button.dataset.mode)));
    this.app.querySelector('.mode-picker').addEventListener('keydown', event => {
      if (!['ArrowLeft', 'ArrowRight'].includes(event.key) || this.room?.connecting) return;
      event.preventDefault();
      event.stopPropagation();
      this.setMode(this.mode === 'local' ? 'online' : 'local');
      this.elements[`${this.mode}-mode-button`].focus();
    });
    this.elements['player-name'].addEventListener('input', event => {
      c.onNameChange?.(event.target.value);
      this.updateOnlineForm();
    });
    this.elements['join-code'].addEventListener('input', event => {
      event.target.value = event.target.value.replace(/[^a-z0-9]/gi, '').toUpperCase().slice(0, 6);
      this.updateOnlineForm();
    });
    this.elements['create-room-button'].addEventListener('click', () => c.onCreateRoom?.(this.elements['player-name'].value.trim()));
    this.elements['join-room-form'].addEventListener('submit', event => {
      event.preventDefault();
      if (!this.elements['join-room-button'].disabled) c.onJoinRoom?.(this.elements['join-code'].value, this.elements['player-name'].value.trim(), this.elements['join-spectator'].checked);
    });
    ['leave-room-button', 'pause-leave-room-button', 'result-leave-room-button'].forEach(id => this.elements[id].addEventListener('click', () => c.onLeaveRoom?.()));
    ['pause-menu-button', 'result-menu-button'].forEach(id => this.elements[id].addEventListener('click', () => c.onMainMenu?.()));
    const chatInput = this.elements['lobby-chat-input'];
    chatInput.addEventListener('input', () => this.updateChatInput());
    this.elements['lobby-chat-form'].addEventListener('submit', event => {
      event.preventDefault();
      if (this.elements['lobby-chat-send'].disabled) return;
      if (c.onChat?.(chatInput.value)) {
        chatInput.value = '';
        text(this.elements['lobby-chat-feedback'], '');
        this.updateChatInput();
      } else text(this.elements['lobby-chat-feedback'], 'Esperá un momento y volvé a intentar.');
      chatInput.focus();
    });
    this.elements['ready-button'].addEventListener('click', () => c.onReady?.(!this.getLocalPlayer()?.ready));
    this.elements['start-online-button'].addEventListener('click', () => c.onStartOnline?.());
    this.elements['return-lobby-button'].addEventListener('click', () => c.onReturnLobby?.());
    this.lobbyTeamButtons.forEach(button => button.addEventListener('click', () => {
      const teamId = Number(button.dataset.lobbyTeam);
      c.onTeamSelect?.(this.getLocalPlayer()?.teamId === teamId ? null : teamId);
    }));
    this.elements['copy-match-code'].addEventListener('click', async () => {
      if (!this.room?.code) return;
      try { await navigator.clipboard.writeText(this.room.code); this.toast('Código copiado. Compartilo con la tribuna.'); }
      catch { this.toast('Código de sala: ' + this.room.code); }
    });
    this.elements['copy-room-button'].addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(this.room.code);
        this.toast('Código copiado. Pasáselo a tu barra.');
      } catch {
        this.elements['room-code-display'].select();
        this.toast('Seleccioná y copiá el código de la sala.');
      }
    });
    this.voiceButtons.forEach(button => button.addEventListener('click', () => c.onVoiceToggle?.()));
    this.soundButtons.forEach(button => button.addEventListener('click', () => c.onSoundToggle?.()));
    this.elements['leaderboard-button'].addEventListener('click', () => this.toggleLeaderboard());
    this.elements['close-leaderboard-button'].addEventListener('click', () => this.toggleLeaderboard(false));
    this.elements['play-button'].addEventListener('click', () => c.onStart?.(this.selectedTeamCount));
    this.app.querySelectorAll('[name="team-count"]').forEach(input => input.addEventListener('change', () => { this.selectedTeamCount = Number(input.value); }));
    this.elements['inventory-toggle'].addEventListener('click', () => this.toggleInventory());
    this.elements['close-inventory'].addEventListener('click', () => this.toggleInventory(false));
    this.elements['skip-button'].addEventListener('click', () => c.onSkip?.());
    this.elements['pause-button'].addEventListener('click', () => c.onPause?.());
    this.elements['resume-button'].addEventListener('click', () => c.onPause?.());
    this.elements['new-game-button'].addEventListener('click', () => c.onRestart?.());
    this.elements['restart-button'].addEventListener('click', () => c.onRestart?.());
    this.elements['reload-button'].addEventListener('click', () => window.location.reload());
    this.weaponButtons.forEach(button => button.addEventListener('click', event => {
      c.onWeapon?.(button.dataset.weapon);
      // Weapon selection is a completed inventory interaction; leave the aiming area clear.
      this.inventoryOpen = false;
      this.updateLayout();
      if (event.detail) button.blur();
    }));
    this.consumableButtons.forEach(button => button.addEventListener('click', event => {
      c.onConsume?.(button.dataset.consume);
      if (event.detail) button.blur();
    }));
    this.rosterButtons.forEach((button, index) => button.addEventListener('click', event => {
      if (this.rosterUnits[index]) c.onSelectUnit?.(this.rosterUnits[index].id);
      if (event.detail) button.blur();
    }));
    this.app.querySelector('[data-camera="in"]').addEventListener('click', () => c.onZoom?.(0.15));
    this.app.querySelector('[data-camera="out"]').addEventListener('click', () => c.onZoom?.(-0.15));
    this.app.querySelector('[data-camera="overview"]').addEventListener('click', () => c.onOverview?.());
    this.app.querySelector('[data-camera="focus"]').addEventListener('click', () => c.onFocus?.());
    this.app.querySelector('.jump-button').addEventListener('pointerdown', event => {
      if (event.currentTarget.disabled) return;
      event.preventDefault();
      c.onJump?.();
    });
    this.app.querySelectorAll('[data-move]').forEach(button => {
      button.addEventListener('pointerdown', event => {
        if (button.disabled) return;
        event.preventDefault();
        button.setPointerCapture(event.pointerId);
        c.onMove?.(Number(button.dataset.move));
      });
      ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(type => button.addEventListener(type, () => c.onMove?.(0)));
    });
    window.addEventListener('blur', () => c.onMove?.(0));
    this.app.addEventListener('keydown', event => {
      if (event.key === 'Escape' && this.leaderboardOpen && !this.shell.classList.contains('is-attack-gesture')) {
        event.preventDefault();
        event.stopPropagation();
        this.toggleLeaderboard(false);
        return;
      }
      if (event.key !== 'Tab') return;
      const modal = !this.pauseLayer.hidden ? this.pauseLayer : !this.victoryLayer.hidden ? this.victoryLayer : null;
      if (!modal) return;
      const buttons = [...modal.querySelectorAll('button:not(:disabled)')].filter(button => button.getClientRects().length);
      const first = buttons[0], last = buttons.at(-1);
      const onButton = buttons.includes(document.activeElement);
      if (event.shiftKey && (document.activeElement === first || !onButton)) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && (document.activeElement === last || !onButton)) { event.preventDefault(); first.focus(); }
    });
  }

  setReady() {
    this.ready = true;
    this.elements['play-button'].disabled = false;
    text(this.elements['play-button'].querySelector('span'), 'JUGAR');
    text(this.elements['ready-note'], 'Todo listo. Se juega por turnos en este dispositivo.');
    this.app.querySelector('.ready-note').classList.add('is-ready');
    this.updateOnlineForm();
    this.updateRoom();
  }

  setMode(mode) {
    if (this.room?.connecting) return;
    this.mode = mode === 'online' ? 'online' : 'local';
    this.updateLayout();
  }

  setPlayerName(name) {
    if (document.activeElement !== this.elements['player-name']) this.elements['player-name'].value = String(name || '').slice(0, 24);
    this.updateOnlineForm();
  }

  setRoom(room) {
    this.room = room || null;
    if (room && (room.connecting || room.connected || room.code || room.players?.length)) this.mode = 'online';
    this.updateRoom();
    this.updateOnlineForm();
    this.updateLayout();
    this.updateChat();
  }

  updateChatInput() {
    const input = this.elements['lobby-chat-input'];
    const enabled = Boolean(this.room?.chatReady);
    input.disabled = !enabled;
    this.elements['lobby-chat-send'].disabled = !enabled || !input.value.trim();
  }

  updateChat() {
    const room = this.room, input = this.elements['lobby-chat-input'];
    const roomKey = room?.connected ? room.code + ':' + room.id : '';
    if (this.chatRoomKey !== roomKey || (room?.active && !this.chatActive)) {
      input.value = '';
      text(this.elements['lobby-chat-feedback'], '');
    }
    this.chatActive = Boolean(room?.active);
    this.updateChatInput();
    const log = this.elements['lobby-chat-log'];
    const entries = roomKey ? room.chat || [] : [];
    const key = JSON.stringify([roomKey, entries.map(entry => entry.id)]);
    if (this.chatKey === key) return;
    const nearBottom = log.scrollHeight - log.clientHeight - log.scrollTop < 36;
    const newRoom = this.chatRoomKey !== roomKey;
    this.chatRoomKey = roomKey;
    this.chatKey = key;
    log.replaceChildren();
    if (!entries.length) {
      const empty = document.createElement('p');
      empty.className = 'lobby-chat-empty';
      empty.textContent = 'Todavía no hay mensajes. Saludá a tu barra.';
      log.append(empty);
    } else {
      for (const entry of entries) {
        const row = document.createElement('div');
        row.className = 'lobby-chat-message';
        row.classList.toggle('is-own', entry.sender === room.id);
        const name = document.createElement('strong');
        name.textContent = entry.name + (entry.sender === room.id ? ' · Vos' : '') + (entry.spectator ? ' · Tribuna' : '');
        const body = document.createElement('span');
        body.textContent = entry.text;
        row.append(name, body);
        log.append(row);
      }
    }
    if (nearBottom || newRoom) log.scrollTop = log.scrollHeight;
  }

  getLocalPlayer() {
    const id = this.room?.id ?? this.state?.localPlayerId;
    return (this.room?.players || this.state?.players || []).find(player => player.id === id);
  }

  updateOnlineForm() {
    const connecting = Boolean(this.room?.connecting);
    const named = Boolean(this.elements['player-name'].value.trim());
    this.elements['player-name'].disabled = connecting;
    this.elements['join-code'].disabled = connecting;
    this.elements['join-spectator'].disabled = connecting;
    this.elements['create-room-button'].disabled = !this.ready || !named || connecting;
    this.elements['join-room-button'].disabled = !this.ready || !named || !/^[A-Z0-9]{6}$/.test(this.elements['join-code'].value) || connecting;
    this.app.querySelectorAll('[data-mode]').forEach(button => { button.disabled = connecting; });
    text(this.elements['create-room-button'].querySelector('span'), connecting ? 'CONECTANDO…' : 'CREAR SALA');
    const message = this.room?.message === 'Sin conexión' ? '' : this.room?.message;
    text(this.elements['online-status'], message || (connecting ? 'Conectando con la sala…' : 'De 2 a 4 jugadores y hasta 4 espectadores.'));
  }

  updateRoom() {
    const room = this.room;
    if (!room) return;
    const members = room.players || [];
    const players = members.filter(player => !player.spectator), spectators = members.filter(player => player.spectator);
    const me = this.getLocalPlayer();
    this.elements['room-code-display'].value = room.code || '------';
    this.elements['copy-room-button'].disabled = !room.code;
    text(this.elements['lobby-player-count'], `${players.length} / 4`);
    const playerMarkup = Array.from({ length: 4 }, (_, index) => {
      const player = players[index];
      if (!player) return `<div class="lobby-player is-empty">${icon('people')}<span>Esperando jugador…</span></div>`;
      const team = TEAMS.find(item => item.id === player.teamId);
      const own = player.id === room.id;
      const voiceOn = player.voice === true || player.voice === 'on';
      return `<div class="lobby-player ${own ? 'is-self' : ''}"><span class="player-avatar">${escapeHTML((player.name || '?').slice(0, 1).toUpperCase())}</span><div class="player-details"><strong>${escapeHTML(player.name)}${own ? '<small>TÚ</small>' : ''}</strong><span>${escapeHTML(team?.name || 'Sin equipo')}${own && room.isHost ? ' · Anfitrión' : ''}</span></div><span class="player-voice ${voiceOn ? 'is-on' : ''}" title="${voiceOn ? 'Micrófono activo' : 'Micrófono apagado'}">${icon(voiceOn ? 'mic' : 'micOff')}</span><span class="player-ready ${player.ready ? 'is-ready' : ''}">${player.ready ? 'LISTO' : team ? 'PREPARÁNDOSE' : 'ELIGIENDO'}</span></div>`;
    }).join('');
    if (this.playerMarkup !== playerMarkup) {
      this.playerMarkup = playerMarkup;
      this.elements['lobby-players'].innerHTML = playerMarkup;
    }
    this.elements['spectator-section'].hidden = spectators.length === 0;
    text(this.elements['lobby-spectator-count'], `${spectators.length} / 4`);
    const spectatorMarkup = spectators.map(player => `<div class="lobby-spectator"><strong>${escapeHTML(player.name)}${player.id === room.id ? ' · TÚ' : ''}</strong><span title="${player.voice ? 'Micrófono activo' : 'Micrófono apagado'}" class="spectator-mic">${icon(player.voice ? 'mic' : 'micOff')}</span></div>`).join('');
    if (this.spectatorMarkup !== spectatorMarkup) {
      this.spectatorMarkup = spectatorMarkup;
      this.elements['lobby-spectators'].innerHTML = spectatorMarkup;
    }
    this.elements['team-selection'].hidden = Boolean(me?.spectator);
    this.elements['ready-button'].hidden = Boolean(me?.spectator);
    text(this.elements['match-room-code'], room.code || '');
    text(this.elements['match-spectator-count'], `TRIBUNA ${spectators.length} / 4`);
    this.lobbyTeamButtons.forEach(button => {
      const teamId = Number(button.dataset.lobbyTeam);
      const owner = players.find(player => player.teamId === teamId);
      const mine = owner?.id === room.id;
      button.disabled = !room.connected || Boolean(me?.spectator) || Boolean(owner && !mine);
      button.classList.toggle('is-owned', mine);
      button.classList.toggle('is-taken', Boolean(owner && !mine));
      button.setAttribute('aria-pressed', String(mine));
      text(button.querySelector('small'), mine ? 'Tu equipo · Tocá para liberar' : owner?.name || 'Disponible');
    });
    this.elements['ready-button'].disabled = !room.connected || !me || Boolean(me.spectator) || me.teamId == null || !this.ready;
    this.elements['ready-button'].classList.toggle('is-ready', Boolean(me?.ready));
    text(this.elements['ready-button'].querySelector('span'), me?.ready ? 'NO ESTOY LISTO' : 'ESTOY LISTO');
    this.elements['start-online-button'].hidden = !room.isHost;
    this.elements['start-online-button'].disabled = !room.connected || !room.canStart || !this.ready;
    this.elements['host-start-note'].hidden = Boolean(room.isHost);
    text(this.elements['lobby-status'], me?.spectator && room.connected ? 'Estás en la tribuna. La partida empieza cuando los jugadores estén listos.' : room.message || (!room.connected ? 'La conexión se interrumpió.' : players.length < 2 ? 'Falta otra barra. Compartí el código para invitarla.' : room.canStart ? 'Todos listos. La cancha está esperando.' : 'Cada jugador elige equipo y marca «Estoy listo».'));
  }

  setVoiceState(state, message = '') {
    const showMessage = message && message !== this.voiceMessage;
    this.voiceState = ['off', 'requesting', 'on'].includes(state) ? state : 'off';
    this.voiceMessage = message || '';
    const on = this.voiceState === 'on', requesting = this.voiceState === 'requesting';
    this.voiceButtons.forEach(button => {
      button.disabled = requesting || !this.room?.connected;
      button.classList.toggle('is-on', on);
      button.setAttribute('aria-pressed', String(on));
      button.setAttribute('aria-label', requesting ? 'Solicitando acceso al micrófono' : on ? 'Silenciar micrófono' : 'Activar voz');
      button.title = message || (on ? 'Tu micrófono está activo. Tocá para silenciarlo.' : 'La voz es opcional. Tocá para activar tu micrófono.');
      button.querySelector('.media-icon').innerHTML = icon(on ? 'mic' : 'micOff');
      text(button.querySelector('.media-label'), requesting ? 'Activando…' : on ? 'Micrófono activo' : 'Activar voz');
    });
    text(this.elements['lobby-voice-status'], message || (requesting ? 'Permití el micrófono para hablar con la sala.' : on ? 'Micrófono activo. Podés silenciarlo desde el botón de voz.' : 'Voz opcional. Activala cuando quieras.'));
    if (showMessage) this.toast(message);
  }

  setSoundMuted(muted) {
    this.soundMuted = Boolean(muted);
    this.soundButtons.forEach(button => {
      button.innerHTML = icon(this.soundMuted ? 'soundOff' : 'sound');
      button.classList.toggle('is-muted', this.soundMuted);
      button.setAttribute('aria-pressed', String(this.soundMuted));
      button.setAttribute('aria-label', this.soundMuted ? 'Activar sonido' : 'Silenciar sonido');
      button.title = this.soundMuted ? 'Activar sonido' : 'Silenciar sonido';
    });
  }

  toggleLeaderboard(open = !this.leaderboardOpen) {
    this.leaderboardOpen = Boolean(open);
    this.elements['leaderboard-panel'].hidden = !this.leaderboardOpen;
    this.elements['leaderboard-button'].setAttribute('aria-expanded', String(this.leaderboardOpen));
  }

  updateLeaderboard(rows = []) {
    const markup = rows.length ? `<table class="ranking-table"><thead><tr><th scope="col"><span class="sr-only">Puesto</span>#</th><th scope="col">JUGADOR / EQUIPO</th><th scope="col">EN PIE</th><th scope="col">BAJAS</th><th scope="col">DAÑO</th></tr></thead><tbody>${rows.map((row, index) => {
      const team = TEAMS.find(item => item.id === row.teamId);
      return `<tr class="${row.teamId === this.state?.localTeamId ? 'is-you' : ''} ${row.disconnected ? 'is-disconnected' : ''}"><td class="rank-number">${escapeHTML(row.rank ?? index + 1)}</td><th scope="row"><strong>${escapeHTML(row.playerName || row.teamName)}</strong><span class="rank-team"><i style="background:${team?.color || '#71818a'};border-color:${team?.accent || '#c3c8bc'}"></i>${escapeHTML(row.teamName || team?.name || '')}</span>${row.disconnected ? '<small class="rank-disconnected">Desconectado</small>' : ''}</th><td title="${Math.max(0, Math.ceil(row.totalHealth || 0))} de vida">${Math.max(0, Number(row.alive) || 0)}</td><td>${Math.max(0, Number(row.kills) || 0)}</td><td>${Math.max(0, Math.round(Number(row.damage) || 0))}</td></tr>`;
    }).join('')}</tbody></table>` : '<p class="ranking-empty">El marcador se completa al empezar la partida.</p>';
    if (markup !== this.leaderboardMarkup) {
      this.leaderboardMarkup = markup;
      this.elements['match-leaderboard'].innerHTML = markup;
      this.elements['result-leaderboard'].innerHTML = markup;
    }
  }

  updateLayout() {
    const state = this.state;
    const networkOnline = Boolean(state?.networkOnline || this.room?.active);
    const playingOnline = networkOnline && state && !['menu', 'victory'].includes(state.phase);
    const inLobby = Boolean(this.room && (this.room.connected || this.getLocalPlayer()) && !this.room.active && !playingOnline);
    const waitingForMatch = Boolean(this.room?.active && state?.phase === 'menu');
    const playing = Boolean(state && state.phase !== 'menu' && !inLobby);
    const paused = playing && (state.phase === 'paused' || state.pausedLocally);
    const victory = playing && state.phase === 'victory';
    const inRoom = Boolean(this.room && (this.room.connected || this.getLocalPlayer()));
    this.shell.classList.toggle('is-online', networkOnline || inRoom);
    this.shell.classList.toggle('is-lobby', inLobby);
    this.shell.classList.toggle('is-spectator', Boolean(this.room?.spectator));
    this.shell.classList.toggle('is-menu', !playing && !inLobby);
    this.shell.classList.toggle('is-help-open', Boolean(paused));
    this.shell.classList.toggle('is-modal-open', Boolean(paused || victory));
    this.shell.dataset.mode = this.mode;
    this.menu.hidden = playing || inLobby || waitingForMatch;
    this.lobby.hidden = !inLobby;
    this.hud.hidden = !playing;
    this.pauseLayer.hidden = !paused;
    this.victoryLayer.hidden = !victory;
    this.app.querySelector('.match-clocks').hidden = !playing;
    this.app.querySelector('.turn-controls').hidden = !playing || victory;
    this.elements['match-room-info'].hidden = !playing || !networkOnline;
    this.elements['skip-button'].hidden = Boolean(this.room?.spectator);
    this.elements['inventory-toggle'].hidden = Boolean(this.room?.spectator);
    this.elements['inventory-panel'].hidden = !playing || paused || victory || !this.inventoryOpen || state?.phase !== 'aiming' || state?.canControl === false || state?.active?.acted;
    this.elements['inventory-toggle'].setAttribute('aria-expanded', String(!this.elements['inventory-panel'].hidden));
    this.app.querySelector('.scoreboard').hidden = !playing;
    this.app.querySelector('.top-actions').hidden = !playing || victory;
    this.app.querySelector('.menu-location').hidden = playing || inLobby;
    this.elements['leaderboard-button'].hidden = !playing || victory;
    this.elements['local-menu'].hidden = this.mode !== 'local';
    this.elements['online-menu'].hidden = this.mode !== 'online';
    this.app.querySelectorAll('[data-mode]').forEach(button => {
      button.setAttribute('aria-selected', String(button.dataset.mode === this.mode));
      button.tabIndex = button.dataset.mode === this.mode ? 0 : -1;
    });
    this.voiceButtons.forEach(button => {
      button.hidden = !(inRoom || networkOnline);
      button.disabled = this.voiceState === 'requesting' || !this.room?.connected;
    });
    this.elements['new-game-button'].hidden = networkOnline;
    this.elements['pause-menu-button'].hidden = networkOnline;
    this.elements['pause-leave-room-button'].hidden = !networkOnline;
    this.elements['restart-button'].hidden = networkOnline;
    this.elements['result-menu-button'].hidden = networkOnline;
    this.elements['return-lobby-button'].hidden = !networkOnline || !this.room?.isHost;
    this.elements['result-waiting'].hidden = !networkOnline || Boolean(this.room?.isHost);
    this.elements['result-leave-room-button'].hidden = !networkOnline;
    text(this.elements['pause-eyebrow'], networkOnline ? 'CONTROLES' : 'TIEMPO MUERTO');
    text(this.elements['pause-description'], networkOnline ? 'La partida sigue y el reloj no se detiene mientras mirás esta ayuda.' : 'Tomate un segundo. La cancha espera.');
    if (!playing || paused || victory) this.toggleLeaderboard(false);
  }

  toggleInventory(open = !this.inventoryOpen) {
    if (this.hud.hidden || !this.pauseLayer.hidden || !this.victoryLayer.hidden || this.state?.canControl === false || this.state?.active?.acted || this.state?.phase !== 'aiming') return;
    this.inventoryOpen = Boolean(open);
    this.updateLayout();
  }

  positionInventory(point) {
    const panel = this.elements['inventory-panel'];
    if (!point || panel.hidden) return;
    const bounds = this.shell.getBoundingClientRect(), hud = this.app.querySelector('.broadcast-header').getBoundingClientRect();
    const w = panel.offsetWidth, h = panel.offsetHeight, gap = 22, margin = 8;
    const x = point.x - bounds.left, y = point.y - bounds.top;
    const clamp = (n, min, max) => Math.max(min, Math.min(max, n));
    const right = x + gap, left = x - gap - w;
    const maxX = Math.max(margin, bounds.width - w - margin), maxY = Math.max(margin, bounds.height - h - margin);
    let px = right <= maxX ? Math.max(margin, right) : clamp(left, margin, maxX);
    let py = clamp(y - h * 0.4, margin, maxY);
    if (px < hud.right - bounds.left && px + w > hud.left - bounds.left &&
        py < hud.bottom - bounds.top && py + h > hud.top - bounds.top) {
      if (hud.right - bounds.left + margin <= maxX) px = hud.right - bounds.left + margin;
      else py = clamp(hud.bottom - bounds.top + margin, margin, maxY);
    }
    panel.style.left = Math.round(px) + 'px';
    panel.style.top = Math.round(py) + 'px';
  }

  showError(message) {
    const panel = this.app.querySelector('.error-panel');
    text(panel.querySelector('p'), message);
    panel.hidden = false;
    this.menu.hidden = true;
    this.hud.hidden = true;
    this.elements['play-button'].disabled = true;
  }

  toast(message) {
    window.clearTimeout(this.toastTimeout);
    text(this.toastElement, message);
    this.toastElement.hidden = false;
    this.toastTimeout = window.setTimeout(() => { this.toastElement.hidden = true; }, 3100);
  }

  setAttackGesture(active) {
    const enabled = Boolean(active) && this.state?.phase === 'aiming' && this.state.canControl !== false && !this.state.pausedLocally && !this.hud.hidden;
    this.shell.classList.toggle('is-attack-gesture', enabled);
    this.elements['attack-gesture'].hidden = !enabled;
    this.elements['attack-pullback'].toggleAttribute('hidden', true);
    if (enabled) {
      text(this.elements['pullback-charge'], '0%');
      text(this.elements['pullback-direction'], '← Arrastrá a izquierda o derecha →');
      text(this.elements['pullback-release'], 'Sin carga no hay disparo');
    }
  }

  updateAttackGesture({ startX, startY, x, y, power, pullDirection }) {
    if (this.elements['attack-gesture'].hidden || ![startX, startY, x, y].every(Number.isFinite)) return;
    const rect = this.shell.getBoundingClientRect();
    const svg = this.elements['attack-pullback'];
    const x1 = startX - rect.left, y1 = startY - rect.top, x2 = x - rect.left, y2 = y - rect.top;
    svg.setAttribute('viewBox', `0 0 ${rect.width} ${rect.height}`);
    for (const [name, value] of Object.entries({ x1, y1, x2, y2 })) this.elements['pullback-line'].setAttribute(name, value);
    this.elements['pullback-anchor'].setAttribute('cx', x1);
    this.elements['pullback-anchor'].setAttribute('cy', y1);
    this.elements['pullback-handle'].setAttribute('cx', x2);
    this.elements['pullback-handle'].setAttribute('cy', y2);
    const charge = Math.round(Math.max(0, Math.min(100, Number(power) || 0)));
    text(this.elements['pullback-charge'], `${charge}%`);
    const directionLabel = charge > 0 && pullDirection < 0 ? '← Arrastrá: disparo a la derecha'
      : charge > 0 && pullDirection > 0 ? 'Arrastrá: disparo a la izquierda →' : '← Arrastrá a izquierda o derecha →';
    text(this.elements['pullback-direction'], directionLabel);
    text(this.elements['pullback-release'], charge > 0 ? 'Soltá para lanzar' : 'Sin carga no hay disparo');
    svg.classList.toggle('is-charged', charge > 0);
    svg.toggleAttribute('hidden', false);
  }

  render(state) {
    const previousPhase = this.state?.phase;
    const wasMoving = (this.state?.canQueueMovement ?? (previousPhase === 'aiming' && this.state?.canMove !== false))
      && !this.state?.pausedLocally;
    const wasPaused = !this.pauseLayer.hidden;
    this.state = state;
    const turnKey = state.phase === 'menu' ? null : String(state.turn) + ':' + state.active?.id;
    if (turnKey !== this.inventoryTurn) { this.inventoryTurn = turnKey; this.inventoryOpen = false; }
    const phaseAiming = state.phase === 'aiming';
    const canControl = state.canControl !== false && !state.pausedLocally;
    const networkOnline = Boolean(state.networkOnline || this.room?.active);
    const active = state.active;
    this.shell.dataset.phase = state.phase;
    this.updateLayout();
    const aiming = phaseAiming && canControl && !this.hud.hidden;
    this.shell.classList.toggle('is-waiting', networkOnline && phaseAiming && !canControl);
    if (!aiming) this.setAttackGesture(false);
    const moving = (state.canQueueMovement ?? (phaseAiming && state.canMove !== false)) && !state.pausedLocally && !this.hud.hidden;
    if (wasMoving && !moving) this.callbacks.onMove?.(0);
    if (!wasPaused && !this.pauseLayer.hidden) {
      this.pauseLayer.querySelector('.modal-card').scrollTop = 0;
      this.elements['pause-title'].focus({ preventScroll: true });
    }
    if (state.phase !== previousPhase) {
      if (state.phase === 'victory') {
        this.victoryLayer.querySelector('.modal-card').scrollTop = 0;
        this.elements['victory-title'].focus({ preventScroll: true });
      }
    }

    text(this.elements['round-number'], String(state.round || 1).padStart(2, '0'));
    const teams = state.teams || [];
    const currentTeam = active?.teamId ?? teams[state.teamIndex]?.id;
    const players = state.players || this.room?.players || [];
    const owner = players.find(player => player.teamId === currentTeam);
    const ownerName = owner?.name || teams.find(team => team.id === currentTeam)?.name || 'la otra barra';
    const ownTurn = !networkOnline || state.localTeamId === currentTeam;
    text(this.elements['turn-status-label'], state.spectator ? 'ESPECTADOR' : ownTurn ? 'TU TURNO' : 'ESPERANDO');
    text(this.elements['turn-owner'], networkOnline ? ownerName : teams.find(team => team.id === currentTeam)?.short || '');
    text(this.elements['action-status'], state.phase === 'resolving' ? 'RESOLVIENDO' : active?.acted ? 'RETIRADA' : '1 ACCIÓN');
    this.teamCards.forEach(card => {
      const team = teams.find(value => value.id === Number(card.dataset.team));
      card.hidden = !team;
      if (!team) return;
      card.classList.toggle('is-current', team.id === currentTeam);
      card.classList.toggle('is-eliminated', team.alive === 0);
      text(card.querySelector('.team-name'), team.name);
      text(card.querySelector('.team-short'), team.short);
      text(card.querySelector('.team-alive'), team.alive);
      card.querySelector('.team-health span').style.width = `${Math.max(0, Math.min(100, team.totalHealth / (RULES.unitsPerTeam * RULES.maxHealth) * 100))}%`;
      card.setAttribute('aria-label', `${team.name}: ${team.alive} personajes, ${Math.ceil(team.totalHealth)} de vida`);
    });

    const timeLeft = Math.max(0, Math.ceil(state.timeLeft ?? RULES.turnSeconds));
    text(this.elements['turn-seconds'], timeLeft);
    const elapsed = Math.max(0, Math.floor(state.matchElapsed || 0));
    text(this.elements['match-elapsed'], String(Math.floor(elapsed / 60)).padStart(2, '0') + ':' + String(elapsed % 60).padStart(2, '0'));
    const wind = state.wind || 0;
    text(this.elements['wind-value'], wind === 0 ? 'CALMA' : (wind > 0 ? '→ ' : '← ') + Math.abs(wind).toFixed(1));
    this.app.querySelector('.timer').classList.toggle('is-urgent', phaseAiming && timeLeft <= 5);
    this.rosterUnits = (state.units || []).filter(unit => unit.teamId === currentTeam);
    this.rosterButtons.forEach((button, index) => {
      const unit = this.rosterUnits[index];
      button.hidden = !unit;
      if (!unit) return;
      button.dataset.unitId = unit.id;
      button.disabled = !aiming || unit.health <= 0 || !unit.selectable;
      button.classList.toggle('is-active', unit.active || unit.id === active?.id);
      button.classList.toggle('is-out', unit.health <= 0);
      button.setAttribute('aria-pressed', String(unit.id === active?.id));
      button.setAttribute('aria-label', `${unit.name}: ${Math.max(0, Math.ceil(unit.health))} de vida`);
      button.title = unit.name;
      text(button.querySelector('span'), unit.name);
      button.querySelector('i').style.width = `${Math.max(0, Math.min(100, unit.health / RULES.maxHealth * 100))}%`;
    });

    const neighbors = Array.isArray(active?.buff?.neighbors) ? active.buff.neighbors.length : Number(active?.buff?.neighbors) || 0;
    text(this.elements['formation-label'], neighbors ? `AGUANTE +${percent(active.buff.attack)}% ATQ · +${percent(active.buff.defense)}% DEF` : 'Buscá a tu barra');
    const effectLabel = this.app.querySelector('.effect-label');
    const effect = active?.effect;
    effectLabel.hidden = !effect;
    text(effectLabel, effect === 'bag' ? 'PASADO DE VUELTAS · +40% VEL.' : effect === 'smoke' ? 'EN LA SUYA · +PUNTERÍA' : effect || '');

    const selected = ITEMS[state.selectedWeapon] || WEAPONS[0];
    text(this.elements['weapon-name'], selected.name);
    text(this.elements['selected-item-label'], active?.acted ? 'Retirada' : selected.name);
    this.elements['inventory-toggle'].disabled = !aiming || Boolean(active?.acted);
    text(this.elements['weapon-tag'], selected.tag);
    text(this.elements['weapon-description'], selected.description);
    const details = [
      selected.damage !== undefined ? 'DAÑO ' + selected.damage : '',
      selected.push !== undefined ? 'EMPUJE ' + selected.push : '',
      selected.mass !== undefined ? 'MASA ' + selected.mass + ' · DESVÍO ' + (Math.abs(wind) / selected.mass).toFixed(1) : '',
      selected.range !== undefined ? 'ALCANCE ' + selected.range : '',
      PLATFORMS[selected.id] ? 'RADIO ' + RULES.placementRadius + ' · RESISTENCIA ' + PLATFORMS[selected.id].health : '',
    ].filter(Boolean).join(' / ');
    text(this.elements['weapon-details'], details);
    const inventory = state.inventory || [];
    this.weaponButtons.forEach(button => {
      const item = inventory.find(value => value.id === button.dataset.weapon);
      const count = item?.count || 0;
      const borrowed = Array.isArray(item?.borrowed) ? item.borrowed.length > 0 : Boolean(item?.borrowed);
      button.disabled = !aiming || !active || !(item?.available ?? count > 0);
      button.classList.toggle('is-selected', button.dataset.weapon === state.selectedWeapon);
      button.classList.toggle('is-borrowed', borrowed);
      button.setAttribute('aria-pressed', String(button.dataset.weapon === state.selectedWeapon));
      text(button.querySelector('.weapon-count'), countLabel(count));
      const description = item?.description || ITEMS[button.dataset.weapon].description;
      button.title = `${description}${borrowed ? ' Incluye objetos de aliados cercanos.' : ''}`;
    });

    this.consumableButtons.forEach(button => {
      const item = (state.consumables || []).find(value => value.id === button.dataset.consume);
      const count = item?.count || 0;
      button.disabled = !aiming || !active || Boolean(active.acted) || Boolean(active.consumed) || Boolean(active.moved) || !(item?.available ?? count > 0) || (button.dataset.consume === 'choripan' && active.health >= RULES.maxHealth);
      text(button.querySelector('.consumable-count'), countLabel(count));
      button.classList.toggle('is-used', active?.consumed && active.effect === button.dataset.consume);
    });
    this.app.querySelector('.consumable-caption').classList.toggle('is-locked', Boolean(active?.moved || active?.consumed));

    this.elements['skip-button'].disabled = !aiming;
    this.app.querySelectorAll('[data-move]').forEach(button => { button.disabled = !moving || !active; });
    this.app.querySelector('.jump-button').disabled = !aiming || !active;
    this.elements['pause-button'].setAttribute('aria-label', !this.pauseLayer.hidden ? 'Volver a la partida' : networkOnline ? 'Ver controles' : 'Pausar y ver controles');
    const delivery = this.app.querySelector('.delivery-notice');
    delivery.hidden = !state.announcement;
    text(delivery.querySelector('span'), state.announcement || '');
    this.updateLeaderboard(state.leaderboard || []);

    if (state.phase === 'victory') {
      const hasWinner = Number.isInteger(state.winner?.id);
      text(this.elements['winner-intro'], hasWinner ? 'GANÓ' : 'EMPATE');
      text(this.elements['winner-name'], hasWinner ? state.winner.name : 'TODOS AL VESTUARIO');
      text(this.elements['victory-subtitle'], hasWinner ? 'La cancha tiene dueño. Por ahora.' : 'La cancha no tuvo un único dueño esta vez.');
      this.victoryLayer.style.setProperty('--winner-color', state.winner?.color || '#ffce47');
    }
  }

}
