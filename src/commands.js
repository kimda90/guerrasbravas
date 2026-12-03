import { WEAPONS, CONSUMABLES, PLATFORMS, validPlatformTilt } from './config.js';

// Every action is checked against the host's current turn, never the sender's view.
export function applyPlayerCommand(game, teamId, command) {
  if (!command || command.turn !== game.turnSerial
    || game.active?.health <= 0 || game.active?.teamId !== teamId) return false;
  const { type } = command;
  if (type === 'move' ? !game.movementOpen() : game.phase !== 'aiming') return false;
  if (type === 'move') {
    if (![-1, 0, 1].includes(command.direction)) return false;
    game.move(command.direction);
  } else if (type === 'place') {
    if (game.active.acted || !PLATFORMS[command.weapon] || !Number.isFinite(command.x) || !Number.isFinite(command.y) || !validPlatformTilt(command.weapon, command.tilt)) return false;
    return game.placePlatform(command.weapon, { x: command.x, y: command.y, tilt: command.tilt ?? 0 });
  } else if (type === 'aim' || type === 'fire') {
    if (game.active.acted) return false;
    if (!Number.isFinite(command.angle) || command.angle < -90 || command.angle > 270
      || !Number.isFinite(command.power) || command.power < 0 || command.power > 100) return false;
    if (type === 'fire') {
      if (PLATFORMS[command.weapon] || !WEAPONS.some(item => item.id === command.weapon)) return false;
      game.selectWeapon(command.weapon);
      if (game.selectedWeapon !== command.weapon) return false;
    }
    game.aim(command.angle);
    game.setPower(command.power);
    if (type === 'fire') game.fire();
  } else if (type === 'weapon') {
    if (!WEAPONS.some(item => item.id === command.id)) return false;
    game.selectWeapon(command.id);
  } else if (type === 'unit') {
    if (!Number.isInteger(command.id)) return false;
    game.selectUnit(command.id);
  } else if (type === 'consume') {
    if (!CONSUMABLES.some(item => item.id === command.id)) return false;
    game.consume(command.id);
  } else if (type === 'jump') game.jump();
  else if (type === 'skip') game.skip();
  else return false;
  return true;
}
