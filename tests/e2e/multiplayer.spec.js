import { test, expect } from '@playwright/test';
import { prepareShot } from './aim.js';

test.describe.configure({ timeout: 120_000 });

const snapshot = page => page.evaluate(() => window.__GB_TEST__.snapshot());
const states = (host, guest) => Promise.all([snapshot(host), snapshot(guest)]);

async function participants(browser, testInfo, run, microphone = false, count = 2) {
  const contexts = [], pages = [];
  const errors = [], diagnostics = [];
  try {
    for (const label of ['host', 'guest', 'spectator'].slice(0, count)) {
      const context = await browser.newContext({ baseURL: 'http://127.0.0.1:4173',
        viewport: { width: 1440, height: 960 }, deviceScaleFactor: 1,
        permissions: microphone ? ['microphone'] : [] });
      contexts.push(context);
      const page = await context.newPage();
      pages.push(page);
      page.on('pageerror', error => errors.push({ page: label, kind: 'pageerror', message: error.message }));
      page.on('console', message => {
        if (message.type() !== 'error') return;
        const entry = { page: label, kind: 'console', message: message.text(), url: message.location().url };
        // Missing favicons and local signaling HTTP probes are not JavaScript failures.
        const expected404 = /Failed to load resource.*404/.test(entry.message)
          && (/\/favicon\.ico(?:\?|$)/.test(entry.url) || entry.url?.startsWith('http://127.0.0.1:4174/peerjs'));
        (expected404 ? diagnostics : errors).push({ ...entry, classification: expected404 ? 'expected-network-404' : 'unexpected' });
      });
      page.on('requestfailed', request => diagnostics.push({ page: label, kind: 'requestfailed',
        url: request.url(), message: request.failure()?.errorText }));
    }
    await Promise.all(pages.map(async page => {
      await page.goto('/?test=1&peer=local&spawns=ordered');
      await page.waitForFunction(() => Boolean(window.__GB_TEST__), null, { timeout: 30_000 });
      await expect(page.locator('.viewport canvas')).toBeVisible();
    }));
    await run({ host: pages[0], guest: pages[1], spectator: pages[2] });
    expect(errors, 'both independent pages must remain free of runtime errors').toEqual([]);
  } catch (error) {
    for (let i = 0; i < pages.length; i++) {
      if (pages[i].isClosed()) continue;
      try {
        await testInfo.attach(`${['host', 'guest', 'spectator'][i]}-failure`, {
          body: await pages[i].screenshot(), contentType: 'image/png',
        });
        diagnostics.push({ page: ['host', 'guest', 'spectator'][i], kind: 'failure-state', state: await snapshot(pages[i]) });
      } catch { /* Preserve the original failure if a page stopped responding. */ }
    }
    throw error;
  } finally {
    if (errors.length || diagnostics.length) await testInfo.attach('multiplayer-diagnostics', {
      body: JSON.stringify({ errors, diagnostics }, null, 2), contentType: 'application/json',
    });
    await Promise.all(contexts.map(context => context.close()));
  }
}

async function createAndJoin(host, guest) {
  await host.locator('#online-mode-button').click();
  await host.locator('#player-name').fill('Tano anfitrión');
  await host.locator('#create-room-button').click();
  await expect.poll(async () => (await snapshot(host)).network.connected, { timeout: 30_000 }).toBe(true);
  const code = await host.locator('#room-code-display').inputValue();
  expect(code).toMatch(/^[A-Z0-9]{6}$/);
  await expect(host.locator('#copy-room-button')).toBeEnabled();
  await guest.locator('#online-mode-button').click();
  await guest.locator('#player-name').fill('Rulo invitado');
  await guest.locator('#join-code').fill(code);
  await guest.locator('#join-room-button').click();
  await expect.poll(async () => (await states(host, guest)).map(state => [state.network.connected, state.network.players.length]),
    { timeout: 30_000 }).toEqual([[true, 2], [true, 2]]);
  const [hostState, guestState] = await states(host, guest);
  expect(hostState.network.isHost).toBe(true);
  expect(guestState.network.isHost).toBe(false);
  expect(hostState.network.id).not.toBe(guestState.network.id);
  expect(guestState.network.code).toBe(code);
  for (const page of [host, guest]) {
    await expect(page.locator('.lobby-panel')).toBeVisible();
    await expect(page.locator('#room-code-display')).toHaveValue(code);
    await expect(page.locator('#lobby-players')).toContainText('Tano anfitrión');
    await expect(page.locator('#lobby-players')).toContainText('Rulo invitado');
  }
  return code;
}

async function waitTurn(host, guest, teamId) {
  await expect.poll(async () => {
    const [a, b] = await states(host, guest);
    return [a.phase, b.phase, a.active?.teamId, b.active?.teamId, a.active?.id === b.active?.id];
  }, { timeout: 30_000 }).toEqual(['aiming', 'aiming', teamId, teamId, true]);
}

async function attemptKeyboardAction(page) {
  await page.evaluate(() => document.activeElement?.blur());
  await page.keyboard.down('d');
  await page.keyboard.press('Enter');
  await page.keyboard.press('Space');
  await page.keyboard.up('d');
}


test('two players select clubs, share one authoritative battle and return to the lobby after a forfeit', async ({ browser }, testInfo) => {
  await participants(browser, testInfo, async ({ host, guest }) => {
    const code = await createAndJoin(host, guest);
    await host.locator('#lobby-chat-input').fill('¿Listos para jugar?');
    await host.locator('#lobby-chat-send').click();
    await expect(guest.locator('#lobby-chat-log')).toContainText('¿Listos para jugar?');
    await guest.locator('#lobby-chat-input').fill('<b>Vamos</b>');
    await guest.locator('#lobby-chat-input').press('Enter');
    await expect(host.locator('#lobby-chat-log')).toContainText('<b>Vamos</b>');
    await expect(host.locator('#lobby-chat-log b')).toHaveCount(0);
    await expect(host.locator('#lobby-chat-log')).toContainText('Rulo invitado');
    await host.locator('[data-lobby-team="3"]').click();
    // Joining already assigns club 1; switch away first so a click does not release it.
    await guest.locator('[data-lobby-team="2"]').click();
    await expect.poll(async () => (await states(host, guest)).map(state => state.network.players.map(player => player.teamId)))
      .toEqual([[3, 2], [3, 2]]);
    await guest.locator('[data-lobby-team="1"]').click();
    await expect.poll(async () => (await states(host, guest)).map(state => state.network.players.map(player => player.teamId)))
      .toEqual([[3, 1], [3, 1]]);
    await expect(guest.locator('[data-lobby-team="3"]')).toBeDisabled();
    await expect(host.locator('[data-lobby-team="1"]')).toBeDisabled();
    await host.locator('#ready-button').click();
    await guest.locator('#ready-button').click();
    await expect.poll(async () => (await states(host, guest)).map(state => state.network.players.map(player =>
      [player.name, player.teamId, player.ready]))).toEqual([
      [['Tano anfitrión', 3, true], ['Rulo invitado', 1, true]],
      [['Tano anfitrión', 3, true], ['Rulo invitado', 1, true]],
    ]);
    await expect(guest.locator('#start-online-button')).toBeHidden();
    await host.locator('#start-online-button').click();
    await waitTurn(host, guest, 3);
    await expect.poll(async () => (await snapshot(host)).localPhysicsSteps).toBeGreaterThan(10);
    const [initialHost, initialGuest] = await states(host, guest);
    expect(initialHost.units).toHaveLength(8);
    expect(initialGuest.units).toHaveLength(8);
    expect(initialHost.canControl).toBe(true);
    expect(initialGuest.canControl).toBe(false);
    expect(initialGuest.localPhysicsSteps).toBe(0);
    expect(initialGuest.playback.buffered).toBeGreaterThan(0);
    expect(initialGuest.terrainRevision).toBe(initialHost.terrainRevision);
    expect(initialGuest.terrainArea).toBe(initialHost.terrainArea);
    await expect(guest.locator('#inventory-toggle')).toBeDisabled();
    await expect(guest.locator('#skip-button')).toBeDisabled();
    await attemptKeyboardAction(guest);
    await expect.poll(async () => (await snapshot(host)).localPhysicsSteps).toBeGreaterThan(initialHost.localPhysicsSteps + 5);
    const untouched = await snapshot(host);
    expect(untouched.turn).toBe(initialHost.turn);
    expect(untouched.active.id).toBe(initialHost.active.id);
    expect(untouched.active.moved).toBe(false);
    expect(untouched.active.speed).toBe(initialHost.active.speed);
    expect(untouched.projectile).toBe(false);
    expect(untouched.inventory.find(item => item.id === 'chair').ownCount)
      .toBe(initialHost.inventory.find(item => item.id === 'chair').ownCount);

    await host.locator('#skip-button').click();
    await waitTurn(host, guest, 1);
    await expect.poll(async () => (await states(host, guest)).map(state => state.canControl)).toEqual([false, true]);
    await expect(host.locator('#inventory-toggle')).toBeDisabled();
    await attemptKeyboardAction(host);
    const guestTurn = await snapshot(host);
    expect(guestTurn.active.moved).toBe(false);
    expect(guestTurn.projectile).toBe(false);
    await guest.locator('#inventory-toggle').click();
    await guest.locator('[data-weapon="firecracker"]').click();
    await expect.poll(async () => {
      const [a, b] = await states(host, guest);
      return [a.selectedWeapon, b.selectedWeapon, b.canControl];
    }).toEqual(['firecracker', 'firecracker', true]);
    // This scenario uses the ordered fixture: launch toward the open center
    // island instead of digging a crater directly under the shooter.
    const craterAngle = 48, power = 15;
    expect((await snapshot(guest)).wind).toBeCloseTo(guestTurn.wind, 6);
    await prepareShot(guest, craterAngle, power);
    await expect.poll(async () => (await snapshot(host)).power).toBe(power);
    expect(Math.abs((await snapshot(host)).angle - craterAngle)).toBeLessThan(0.5);
    const ammo = (await snapshot(guest)).inventory.find(item => item.id === 'firecracker').ownCount;
    await guest.mouse.up();
    // Check the cap and action consumption while the original turn exists,
    // rather than assuming a short retreat window is still open after networking checks.
    await expect.poll(async () => (await states(host, guest)).map(state =>
      [state.turn, state.active.id, state.active.acted, state.timeLeft <= 3,
        state.inventory.find(item => item.id === 'firecracker').ownCount]))
      .toEqual(Array.from({ length: 2 }, () => [guestTurn.turn, guestTurn.active.id, true, true, ammo - 1]));
    await expect.poll(async () => (await snapshot(host)).terrainRevision, { timeout: 30_000 })
      .toBeGreaterThan(initialHost.terrainRevision);
    const crater = await snapshot(host);
    expect(crater.terrainArea).toBeLessThan(initialHost.terrainArea - 0.5);
    await expect.poll(async () => {
      const state = await snapshot(guest);
      return [state.terrainRevision, state.terrainArea];
    }, { timeout: 30_000 }).toEqual([crater.terrainRevision, crater.terrainArea]);
    // The authoritative turn must advance automatically whether the shooter
    // survives the retreat or is eliminated by its own shot.
    await waitTurn(host, guest, 3);
    const afterRound = await states(host, guest);
    expect(afterRound.map(state => [state.turn, state.round])).toEqual([
      [guestTurn.turn + 1, guestTurn.round + 1], [guestTurn.turn + 1, guestTurn.round + 1],
    ]);
    expect(afterRound[1].units.map(unit => [unit.id, unit.health]))
      .toEqual(afterRound[0].units.map(unit => [unit.id, unit.health]));
    expect((await snapshot(guest)).localPhysicsSteps).toBe(0);
    expect((await snapshot(host)).localPhysicsSteps).toBeGreaterThan(initialHost.localPhysicsSteps);

    for (const page of [host, guest]) {
      await page.locator('#leaderboard-button').click();
      await expect(page.locator('#leaderboard-panel')).toBeVisible();
      await expect(page.locator('#match-leaderboard tbody tr')).toHaveCount(2);
      await expect(page.locator('#match-leaderboard')).toContainText('Tano anfitrión');
      await expect(page.locator('#match-leaderboard')).toContainText('Rulo invitado');
      await page.locator('#close-leaderboard-button').click();
    }
    // A new guest turn also confirms that the previous action acknowledgment released its input lock.
    await host.locator('#skip-button').click();
    await waitTurn(host, guest, 1);
    await expect.poll(async () => (await snapshot(guest)).canControl).toBe(true);
    await guest.locator('#pause-button').click();
    await guest.locator('#pause-leave-room-button').click();
    await expect.poll(async () => (await snapshot(guest)).network.connected).toBe(false);
    await expect.poll(async () => (await snapshot(host)).phase, { timeout: 30_000 }).toBe('victory');
    const result = await snapshot(host);
    expect(result.winner.id).toBe(3);
    expect(result.leaderboard.map(row => [row.rank, row.teamId, row.disconnected]))
      .toEqual([[1, 3, false], [2, 1, true]]);
    expect(result.units.filter(unit => unit.teamId === 1).every(unit => unit.health === 0)).toBe(true);
    await expect(host.locator('#result-leaderboard')).toContainText('Desconectado');
    await host.locator('#return-lobby-button').click();
    await expect(host.locator('.lobby-panel')).toBeVisible();
    await expect(host.locator('#lobby-chat-log')).toContainText('¿Listos para jugar?');
    await expect(host.locator('#lobby-chat-input')).toBeEnabled();
    const lobby = await snapshot(host);
    expect(lobby.network.active).toBe(false);
    expect(lobby.network.code).toBe(code);
    expect(lobby.network.players).toHaveLength(1);
    expect(lobby.network.players.every(player => !player.ready)).toBe(true);
    await expect(host.locator('#start-online-button')).toBeDisabled();
    expect((await snapshot(guest)).network.players).toEqual([]);
  });
});

test('voice is mutual opt-in, switching it off or leaving cleans streams, and mute survives reload', async ({ browser }, testInfo) => {
  await participants(browser, testInfo, async ({ host, guest }) => {
    for (const state of await states(host, guest)) {
      expect(state.voice).toEqual({ state: 'off', members: [], remoteStreams: [] });
      expect(state.sound.unlocked).toBe(false);
    }
    await createAndJoin(host, guest);
    const [a, b] = await states(host, guest);
    expect(a.network.players.every(player => !player.voice)).toBe(true);
    expect(b.network.players.every(player => !player.voice)).toBe(true);
    await host.locator('#voice-button').click();
    await expect.poll(async () => (await states(host, guest)).map(state => state.voice.members))
      .toEqual([[a.network.id], [a.network.id]]);
    const optedInAlone = await states(host, guest);
    expect(optedInAlone[0].voice.state).toBe('on');
    expect(optedInAlone[1].voice.state).toBe('off');
    expect(optedInAlone.every(state => state.voice.remoteStreams.length === 0)).toBe(true);
    await guest.locator('#voice-button').click();
    await expect.poll(async () => (await states(host, guest)).map(state =>
      [state.voice.state, state.voice.members.length, state.voice.remoteStreams]), { timeout: 30_000 })
      .toEqual([['on', 2, [b.network.id]], ['on', 2, [a.network.id]]]);
    for (const state of await states(host, guest)) expect(state.network.players.every(player => player.voice)).toBe(true);

    await guest.locator('#voice-button').click();
    await expect.poll(async () => (await states(host, guest)).map(state =>
      [state.voice.state, state.voice.members, state.voice.remoteStreams]))
      .toEqual([['on', [a.network.id], []], ['off', [a.network.id], []]]);
    for (const state of await states(host, guest)) {
      expect(state.network.players.find(player => player.id === b.network.id).voice).toBe(false);
    }
    await expect(guest.locator('#voice-button')).toHaveAttribute('aria-pressed', 'false');
    await guest.locator('#voice-button').click();
    await expect.poll(async () => (await states(host, guest)).map(state => state.voice.remoteStreams.length),
      { timeout: 30_000 }).toEqual([1, 1]);
    await guest.locator('#sound-button').click();
    await expect.poll(async () => (await snapshot(guest)).sound.muted).toBe(true);
    const muted = (await snapshot(guest)).sound;
    expect(muted.activeVoices).toBe(0);
    await guest.locator('#leave-room-button').click();
    await expect.poll(async () => (await snapshot(guest)).network.connected).toBe(false);
    await expect.poll(async () => (await states(host, guest)).map(state =>
      [state.voice.state, state.voice.members, state.voice.remoteStreams]))
      .toEqual([['on', [a.network.id], []], ['off', [], []]]);
    expect((await snapshot(host)).network.players).toHaveLength(1);
    const departed = await snapshot(guest);
    expect(departed.sound.played).toBe(muted.played);
    expect(departed.sound.dropped).toBeGreaterThan(muted.dropped);
    expect(departed.sound.activeVoices).toBe(0);
    await host.locator('#leave-room-button').click();
    await expect.poll(async () => (await snapshot(host)).voice)
      .toEqual({ state: 'off', members: [], remoteStreams: [] });
    expect((await snapshot(host)).network.connected).toBe(false);

    await guest.reload();
    await guest.waitForFunction(() => Boolean(window.__GB_TEST__));
    const reloaded = await snapshot(guest);
    expect(reloaded.sound.muted).toBe(true);
    expect(reloaded.sound.unlocked).toBe(false);
    expect(reloaded.sound.played).toBe(0);
    expect(reloaded.sound.activeVoices).toBe(0);
    expect(reloaded.voice).toEqual({ state: 'off', members: [], remoteStreams: [] });
    expect(reloaded.network.connected).toBe(false);
    await expect(guest.locator('#sound-button')).toHaveAttribute('aria-pressed', 'true');
    expect(await guest.evaluate(() => localStorage.getItem('guerras-bravas-sound-muted'))).toBe('true');
  }, true);
});

test('a late spectator watches the authoritative match and joins voice without a team', async ({ browser }, testInfo) => {
  test.setTimeout(180_000);
  await participants(browser, testInfo, async ({ host, guest, spectator }) => {
    const code = await createAndJoin(host, guest);
    // Use the third browser as a player before testing late spectator admission.
    await spectator.locator('#online-mode-button').click();
    await spectator.locator('#player-name').fill('Tercer jugador');
    await spectator.locator('#join-code').fill(code);
    await spectator.locator('#join-room-button').click();
    await expect.poll(async () => (await Promise.all([host, guest, spectator].map(snapshot)))
      .map(state => state.network.players.map(member => member.teamId)), { timeout: 30_000 })
      .toEqual([[0, 1, 2], [0, 1, 2], [0, 1, 2]]);
    await expect(spectator.locator('#ready-button')).toBeEnabled();
    await expect(spectator.locator('#lobby-chat-input')).toBeEnabled();
    await spectator.locator('#leave-room-button').click();
    await expect.poll(async () => (await snapshot(spectator)).network.connected).toBe(false);
    await expect.poll(async () => (await states(host, guest)).map(state => state.network.players.length)).toEqual([2, 2]);
    await host.locator('#ready-button').click();
    await guest.locator('#ready-button').click();
    await expect(host.locator('#start-online-button')).toBeEnabled();
    await host.locator('#start-online-button').click();
    await waitTurn(host, guest, 0);
    await host.locator('#voice-button').click();
    await spectator.locator('#online-mode-button').click();
    await spectator.locator('#player-name').fill('Desde la tribuna');
    await spectator.locator('#join-code').fill(code);
    await spectator.locator('#join-spectator').check();
    await spectator.locator('#join-room-button').click();
    await expect.poll(async () => {
      const state = await snapshot(spectator);
      return [state.network.spectator, state.network.active, state.phase, state.units.length];
    }, { timeout: 30_000 }).toEqual([true, true, 'aiming', 8]);
    await expect(spectator.locator('#turn-status-label')).toHaveText('ESPECTADOR');
    await expect(spectator.locator('#skip-button')).toBeHidden();
    await expect(spectator.locator('#inventory-toggle')).toBeHidden();
    const before = await snapshot(host);
    const viewer = await snapshot(spectator);
    expect(viewer.canControl).toBe(false);
    expect(viewer.localPhysicsSteps).toBe(0);
    expect(viewer.terrainRevision).toBe(before.terrainRevision);
    expect(viewer.units.map(unit => [unit.id, unit.health])).toEqual(before.units.map(unit => [unit.id, unit.health]));
    await attemptKeyboardAction(spectator);
    expect((await snapshot(host)).active.acted).toBe(false);
    expect((await snapshot(host)).active.moved).toBe(false);
    await spectator.locator('#voice-button').click();
    const hostId = before.network.id, viewerId = viewer.network.id;
    await expect.poll(async () => {
      const a = await snapshot(host), b = await snapshot(spectator);
      return [a.voice.remoteStreams.includes(viewerId), b.voice.remoteStreams.includes(hostId)];
    }, { timeout: 30_000 }).toEqual([true, true]);
    await expect(host.locator('#match-spectator-count')).toHaveText('TRIBUNA 1 / 4');
    await spectator.locator('[data-camera="overview"]').click();
    await spectator.locator('#leaderboard-button').click();
    await expect(spectator.locator('#match-leaderboard tbody tr')).toHaveCount(2);
    await spectator.locator('#close-leaderboard-button').click();
    await spectator.locator('#pause-button').click();
    await spectator.locator('#pause-leave-room-button').click();
    await expect.poll(async () => (await snapshot(host)).network.players.length).toBe(2);
    await expect.poll(async () => (await snapshot(host)).voice.remoteStreams).toEqual([]);
    const after = await snapshot(host);
    expect(after.network.active).toBe(true);
    expect(after.teams.every(team => team.alive > 0)).toBe(true);
  }, true, 3);
});
