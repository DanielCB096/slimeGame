// Cámara horizontal del nivel: sigue al jugador centrado y no sale del mapa.
'use strict';

function camaraX(x, ancho, mapa) {
    return Math.max(0, Math.min(mapa - ancho, x - ancho / 2));
}

if (typeof module !== 'undefined' && module.exports) module.exports = { camaraX };
if (typeof window !== 'undefined') window.Camara = { camaraX };
