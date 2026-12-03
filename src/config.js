export const RULES = Object.freeze({
  worldWidth: 88,
  worldHeight: 42,
  worldBottom: -8,
  gravity: -14,
  fixedStep: 1 / 60,
  maxPhysicsCatchUp: 0.25,
  turnSeconds: 25,
  unitsPerTeam: 4,
  maxHealth: 100,
  retreatSeconds: 3,
  chargePerSecond: 65,
  aimDegreesPerSecond: 70,
  targetDistance: 5,
  speed: 4.8,
  jumpSpeed: 8.6,
  groundAcceleration: 42,
  airAcceleration: 28,
  groundBraking: 48,
  airBraking: 12,
  unitRadius: 0.34,
  unitHalfHeight: 0.76,
  allyRadius: 3.6,
  placementRadius: 4.5,
  maxWind: 1.2,
  suddenDeathRound: 11,
});

export const TEAMS = [
  { id: 0, name: 'Azul y Oro', short: 'AZO', color: '#164b83', accent: '#ffce47', pattern: 'band' },
  { id: 1, name: 'La Banda Roja', short: 'LBR', color: '#f5f0e5', accent: '#e24536', pattern: 'sash' },
  { id: 2, name: 'La Rojinegra', short: 'RNG', color: '#c93e35', accent: '#252b31', pattern: 'halves' },
  { id: 3, name: 'Los Verdiblancos', short: 'VDB', color: '#31846a', accent: '#f4edda', pattern: 'stripes' },
];

export const WEAPONS = [
  { id: 'brick', name: 'Ladrillo', tag: 'PUNTERÍA', type: 'projectile', mass: 1.2, damage: 32, push: 3.1, blast: 0.85, crater: 0, description: 'Impacto directo: hasta 32 de daño y poco empuje. No rompe terreno. Ilimitado.' },
  { id: 'chair', name: 'Silla', tag: 'EMPUJE', type: 'projectile', mass: 2.5, damage: 24, push: 8.6, blast: 1.3, crater: 0, description: 'Hasta 24 de daño y empuje fuerte (8,6). Ideal para tirar rivales de una altura; pesa más y se desvía menos.' },
  { id: 'firecracker', name: 'Petardo', tag: 'DESTRUCCIÓN', type: 'projectile', mass: 0.45, damage: 30, push: 7.2, blast: 3.2, crater: 2.7, description: 'Hasta 30 de daño en un radio de 3,2. Abre un cráter de radio 2,7 y empuja. Muy sensible al viento.' },
  { id: 'stick', name: 'Palo', tag: 'CONTACTO', type: 'melee', damage: 18, push: 8.5, range: 2.4, description: 'Golpe de alcance 2,4: hasta 18 de daño y gran empuje. Ilimitado.' },
  { id: 'knife', name: 'Cuchillo', tag: 'CONTACTO', type: 'melee', damage: 46, push: 1.2, range: 1.8, description: 'Hasta 46 de daño a distancia 1,8, con poco empuje. Solo afecta a un objetivo.' },
  { id: 'pistol', name: 'Pistola', tag: 'LÍNEA RECTA', type: 'ray', damage: 23, push: 1.8, range: 70, description: 'Hasta 23 de daño en línea recta. La primera superficie detiene el disparo. No lo afecta el viento.' },
  { id: 'bottle', name: 'Botella', tag: 'ZONA', type: 'projectile', mass: 0.75, damage: 16, push: 2.8, blast: 1.5, crater: 0, description: 'Hasta 16 de daño en un radio de 1,5. Deja una zona que causa 8 de daño una vez por personaje hasta la próxima ronda.' },
  { id: 'tire', name: 'Cubierta', tag: 'REBOTE', type: 'projectile', mass: 2.8, damage: 25, push: 6, blast: 1.3, crater: 0, description: 'Hasta 25 de daño y empuje. Rebota hasta tres veces antes de estallar al impactar contra terreno; una unidad detona el impacto. Poco sensible al viento.' },
  { id: 'drum', name: 'Bombo', tag: 'EMPUJE EN ÁREA', type: 'melee', damage: 10, push: 8.3, range: 5.5, description: 'Hasta 10 de daño por objetivo dentro de 5,5 hacia delante. Empuja a varios personajes.' },
  { id: 'flag', name: 'Bandera', tag: 'PLATAFORMA', type: 'platform', description: 'Asta vertical o inclinada con los colores de tu barra. Arrastrá de costado para inclinarla. Frena proyectiles y se rompe si terminás el turno encima.' },
  { id: 'barrier', name: 'Valla', tag: 'COBERTURA', type: 'barrier', description: 'Cobertura sólida y plataforma estable (45 de resistencia). Colocala con el mouse cerca de la unidad; podés terminar el turno encima.' },
];

export const CONSUMABLES = [
  { id: 'choripan', name: 'Choripán', label: '+25 VIDA', description: 'Recuperá 25 de vida antes de moverte.' },
  { id: 'bag', name: 'Bolsita blanca', label: '+40% VEL.', description: 'Corrés 40% más rápido; recibís 20% más daño hasta tu próximo turno.' },
  { id: 'smoke', name: 'Cigarros locos', label: '+PUNTERÍA', description: 'Ves la trayectoria completa; corrés 30% más lento.' },
];

export const ITEMS = Object.fromEntries([...WEAPONS, ...CONSUMABLES].map(item => [item.id, item]));

export function initialInventory(index) {
  return {
    brick: Infinity, stick: Infinity, chair: 2, firecracker: 1,
    knife: 1, pistol: 1, flag: 1, bottle: index % 2 === 0 ? 1 : 0,
    tire: index % 2 === 1 ? 1 : 0, drum: index === 0 ? 1 : 0,
    barrier: index === 1 ? 1 : 0, choripan: index === 2 ? 1 : 0,
    bag: index === 0 ? 1 : 0, smoke: index === 1 ? 1 : 0,
  };
}

// Width and height match the actual solid collider and the placement preview.
export const PLATFORMS = Object.freeze({
  flag: { width: 0.18, height: 2.8, health: 20 },
  barrier: { width: 1.4, height: 1.2, health: 45 },
});

export function projectileSpeed(weapon, power) {
  return (8 + power * 0.2) * (weapon.id === 'chair' ? 0.9 : 1);
}

export function windAcceleration(wind, weapon) {
  return weapon.type === 'projectile' ? wind / weapon.mass : 0;
}

export function projectilePoint(origin, direction, speed, wind, weapon, t) {
  return { x: origin.x + direction.x * speed * t + 0.5 * windAcceleration(wind, weapon) * t * t,
    y: origin.y + direction.y * speed * t + 0.5 * RULES.gravity * t * t };
}

/** Visual aim guide, not a prediction of the impact point. */
export function aimGuide(active, weapon, angle, power) {
  if (!active || active.health <= 0 || active.acted || !weapon || !['projectile', 'ray', 'melee'].includes(weapon.type)) return null;
  const radians = angle * Math.PI / 180;
  const direction = { x: Math.cos(radians), y: Math.sin(radians) };
  const charge = Math.max(0, Math.min(100, power)) / 100;
  return {
    x: active.x + direction.x * 0.8, y: active.y + 0.25 + direction.y * 0.45,
    angle: radians, targetX: active.x + direction.x * RULES.targetDistance,
    targetY: active.y + 0.25 + direction.y * RULES.targetDistance,
    length: weapon.type === 'melee' ? 0.5 + (weapon.range - 0.5) * charge : 0.5 + 6.5 * charge,
    width: weapon.type === 'melee' ? 0.25 + charge * 0.9 : 0.18 + charge * 1.1,
    trajectory: active.effect === 'smoke' && ['projectile', 'ray'].includes(weapon.type),
  };
}

// The vertical target moves in screen/world elevation, regardless of the firing side.
export function aimFacing(angle) { return Math.cos(angle * Math.PI / 180) < 0 ? -1 : 1; }
export function adjustElevation(angle, delta, facing = aimFacing(angle)) {
  const pitch = facing === 1 ? angle : 180 - angle;
  const next = Math.max(-89.9, Math.min(89.9, pitch + delta));
  return facing === 1 ? next : 180 - next;
}
// Screen Y grows downward; the opposite screen vector points toward positive
// world Y when the player pulls downward. No previous pitch biases the shot.
export function pullbackAim(initialAngle, facing, startY, y, horizontal) {
  const vertical = y - startY;
  const distance = Math.hypot(horizontal, vertical);
  if (distance < 4) return { angle: initialAngle, power: 0, facing: aimFacing(initialAngle) };
  const side = horizontal === 0 ? facing : Math.sign(horizontal);
  const elevation = Math.max(-89.9, Math.min(89.9, Math.atan2(vertical, Math.abs(horizontal)) * 180 / Math.PI));
  return { angle: side === 1 ? elevation : 180 - elevation,
    power: Math.min(100, distance / 2), facing: side };
}

export const validPlatformTilt = (kind, tilt = 0) =>
  kind === 'flag' ? [-1, 0, 1].includes(tilt) : kind === 'barrier' && tilt === 0;

// Tilt is the direction of the top of the pole, relative to vertical.
export const platformRotation = tilt => -(tilt || 0) * Math.PI / 4;

export function platformParts(kind) {
  const size = PLATFORMS[kind];
  if (!size) return [];
  const parts = [{ x: 0, y: 0, width: size.width, height: size.height, type: 'pole' }];
  if (kind === 'flag') parts.push({ x: 0.69, y: 0.84, width: 1.38, height: 1, type: 'cloth' });
  return parts;
}

// This geometry is shared by physics, placement validation, preview and network rendering.
export function platformBoxes(kind, point) {
  const angle = platformRotation(point.tilt), cos = Math.cos(angle), sin = Math.sin(angle);
  return platformParts(kind).map(part => ({ ...part, angle,
    x: point.x + part.x * cos - part.y * sin,
    y: point.y + part.x * sin + part.y * cos }));
}
