// Run from the checkout with node --test tooling/wild_path_test.cjs
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {test} = require('node:test');

const base = path.resolve(__dirname, '../assets/wild_path');
const html = fs.readFileSync(path.join(base, 'index.html'), 'utf8');
const scripts = [...html.matchAll(/<script\s+src="([^"]+)"\s*><\/script>/g)].map(m => m[1]);
const sources = scripts.map(file => fs.readFileSync(path.join(base, file), 'utf8'));
const noop = () => {};

// Only browser services are replaced. Load the same scripts in the same order as the
// WebView and expose read-only access to the shell state without editing game code.
const launch = new Function('window', 'document', 'Image', 'matchMedia', 'getComputedStyle',
  'requestAnimationFrame', 'Math', sources.join('\n;\n') + `
    return {
      ui, cv, hit, paint, step, updateText, loadLevel, start, count, nameAt, taskAt,
      get state() {
        return {level, chapter, kind, mode, panel, elapsed, remaining, watching,
          mission, hearts, profile, loading};
      }
    };
  `);

function browser({native = false, hub = false, profile} = {}) {
  let raf, time = 100;
  const frames = cb => {
    assert.equal(raf, undefined, 'Only one game loop should be scheduled');
    raf = cb;
  };
  const context = new Proxy({
    createRadialGradient() { return context; },
    createLinearGradient() { return context; },
    measureText(text) { return {width: String(text).length * 7}; },
    drawImage(source, ...dimensions) {
      assert.ok(source, 'Missing sprite or background');
      assert.ok(dimensions.every(Number.isFinite), 'Non-finite drawImage coordinates');
    }
  }, {get: (obj, key) => key in obj ? obj[key] : noop});

  function element() {
    const nodes = new Map(), classes = new Set(), listeners = new Map();
    return {
      isConnected: true, style: {}, dataset: {}, children: [],
      setAttribute: noop, focus: noop, getContext: () => context,
      getBoundingClientRect: () => ({left: 0, top: 0, width: 432, height: 690}),
      append(...items) { this.children.push(...items); },
      querySelector(selector) {
        if (!nodes.has(selector)) nodes.set(selector, element());
        return nodes.get(selector);
      },
      addEventListener(name, handler) { listeners.set(name, handler); },
      emit(name, event) { listeners.get(name)?.(event); },
      classList: {
        add: name => classes.add(name), remove: name => classes.delete(name),
        contains: name => classes.has(name),
        toggle(name, force = !classes.has(name)) {
          if (force) classes.add(name);
          else classes.delete(name);
        }
      }
    };
  }

  class Image {
    naturalWidth = 600;
    naturalHeight = 930;
    set src(source) {
      assert.ok(fs.statSync(path.join(base, source)).size > 0, source);
      this.onload();
    }
  }
  const document = Object.assign(element(), {
    createElement: element, getElementById(id) { return this.querySelector('#' + id); }
  });
  const events = [];
  const window = {document, addEventListener: noop, requestAnimationFrame: frames};
  if (native) window.WildPath = {postMessage: value => events.push(JSON.parse(value))};
  let seed = 42;
  const math = Object.create(Math);
  math.random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32);
  const game = launch(window, document, Image, () => ({matches: false}),
    () => ({display: 'none'}), frames, math);
  if (native) {
    assert.deepEqual(events, [{type: 'ready'}]);
    window.gardenHost.init(profile ?? {
      level: 0, stars: Array(100).fill(0), best: Array(100).fill(0), sound: true, hub
    });
    assert.equal(events.at(-1).type, 'loaded');
  }
  assert.equal(game.state.loading, false);
  return Object.assign(game, {
    events, document, host: window.gardenHost,
    framePending: () => !!raf,
    tick(ms) {
      const callback = raf;
      raf = undefined;
      time += ms;
      callback?.(time);
    }
  });
}

function play(game, rates, player = false) {
  const {level, kind} = game.state;
  let seconds = 0, nextPaint = 0, nextCut = 0;
  for (let j = 0; seconds < 65 && !game.state.panel; j++) {
    // Match the fixed maximum physics step in frame(). Sample rendering twice a
    // second to cover the different phases without rasterizing entire matches.
    const delta = 1 / rates[j % rates.length], slices = Math.ceil(delta * 60);
    const dt = delta / slices;
    for (let i = 0; i < slices; i++) {
      if (player && game.state.mode === 'run') {
        // Thornjaw demonstrates attacks internally only in spectator mode.
        if (kind !== 4) game.state.mission.bot(dt);
        else if (seconds >= nextCut) {
          game.state.mission.key(' ');
          nextCut += 0.35;
        }
      }
      game.step(dt);
      seconds += dt;
    }
    if (seconds >= nextPaint) {
      game.updateText();
      game.paint();
      nextPaint += 0.5;
    }
  }
  const {panel, mission, elapsed, hearts} = game.state;
  assert.equal(panel, player ? 'win' : 'demo',
    `Level ${level + 1} ${game.nameAt(level)} at ${elapsed.toFixed(2)}s, ` +
    `${hearts} hearts, ${mission.status()}, ${mission.hint()}`);
}

test('the level selector reaches 100 distinct challenges, ten disciplines per chapter', () => {
  assert.equal(scripts.at(-1), 'game.js');
  const game = browser(), {ui} = game;
  const titles = new Set();
  for (let chapter = 0; chapter < 10; chapter++) {
    const kinds = new Set();
    for (let slot = 0; slot < 10; slot++) {
      const i = chapter * 10 + slot;
      if (i && i % 5 === 0) ui.more.onclick();
      ui.picks.children[i % 5].onclick();
      const state = game.state;
      assert.equal(state.level, i);
      assert.equal(state.chapter, chapter);
      assert.equal(state.mode, 'ready');
      assert.equal(state.hearts, 3);
      assert.equal(state.remaining, [60, 58, 55, 52, 49, 47, 46, 45, 44, 43][chapter]);
      assert.ok(game.nameAt(i)?.trim() && game.taskAt(i)?.trim());
      assert.ok(state.mission.hint() && state.mission.status());
      titles.add(game.nameAt(i));
      kinds.add(state.kind);
    }
    assert.equal(kinds.size, 10, 'Chapter ' + (chapter + 1));
  }
  assert.equal(titles.size, 100);
  assert.ok(ui.more.disabled && ui.forward.hidden);
});

for (const rates of [[60], [30, 48, 40, 56, 25, 24]]) {
  test(`all 100 demos finish without granting stars at ${rates.join('/')} fps`, () => {
    const game = browser({native: rates.length > 1});
    for (let i = 0; i < 100; i++) {
      game.loadLevel(i);
      game.ui.demo.onclick();
      assert.equal(game.state.watching, true);
      play(game, rates);
      assert.equal(game.count(), 0);
      game.ui.resume.onclick();
      assert.equal(game.state.mode, 'ready');
      assert.equal(game.state.watching, false);
    }
    assert.ok(game.events.every(e => ['ready', 'loaded', 'select', 'demo'].includes(e.type)));
  });
}

test('100 wins grow the garden and emit one result and break per run to the native host', () => {
  const game = browser({native: true});
  for (let i = 0; i < 100; i++) {
    assert.equal(game.state.level, i);
    const offset = game.events.length;
    game.start();
    play(game, [60], true);
    assert.equal(game.count(), i + 1);
    assert.equal(game.state.profile.stars[i], game.state.hearts);
    assert.ok(game.state.profile.best[i] > 0);
    assert.deepEqual(game.events.slice(offset), [
      {type: 'start', run: i + 1, level: i},
      {type: 'result', run: i + 1, level: i, stars: game.state.hearts, tenths: game.state.profile.best[i]},
      {type: 'break', run: i + 1}
    ]);
    game.ui.resume.onclick();
  }
  assert.equal(game.state.panel, 'garden');
  game.paint();
  const restored = browser({native: true, profile: structuredClone(game.state.profile)});
  assert.equal(restored.count(), 100);
  assert.equal(restored.state.level, 99);
  assert.deepEqual(restored.state.profile, game.state.profile);
});

test('tour shows every discipline and does not advance progress', () => {
  const game = browser({native: true}), kinds = new Set();
  game.ui.tour.onclick();
  for (let i = 0; i < 60 * 65 && !game.state.panel; i++) {
    kinds.add(game.state.kind);
    game.step(1 / 60);
    if (i % 60 === 0) game.paint();
  }
  assert.equal(game.state.panel, 'recap');
  assert.equal(kinds.size, 10);
  assert.equal(game.count(), 0);
  assert.equal(game.events.filter(e => e.type === 'demo').length, 10);
  assert.ok(!game.events.some(e => ['start', 'result', 'break'].includes(e.type)));
});

test('Home and Levels park one scored run and resume it with no time or lives lost', () => {
  const game = browser({native: true, hub: true}), {events, host, ui} = game;
  const before = events.length;
  host.enter('play', 2); // Bamboo Spring is a timed puzzle.
  assert.deepEqual(events.slice(before), [
    {type: 'select', level: 2},
    {type: 'start', run: 1, level: 2}
  ]);
  game.hit({x: 30, y: 75});
  const mission = game.state.mission;
  game.tick(20);
  for (const tab of ['home', 'levels']) {
    game.tick(100);
    const {elapsed, remaining} = game.state;
    assert.ok(elapsed > 0 && remaining < 60);
    const offset = events.length;
    if (tab === 'home') host.home();
    else ui.levels.onclick();
    host.home(); // A second return request should be ignored while parked.
    assert.deepEqual(events.slice(offset), [{type: 'hub', tab, resume: true}]);
    assert.equal(game.state.panel, 'pause');
    game.tick(20);
    assert.equal(game.framePending(), false);
    game.tick(120000);
    game.step(1 / 60);
    host.enter('resume', 2);
    assert.equal(game.framePending(), true);
    game.tick(20);
    assert.equal(game.state.panel, '');
    assert.equal(game.state.mission, mission);
    assert.equal(game.state.hearts, 2);
    assert.equal(game.state.elapsed, elapsed);
    assert.equal(game.state.remaining, remaining);
    game.tick(20);
    assert.ok(game.state.elapsed > elapsed);
  }
  play(game, [60], true);
  assert.deepEqual(events.filter(e => ['start', 'result', 'break'].includes(e.type)), [
    {type: 'start', run: 1, level: 2},
    {type: 'result', run: 1, level: 2, stars: 2, tenths: game.state.profile.best[2]},
    {type: 'break', run: 1}
  ]);
  ui.switch.onclick();
  assert.deepEqual(events.at(-1), {type: 'hub', tab: 'levels', resume: false});
  host.enter('play', 99);
  assert.deepEqual(events.at(-1), {type: 'start', run: 2, level: 99});
  assert.equal(game.state.remaining, 43);
  play(game, [60], true);
  ui.resume.onclick();
  assert.deepEqual(events.at(-1), {type:'hub', tab:'garden', resume:false});
  assert.ok(game.state.profile.stars[99] > 0);
});

test('native demo and tour never score or offer to resume a spectator run', () => {
  const game = browser({native: true, hub: true}), {events, host} = game;
  const saved = structuredClone(game.state.profile);
  const offset = events.length;
  host.enter('demo', 99);
  assert.equal(game.state.level, 99);
  assert.equal(game.state.watching, true);
  play(game, [60]);
  host.home();
  assert.deepEqual(events.at(-1), {type: 'hub', tab: 'home', resume: false});
  host.enter('tour', 99);
  assert.equal(game.state.level, 0);
  for (let i = 0; i < 60 * 65 && !game.state.panel; i++) game.step(1 / 60);
  assert.equal(game.state.panel, 'recap');
  assert.equal(events.filter(e => e.type === 'demo').length, 11);
  assert.ok(events.slice(offset).every(e => ['demo', 'hub'].includes(e.type)));
  assert.deepEqual(game.state.profile, saved);
  host.enter('demo', 2);
  game.ui.levels.onclick();
  assert.deepEqual(events.at(-1), {type: 'hub', tab: 'levels', resume: false});
  host.enter('play', 2);
  assert.deepEqual(events.at(-1), {type: 'start', run: 1, level: 2});
});

test('standalone and legacy clients keep the built-in level book and Play controls', () => {
  for (const native of [false, true]) {
    const game = browser({native}), {host, ui, events} = game;
    host.home();
    host.enter('play', 99);
    assert.equal(game.state.level, 0);
    assert.equal(game.state.mode, 'ready');
    ui.levels.onclick();
    ui.more.onclick();
    ui.picks.children[1].onclick();
    assert.equal(game.state.level, 6);
    ui.action.onclick();
    game.tick(20);
    game.tick(20);
    assert.ok(game.state.elapsed > 0);
    assert.ok(!events.some(e => e.type === 'hub'));
  }
});

test('touch starts a run, backgrounding pauses, losing offers a clean retry', () => {
  const game = browser({native: true}), {cv, ui, document} = game;
  const event = {pointerId: 1, clientX: 115, clientY: 306, button: 0};
  cv.onpointerdown(event);
  cv.onpointerup(event);
  assert.equal(game.state.mode, 'run');
  for (let i = 0; i < 30; i++) game.tick(1000 / 60);
  const before = game.state.elapsed;
  assert.ok(before > 0);
  document.hidden = true;
  document.emit('visibilitychange');
  assert.equal(game.state.panel, 'pause');
  document.hidden = false;
  document.emit('visibilitychange');
  game.tick(1000);
  game.step(1 / 60);
  assert.equal(game.state.elapsed, before);
  ui.resume.onclick();
  for (let i = 0; i < 60 * 62 && !game.state.panel; i++) game.step(1 / 60);
  assert.equal(game.state.panel, 'lost');
  assert.deepEqual(game.events.slice(-3), [
    {type: 'start', run: 1, level: 0},
    {type: 'result', run: 1, level: 0, stars: 0, tenths: Math.round(game.state.elapsed * 10)},
    {type: 'break', run: 1}
  ]);
  ui.resume.onclick();
  assert.equal(game.state.mode, 'ready');
  assert.equal(game.state.hearts, 3);
  assert.equal(game.count(), 0);
});

test('taking over a puzzle demo resets its timer, and menus do not consume play time', () => {
  const game = browser({native: true}), {ui, cv, host} = game;
  game.loadLevel(2); // Bamboo Spring stays playable until the timer expires.
  ui.sound.onclick();
  assert.deepEqual(game.events.at(-1), {type: 'effects', enabled: false});
  ui.demo.onclick();
  for (let i = 0; i < 30; i++) game.step(1 / 60);
  const touch = {pointerId: 2, clientX: 40, clientY: 140, button: 0};
  cv.onpointerdown(touch);
  cv.onpointercancel(touch);
  assert.equal(game.state.watching, false);
  assert.equal(game.state.elapsed, 0);
  ui.levels.onclick();
  game.step(1 / 60);
  assert.equal(game.state.elapsed, 0);
  ui.closebook.onclick();
  host.pause();
  assert.equal(game.state.panel, 'pause');
  ui.resume.onclick();
  for (let i = 0; i < 59 * 60; i++) game.step(1 / 60);
  assert.equal(game.state.mode, 'run');
  for (let i = 0; i < 2 * 60; i++) game.step(1 / 60);
  assert.equal(game.state.panel, 'lost');
  assert.deepEqual(game.events.filter(e => e.type === 'result'), [
    {type: 'result', run: 1, level: 2, stars: 0, tenths: 600}
  ]);
});


test('a leaf shield persists through demo hits and blocks exactly one player hit', () => {
  const game = browser({native: true});
  game.host.shield(true);
  game.ui.demo.onclick();
  game.hit({x: 15, y: 10});
  assert.equal(game.state.profile.shield, true);
  game.host.back();
  game.ui.action.onclick();
  game.hit({x: 15, y: 10});
  assert.equal(game.state.hearts, 3);
  game.hit({x: 15, y: 10});
  assert.equal(game.state.hearts, 2);
  assert.equal(game.events.filter(e => e.type === 'block').length, 1);
});

test('Play starts a scored run and Back respects the current screen', () => {
  const game = browser({native: true}), {ui, host} = game;
  host.back();
  assert.deepEqual(game.events.at(-1), {type: 'exit'});
  ui.demo.onclick();
  host.back();
  assert.equal(game.state.mode, 'ready');
  ui.action.onclick();
  assert.deepEqual(game.events.at(-1), {type: 'start', run: 1, level: 0});
  host.back();
  assert.equal(game.state.panel, 'pause');
  host.back();
  assert.equal(game.state.mode, 'run');
  assert.equal(game.events.filter(e => e.type === 'exit').length, 1);
});
