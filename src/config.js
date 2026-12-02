export const RULES = Object.freeze({
  worldWidth: 88,
  worldHeight: 42,
  worldBottom: -8,
  gravity: -14,
  fixedStep: 1 / 60,
  turnSeconds: 25,
  unitsPerTeam: 4,
  maxHealth: 100,
  movement: 5.4,
  speed: 4.8,
  jumpSpeed: 7.2,
  unitRadius: 0.34,
  unitHalfHeight: 0.76,
  allyRadius: 3.6,
  suddenDeathRound: 11,
});

export const TEAMS = [
  { id: 0, name: 'Azul y Oro', short: 'AZO', color: '#164b83', accent: '#ffce47', pattern: 'band' },
  { id: 1, name: 'La Banda Roja', short: 'LBR', color: '#f5f0e5', accent: '#e24536', pattern: 'sash' },
  { id: 2, name: 'La Rojinegra', short: 'RNG', color: '#c93e35', accent: '#252b31', pattern: 'halves' },
  { id: 3, name: 'Los Verdiblancos', short: 'VDB', color: '#31846a', accent: '#f4edda', pattern: 'stripes' },
];

export const WEAPONS = [
  { id: 'brick', name: 'Ladrillo', tag: 'PUNTERÍA', type: 'projectile', damage: 32, push: 3.1, blast: 0.85, crater: 0, description: 'Un tiro preciso. Munición ilimitada.' },
  { id: 'chair', name: 'Silla', tag: 'EMPUJE', type: 'projectile', damage: 24, push: 8.6, blast: 1.3, crater: 0, description: 'Golpe pesado para sacar rivales de sus apoyos.' },
  { id: 'firecracker', name: 'Petardo', tag: 'DESTRUCCIÓN', type: 'projectile', damage: 30, push: 7.2, blast: 3.2, crater: 2.7, description: 'Abre un cráter y alcanza a quienes están cerca.' },
  { id: 'stick', name: 'Palo', tag: 'CONTACTO', type: 'melee', damage: 18, push: 8.5, range: 2.4, description: 'Acercate: un golpe corto con mucho empuje.' },
  { id: 'knife', name: 'Cuchillo', tag: 'CONTACTO', type: 'melee', damage: 46, push: 1.2, range: 1.8, description: 'Daño concentrado a muy corta distancia.' },
  { id: 'pistol', name: 'Pistola', tag: 'LÍNEA RECTA', type: 'ray', damage: 23, push: 1.8, range: 70, description: 'Un disparo recto. La primera superficie lo detiene.' },
  { id: 'bottle', name: 'Botella', tag: 'ZONA', type: 'projectile', damage: 16, push: 2.8, blast: 1.5, crater: 0, description: 'Se rompe y deja una pequeña zona de peligro.' },
  { id: 'tire', name: 'Cubierta', tag: 'REBOTE', type: 'projectile', damage: 25, push: 6, blast: 1.3, crater: 0, description: 'Rebota y rueda para buscar otro camino.' },
  { id: 'drum', name: 'Bombo', tag: 'EMPUJE EN ÁREA', type: 'melee', damage: 10, push: 8.3, range: 5.5, description: 'Una onda corta empuja a varios personajes.' },
  { id: 'flag', name: 'Bandera', tag: 'MOVILIDAD', type: 'mobility', description: 'Usá el asta para cruzar un hueco. Consume la acción.' },
  { id: 'barrier', name: 'Valla', tag: 'COBERTURA', type: 'barrier', description: 'Colocá una cobertura destructible delante tuyo.' },
];

export const CONSUMABLES = [
  { id: 'choripan', name: 'Choripán', label: '+25 VIDA', description: 'Recuperá 25 de vida antes de moverte.' },
  { id: 'bag', name: 'Bolsita blanca', label: '+40% MOV.', description: 'Más movimiento; recibís 20% más daño hasta tu próximo turno.' },
  { id: 'smoke', name: 'Cigarros locos', label: '+PUNTERÍA', description: 'Ves la trayectoria completa; tenés 30% menos movimiento.' },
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
