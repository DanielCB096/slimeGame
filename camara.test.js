'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { camaraX } = require('./camara.js');

test('la camara centra al slime y no deja ver fuera del mapa', () => {
    assert.equal(camaraX(60, 800, 2400), 0, 'al inicio se queda en 0');
    assert.equal(camaraX(1200, 800, 2400), 800, 'en medio centra al slime');
    assert.equal(camaraX(2320, 800, 2400), 1600, 'al final se queda en el tope');
    assert.equal(camaraX(0, 800, 600), 0, 'mapa más estrecho que la pantalla no da negativo');
});
