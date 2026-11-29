const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

test('pending parcels are drawn, with a fallback while their artwork loads', () => {
    const fills = [], draws = [], savedAlpha = [];
    const context = new Proxy({
        globalAlpha: 1,
        save() { savedAlpha.push(this.globalAlpha); },
        restore() { this.globalAlpha = savedAlpha.pop(); },
        fill() { fills.push({ color: this.fillStyle, alpha: this.globalAlpha }); }
    }, { get(target, key) { return key in target ? target[key] : () => {}; } });
    const canvas = { getContext: () => context };
    let loaded = false;
    function Sprite() {
        const sprite = {
            useSheet() { return this; },
            setScale() { return this; },
            setShadowScale() { return this; },
            setSequence() { return this; },
            setXY() { return this; },
            update() { return this; },
            draw() { draws.push({ loaded, alpha: context.globalAlpha }); return this; },
            isReady() { return loaded; }
        };
        return sprite;
    }
    const source = fs.readFileSync(path.join(__dirname, '..', 'public', 'scripts', 'renderer.js'), 'utf8');
    const Renderer = vm.runInNewContext(`${source}\nCampusRenderer`, {
        Sprite, document: { createElement: () => ({ ...canvas }) },
        window: { matchMedia: () => ({ matches: false }) }
    });
    const renderer = new Renderer(canvas, { obstacles: [], desks: [] });
    const state = { now: 100, parcels: [{ id: 1, x: 400, y: 360, availableAt: 200 }],
        boosts: [], robots: [], players: [] };
    fills.length = 0;
    renderer.render(state, 100, 'blue');
    assert.deepEqual(draws[0], { loaded: false, alpha: .6 });
    assert.ok(fills.some(fill => fill.color === '#d7a557' && fill.alpha === .6));

    loaded = true;
    fills.length = 0;
    renderer.render({ ...state, now: 200 }, 200, 'blue');
    assert.deepEqual(draws[1], { loaded: true, alpha: 1 });
    assert.equal(fills.some(fill => fill.color === '#d7a557'), false);
});
