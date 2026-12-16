// Slime Game: niveles con scroll horizontal, cámara, enemigos, vidas, meta y sonido.
(() => {
    'use strict';
    const { C, createPlayer, step } = window.Controlador;
    const { createEnemy, updateEnemy, touchResult, dartPlatformAt, rockPlatformAt, rockWallAt } = window.Enemigos;
    const { crearTablas, solidAtTablas, actualizarTablas } = window.Puente;
    const { B: BOSQUE, crearHongos, actualizarHongos, tocaEsporas, crearLianas, actualizarLiana, puedeAgarrar, agarrarLiana, actualizarColgada, soltarLiana, soltarLianaPorDano, puntoLiana, cuerpoColgando, crearJaula, solidNudo, tocaNudo, romperJaula, actualizarJaula } = window.Bosque;
    const { crearMareas, actualizarMareas, tocaMarea, crearHundibles, solidHundibles, actualizarHundibles } = window.Marea;
    const { crearBalsas, actualizarBalsas, solidBalsas, dePieEnBalsa, crearValvulas, solidValvulas, tocaValvula, prensarValvula, actualizarValvula, crearLago, bajarLago, actualizarLago, tocaLago, secoEnLago, crearCorrientes, dentroCorriente } = window.Lago;
    const { F: FORT, crearRedes, tocaRed, atraparRed, actualizarRedes, crearRescateTula, tocaCaparazon, reboteEnTula, actualizarTula } = window.Fortaleza;
    const { crearVigias, actualizarVigia, derrotarVigia, crearBarril, actualizarBarril, tocaBarril, rebotarBarril } = window.Barriles;
    const { crearRafagas, actualizarRafagas, empujeEn } = window.Tejado;
    const { R: RUPERTO, crearLengua, dispararLengua, actualizarColgada: actualizarColgadaLengua, cuerpoColgando: cuerpoColgandoLengua, soltarLengua, cancelarLengua, actualizarLengua, distanciaSegmento } = window.Ruperto;
    const { crearTrampa, actualizarTrampa, tocaTrampa } = window.Trampas;
    const {
        crearPinchos, actualizarPinchos, tocaPinchos,
        crearRodillo, actualizarRodillo, tocaRodillo,
        crearCharco, actualizarCharco, tocaCharco
    } = window.Peligros;
    const { camaraX } = window.Camara;
    const Sonido = window.Sonido;
    const canvas = document.getElementById('lienzo');
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    const W = canvas.width, H = canvas.height;
    // Flujo tipo documento de diseño: antes de cada jefe se pasa su nivel.
    // Al ganar un nivel con `jefe`, se entra en su sala (escenaJefe) y al vencerla se vuelve al siguiente nivel.
    // El Piso de los jefes (cadena 1→5) queda como modo extra en escenaJefe.html?piso=1.
    const URL_PISO_JEFES = 'escenaJefe.html?piso=1';
    const JEFES_NIVEL = { lancero: 'Rey Lancero', lanzarrocas: 'Madre Lanzarrocas', saltarin: 'Saltarín Mayor', guardian: 'Guardián del Ácido', capitan: 'Capitán Cerbatana' };
    const esNivelFinal = () => nivelIdx === NIVELES.length - 1;
    const urlJefeNivel = (i) => {
        // El Capitán Cerbatana es el jefe final (tras el nivel 11): al vencerlo se abre final.html.
        const volver = i === NIVELES.length - 1 ? 0 : ((i + 2 <= NIVELES.length) ? i + 2 : 1);
        return `escenaJefe.html?jefe=${NIVELES[i].jefe}&historia=1&volver=${volver}&personaje=${personaje}`;
    };

    // Cada nivel: tema de fondo, ancho, spawn, meta, plataformas [x, y, ancho, alto] y enemigos [tipo, x, y]
    const NIVELES = [
        {
            // Nivel 1 rediseñado: 6 tramos tutoriales, 30 estrellas, 2 banderitas,
            // río con puente, castillo que crece al fondo y puerta de meta.
            nombre: 'Pradera', tema: 'pradera', ancho: 4900,
            spawn: { x: 60, y: 390 }, meta: { x: 4660, y: 247 },
            castillo: true, sinCueva: true, caidaY: 432,
            jefe: 'lancero', jefeAviso: 'La puerta del castillo se abre: te espera el Rey Lancero.',
            solidos: [
                // suelos (con huecos reales entre ellos)
                [0, 390, 1220, 60],          // tramos 1 y 2 (suelo seguro)
                [1290, 390, 170, 60],        // banco izquierdo del río (banderita 1)
                [1510, 350, 180, 16, 'madera'], // puente sobre el río
                [1740, 390, 480, 60],        // arena del primer Lancero
                [2220, 390, 570, 60],        // suelo seguro del tramo 4 (hasta hoyo de pinchos)
                [2860, 390, 560, 60],        // suelo seguro del tramo 5 (hasta 2.º hoyo de pinchos)
                // tramo 1: plataforma baja recompensada
                [340, 340, 120, 16],
                // tramo 2: saltos sobre suelo seguro
                [620, 335, 100, 16],
                [775, 295, 110, 16],
                [940, 335, 100, 16],
                // tramo 4: subida al Casco de punta y plataforma alta opcional
                [2260, 340, 110, 16],
                [2425, 300, 160, 16],
                [2640, 240, 130, 16],
                // tramo 4: hueco ancho opcional de dash
                [2920, 330, 90, 16],
                [3115, 330, 100, 16],
                // tramo 5: subida al castillo
                [3475, 335, 140, 16],
                [3665, 285, 260, 16],
                [3975, 245, 130, 16],
                [4155, 290, 120, 16],
                [4325, 255, 120, 16],
                // atrio del castillo (meta)
                [4495, 260, 360, 190]
            ],
            enemigos: [
                ['spear', 2000, 390, { dir: -1 }],
                ['spikes', 2505, 300],
                ['spear', 3795, 285, { dir: -1 }]
            ],
            trampas: [], pinchos: [], rodillos: [], charcos: [],
            banderas: [{ x: 1330, y: 390 }, { x: 3330, y: 390 }],
            huecos: [[1220, 70, false], [2790, 70, true], [3420, 55, true]],
            agua: [[1460, 402, 280, 48]],
            letreros: [
                [120, 390, ['← → moverse', 'Espacio: saltar']],
                [280, 390, ['la meta está', 'en el castillo →']],
                [1150, 390, ['¡cuidado!']],
                [1400, 390, ['CASTILLO →']],
                [2345, 340, ['¡no le caigas', 'encima!']],
                [2955, 330, ['dash →']]
            ],
            // 30 estrellas: dibujan la ruta buena
            estrellas: [
                // tramo 1 (5)
                [180, 360], [220, 360], [260, 360],
                [380, 310], [420, 310],
                // tramo 2: arco sobre el hueco más ancho (5)
                [724, 295], [740, 270], [758, 254], [776, 258], [790, 278],
                // tramo 3: arco sobre el primer Lancero (4)
                [1945, 328], [1965, 310], [1985, 302], [2005, 314],
                // tramo 4: plataforma alta opcional (3)
                [2665, 210], [2705, 210], [2745, 210],
                // tramo 4: arco sobre el hoyo de pinchos (5)
                [2775, 335], [2790, 315], [2806, 303], [2820, 308], [2832, 322],
                // tramo 4: hueco ancho opcional de dash (3)
                [3104, 238], [3112, 238], [3120, 238],
                // tramo 5: últimas 5 en arco hacia la meta
                [4440, 208], [4455, 183], [4475, 168], [4497, 178], [4512, 208]
            ],
            estrellasGrandes: [[3385, 360]] // secreto detrás de la cascada chiquita
        },
        {
            // Nivel 2 (Mundo 1 del diseño): Colinas de la Pradera.
            // Tramo 1 colinas y casco de punta · tramo 2 puente de tablas frágiles · tramo 3 lanzarrocas
            // (la 2.ª roca cae en el hoyo y hace de puente) · tramo 4 cuevita con piedras caedoras y secreto ·
            // tramo 5 ladera con lanceros/lanzarrocas · tramo 6 boca de la cueva grande (meta).
            nombre: 'Colinas de la Pradera', tema: 'colinas', ancho: 4640,
            spawn: { x: 60, y: 390 }, meta: { x: 4520, y: 237 },
            colinas: true, sinCueva: true, bocaCueva: true, caidaY: 500,
            jefe: 'lanzarrocas', jefeAviso: 'La cueva grande ruge: te espera la Madre Lanzarrocas.',
            cuevita: { x0: 3000, x1: 3660 },
            solidos: [
                // tramo 1: colinas (0..600) con escalones altos
                [0, 390, 600, 60],
                [170, 336, 100, 16],
                [315, 286, 100, 16],
                [460, 236, 120, 16],
                // tramo 1: cruce del primer hoyo de pinchos (600..980) por plataformas
                [610, 336, 100, 16],
                [770, 300, 100, 16],
                [930, 262, 110, 16],
                // tramo 2: suelo con bandera 1 y barranco del puente (1360..1660)
                [980, 390, 380, 60],
                // ruta secreta bajo el puente: repisa y escalón para volver arriba
                [1460, 438, 110, 14],
                [1600, 412, 50, 14],
                // tramo 2/3: orilla derecha con el primer lancero
                [1660, 390, 260, 60],
                // tramo 3: arena de los lanzarrocas (1940..2380) y hueco de 64 con pinchos
                [1940, 390, 440, 60],
                [2444, 390, 1216, 60],
                // tramo 4: cuevita (3000..3660) con dos plataformas para la piedra caedora
                [3210, 336, 110, 16],
                [3380, 300, 120, 16],
                // tramo 5: ladera hacia la cueva grande (salida de la cuevita en 3660, hoyo de 64)
                [3724, 348, 100, 16],
                [3864, 308, 100, 16],
                [4004, 268, 100, 16],
                // tramo 6: atrio / boca de la cueva grande (meta)
                [4140, 250, 480, 200]
            ],
            puente: [[1360, 390, 40], [1400, 390, 40], [1440, 390, 40], [1480, 390, 40], [1520, 390, 40], [1560, 390, 40], [1600, 390, 40], [1640, 390, 40]],
            enemigos: [
                ['spikes', 400, 390, { dir: -1, minX: 330, maxX: 500 }],
                ['spear', 1800, 390, { dir: -1 }],
                ['thrower', 2120, 390],
                ['thrower', 2570, 390],
                ['spear', 4245, 250, { dir: -1, minX: 4165, maxX: 4310 }],
                ['thrower', 4400, 250]
            ],
            trampas: [['piedra', 3270, 34], ['piedra', 3500, 34]],
            pinchos: [], rodillos: [], charcos: [], agua: [],
            banderas: [{ x: 1320, y: 390 }, { x: 3010, y: 390 }],
            huecos: [[600, 380, true], [1360, 300, false], [2380, 64, true], [3660, 64, true]],
            letreros: [
                [520, 390, ['¡salta el', 'barranco!']],
                [1990, 390, ['lee el ritmo', 'de la roca']],
                [3150, 390, ['¡mira', 'arriba!']],
                [4180, 250, ['cueva grande', '→']]
            ],
            estrellas: [
                // tramo 1: arco de 5 en la bajada de la plataforma alta
                [1048, 222], [1060, 212], [1072, 213], [1082, 226], [1094, 252],
                // extra tramo 1: 2 en los escalones de las colinas
                [200, 306], [350, 256],
                // tramo 2: 2 sobre el puente y 3 en la repisa secreta de abajo
                [1435, 360], [1565, 360],
                [1485, 408], [1515, 406], [1545, 408],
                // tramo 3: arco sobre el primer lancero y 5 alrededor de los lanzarrocas
                [1750, 330], [1800, 310], [1850, 330],
                [2040, 340], [2140, 340], [2240, 340],
                [2412, 330], [2520, 344],
                // tramo 4: 5 en la cuevita
                [3250, 304], [3290, 304], [3400, 266], [3440, 266], [3480, 266],
                // tramo 5: 5 en la ladera y el atrio
                [3760, 320], [3900, 280], [4040, 240], [4180, 224], [4230, 224]
            ],
            estrellasGrandes: [[3620, 356]] // secreto tras los cristales al fondo de la cuevita
        },
        {
            // Nivel 3 (Mundo 1 del diseño): El Acantilado al Atardecer.
            // Salida de la cueva con saltarines · cornisa con casco y lancero al vacío ·
            // lanzadardos frente a frente · bajada con rodillo y bandera 2 · subida a la torre ·
            // puerta de la torre del Saltarín Mayor (meta).
            nombre: 'El Acantilado al Atardecer', tema: 'acantilado', ancho: 4680,
            spawn: { x: 60, y: 390 }, meta: { x: 4520, y: 237 },
            acantilado: true, sinCueva: true, bocaTorre: true, caidaY: 500,
            jefe: 'saltarin', jefeAviso: 'De la torre sale un boing gigante: te espera el Saltarín Mayor.',
            solidos: [
                // tramo 1: salida de la cueva (0..560) y paso sobre el hoyo de pinchos
                [0, 390, 560, 60],
                [600, 345, 90, 16],
                [720, 315, 90, 16],
                // tramo 2: orilla con bandera 1 y cornisa sobre el vacío
                [760, 390, 260, 60],
                [1060, 360, 80, 16],
                [1180, 335, 130, 16],
                [1350, 360, 80, 16],
                // tramo 2/3: roca del lancero (que cae al vacío si lo lías)
                [1430, 390, 400, 60],
                // tramo 3: plataforma larga del lanzadardos y paso a la arena de los saltarines
                [1870, 365, 300, 16],
                [2210, 340, 90, 16],
                [2310, 390, 500, 60],
                // tramo 4: paso del hoyo de pinchos y meseta del rodillo
                [2845, 350, 80, 16],
                [2940, 390, 560, 60],
                // tramo 5: subida a la torre (plataformas escalonadas sobre el acantilado)
                [3540, 348, 110, 16],
                [3700, 310, 110, 16],
                [3850, 270, 120, 16],
                [4010, 250, 90, 16],
                // tramo 6: atrio y puerta de la torre del Saltarín Mayor (meta)
                [4120, 250, 520, 200]
            ],
            enemigos: [
                ['jumper', 230, 390],
                ['jumper', 490, 390],
                ['spikes', 1245, 335, { dir: -1 }],
                ['spear', 1700, 390, { dir: -1 }],
                ['dart', 2120, 365, { dir: -1 }],
                ['jumper', 2550, 390],
                ['dart', 2720, 390, { dir: -1 }],
                ['thrower', 3755, 310],
                ['jumper', 4230, 250],
                ['dart', 4390, 250, { dir: -1 }]
            ],
            trampas: [], pinchos: [],
            rodillos: [[3000, 390, 3000, 3460, 1]],
            charcos: [], agua: [],
            banderas: [{ x: 990, y: 390 }, { x: 2975, y: 390 }],
            huecos: [[560, 190, true], [1020, 410, false], [1830, 480, false], [2810, 130, true], [3500, 620, false]],
            letreros: [
                [320, 390, ['¡no saltes', 'cerca de él!']],
                [1930, 365, ['¿dardos?', 'aplástate ↓']],
                [3070, 390, ['¡corre!']],
                [4160, 250, ['torre del', 'Saltarín →']]
            ],
            estrellas: [
                // tramo 1: 5 en la salida y el primer hoyo
                [150, 364], [230, 364], [630, 310], [765, 280], [860, 364],
                // tramo 2: 5 en la cornisa y sobre el lancero
                [1100, 325], [1245, 300], [1390, 325], [1710, 330], [1790, 330],
                // tramo 3: 5 en la plataforma del lanzadardos y la arena
                [1950, 330], [2255, 305], [2430, 364], [2520, 364], [2620, 364],
                // tramo 4: 5 en el paso de pinchos y la meseta del rodillo
                [2870, 310], [3020, 364], [3120, 364], [3220, 364], [3320, 364],
                // tramo 5: 5 en la subida a la torre
                [3595, 310], [3755, 275], [3910, 235], [4055, 215], [4180, 222],
                // tramo 6: 5 en el atrio de la torre
                [4260, 222], [4330, 222], [4410, 222], [4520, 222], [4580, 222]
            ],
            estrellasGrandes: [[1605, 352]] // secreto en la roca del lancero
        },
        {
            // Nivel 4 (Mundo 2 · Nivel 1 del documento): El Bosque Sombrío.
            // Noche, ácido, honguito de esporas, lianas columpio y rescate de Brisa en su jaula de ramas.
            // Tramos: 1 entrada (ácido y casco) · 2 raíces y ruta alta (bandera 1 + secreto) ·
            // 3 el honguito (3 hongos, charco y saltarín) · 4 las lianas (bandera 2, liana de práctica,
            // charco grande con dos lianas y lanzadardos) · 5 claro de Brisa (jaula sobre el ácido) ·
            // 6 boca de la cueva del ácido (meta).
            nombre: 'El Bosque Sombrío', tema: 'bosque', ancho: 6120,
            spawn: { x: 60, y: 390 }, meta: { x: 6020, y: 377 },
            sinCueva: true, bocaAcido: true, caidaY: 500,
            solidos: [
                // tramo 1: entrada al bosque (0..880) con dos charcos y el casco
                [0, 390, 880, 60],
                // tramo 2: raíces (936..2066): raíz grande con bandera 1 y ruta alta con secreto
                [936, 390, 1130, 60],
                [996, 344, 120, 16],
                [1160, 302, 220, 16],
                [1420, 256, 84, 16],
                [1540, 214, 84, 16],
                [1670, 174, 90, 16],
                [1790, 134, 100, 14],
                [1930, 212, 90, 16],
                [1846, 272, 34, 118],   // tronco contra el que se estrella el lancero
                // tramo 3: el honguito (2120..3200) con una raíz opcional
                [2120, 390, 1080, 60],
                [2440, 336, 110, 16],
                // tramo 4: las lianas (3260..4400): rama ancha con bandera 2, liana de práctica,
                // charco grande (4140..4360) con dos lianas encadenadas y rama del lanzadardos
                [3260, 390, 1140, 60],
                [3290, 344, 190, 16],
                [4400, 336, 130, 16],
                // tramo 5: claro de Brisa (4560..5460): ramas para subir a la cuerda de la jaula
                [4560, 390, 900, 60],
                [4600, 346, 80, 16],
                [4700, 304, 80, 16],
                [4800, 260, 80, 16],
                [4890, 212, 100, 16],
                [4830, 344, 190, 16],
                // tramo 6: boca de la cueva del ácido (meta)
                [5520, 390, 600, 60]
            ],
            enemigos: [
                ['spikes', 600, 390, { minX: 520, maxX: 685 }],
                ['spear', 1980, 390, { minX: 1890, maxX: 2040, dir: -1 }],
                ['jumper', 3070, 390],
                ['dart', 4465, 336, { dir: -1 }]
            ],
            trampas: [], pinchos: [], rodillos: [],
            charcos: [[430, 390, 44], [770, 390, 52], [2720, 390, 64], [4250, 390, 220], [4950, 390, 150]],
            agua: [],
            hongos: [[2320, 390, 1.0], [2620, 390, 1.4], [2960, 390, 1.0]],
            lianas: [[3640, 205], [4180, 205], [4310, 205]],
            rescate: { x: 4990, y: 284 },
            banderas: [{ x: 1300, y: 302 }, { x: 3350, y: 344 }],
            huecos: [[880, 56, false], [2066, 54, false], [3200, 60, false], [4400, 30, false], [4530, 30, false], [5460, 60, false]],
            letreros: [
                [250, 390, ['¡no toques', 'lo morado!']],
                [2180, 390, ['las esporas', 'dan sueño']],
                [3430, 344, ['salta y', 'agárrate →']],
                [5560, 390, ['cueva del', 'ácido →']]
            ],
            estrellas: [
                // tramo 1 (5)
                [140, 364], [300, 322], [445, 334], [650, 318], [820, 364],
                // tramo 2 (5)
                [1056, 306], [1300, 264], [1582, 176], [1715, 136], [1975, 174],
                // tramo 3 (5)
                [2200, 364], [2360, 364], [2495, 300], [2720, 326], [3010, 364],
                // tramo 4 (5)
                [3370, 302], [3575, 272], [3705, 272], [3860, 350], [3990, 340],
                // tramo 5 (5)
                [4640, 308], [4740, 266], [4840, 222], [4940, 174], [5120, 340],
                // tramo 6 (5)
                [5570, 356], [5690, 336], [5810, 320], [5930, 340], [6040, 326]
            ],
            estrellasGrandes: [[1840, 100]]
        },
        {
            // Nivel 5 (Mundo 2 · Nivel 2 del documento): La Cueva de la Marea Ácida.
            // Interior de cueva morada con cristales; la marea sube (4 s), se queda (2 s) y baja (4 s).
            // Tramos: 1 entrada con la marea T1 bajo un puente seguro · 2 estalactitas, bandera 1,
            // lanzarrocas con roca-puente sobre el lago y repisa secreta para el planeo de Brisa ·
            // 3 paso de la marea T2 y cadena de 4 plataformas que se hunden (Saltarín en la del medio) ·
            // 4 sala de la marea alta y rápida (3/1,5/3 s) con repisas de refugio y bandera 2 ·
            // 5 compuerta: marea T4, 3 plataformas que se hunden y lanzadardos · 6 compuerta del ácido (meta).
            nombre: 'La Cueva de la Marea Ácida', tema: 'marea', ancho: 6900,
            spawn: { x: 60, y: 390 }, meta: { x: 6580, y: 377 },
            sinCueva: true, bocaCompuerta: true, caidaY: 500,
            solidos: [
                // tramo 1: entrada a la cueva y puente sobre la primera marea (T1)
                [0, 390, 660, 60],
                [660, 346, 70, 16],
                [740, 302, 430, 16],
                // tramo 2: repisas de las estalactitas con la bandera 1 y la repisa alta secreta (planeo)
                [1200, 390, 560, 60],
                [1280, 346, 90, 16],
                [1400, 302, 130, 16],
                [1580, 262, 90, 16],
                [1810, 300, 100, 16],
                // tramo 2: orilla del lanzarrocas (la roca puede caer al lago y hacer de puente)
                [1820, 390, 706, 60],
                // tramo 3: paso de la marea T2 con dos plataformas bajas (visibles con la marea baja)
                [2570, 352, 76, 14],
                [2706, 352, 76, 14],
                // tramo 3: orilla de la cadena de plataformas que se hunden
                [2820, 390, 420, 60],
                // tramo 4: sala de la marea alta T3 con repisas de refugio (bandera 2 en la primera)
                [3830, 390, 460, 60],
                [4310, 350, 70, 14],
                [4420, 306, 70, 14],
                [4520, 266, 120, 16],
                [4680, 310, 70, 14],
                [4790, 352, 130, 16],
                // tramo 5: orilla de la compuerta, plataforma fija entre las que se hunden y tramo 6 (meta)
                [4980, 390, 420, 60],
                [5676, 330, 76, 14],
                [5920, 390, 760, 60]
            ],
            enemigos: [
                ['thrower', 2010, 390],
                ['jumper', 3602, 360],
                ['spear', 4850, 352, { minX: 4810, maxX: 4900, dir: -1 }],
                ['dart', 6000, 390, { dir: -1 }]
            ],
            trampas: [['estalactita', 1330, 34], ['estalactita', 1520, 34], ['estalactita', 1700, 34], ['estalactita', 2050, 34], ['estalactita', 2340, 34]],
            pinchos: [], rodillos: [],
            charcos: [], agua: [],
            hongos: [[1235, 390, 1.0], [2960, 390, 1.4], [4605, 266, 1.0]],
            lianas: [],
            mareas: [
                { x0: 750, x1: 1150, yBaja: 444, yAlta: 330, subida: 4, alta: 2, bajada: 4, reposo: 1.5 },
                { x0: 2526, x1: 2820, yBaja: 444, yAlta: 336, subida: 4, alta: 2, bajada: 4, reposo: 1.2, retraso: 1.5 },
                { x0: 4290, x1: 4980, yBaja: 446, yAlta: 290, subida: 3, alta: 1.5, bajada: 3, reposo: 1.5, retraso: 2.0 },
                { x0: 5400, x1: 5920, yBaja: 452, yAlta: 340, subida: 4, alta: 1.5, bajada: 4, reposo: 2.0, retraso: 1.0 }
            ],
            hundibles: [[3290, 360, 88], [3424, 360, 88], [3558, 360, 88, true], [3692, 360, 88], [5430, 376, 84], [5552, 376, 84], [5796, 376, 84]],
            lagos: [[1760, 1820, 430], [3240, 3830, 432]],
            bancos: [[800, 408, 76], [900, 400, 70], [1000, 406, 70]],
            banderas: [{ x: 1460, y: 302 }, { x: 4575, y: 266 }],
            huecos: [[1760, 60, false], [3240, 590, false], [5400, 520, false]],
            letreros: [
                [170, 390, ['¡el ácido', 'respira!']],
                [1876, 390, ['roca va,', 'roca viene']],
                [2860, 390, ['¡no te', 'quedes quieto!']],
                [3860, 390, ['marea alta:', 'busca refugio']],
                [5060, 390, ['compuerta', 'del ácido →']]
            ],
            estrellas: [
                // tramo 1 (5)
                [140, 364], [400, 330], [690, 310], [960, 268], [1110, 264],
                // tramo 2 (6): repisas, ruta alta de Brisa y orilla
                [1325, 308], [1490, 262], [1625, 224], [1745, 225], [1910, 352], [2230, 330],
                // tramo 3 (6): marea T2, orilla y cadena de plataformas
                [2610, 314], [2750, 314], [3060, 330], [3334, 322], [3602, 322], [3736, 322],
                // tramo 4 (5): marea alta, refugio y repisa baja
                [4345, 310], [4460, 266], [4580, 228], [4715, 272], [4850, 312],
                // tramo 5 (4): plataformas que se hunden de la compuerta
                [5472, 334], [5594, 334], [5714, 304], [5838, 334],
                // tramo 6 (4): atrio de la compuerta
                [6110, 356], [6230, 330], [6340, 318], [6460, 334]
            ],
            estrellasGrandes: [[1860, 262]]
        },
        {
            // Nivel 6 (Mundo 2 · Nivel 3 del documento): El Lago de Ácido.
            // Caverna enorme con el lago morado ocupando media pantalla y cristales gigantes como islas.
            // Tramos: 1 orilla del lago (casco, hongo, primera plataforma que se hunde) · 2 las balsas
            // (bandera 1, balsa 1 con secreto debajo, balsa 2 ante el lanzadardos) · 3 isla de los honguitos
            // (3 hongos desfasados, saltarín, liana y roca flotante) · 4 la corriente (bandera 2, balsa-río,
            // lancero) · 5 la válvula y Ruperto (válvula 1 baja el lago y descubre la islita; válvula 2
            // opcional para las últimas estrellas) · 6 puente de roca a la isla del Guardián (meta).
            nombre: 'El Lago de Ácido', tema: 'lago', ancho: 6700,
            spawn: { x: 60, y: 390 }, meta: { x: 6450, y: 307 },
            sinCueva: true, bocaGuardian: true, caidaY: 500,
            jefe: 'guardian', jefeAviso: 'El lago ruge y una silueta enorme despierta: te espera el Guardián del Ácido.',
            solidos: [
                // tramo 1: orilla del lago (0..760), escalones de cristal y primera plataforma que se hunde
                [0, 390, 760, 60],
                [760, 348, 70, 16],
                [840, 310, 90, 16],
                [960, 320, 90, 14],
                [1190, 320, 100, 14],
                // tramo 2: isla de cristal con bandera 1 (I1), repisa secreta, isla I2 y orilla del lanzadardos (I3)
                [1310, 320, 170, 14],
                [1730, 360, 80, 14],
                [1820, 320, 110, 14],
                [2420, 320, 150, 14],
                // tramo 3: isla de los honguitos (I4) y roca flotante (R) tras la liana
                [2600, 320, 500, 14],
                [3340, 320, 100, 14],
                // tramo 4: isla alta con bandera 2 (I5), rocas del río (R1, R2), orilla del lancero (I6) e I7
                [3470, 300, 140, 14],
                [3970, 320, 80, 14],
                [4270, 320, 80, 14],
                [4690, 320, 140, 14],
                [4860, 320, 150, 14],
                // tramo 5: isla de la válvula 1 (I8), islita de Ruperto (Irup), plataforma baja (LowC) e isla de la válvula 2 (I10)
                [5040, 320, 200, 14],
                [5470, 352, 110, 14],
                [5580, 394, 80, 14],
                [5620, 320, 160, 14],
                // tramo 6: puente de roca (M1) e isla del Guardián (G6, meta)
                [5810, 320, 170, 14],
                [6010, 320, 520, 14]
            ],
            enemigos: [
                ['spikes', 560, 390, { minX: 480, maxX: 690, dir: -1 }],
                ['dart', 2510, 320, { dir: -1 }],
                ['jumper', 2875, 320],
                ['spear', 4760, 320, { minX: 4700, maxX: 4800, dir: -1 }]
            ],
            trampas: [], pinchos: [], rodillos: [], charcos: [], agua: [],
            hongos: [[250, 390, 1.0], [2710, 320, 0.3], [2820, 320, 1.45], [2930, 320, 2.6], [3575, 300, 1.0]],
            lianas: [[3170, 205]],
            balsas: [[0, 320, 90, 1510, 1700, 55, 'vaiven'], [0, 320, 90, 2040, 2300, 70, 'vaiven'], [0, 320, 90, 3640, 4560, 60, 'vaiven']],
            valvulas: [[5140, 298, 1], [5700, 298, 2]],
            lago: { x0: 940, x1: 6010, yIni: 330, y1: 372, y2: 414 },
            ruperto: { x: 5525, y: 352 },
            corrientes: [[3640, 4680, 140, 450, 70]],
            hundibles: [[1080, 320, 80], [1950, 320, 70], [3230, 320, 80], [5260, 326, 90], [5380, 336, 70]],
            banderas: [{ x: 1380, y: 320 }, { x: 3520, y: 300 }],
            huecos: [],
            letreros: [
                [170, 390, ['¡el lago', 'no se toca!']],
                [1440, 320, ['¡súbete', 'y espera!']],
                [5090, 320, ['¡cáele', 'encima!']],
                [5652, 320, ['válvula 2', 'opcional']]
            ],
            estrellas: [
                // tramo 1 (5)
                [140, 364], [400, 330], [790, 312], [1005, 282], [1240, 282],
                // tramo 2 (5)
                [1380, 282], [1620, 282], [1875, 282], [2170, 282], [2500, 282],
                // tramo 3 (5)
                [2650, 282], [2880, 282], [3040, 282], [3270, 282], [3390, 282],
                // tramo 4 (5)
                [3505, 258], [4010, 282], [4310, 282], [4720, 282], [4905, 282],
                // tramo 5 (5)
                [5080, 282], [5305, 290], [5485, 318], [5596, 358], [5612, 358],
                // tramo 6 (5)
                [5860, 282], [6060, 282], [6200, 262], [6320, 282], [6420, 262]
            ],
            estrellasGrandes: [[1770, 324]]
        },
        {
            // Nivel 7 (Mundo 3 · Nivel 1 del documento): El Camino a la Fortaleza.
            // Amanecer dorado rumbo a la fortaleza de madera del Capitán.
            // Tramos: 1 salida de la cueva (casco, charquito que quedó de la cueva, rama secreta) ·
            // 2 puentes colgantes (bandera 1, tablas frágiles y ruta baja con honguito y 4 estrellas) ·
            // 3 las dos paredes de dardos (el lanzadardos arriba te hace la escalera con sus dardos clavados) ·
            // 4 las redes trampa (bandera 2; la 1.ª sola, luego con lanzadardos y saltarín) ·
            // 5 claro de Tula (rebotes en su caparazón para cortar las 3 cuerdas de la red grande) ·
            // 6 atrio de la fortaleza (meta: puerta con banderas piratas).
            nombre: 'El Camino a la Fortaleza', tema: 'amanecer', ancho: 6500,
            spawn: { x: 60, y: 390 }, meta: { x: 6210, y: 377 },
            sinCueva: true, bocaFortaleza: true, caidaY: 500,
            solidos: [
                // tramo 1: salida de la cueva (0..820) y rama alta secreta
                [0, 390, 820, 60],
                [600, 344, 70, 14],
                [700, 302, 70, 14],
                [810, 264, 80, 14],
                // tramo 2: escalón, isla de la bandera 1, orilla R1 y escalón de la ruta baja
                [820, 346, 70, 16],
                [930, 300, 100, 16],
                [1430, 300, 130, 16],
                [1400, 352, 70, 14],
                // ruta baja bajo el puente colgante (honguito y 4 estrellas)
                [1060, 390, 330, 60],
                // tramo 3: suelo de las paredes de dardos (G2 y G3), pared 1, repisa del 2.º lanzadardos, pared 2
                [1590, 390, 994, 60],
                [2180, 318, 36, 72],
                [2640, 390, 860, 60],
                [2900, 318, 90, 14],
                [3120, 318, 110, 72],
                [3260, 240, 36, 150],
                // tramo 4: claro de las redes (G4), viga que corta los dardos y repisa del lanzadardos
                [3540, 390, 1100, 60],
                [3890, 308, 24, 40],
                [4380, 348, 100, 14],
                // tramo 5: claro de Tula (G5) y tramo 6: atrio de la fortaleza (G6, meta)
                [4680, 390, 900, 60],
                [5620, 390, 700, 60]
            ],
            enemigos: [
                ['spikes', 560, 390, { minX: 480, maxX: 700, dir: -1 }],
                ['spear', 1800, 390, { dir: -1, minX: 1680, maxX: 1900 }],
                ['dart', 1960, 390, { dir: 1 }],       // pared de dardos 1 (dardo a 371 -> escalón en la pared)
                ['dart', 2800, 390, { dir: 1 }],       // pared de dardos 2, escalón bajo (371)
                ['dart', 2960, 318, { dir: 1 }],       // pared de dardos 2, escalón alto (299)
                ['jumper', 4135, 390],
                ['dart', 4420, 348, { dir: -1 }],      // redes 2 y 3 (dardo a 329)
                ['dart', 4720, 390, { dir: 1 }]        // claro de Tula (dardo a 371)
            ],
            trampas: [], pinchos: [], rodillos: [],
            charcos: [[360, 390, 48]],
            agua: [],
            hongos: [[1200, 390, 1.0]],
            lianas: [],
            puente: [[1030, 300, 40], [1070, 300, 40], [1110, 300, 40], [1150, 300, 40], [1190, 300, 40], [1230, 300, 40], [1270, 300, 40], [1310, 300, 40], [1350, 300, 40], [1390, 300, 40]],
            redes: [[3770, 348], [4010, 348], [4240, 348]],
            tula: { x: 5030, y: 390, puntoX: 4880 },
            banderas: [{ x: 960, y: 300 }, { x: 3610, y: 390 }],
            huecos: [[820, 570, false], [2584, 56, false], [4640, 40, false]],
            letreros: [
                [150, 390, ['¡alto! territorio', 'del Capitán']],
                [2020, 390, ['¡que te haga', 'la escalera!']],
                [3552, 390, ['¡redes!', 'no te pares']],
                [4760, 390, ['el caparazón', 'rebota dardos']],
                [5710, 390, ['fortaleza', 'del Capitán →']]
            ],
            estrellas: [
                // tramo 1 (5)
                [140, 364], [300, 352], [520, 320], [690, 360], [780, 330],
                // tramo 2 (7): puente, islas y ruta baja
                [870, 314], [985, 264], [1150, 270],
                [1085, 356], [1160, 356], [1280, 340], [1350, 356],
                // tramo 3 (6): paredes de dardos
                [1700, 356], [2198, 282], [2945, 282], [3175, 282], [3278, 204], [3410, 356],
                // tramo 4 (5): redes
                [3600, 356], [3950, 336], [4125, 336], [4440, 310], [4560, 356],
                // tramo 5 (4): claro de Tula
                [4760, 320], [4950, 340], [5130, 340], [5300, 356],
                // tramo 6 (3): atrio de la fortaleza
                [5700, 356], [5920, 332], [6120, 356]
            ],
            estrellasGrandes: [[850, 228]]
        },
        {
            // Nivel 8 (Mundo 3 · Nivel 2 del documento): El Interior de la Fortaleza.
            // Tramos: 1 entrada con antorchas (primer vigía y barril) · 2 galería de catapultas
            // (bandera 1 y dos vigías) · 3 pared de dardos (escalón clavado y bandera 2 en lo alto) ·
            // 4 redes y pasillo con charco (3 redes y vigía) · 5 bodega con estantes y dos vigías ·
            // 6 salida a las torres (meta: puerta interior hacia Las Torres y el Tejado).
            nombre: 'El Interior de la Fortaleza', tema: 'fortaleza', ancho: 6000,
            spawn: { x: 60, y: 390 }, meta: { x: 5720, y: 377 },
            sinCueva: true, bocaTorres: true, caidaY: 500,
            solidos: [
                // tramo 1: entrada (0..900) y escalones de cajas
                [0, 390, 900, 60],
                [180, 340, 110, 16],
                [430, 296, 110, 16],
                [700, 340, 100, 16],
                // tramo 2: galería de catapultas (960..2120)
                [960, 390, 540, 60],
                [1080, 332, 110, 16],
                [1300, 300, 130, 16],
                [1560, 390, 560, 60],
                [1840, 362, 90, 16],
                // tramo 3: pared de dardos (2180..3060)
                [2180, 390, 880, 60],
                [2500, 318, 36, 72],
                // tramo 4: redes y pasillo (3120..4280)
                [3120, 390, 1160, 60],
                // tramo 5 y 6: bodega y salida a las torres (4340..6000)
                [4340, 390, 1660, 60],
                [4450, 332, 120, 16],
                [4620, 286, 110, 16],
                [4870, 332, 130, 16],
                [5030, 280, 100, 16]
            ],
            enemigos: [
                ['dart', 2240, 390, { dir: 1 }],     // pared de dardos (dardo a 371 -> escalón)
                ['spear', 5450, 390, { dir: -1, minX: 5300, maxX: 5620 }]
            ],
            vigias: [
                [840, 390, { dir: -1 }],
                [1460, 390, { dir: -1 }],
                [2050, 390, { dir: -1 }],
                [2940, 390, { dir: -1 }],
                [4230, 390, { dir: -1 }],
                [5150, 390, { dir: -1 }]
            ],
            trampas: [], pinchos: [], rodillos: [],
            charcos: [[3500, 390, 46]],
            agua: [],
            hongos: [], lianas: [], puente: [],
            redes: [[3360, 348], [3640, 348], [3920, 348]],
            banderas: [{ x: 1380, y: 300 }, { x: 2518, y: 318 }],
            huecos: [[900, 60, false], [1500, 60, false], [2120, 60, false], [3060, 60, false], [4280, 60, false]],
            letreros: [
                [90, 390, ['interior de la', 'fortaleza']],
                [560, 390, ['¡barriles!', 'salta o rebota']],
                [2195, 390, ['escalón de', 'dardos →']],
                [3140, 390, ['¡redes!', 'no te pares']],
                [4370, 390, ['bodega', 'del Capitán']],
                [5460, 390, ['a las torres →']]
            ],
            estrellas: [
                // tramo 1 (5)
                [120, 364], [235, 312], [485, 268], [750, 308], [860, 350],
                // tramo 2 (7)
                [1000, 356], [1135, 300], [1340, 268], [1430, 360], [1680, 356], [1880, 330], [2010, 356],
                // tramo 3 (6): pared de dardos
                [2205, 356], [2335, 356], [2518, 282], [2590, 356], [2760, 356], [2915, 330],
                // tramo 4 (5): redes y pasillo
                [3170, 356], [3430, 330], [3700, 356], [3990, 330], [4230, 356],
                // tramo 5 (4): bodega
                [4400, 356], [4520, 300], [4690, 254], [4930, 300],
                // tramo 6 (3): salida a las torres
                [5080, 248], [5350, 356], [5560, 356]
            ],
            estrellasGrandes: [[4675, 236]]
        },
        {
            // Nivel 9 (Mundo 3 · Nivel 3 del documento): Las Torres y el Tejado.
            // Tramos: 1 azotea baja (primer hueco con ráfaga de viento) · 2 campanario y tejas sueltas
            // (puente de tejas frágiles, bandera 1 y vigía) · 3 torre del reloj (lanzadardos, lancero y
            // ráfaga en el hueco) · 4 tejado inclinado (2 redes, casco y puente de tejas) · 5 azotea alta
            // (bandera 2, vigía y ráfaga) · 6 tejado del Capitán (rutas altas al secreto, lancero y
            // trampilla hacia la arena del Capitán).
            nombre: 'Las Torres y el Tejado', tema: 'tejado', ancho: 6600,
            spawn: { x: 60, y: 390 }, meta: { x: 6400, y: 377 },
            sinCueva: true, caidaY: 500,
            solidos: [
                // tramo 1: azotea baja (0..900)
                [0, 390, 900, 60],
                [200, 340, 110, 16],
                [360, 296, 110, 16],
                [690, 336, 100, 16],
                // tramo 2: campanario (960..2300) con 5 tejas frágiles en 1330..1510
                [960, 390, 370, 60],
                [1010, 332, 110, 16],
                [1160, 282, 110, 16],
                [1510, 390, 300, 60],
                [1580, 330, 120, 16],
                [1760, 280, 110, 16],
                [1870, 390, 430, 60],
                // tramo 3: torre del reloj (2360..3600)
                [2360, 390, 360, 60],
                [2480, 332, 110, 16],
                [2640, 282, 110, 16],
                [2790, 390, 370, 60],
                [2880, 330, 110, 16],
                [3040, 280, 110, 16],
                [3220, 390, 380, 60],
                // tramo 4: tejado inclinado (3660..4820) con 5 tejas frágiles en 3960..4140
                [3660, 390, 300, 60],
                [4140, 390, 320, 60],
                [4520, 390, 300, 60],
                // tramo 5: azotea alta (4880..5560)
                [4880, 390, 320, 60],
                [5020, 332, 110, 16],
                [5260, 390, 300, 60],
                // tramo 6: tejado del Capitán (5620..6600)
                [5620, 390, 980, 60],
                [5700, 330, 110, 16],
                [5870, 282, 110, 16],
                [6030, 236, 120, 14]
            ],
            enemigos: [
                ['dart', 2520, 390, { dir: -1 }],
                ['spear', 2950, 390, { dir: -1, minX: 2860, maxX: 3120 }],
                ['spikes', 3880, 390, { minX: 3820, maxX: 3935, dir: -1 }],
                ['spear', 6000, 390, { dir: -1, minX: 5840, maxX: 6260 }]
            ],
            vigias: [
                [2060, 390, { dir: -1 }],
                [4280, 390, { dir: -1 }],
                [5050, 390, { dir: -1 }]
            ],
            trampas: [], pinchos: [], rodillos: [],
            charcos: [], agua: [], hongos: [], lianas: [],
            puente: [
                [1330, 390, 36], [1366, 390, 36], [1402, 390, 36], [1438, 390, 36], [1474, 390, 36],
                [3960, 390, 36], [3996, 390, 36], [4032, 390, 36], [4068, 390, 36], [4104, 390, 36]
            ],
            redes: [[3340, 348], [3780, 348]],
            rafagas: [
                [770, 960, 150, 415, -1, 0],
                [2600, 2830, 150, 415, -1, 0.4],
                [4380, 4560, 150, 415, -1, 0.2],
                [5100, 5300, 150, 415, -1, 0.5]
            ],
            banderas: [{ x: 1200, y: 282 }, { x: 5310, y: 390 }],
            huecos: [
                [900, 60, false], [1330, 180, false], [1810, 60, false], [2300, 60, false], [2720, 70, false],
                [3160, 60, false], [3600, 60, false], [3960, 180, false], [4460, 60, false], [4820, 60, false],
                [5200, 60, false], [5560, 60, false]
            ],
            letreros: [
                [90, 390, ['las torres', 'del Capitán']],
                [600, 390, ['viento:', '¡salta en calma!']],
                [1270, 390, ['¡tejas sueltas!', 'no te pares']],
                [2830, 390, ['viento en', 'la torre →']],
                [5400, 390, ['azotea', 'del Capitán']],
                [5660, 390, ['tejado del', 'Capitán →']]
            ],
            estrellas: [
                // tramo 1 (5)
                [130, 364], [255, 308], [415, 264], [740, 304], [862, 352],
                // tramo 2 (6)
                [1015, 300], [1230, 250], [1355, 360], [1560, 356], [1640, 300], [1795, 248],
                // tramo 3 (6)
                [2410, 356], [2530, 304], [2690, 254], [2860, 356], [2930, 300], [3090, 250],
                // tramo 4 (5)
                [3710, 356], [3850, 356], [4010, 356], [4230, 356], [4420, 356],
                // tramo 5 (3)
                [4920, 356], [5060, 300], [5330, 356],
                // tramo 6 (5)
                [5750, 300], [5850, 356], [5925, 250], [6090, 204], [6300, 356]
            ],
            estrellasGrandes: [[6090, 168]]
        },
        {
            nombre: 'Cueva luminosa', tema: 'cueva', ancho: 2200,
            spawn: { x: 60, y: 390 }, meta: { x: 2030, y: 287 },
            solidos: [
                [0, 390, 2200, 60],
                [100, 340, 140, 16],
                [300, 285, 120, 16],
                [480, 230, 130, 16],
                [680, 290, 110, 16],
                [850, 310, 26, 80],
                [930, 250, 120, 16],
                [1110, 300, 110, 16],
                [1280, 245, 130, 16],
                [1490, 285, 120, 16],
                [1650, 300, 26, 90],
                [1740, 250, 130, 16],
                [1930, 300, 200, 16]
            ],
            enemigos: [
                ['spear', 360, 285], ['spear', 735, 290], ['spikes', 990, 250], ['thrower', 1230, 390],
                ['dart', 1350, 245, { dir: -1 }], ['spikes', 1550, 285], ['jumper', 1805, 250]
            ],
            trampas: [
                ['estalactita', 555, 34], ['estalactita', 760, 34], ['estalactita', 1200, 34],
                ['estalactita', 1570, 34], ['estalactita', 1960, 34],
                ['piedra', 360, 34], ['piedra', 1810, 34]
            ],
            pinchos: [[620, 390, 0.4], [1040, 390, 1.1], [1800, 390, 0.7]],
            rodillos: [[470, 390, 420, 560, 1], [1550, 390, 1480, 1620, -1]],
            charcos: [[220, 390], [1400, 390], [2040, 390]]
        },
        {
            nombre: 'Ruinas del atardecer', tema: 'atardecer', ancho: 2600,
            spawn: { x: 60, y: 390 }, meta: { x: 2395, y: 287 },
            bocaCapitan: true,
            jefe: 'capitan', jefeAviso: 'En las ruinas del atardecer te espera el Capitán Cerbatana.',
            solidos: [
                [0, 390, 2600, 60],
                [110, 340, 130, 16],
                [300, 290, 120, 16],
                [480, 235, 120, 16],
                [660, 290, 130, 16],
                [840, 300, 26, 90],
                [920, 245, 130, 16],
                [1110, 290, 120, 16],
                [1280, 235, 110, 16],
                [1450, 290, 140, 16],
                [1660, 310, 26, 80],
                [1740, 250, 130, 16],
                [1930, 300, 120, 16],
                [2110, 245, 120, 16],
                [2290, 300, 210, 16]
            ],
            enemigos: [
                ['spear', 360, 290], ['spikes', 725, 290], ['thrower', 1150, 390], ['dart', 1170, 290, { dir: -1 }],
                ['spear', 1335, 235], ['spikes', 1520, 290], ['jumper', 1805, 250], ['thrower', 2065, 390],
                ['dart', 2210, 390, { dir: -1 }]
            ],
            trampas: [
                ['estalactita', 540, 34], ['estalactita', 990, 34], ['estalactita', 1350, 34],
                ['estalactita', 1990, 34], ['estalactita', 2170, 34],
                ['piedra', 350, 34], ['piedra', 1780, 34]
            ],
            pinchos: [[780, 390, 0.3], [1240, 390, 1.2], [1800, 390, 0.8]],
            rodillos: [[530, 390, 440, 620, 1], [1570, 390, 1500, 1640, -1]],
            charcos: [[980, 390], [1420, 390], [2360, 390]]
        }
    ];
    let nivelIdx = 0;
    let nivel = NIVELES[0];
    let SOLIDOS = nivel.solidos, MAP_W = nivel.ancho, SPAWN = nivel.spawn, META = nivel.meta;
    window.__nj = () => ({ x: p.x, y: p.y, vx: p.vx, vy: p.vy, facing: p.facing, onGround: p.onGround, coyote: p.coyote, cam: cam.x, nivel: nivelIdx + 1, ganado });
    window.__njIr = (x, y) => { p = createPlayer(x, y, personaje); p.onGround = false; p.coyote = 0; };
    // salta directo a un nivel (útil para probar mapas desde la consola): __njNivel(2)
    window.__njNivel = (i) => cargarNivel(Math.max(0, Math.min(NIVELES.length - 1, i - 1)));
    window.__njEstado = () => ({
        nivel: nivelIdx + 1, estrellas: estrellasRecogidas, totalEstrellas: estrellas.length,
        secreto: estrellaGrandeRecogida, banderas: banderasActivas.slice(),
        checkpoint: { x: checkpoint.x, y: checkpoint.y }, lives, intentos, ganado, tiempo,
        ganadoT: Math.round(ganadoT * 100) / 100, resultadoVisible: resultadoVisible(), nuevoRecord,
        botonesResultado: {
            siguiente: botonesResultado.siguiente ? { ...botonesResultado.siguiente } : null,
            repetir: botonesResultado.repetir ? { ...botonesResultado.repetir } : null
        },
        dormido: sleepT > 0, sleepT, colgando: lianaActual ? lianas.indexOf(lianaActual) : -1,
        brisa: brisaRescatada,
        jaula: jaula ? { estado: jaula.estado, x: jaula.x, y: jaula.y } : null,
        lianas: lianas.map((l) => ({ x: Math.round(puntoLiana(l).x), y: Math.round(puntoLiana(l).y), estado: l.estado })),
        hongos: hongos.map((h) => ({ x: h.x, y: h.y, infla: h.infla, nube: h.nube ? { x: Math.round(h.nube.x), y: Math.round(h.nube.y), r: Math.round(h.nube.r) } : null })),
        personaje, brisaDesbloqueada: brisaDesbloqueada(), rupertoDesbloqueada: rupertoDesbloqueada(), tulaDesbloqueada: tulaDesbloqueada(),
        lengua: lenguaRuperto ? { estado: lenguaRuperto.estado, ax: Math.round(lenguaRuperto.ax), ay: Math.round(lenguaRuperto.ay), largo: Math.round(lenguaRuperto.largo * 10) / 10, theta: Math.round(lenguaRuperto.theta * 100) / 100, omega: Math.round(lenguaRuperto.omega * 100) / 100, enfriar: Math.round(lenguaRuperto.enfriar * 100) / 100 } : null,
        mareas: mareasNivel.map((m) => ({ fase: m.fase, nivel: Math.round(m.nivel * 10) / 10, progreso: Math.round(m.progreso * 100) / 100 })),
        hundibles: hundibles.map((pl) => ({ x: pl.x, y: Math.round(pl.y * 10) / 10, y0: pl.y0, estado: pl.estado, dy: Math.round(pl.dy * 10) / 10 })),
        lago: lago ? { nivel: Math.round(lago.nivel * 10) / 10, objetivo: lago.objetivo, bajo: lago.nivel > lago.yIni + 1 } : null,
        valvulas: valvulas.map((v) => ({ x: v.x, estado: v.estado })),
        balsas: balsas.map((b) => ({ x: Math.round(b.x * 10) / 10, y: b.y, tipo: b.tipo })),
        ruperto: rupertoRescatado,
        redes: redes.map((r) => ({ x: r.x, y: r.y, estado: r.estado })), colgadoRed: redActual ? redes.indexOf(redActual) : -1,
        tula: tulaRescate ? { estado: tulaRescate.estado, rebotes: tulaRescate.rebotes } : null, tulaRescatada,
        vigias: vigias.map((v) => ({ x: v.x, y: v.y, estado: v.estado, dir: v.dir })),
        barriles: barriles.map((b) => ({ x: Math.round(b.x), y: b.y, dir: b.dir, rebotado: b.rebotado })),
        rafagas: rafagas.map((r) => ({ x0: r.x0, x1: r.x1, estado: r.estado, t: Math.round(r.t * 100) / 100 })),
        dardos: enemies.flatMap((e) => e.darts.map((d) => ({ x: Math.round(d.x), y: Math.round(d.y), stuck: Boolean(d.stuck) })))
    });

    // borde superior exclusivo: los pies en y = sy pisan la plataforma sin bloquear el movimiento horizontal
    const solidAt = (x, y) => SOLIDOS.some(([sx, sy, sw, sh]) =>
        x >= sx && x <= sx + sw && y > sy && y <= sy + sh);
    const indicePlataforma = (x, y) => SOLIDOS.findIndex(([sx, sy, sw, sh]) =>
        x >= sx && x <= sx + sw && y >= sy - 1 && y <= sy + sh);
    // Nuevas mecánicas: tablas frágiles, rocas asentadas y dardos clavados también son sólidos.
    const solidConRocas = (x, y) => solidAt(x, y) || rockPlatformAt(enemies, x, y);
    const solidParedesRocas = (x, y) => solidConRocas(x, y) || rockWallAt(enemies, x, y);
    const solidConAyudas = (x, y) => solidConRocas(x, y) || dartPlatformAt(enemies, x, y) || solidAtTablas(tablas, x, y) || solidNudo(jaula, x, y) || solidHundibles(hundibles, x, y) || solidBalsas(balsas, x, y) || solidValvulas(valvulas, x, y);

    // Bloques estilo Minecraft: 0 cesped, 1 tierra, 2 piedra, 3 madera, 4 tronco, 5 hojas
    const bloquesImg = new Image();
    bloquesImg.src = 'bloques.png';
    // Slime protagonista: 10 paletas (filas) x 9 frames de 48x48 (columnas: idle 0-1, correr 2-5, salto 6, caída 7, dash 8)
    const slimeImg = new Image();
    slimeImg.src = 'slime.png';
    // Mismo orden que las filas de slime.png (ver generar_slime.py)
    const PALETAS = [
        { nombre: 'Verde', principal: 'rgb(127,201,74)', trail: '126,220,138' },
        { nombre: 'Azul', principal: 'rgb(74,166,224)', trail: '126,196,240' },
        { nombre: 'Rosa', principal: 'rgb(235,120,170)', trail: '245,150,190' },
        { nombre: 'Naranja', principal: 'rgb(245,145,52)', trail: '255,180,90' },
        { nombre: 'Morado', principal: 'rgb(164,112,224)', trail: '190,140,240' },
        { nombre: 'Rojo', principal: 'rgb(232,78,72)', trail: '240,110,100' },
        { nombre: 'Amarillo', principal: 'rgb(240,208,64)', trail: '250,225,110' },
        { nombre: 'Turquesa', principal: 'rgb(64,204,190)', trail: '100,230,215' },
        { nombre: 'Blanco', principal: 'rgb(232,236,244)', trail: '240,242,250' },
        { nombre: 'Negro', principal: 'rgb(62,66,82)', trail: '110,116,140' }
    ];
    let paletaIdx = 0;
    try {
        const guardada = localStorage.getItem('slime-color');
        const i = PALETAS.findIndex((p) => p.nombre === guardada);
        if (i >= 0) paletaIdx = i;
    } catch (e) { /* sin localStorage */ }
    const botonesColor = [];
    function marcarBotonColor() {
        botonesColor.forEach((b, j) => {
            b.classList.toggle('activo', j === paletaIdx);
            b.setAttribute('aria-pressed', j === paletaIdx ? 'true' : 'false');
        });
    }
    function elegirPaleta(i) {
        paletaIdx = (i + PALETAS.length) % PALETAS.length;
        try { localStorage.setItem('slime-color', PALETAS[paletaIdx].nombre); } catch (e) { /* sin localStorage */ }
        marcarBotonColor();
        Sonido.checkpoint();
    }
    const contColores = document.getElementById('colores');
    if (contColores) {
        const etiqueta = document.createElement('span');
        etiqueta.textContent = 'Color:';
        contColores.appendChild(etiqueta);
        PALETAS.forEach((pal, i) => {
            const b = document.createElement('button');
            b.type = 'button';
            b.title = pal.nombre;
            b.setAttribute('aria-label', `Color ${pal.nombre}`);
            b.style.background = pal.principal;
            b.addEventListener('click', () => elegirPaleta(i));
            contColores.appendChild(b);
            botonesColor.push(b);
        });
        marcarBotonColor();
    }
    // Enemigos: 14 frames de 48x48 (ver generar_enemigos.py)
    const enemigosImg = new Image();
    enemigosImg.src = 'enemigos.png';
    const ENEMIGO_BASE = { spear: 0, spikes: 6, thrower: 8, jumper: 11, dart: 14 };
    // Trampas: hojas de 48x48 (ver generar_trampas.py)
    const trampasImg = new Image();
    trampasImg.src = 'trampas.png';
    const pinchosImg = new Image();
    pinchosImg.src = 'pinchos.png';
    const rodilloImg = new Image();
    rodilloImg.src = 'rodillo.png';
    const acidoImg = new Image();
    acidoImg.src = 'acido.png';
    // Estrellas coleccionables (32x32, 6 frames) y estrella grande secreta (48x48, 4 frames)
    const estrellaImg = new Image();
    estrellaImg.src = 'estrella.png';
    const estrellaGrandeImg = new Image();
    estrellaGrandeImg.src = 'estrella_grande.png';
    // Decoración con props originales de la granja: [ruta, x, y, tamaño]
    const PROPS = [
        ['../props/arbol.png', 24, 326, 64],
        ['../props/barril.png', 200, 313, 32],
        ['../props/caja.png', 420, 253, 32],
        ['../props/pozo.png', 700, 326, 64]
    ].map(([src, x, y, size]) => { const img = new Image(); img.src = src; return { img, x, y, size }; });
    // Brisa, la murciélaga: 10 frames de 48x48 (ver generar_brisa.py)
    const brisaImg = new Image();
    brisaImg.src = 'brisa.png';
    // Ruperto (12 frames) y Tula (13 frames), hojas de 48x48 (ver generar_ruperto.py / generar_tula.py)
    const rupertoImg = new Image();
    rupertoImg.src = 'ruperto.png';
    const tulaImg = new Image();
    tulaImg.src = 'tula.png';
    // Vigía con catapulta (6 frames de 48x48) y barril rodante (8 frames de 32x32) (ver generar_vigia.py)
    const vigiaImg = new Image();
    vigiaImg.src = 'vigia.png';
    const barrilImg = new Image();
    barrilImg.src = 'barril.png';
    // Cueva pintada una vez como fondo del tramo final (se integra con cueva.js)
    const cuevaImg = document.createElement('canvas');
    cuevaImg.width = W; cuevaImg.height = H;
    if (window.dibujarCueva) window.dibujarCueva(cuevaImg.getContext('2d'), W, H);

    // Protagonistas seleccionables: Slime, Brisa (rescate en El Bosque Sombrío), Ruperto (El Lago de Ácido) y Tula (El Camino a la Fortaleza).
    const CLAVE_BRISA = 'slime-brisa';
    const CLAVE_RUPERTO = 'slime-ruperto';
    const CLAVE_TULA = 'slime-tula';
    const CLAVE_PERSONAJE = 'slime-personaje';
    const brisaDesbloqueada = () => { try { return localStorage.getItem(CLAVE_BRISA) === '1'; } catch (e) { return false; } };
    const rupertoDesbloqueada = () => { try { return localStorage.getItem(CLAVE_RUPERTO) === '1'; } catch (e) { return false; } };
    const tulaDesbloqueada = () => { try { return localStorage.getItem(CLAVE_TULA) === '1'; } catch (e) { return false; } };
    let personaje = 'slime', brisaForzadaURL = false, rupertoForzadaURL = false, tulaForzadaURL = false;
    try {
        const g = localStorage.getItem(CLAVE_PERSONAJE);
        if (g === 'brisa' && brisaDesbloqueada()) personaje = 'brisa';
        else if (g === 'ruperto' && rupertoDesbloqueada()) personaje = 'ruperto';
        else if (g === 'tula' && tulaDesbloqueada()) personaje = 'tula';
    } catch (e) { /* sin localStorage */ }
    {
        const mp = location.search.match(/[?&]personaje=(brisa|ruperto|tula|slime)/);
        if (mp) {
            personaje = mp[1];
            if (mp[1] === 'brisa') brisaForzadaURL = true;
            if (mp[1] === 'ruperto') rupertoForzadaURL = true;
            if (mp[1] === 'tula') tulaForzadaURL = true;
        }
    }
    const puedeUsarBrisa = () => brisaDesbloqueada() || brisaForzadaURL;
    const puedeUsarRuperto = () => rupertoDesbloqueada() || rupertoForzadaURL;
    const puedeUsarTula = () => tulaDesbloqueada() || tulaForzadaURL;
    const NOMBRES_PERSONAJE = { slime: 'Slime', brisa: 'Brisa', ruperto: 'Ruperto', tula: 'Tula' };
    const puedeUsar = (k) => k === 'slime' || (k === 'brisa' && puedeUsarBrisa()) || (k === 'ruperto' && puedeUsarRuperto()) || (k === 'tula' && puedeUsarTula());
    const botonesPersonaje = {};
    function marcarBotonesPersonaje() {
        for (const k of ['slime', 'brisa', 'ruperto', 'tula']) {
            const b = botonesPersonaje[k];
            if (!b) continue;
            b.classList.toggle('activo', personaje === k);
            b.setAttribute('aria-pressed', personaje === k ? 'true' : 'false');
            b.disabled = !puedeUsar(k);
            if (k === 'brisa') b.title = puedeUsarBrisa() ? 'Brisa, la murciélaga planeadora (P)' : 'Rescata a Brisa en El Bosque Sombrío para jugar con ella';
            else if (k === 'ruperto') b.title = puedeUsarRuperto() ? 'Ruperto, la rana de lengua-gancho (E) (P)' : 'Rescata a Ruperto en El Lago de Ácido para jugar con él';
            else if (k === 'tula') b.title = puedeUsarTula() ? 'Tula, la tortuga del caparazón (P)' : 'Rescata a Tula en El Camino a la Fortaleza para jugar con ella';
            else b.title = 'Slime, el equilibrado (P)';
        }
    }
    function elegirPersonaje(nombre) {
        if (!puedeUsar(nombre)) return false;
        personaje = nombre;
        if (p) { p.personaje = personaje; p.squashed = false; }
        caparazonRebote = 0;
        if (lenguaRuperto) cancelarLengua(lenguaRuperto);
        lenguaPrev = false;
        try { localStorage.setItem(CLAVE_PERSONAJE, personaje); } catch (e) { /* sin localStorage */ }
        marcarBotonesPersonaje();
        return true;
    }
    const ORDEN_PERSONAJES = ['slime', 'brisa', 'ruperto', 'tula'];
    function siguientePersonaje() {
        const i = ORDEN_PERSONAJES.indexOf(personaje);
        for (let k = 1; k <= ORDEN_PERSONAJES.length; k++) {
            const otro = ORDEN_PERSONAJES[(i + k) % ORDEN_PERSONAJES.length];
            if (puedeUsar(otro)) return otro;
        }
        return 'slime';
    }
    {
        const contP = document.getElementById('personajes');
        if (contP) {
            const etiquetaP = document.createElement('span');
            etiquetaP.textContent = 'Personaje:';
            contP.appendChild(etiquetaP);
            for (const [k, texto] of [['slime', 'Slime'], ['brisa', 'Brisa'], ['ruperto', 'Ruperto'], ['tula', 'Tula']]) {
                const b = document.createElement('button');
                b.type = 'button'; b.textContent = texto; b.dataset.personaje = k;
                b.addEventListener('click', () => { b.blur(); if (elegirPersonaje(k)) Sonido.checkpoint(); });
                contP.appendChild(b); botonesPersonaje[k] = b;
            }
            marcarBotonesPersonaje();
        }
    }
    // El controlador usa (x, y) como pies del personaje.
    let p = createPlayer(SPAWN.x, SPAWN.y, personaje);
    let checkpoint = { ...SPAWN };
    const cam = { x: 0 };
    const keys = new Set();
    let dashFx = 0, dustFx = 0, shake = 0;
    const particles = [];
    const trail = [];
    let ganado = false, intentos = 1, tiempo = 0, finTimer = 0, saliendo = false;
    const PANEL_RESULTADO_RETARDO = 0.85, PANEL_RESULTADO_ENTRADA = 0.35, RECORD_MINIMO = 5.0;
    let ganadoT = 0, nuevoRecord = false, botonHover = null;
    let botonesResultado = { siguiente: null, repetir: null };
    // Enemigos y vidas
    function crearEnemigos() {
        return nivel.enemigos.map(([type, x, y, opts]) => createEnemy(type, x, y, opts));
    }
    function crearTrampas() {
        return nivel.trampas.map(([tipo, x, y]) => crearTrampa(x, y, tipo));
    }
    function crearPinchosSuelo() {
        return nivel.pinchos.map(([x, y, retraso]) => crearPinchos(x, y, retraso));
    }
    function crearRodillos() {
        return nivel.rodillos.map(([x, y, minX, maxX, dir]) => crearRodillo(x, y, { minX, maxX, dir }));
    }
    function crearCharcos() {
        return nivel.charcos.map(([x, y, ancho]) => crearCharco(x, y, ancho ? { ancho } : undefined));
    }
    function crearJaulaDeNivel() {
        const r = nivel.rescate;
        if (!r) return null;
        return crearJaula(r.x, r.y, { abierta: brisaRescatada, brisaX: r.brisaX, brisaY: r.brisaY });
    }
    function crearEstrellas() {
        return (nivel.estrellas || []).map(([x, y], i) => ({ x, y, fase: i, recogida: false }));
    }
    function crearEstrellasGrandes() {
        return (nivel.estrellasGrandes || []).map(([x, y], i) => ({ x, y, fase: i, recogida: false }));
    }
    let enemies = crearEnemigos();
    let tablas = crearTablas(nivel.puente);
    let trampas = crearTrampas();
    let pinchosSuelo = crearPinchosSuelo();
    let rodillos = crearRodillos();
    let charcos = crearCharcos();
    let estrellas = crearEstrellas();
    let estrellasGrandes = crearEstrellasGrandes();
    let hongos = crearHongos(nivel.hongos);
    let lianas = crearLianas(nivel.lianas);
    let brisaRescatada = false;
    let jaula = crearJaulaDeNivel();
    let sleepT = 0, lianaActual = null, lianaPrevJump = false;
    let lenguaRuperto = crearLengua(), lenguaPrev = false;
    let mareasNivel = crearMareas(nivel.mareas);
    let hundibles = crearHundibles(nivel.hundibles);
    let balsas = crearBalsas(nivel.balsas);
    let valvulas = crearValvulas(nivel.valvulas);
    let lago = nivel.lago ? crearLago(nivel.lago) : null;
    let corrientes = crearCorrientes(nivel.corrientes);
    let rupertoRescatado = false;
    let redes = crearRedes(nivel.redes);
    let redActual = null, redOffset = 0;
    let vigias = crearVigias(nivel.vigias);
    let barriles = [];
    let rafagas = crearRafagas(nivel.rafagas);
    let tulaRescate = nivel.tula ? crearRescateTula(nivel.tula.x, nivel.tula.y, nivel.tula.puntoX) : null;
    let tulaRescatada = false;
    let planeabaAntes = false;
    let caparazonRebote = 0; // Tula: destello/rebote del caparazón al parar un dardo, roca o embestida
    let estrellasRecogidas = 0, estrellaGrandeRecogida = false;
    let banderasActivas = (nivel.banderas || []).map(() => false);
    let lives = 3, invuln = 0;
    let tituloNivelT = 0, corazonesGolpe = 0, vidasHudPrev = 3;
    const TITULO_NIVEL_HOLD = 1.0, TITULO_NIVEL_FADE = 1.0;
    let ultimaPlataforma = 0, pasoDist = 0, pasoAlt = false;
    // mejores tiempos guardados por nivel
    let records = {};
    try {
        const raw = JSON.parse(localStorage.getItem('slime-records') || '{}') || {};
        for (const k of Object.keys(raw)) {
            const v = Number(raw[k]);
            // descarta récords imposibles (p. ej. de pruebas con teletransporte)
            if (Number.isFinite(v) && v >= RECORD_MINIMO) records[k] = v;
        }
    } catch (e) { records = {}; }
    const guardarRecords = () => {
        try {
            const limpio = {};
            for (const k of Object.keys(records)) {
                if (Number.isFinite(records[k]) && records[k] >= RECORD_MINIMO) limpio[k] = records[k];
            }
            localStorage.setItem('slime-records', JSON.stringify(limpio));
        } catch (e) { /* sin localStorage */ }
    };
    const resultadoVisible = () => ganado && ganadoT >= PANEL_RESULTADO_RETARDO;
    function accionSiguienteResultado() {
        if (!ganado || saliendo) return;
        if (nivel.jefe) {
            saliendo = true;
            if (esNivelFinal() && window.Progreso) window.Progreso.marcarFinalJefePendiente();
            location.href = urlJefeNivel(nivelIdx);
            return;
        }
        if (esNivelFinal()) { saliendo = true; location.href = 'final.html'; return; }
        siguienteNivel();
    }
    // squash & stretch: resorte que siempre vuelve a (1, 1)
    let sqX = 1, sqY = 1, sqVX = 0, sqVY = 0;
    const estirar = (x, y) => { sqX = x; sqY = y; sqVX = 0; sqVY = 0; };

    // Carga completa de un nivel (al avanzar o volver al inicio).
    function cargarNivel(i) {
        nivelIdx = i;
        nivel = NIVELES[i];
        if (window.Progreso) window.Progreso.registrarNivel(i + 1);
        SOLIDOS = nivel.solidos; MAP_W = nivel.ancho; SPAWN = nivel.spawn; META = nivel.meta;
        checkpoint = { ...SPAWN };
        p = createPlayer(SPAWN.x, SPAWN.y, personaje);
        enemies = crearEnemigos();
        tablas = crearTablas(nivel.puente);
        trampas = crearTrampas();
        pinchosSuelo = crearPinchosSuelo();
        rodillos = crearRodillos();
        charcos = crearCharcos();
        estrellas = crearEstrellas();
        estrellasGrandes = crearEstrellasGrandes();
        hongos = crearHongos(nivel.hongos);
        lianas = crearLianas(nivel.lianas);
        brisaRescatada = false;
        jaula = crearJaulaDeNivel();
        sleepT = 0; lianaActual = null; lianaPrevJump = false;
        lenguaRuperto = crearLengua(); lenguaPrev = false;
        mareasNivel = crearMareas(nivel.mareas);
        hundibles = crearHundibles(nivel.hundibles);
        balsas = crearBalsas(nivel.balsas);
        valvulas = crearValvulas(nivel.valvulas);
        lago = nivel.lago ? crearLago(nivel.lago) : null;
        corrientes = crearCorrientes(nivel.corrientes);
        rupertoRescatado = false;
        redes = crearRedes(nivel.redes);
        redActual = null; redOffset = 0;
        vigias = crearVigias(nivel.vigias);
        barriles = [];
        rafagas = crearRafagas(nivel.rafagas);
        tulaRescate = nivel.tula ? crearRescateTula(nivel.tula.x, nivel.tula.y, nivel.tula.puntoX) : null;
        tulaRescatada = false;
        planeabaAntes = false;
        caparazonRebote = 0;
        estrellasRecogidas = 0; estrellaGrandeRecogida = false;
        banderasActivas = (nivel.banderas || []).map(() => false);
        particles.length = 0; trail.length = 0;
        dashFx = 0; dustFx = 0; shake = 0; freeze = 0;
        sqX = sqY = 1; sqVX = sqVY = 0;
        pasoDist = 0; ultimaPlataforma = -1;
        lives = 3; invuln = 0; ganado = false; tiempo = 0; intentos = 1; finTimer = 0; saliendo = false;
        tituloNivelT = 0; corazonesGolpe = 0; vidasHudPrev = 3;
        ganadoT = 0; nuevoRecord = false; botonHover = null; botonesResultado = { siguiente: null, repetir: null };
        canvas.style.cursor = 'default';
        cam.x = 0;
        Sonido.nivelNuevo();
    }

    function siguienteNivel() {
        if (nivelIdx + 1 < NIVELES.length) cargarNivel(nivelIdx + 1);
        else cargarNivel(0);
    }

    // completo = reinicio del nivel actual con R; si no, reaparece en el último punto pisado.
    function reaparecer(completo) {
        if (completo) {
            checkpoint = { ...SPAWN };
            ganado = false; tiempo = 0; lives = 3; invuln = 0; finTimer = 0;
            tituloNivelT = 0; corazonesGolpe = 0; vidasHudPrev = 3;
            ganadoT = 0; nuevoRecord = false; botonHover = null; botonesResultado = { siguiente: null, repetir: null };
            canvas.style.cursor = 'default';
            cam.x = 0;
            // R reinicia el nivel: también estrellas y banderitas
            estrellas = crearEstrellas();
            estrellasGrandes = crearEstrellasGrandes();
            estrellasRecogidas = 0; estrellaGrandeRecogida = false;
            banderasActivas = (nivel.banderas || []).map(() => false);
            brisaRescatada = false;
            valvulas = crearValvulas(nivel.valvulas);
            lago = nivel.lago ? crearLago(nivel.lago) : null;
            rupertoRescatado = false;
            tulaRescate = nivel.tula ? crearRescateTula(nivel.tula.x, nivel.tula.y, nivel.tula.puntoX) : null;
            tulaRescatada = false;
        } else {
            invuln = 1;
        }
        p = createPlayer(checkpoint.x, checkpoint.y, personaje);
        enemies = crearEnemigos();
        tablas = crearTablas(nivel.puente);
        trampas = crearTrampas();
        pinchosSuelo = crearPinchosSuelo();
        rodillos = crearRodillos();
        charcos = crearCharcos();
        hongos = crearHongos(nivel.hongos);
        lianas = crearLianas(nivel.lianas);
        jaula = crearJaulaDeNivel();
        sleepT = 0; lianaActual = null; lianaPrevJump = false;
        lenguaRuperto = crearLengua(); lenguaPrev = false;
        mareasNivel = crearMareas(nivel.mareas);
        hundibles = crearHundibles(nivel.hundibles);
        balsas = crearBalsas(nivel.balsas);
        corrientes = crearCorrientes(nivel.corrientes);
        redes = crearRedes(nivel.redes);
        redActual = null; redOffset = 0;
        vigias = crearVigias(nivel.vigias);
        barriles = [];
        rafagas = crearRafagas(nivel.rafagas);
        planeabaAntes = false;
        caparazonRebote = 0;
        particles.length = 0; trail.length = 0;
        dashFx = 0; dustFx = 0; shake = 0; freeze = 0;
        sqX = sqY = 1; sqVX = sqVY = 0;
        pasoDist = 0; ultimaPlataforma = -1;
        if (completo) Sonido.reiniciar(); else Sonido.slimeReaparece();
        if (!completo) cam.x = camaraX(p.x, W, MAP_W);
        intentos += 1;
    }

    const jumpKeys = ['Space', 'KeyZ', 'ArrowUp'];
    addEventListener('keydown', (e) => {
        if (e.code === 'KeyM') { if (!e.repeat) Sonido.alternarSilencio(); return; }
        if (e.code === 'KeyC') { if (!e.repeat) elegirPaleta(paletaIdx + 1); return; }
        if (e.code === 'KeyP') { if (!e.repeat && elegirPersonaje(siguientePersonaje())) Sonido.checkpoint(); return; }
        if (e.code === 'Enter' || e.code === 'NumpadEnter') {
            if (!e.repeat && ganado && !saliendo) accionSiguienteResultado();
            return;
        }
        if (jumpKeys.includes(e.code) || ['KeyX', 'KeyR', 'ArrowLeft', 'ArrowRight', 'ArrowDown'].includes(e.code)) e.preventDefault();
        if (e.repeat) return;
        if (e.code === 'KeyR') reaparecer(true);
        keys.add(e.code);
    });
    addEventListener('keyup', (e) => keys.delete(e.code));
    // Si la ventana o la pestaña pierden el foco con teclas pulsadas, los keyup pueden perderse:
    // se limpia el teclado para que salto/dash no queden bloqueados al volver.
    addEventListener('blur', () => keys.clear());
    document.addEventListener('visibilitychange', () => { if (document.hidden) keys.clear(); });

    // Botones del panel de fin de nivel: se pueden pulsar con ratón/táctil; Enter y R siguen como atajos.
    function puntoCanvas(e) {
        const r = canvas.getBoundingClientRect();
        return { x: (e.clientX - r.left) * (W / r.width), y: (e.clientY - r.top) * (H / r.height) };
    }
    function dentroDeRect(r, pt) {
        return Boolean(r) && pt.x >= r.x && pt.x <= r.x + r.w && pt.y >= r.y && pt.y <= r.y + r.h;
    }
    canvas.addEventListener('mousemove', (e) => {
        if (!resultadoVisible()) { botonHover = null; canvas.style.cursor = 'default'; return; }
        const pt = puntoCanvas(e);
        botonHover = null;
        if (dentroDeRect(botonesResultado.siguiente, pt)) botonHover = 'siguiente';
        else if (dentroDeRect(botonesResultado.repetir, pt)) botonHover = 'repetir';
        canvas.style.cursor = botonHover ? 'pointer' : 'default';
    });
    canvas.addEventListener('mouseleave', () => { botonHover = null; canvas.style.cursor = 'default'; });
    canvas.addEventListener('click', (e) => {
        if (!resultadoVisible()) return;
        const pt = puntoCanvas(e);
        if (dentroDeRect(botonesResultado.siguiente, pt)) accionSiguienteResultado();
        else if (dentroDeRect(botonesResultado.repetir, pt)) reaparecer(true);
    });

    function update() {
        if (saliendo) return;
        const input = {
            left: keys.has('ArrowLeft') || keys.has('KeyA'),
            right: keys.has('ArrowRight') || keys.has('KeyD'),
            up: keys.has('ArrowUp') || keys.has('KeyW'),
            down: keys.has('ArrowDown') || keys.has('KeyS'),
            jump: keys.has('Space') || keys.has('KeyZ') || (personaje !== 'ruperto' && keys.has('ArrowUp')),
            dash: keys.has('KeyX'),
            lengua: keys.has('KeyE') || keys.has('KeyF')
        };
        const dt = C.DT;
        // Título grande de entrada al nivel y animación de corazones del HUD.
        if (tituloNivelT < TITULO_NIVEL_HOLD + TITULO_NIVEL_FADE + 1) tituloNivelT += dt;
        if (ganado) ganadoT += dt;
        if (corazonesGolpe > 0) corazonesGolpe = Math.max(0, corazonesGolpe - dt * 2.2);
        if (lives < vidasHudPrev) corazonesGolpe = 1;
        vidasHudPrev = lives;
        // --- Mundo 2 · El Bosque Sombrío: sueño del honguito, lianas columpio y jaula de Brisa ---
        if (sleepT > 0 && invuln > 0) sleepT = 0; // recibir daño te despierta
        if (sleepT > 0) {
            sleepT -= dt;
            if (sleepT <= 0) {
                sleepT = 0;
                if (Sonido.slimeDespierta) Sonido.slimeDespierta();
                for (let k = 0; k < 6; k++) particles.push({
                    x: p.x + (Math.random() - 0.5) * 16, y: p.y - 42, vx: (Math.random() - 0.5) * 44, vy: -24 - Math.random() * 30,
                    life: 0.4, color: '214,236,160'
                });
            }
        }
        const dormido = sleepT > 0;
        if (dormido && lenguaRuperto.estado === 'enganchado') { cancelarLengua(lenguaRuperto); lenguaRuperto.enfriar = 0.3; }
        const inputMov = dormido ? { left: false, right: false, up: false, down: false, jump: false, dash: false, lengua: false } : input;
        // lianas: las que no se usan se balancean solas
        for (const l of lianas) { if (l !== lianaActual) actualizarLiana(l, dt); }
        if (lianaActual && invuln > 0) {
            // un dardo (u otro daño) te suelta de la liana
            soltarLianaPorDano(lianaActual);
            lianaActual = null;
        }
        if (lianaActual) {
            const l = lianaActual;
            if (inputMov.jump && !lianaPrevJump) {
                // soltar el columpio con el impulso tangencial
                actualizarColgada(l, dt, inputMov);
                const vel = soltarLiana(l);
                p.vx = vel.vx; p.vy = vel.vy; p.prevJump = true; p.coyote = 0;
                lianaActual = null;
                if (Sonido.lianaSuelta) Sonido.lianaSuelta();
            } else {
                actualizarColgada(l, dt, inputMov);
                const c = cuerpoColgando(l);
                p.x = c.x; p.y = c.y; p.vx = 0; p.vy = 0; p.onGround = false; p.squashed = false;
                p.coyote = 0; p.dashes = C.MAX_DASHES; p.dashTime = 0;
                p.prevJump = Boolean(inputMov.jump); p.prevDash = Boolean(inputMov.dash);
                if (Math.abs(l.omega) > 0.6) p.facing = l.omega > 0 ? 1 : -1;
                lianaPrevJump = Boolean(inputMov.jump);
            }
        }
        // redes trampa: si te atrapan quedas colgado ~2 s y puedes mecerte a izquierda/derecha
        if (!redActual && !dormido) {
            for (const red of redes) {
                if (tocaRed(red, p)) {
                    atraparRed(red);
                    redActual = red;
                    redOffset = Math.max(-FORT.RED_MEce, Math.min(FORT.RED_MEce, p.x - red.x));
                    p.x = red.x + redOffset; p.y = red.y; p.vx = 0; p.vy = 0; p.onGround = false; p.squashed = false; p.dashes = C.MAX_DASHES; p.dashTime = 0;
                    if (Sonido.redAtrapa) Sonido.redAtrapa();
                    break;
                }
            }
        }
        if (redActual) {
            const red = redActual;
            if (inputMov.left) redOffset = Math.max(-FORT.RED_MEce, redOffset - 70 * dt);
            if (inputMov.right) redOffset = Math.min(FORT.RED_MEce, redOffset + 70 * dt);
            p.x = red.x + redOffset;
            p.y = red.y + Math.sin(tiempo * 9) * 2;
            p.vx = 0; p.vy = 0; p.onGround = false; p.squashed = false; p.coyote = 0;
        }
        // balsas: se mueven solas y llevan consigo al jugador que va encima
        let balsaPisada = null;
        for (const b of balsas) { if (dePieEnBalsa(b, p)) balsaPisada = b; }
        actualizarBalsas(balsas, dt);
        if (balsaPisada && !lianaActual) p.x += balsaPisada.x - balsaPisada.xAntes;
        const antesGround = p.onGround;
        const antesDash = p.dashTime;
        const vyAntes = p.vy;
        // Ruperto: lengua-gancho (E/F). Se engancha a techos/paredes dentro del alcance y se columpia;
        // soltar E o saltar suelta con la velocidad tangencial (el salto añade un pequeño impulso).
        actualizarLengua(lenguaRuperto, dt);
        let colgandoLengua = false;
        if (personaje === 'ruperto' && !dormido && !redActual && !lianaActual) {
            if (lenguaRuperto.estado === 'enganchado') {
                const salta = Boolean(inputMov.jump) && !p.prevJump;
                if (invuln > 0) {
                    cancelarLengua(lenguaRuperto);
                    lenguaRuperto.enfriar = 0.3;
                    p.prevJump = Boolean(inputMov.jump);
                } else if (!inputMov.lengua || salta) {
                    const vel = soltarLengua(lenguaRuperto, { jump: salta });
                    p.vx = vel.vx; p.vy = vel.vy; p.prevJump = Boolean(inputMov.jump); p.coyote = 0; p.onGround = false;
                    if (Sonido.lianaSuelta) Sonido.lianaSuelta();
                } else {
                    actualizarColgadaLengua(lenguaRuperto, dt, inputMov);
                    const c = cuerpoColgandoLengua(lenguaRuperto);
                    if (solidConAyudas(c.x, c.y) && !solidConAyudas(p.x, p.y)) {
                        // el columpio chocaría con el suelo o una plataforma: se suelta sin impulso
                        cancelarLengua(lenguaRuperto);
                        lenguaRuperto.enfriar = 0.25;
                        p.prevJump = Boolean(inputMov.jump);
                    } else {
                        p.x = c.x; p.y = c.y; p.vx = 0; p.vy = 0; p.onGround = false; p.squashed = false;
                        p.coyote = 0; p.dashes = C.MAX_DASHES; p.dashTime = 0;
                        p.prevJump = Boolean(inputMov.jump); p.prevDash = Boolean(inputMov.dash);
                        if (Math.abs(lenguaRuperto.omega) > 0.35) p.facing = lenguaRuperto.omega > 0 ? 1 : -1;
                        colgandoLengua = true;
                    }
                }
            } else if (inputMov.lengua && !lenguaPrev && lenguaRuperto.enfriar <= 0) {
                if (dispararLengua(lenguaRuperto, p, solidConAyudas, inputMov)) {
                    actualizarColgadaLengua(lenguaRuperto, dt, inputMov);
                    const c = cuerpoColgandoLengua(lenguaRuperto);
                    p.x = c.x; p.y = c.y; p.vx = 0; p.vy = 0; p.onGround = false; p.squashed = false;
                    p.coyote = 0; p.dashes = C.MAX_DASHES; p.dashTime = 0;
                    p.prevJump = Boolean(inputMov.jump); p.prevDash = Boolean(inputMov.dash);
                    colgandoLengua = true;
                    if (Sonido.lianaAgarra) Sonido.lianaAgarra();
                } else if (Sonido.lianaSuelta) {
                    Sonido.lianaSuelta();
                }
            }
        }
        lenguaPrev = Boolean(inputMov.lengua);
        if (!lianaActual && !redActual && !colgandoLengua) step(p, inputMov, solidConAyudas);
        // corriente del río: en el aire empuja hacia la derecha (a Brisa, que planea, la arrastra más)
        if (!p.onGround && !lianaActual && !redActual && !colgandoLengua) {
            for (const c of corrientes) if (dentroCorriente(c, p.x, p.y)) { p.x += c.vx * dt; break; }
        }
        // ráfagas de viento del tejado: avisan, barren la zona empujando en el aire y dan calma para saltar
        if (rafagas.length) {
            for (const ev of actualizarRafagas(rafagas, dt)) {
                const r = ev.rafaga;
                if (Math.abs((r.x0 + r.x1) / 2 - p.x) > 640) continue;
                if (ev.tipo === 'aviso') { if (Sonido.vientoAviso) Sonido.vientoAviso(); }
                else if (ev.tipo === 'racha') { if (Sonido.vientoRacha) Sonido.vientoRacha(); }
            }
            if (!p.onGround && !lianaActual && !redActual && !colgandoLengua) {
                const emp = empujeEn(rafagas, p.x, p.y - 16);
                if (emp) {
                    p.x += emp * dt;
                    if (Math.random() < 0.3) particles.push({
                        x: p.x - Math.sign(emp) * (10 + Math.random() * 16), y: p.y - 10 - Math.random() * 24,
                        vx: emp * 1.5, vy: (Math.random() - 0.5) * 20, life: 0.22, color: '236,244,255'
                    });
                }
            }
        }
        // agarrarse a una liana: en el aire, con las manos cerca del nudo
        if (!lianaActual && !redActual && !colgandoLengua && !dormido && !p.onGround) {
            for (const l of lianas) {
                if (puedeAgarrar(l, p)) {
                    agarrarLiana(l, p);
                    lianaActual = l;
                    lianaPrevJump = Boolean(inputMov.jump);
                    const c = cuerpoColgando(l);
                    p.x = c.x; p.y = c.y; p.vx = 0; p.vy = 0; p.onGround = false; p.dashes = C.MAX_DASHES; p.dashTime = 0;
                    if (Sonido.lianaAgarra) Sonido.lianaAgarra();
                    break;
                }
            }
        }
        // Brisa: planeo (mantener salto en el aire mientras cae) con su sonido y estela
        const planeando = personaje === 'brisa' && !p.onGround && p.vy > 1 && p.vy <= C.GLIDE_FALL + 1 && (keys.has('Space') || keys.has('KeyZ'));
        if (planeando && !planeabaAntes && Sonido.brisaPlaneo) Sonido.brisaPlaneo();
        if (planeando) particles.push({ x: p.x - p.facing * (10 + Math.random() * 8), y: p.y - 10 - Math.random() * 16, vx: -p.facing * 24, vy: 6, life: 0.2, color: '214,196,250' });
        planeabaAntes = planeando;
        // honguitos de esporas: aviso -> nube que duerme 1 s (sin quitar vida)
        for (const ev of actualizarHongos(hongos, dt)) {
            if (ev.tipo === 'aviso') { if (Sonido.hongoAviso) Sonido.hongoAviso(); }
            else if (ev.tipo === 'esporas') {
                if (Sonido.hongoEsporas) Sonido.hongoEsporas();
                for (let k = 0; k < 8; k++) particles.push({
                    x: ev.x + (Math.random() - 0.5) * 20, y: ev.y + (Math.random() - 0.5) * 16,
                    vx: (Math.random() - 0.5) * 60, vy: -12 - Math.random() * 30, life: 0.5 + Math.random() * 0.3, color: '212,238,150'
                });
            }
        }
        if (sleepT <= 0 && tocaEsporas(hongos, p)) {
            sleepT = BOSQUE.DORMIR;
            if (Sonido.slimeDuerme) Sonido.slimeDuerme();
            estirar(1.1, 0.88);
        }
        // jaula de Brisa: caer sobre el nudo con abajo pulsado rompe la cuerda
        if (jaula && tocaNudo(jaula, p, vyAntes)) {
            romperJaula(jaula);
            brisaRescatada = true;
            try { localStorage.setItem(CLAVE_BRISA, '1'); } catch (e) { /* sin localStorage */ }
            marcarBotonesPersonaje();
            shake = Math.max(shake, 6); freeze = Math.max(freeze, 3);
            if (Sonido.cuerdaRompe) Sonido.cuerdaRompe();
            if (Sonido.brisaRescate) Sonido.brisaRescate();
            for (let k = 0; k < 26; k++) particles.push({
                x: jaula.x + (Math.random() - 0.5) * 34, y: jaula.y + 44 + (Math.random() - 0.5) * 34,
                vx: (Math.random() - 0.5) * 190, vy: -30 - Math.random() * 130, life: 0.7 + Math.random() * 0.45,
                color: k % 2 ? '255,224,102' : '206,170,240'
            });
        }
        if (jaula) actualizarJaula(jaula, dt);
        // redes: cuando termina la colgada, suelta al jugador y se enfria antes de rearmarse
        for (const ev of actualizarRedes(redes, dt)) {
            if (ev.tipo === 'suelta' && redActual === ev.red) {
                redActual = null; redOffset = 0; p.vx = 0; p.vy = 0;
                if (Sonido.redSuelta) Sonido.redSuelta();
            }
        }
        // válvulas de práctica: caer encima con abajo las prensa, baja el lago y (la 1.ª) descubre a Ruperto
        for (const v of valvulas) {
            actualizarValvula(v, dt);
            if (tocaValvula(v, p, vyAntes)) {
                prensarValvula(v);
                shake = Math.max(shake, 6); freeze = Math.max(freeze, 3);
                if (Sonido.valvulaPrensa) Sonido.valvulaPrensa();
                if (lago && bajarLago(lago, v.paso) && Sonido.lagoBaja) Sonido.lagoBaja();
                for (let k = 0; k < 18; k++) particles.push({ x: v.x + (Math.random() - 0.5) * 34, y: v.y + Math.random() * 12, vx: (Math.random() - 0.5) * 130, vy: -30 - Math.random() * 90, life: 0.5 + Math.random() * 0.35, color: k % 2 ? '190,240,160' : '214,190,250' });
                if (v.paso === 1) { /* aparece la islita de Ruperto */ }
            }
        }
        if (lago) {
            actualizarLago(lago, dt);
            if (tocaLago(lago, p) && invuln <= 0) {
                lives -= 1; invuln = 1; shake = 5; freeze = 2;
                p.vx = (p.x < (lago.x0 + lago.x1) / 2 ? -1 : 1) * 110; p.vy = -195; estirar(1.25, 0.78);
                Sonido.slimeDano(); Sonido.acidoGolpe();
            }
        }
        // Ruperto: se le ve en su islita cuando el lago baja y se rescata al tocarlo
        if (lago && nivel.ruperto && !rupertoRescatado && secoEnLago(lago, nivel.ruperto.y) && Math.hypot(p.x - nivel.ruperto.x, p.y - (nivel.ruperto.y - 20)) < 32) {
            rupertoRescatado = true;
            try { localStorage.setItem(CLAVE_RUPERTO, '1'); } catch (e) { /* sin localStorage */ }
            marcarBotonesPersonaje();
            shake = Math.max(shake, 4); freeze = Math.max(freeze, 2);
            if (Sonido.rupertoRescate) Sonido.rupertoRescate();
            for (let k = 0; k < 24; k++) particles.push({ x: nivel.ruperto.x + (Math.random() - 0.5) * 30, y: nivel.ruperto.y - 24 + (Math.random() - 0.2) * 26, vx: (Math.random() - 0.5) * 170, vy: -40 - Math.random() * 110, life: 0.6 + Math.random() * 0.4, color: k % 2 ? '150,236,170' : '255,224,102' });
        }
        if (tulaRescate) actualizarTula(tulaRescate, dt);
        // tablas frágiles: crujen 0.5 s al pisarlas y se caen
        for (const ev of actualizarTablas(tablas, p, dt)) {
            if (ev.tipo === 'aviso') { if (Sonido.tablaCruje) Sonido.tablaCruje(); }
            else {
                if (Sonido.tablaCae) Sonido.tablaCae();
                shake = Math.max(shake, 2);
                for (let k = 0; k < 8; k++) particles.push({
                    x: ev.tabla.x + Math.random() * ev.tabla.w, y: ev.tabla.y + 2,
                    vx: (Math.random() - 0.5) * 120, vy: -Math.random() * 90,
                    life: 0.35 + Math.random() * 0.2, color: '196,150,96'
                });
            }
        }
        const usaBanderas = Array.isArray(nivel.banderas);
        // niveles con banderitas: el checkpoint solo cambia al tocar una bandera;
        // el resto: último sitio seguro pisado (solo suelo fijo: ni tablas ni rocas ni dardos)
        if (!usaBanderas && p.onGround && solidAt(p.x, p.y)) checkpoint = { x: p.x, y: p.y };
        if (usaBanderas) {
            nivel.banderas.forEach((b, i) => {
                if (!banderasActivas[i] && Math.abs(p.x - b.x) < 20 && Math.abs(p.y - b.y) < 12) {
                    banderasActivas[i] = true;
                    checkpoint = { x: b.x, y: b.y };
                    Sonido.checkpoint();
                    for (let k = 0; k < 10; k++) {
                        particles.push({
                            x: b.x + (Math.random() - 0.5) * 20, y: b.y - 42 - Math.random() * 16,
                            vx: (Math.random() - 0.5) * 80, vy: -30 - Math.random() * 60,
                            life: 0.5 + Math.random() * 0.2, color: '255,224,102'
                        });
                    }
                }
            });
        }

        // pasos del slime: cadencia y tono según camine o corra
        if (p.onGround && Math.abs(p.vx) > 12) {
            pasoDist += Math.abs(p.vx) * dt;
            const corriendo = Math.abs(p.vx) > 55;
            if (pasoDist >= (corriendo ? 34 : 24)) {
                pasoDist = 0; pasoAlt = !pasoAlt;
                Sonido.slimePaso(corriendo, pasoAlt);
            }
        } else if (p.onGround) pasoDist = 0;

        sqVX += ((1 - sqX) * 260 - sqVX * 18) * dt;
        sqVY += ((1 - sqY) * 260 - sqVY * 18) * dt;
        sqX += sqVX * dt; sqY += sqVY * dt;

        if (p.onGround && !antesGround) {
            dustFx = 0.25;
            shake = Math.min(7, 1.5 + Math.abs(vyAntes) / 30);
            const f = Math.min(1, Math.abs(vyAntes) / 170);
            estirar(1 + 0.35 * f, 1 - 0.3 * f);
            Sonido.slimeAterriza(f);
            // campanita suave al pisar una plataforma distinta (checkpoint nuevo; solo sin banderas)
            if (!usaBanderas) {
                const idx = indicePlataforma(p.x, p.y);
                if (idx !== -1 && idx !== ultimaPlataforma) {
                    if (ultimaPlataforma !== -1) Sonido.checkpoint();
                    ultimaPlataforma = idx;
                }
            }
            if (Math.abs(vyAntes) > 110) freeze = 2; // hit-stop en caída fuerte
        }
        if (p.dashTime > 0 && antesDash <= 0) {
            dashFx = 0.25;
            freeze = Math.max(freeze, 1); // micro pausa al arrancar el dash
            if (Math.abs(p.dashX) >= Math.abs(p.dashY)) estirar(1.35, 0.72);
            else estirar(0.75, 1.3);
            Sonido.slimeDash();
            for (let i = 0; i < 8; i++) particles.push({ x: p.x, y: p.y - 8, vx: (Math.random() - 0.5) * 120, vy: (Math.random() - 0.5) * 120, life: 0.3 });
        } else if (p.vy <= -200 && vyAntes > -200) {
            estirar(0.8, 1.22); // salto
            if (p.vy > -225) Sonido.slimeSaltoPared(); else Sonido.slimeSalto();
        }
        for (const q of particles) { q.x += q.vx / 30; q.y += q.vy / 30; q.life -= 1 / 30; }
        while (particles.length && particles[particles.length - 1].life <= 0) particles.pop();
        dustFx = Math.max(0, dustFx - 1 / 30);
        if (p.dashTime > 0 || Math.abs(p.vx) > 70 || Math.abs(p.vy) > 120) {
            const color = p.dashTime > 0 ? '255,224,102' : p.onGround ? PALETAS[paletaIdx].trail : '143,199,232';
            trail.push({ x: p.x, y: p.y, life: 0.22, color });
        }
        for (const t of trail) t.life -= 1 / 30;
        while (trail.length && trail[0].life <= 0) trail.shift();
        dashFx = Math.max(0, dashFx - 1 / 30);
        // enemigos y dano
        if (invuln > 0) invuln -= 1 / 30;
        caparazonRebote = Math.max(0, caparazonRebote - dt);
        // Tula en caparazón (abajo): los dardos, rocas y enemigos rebotan sin quitarle vida
        const enCaparazon = personaje === 'tula' && p.squashed && p.dashTime <= 0;
        const rebotaEnCaparazon = () => {
            caparazonRebote = 0.35; shake = Math.max(shake, 2);
            if (Sonido.tulaRebote) Sonido.tulaRebote();
            for (let k = 0; k < 6; k++) particles.push({ x: p.x, y: p.y - 14, vx: (Math.random() - 0.5) * 140, vy: -20 - Math.random() * 70, life: 0.3, color: k % 2 ? '255,236,170' : '196,150,96' });
        };
        for (const en of enemies) {
            if (!en.alive) continue;
            const estadoAntes = en.state;
            updateEnemy(en, p, C.DT, en.type === 'spear' ? solidParedesRocas : solidAt);
            // cada enemigo avisa con su propia voz lo que está a punto de hacer
            if (en.type === 'spear') {
                if (estadoAntes === 'patrol' && en.state === 'warn') Sonido.lanceroAviso();
                else if (estadoAntes === 'warn' && en.state === 'charge') Sonido.lanceroCarga();
                else if (estadoAntes === 'charge' && en.state === 'recover') {
                    Sonido.lanceroChoque(solidAt(en.x + en.dir * 14, en.y - 10));
                    Sonido.lanceroCansado();
                }
            } else if (en.type === 'thrower') {
                if (estadoAntes === 'idle' && en.state === 'aim') Sonido.rocaApuntar();
                else if (estadoAntes === 'aim' && en.state === 'reload') {
                    Sonido.rocaLanzar();
                    const ult = en.rocks[en.rocks.length - 1];
                    if (ult) Sonido.rocaVuelo(ult.T);
                }
            } else if (en.type === 'jumper') {
                if (estadoAntes === 'idle' && en.state === 'air') Sonido.saltarinSalto();
                else if (estadoAntes === 'air' && en.state === 'recover') Sonido.saltarinAterriza();
            } else if (en.type === 'dart') {
                if (estadoAntes === 'idle' && en.state === 'aim') Sonido.dardoAviso();
                else if (estadoAntes === 'aim' && en.state === 'shoot') Sonido.dardoDisparo();
            }
            // rocas que aterrizan y se asientan como plataforma temporal (las que golpean al jugador se marcan como golpeo)
            for (const r of en.rocks) {
                if (r.settled && !r._impactoSonado && !r.golpeo) { r._impactoSonado = true; Sonido.rocaImpacto(); }
            }
            // dardos que se clavan en paredes o plataformas dentro del mapa como escalón temporal
            for (const d of en.darts) {
                if (d.stuck && !d._impactoSonado && !d.golpeo && d.x > 0 && d.x < MAP_W) { d._impactoSonado = true; Sonido.dardoImpacto(); }
            }
            // pasos de patrulla, solo si el enemigo está cerca del jugador
            if (en.state === 'patrol' && en.prevX !== undefined && Math.abs(en.x - p.x) < 560) {
                en._paso = (en._paso || 0) + Math.abs(en.x - en.prevX);
                if (en._paso >= 24) {
                    en._paso = 0; en._alt = !en._alt;
                    if (en.type === 'spear') Sonido.lanceroPaso(en._alt);
                    else if (en.type === 'spikes') Sonido.picosPaso(en._alt);
                }
            }
            en.prevX = en.x;
            const res = touchResult(en, p, vyAntes);
            if (res === 'dash') { en.alive = false; en.rocks.length = 0; en.darts.length = 0; Sonido.impactoDash(); Sonido.derrotaEnemigo(en.type); shake = Math.max(shake, 3); freeze = Math.max(freeze, 1); estirar(1.25, 0.8); }
            else if (res === 'stomp') { en.alive = false; en.rocks.length = 0; en.darts.length = 0; Sonido.impactoPisa(); Sonido.derrotaEnemigo(en.type); p.vy = -180; shake = Math.max(shake, 3); estirar(1.25, 0.78); }
            else if (res === 'damage' && invuln <= 0) {
                if (enCaparazon) {
                    // la embestida del Lancero rebota y lo deja cansado
                    if (en.type === 'spear' && en.state === 'charge') { en.state = 'recover'; en.charging = false; en.timer = 0.8; }
                    rebotaEnCaparazon();
                } else {
                    lives -= 1; invuln = 1; shake = 6; freeze = 3; p.vx = (en.x > p.x ? -1 : 1) * 150; p.vy = -140; estirar(1.3, 0.72);
                    Sonido.slimeDano();
                    if (en.type === 'spikes') Sonido.picosPincho();
                }
            }
            for (const roca of en.rocks) {
                if (roca.settled) continue;
                if (Math.abs(roca.x - p.x) < 14 && Math.abs(roca.y - (p.y - 12)) < 16 && invuln <= 0) {
                    roca.alive = false; roca.golpeo = true;
                    if (enCaparazon) { rebotaEnCaparazon(); continue; }
                    lives -= 1; invuln = 1; shake = 6; freeze = 3; estirar(1.3, 0.72);
                    Sonido.rocaGolpe();
                    Sonido.slimeDano();
                }
            }
            for (const dardo of en.darts) {
                if (dardo.stuck) continue;
                // rescate de Tula: el dardo que rebota en su caparazón corta una cuerda si estás en el punto marcado
                if (tulaRescate && tulaRescate.estado === 'atrapada' && tocaCaparazon(tulaRescate, dardo)) {
                    dardo.alive = false;
                    if (Math.abs(p.x - tulaRescate.puntoX) <= 30) {
                        const abre = reboteEnTula(tulaRescate);
                        if (Sonido.tulaRebote) Sonido.tulaRebote();
                        shake = Math.max(shake, 3);
                        for (let k = 0; k < 10; k++) particles.push({ x: tulaRescate.x, y: tulaRescate.y - 32 - Math.random() * 18, vx: (Math.random() - 0.5) * 150, vy: -30 - Math.random() * 90, life: 0.45 + Math.random() * 0.25, color: k % 2 ? '196,150,96' : '255,224,102' });
                        if (abre) {
                            tulaRescatada = true;
                            try { localStorage.setItem('slime-tula', '1'); } catch (e) { /* sin localStorage */ }
                            if (Sonido.tulaRescate) Sonido.tulaRescate();
                            freeze = Math.max(freeze, 2); shake = Math.max(shake, 6);
                            for (let k = 0; k < 26; k++) particles.push({ x: tulaRescate.x + (Math.random() - 0.5) * 40, y: tulaRescate.y - 30 + (Math.random() - 0.5) * 30, vx: (Math.random() - 0.5) * 180, vy: -40 - Math.random() * 120, life: 0.6 + Math.random() * 0.4, color: k % 2 ? '150,236,170' : '255,224,102' });
                        }
                    }
                    continue;
                }
                // el caparazón de Tula es un poco más alto que el slime aplastado para parar dardos a media altura
                const altSlime = p.squashed ? (enCaparazon ? 26 : C.SQUASH_H) : C.HIT_H;
                if (Math.abs(dardo.x - p.x) < 14 && dardo.y >= p.y - altSlime && dardo.y <= p.y && invuln <= 0) {
                    dardo.alive = false; dardo.golpeo = true;
                    if (enCaparazon) { rebotaEnCaparazon(); continue; }
                    lives -= 1; invuln = 1; shake = 6; freeze = 3; estirar(1.3, 0.72);
                    p.vx = (dardo.vx > 0 ? 1 : -1) * 120; p.vy = -120;
                    Sonido.slimeDano();
                    Sonido.dardoGolpe();
                }
            }
        }
        // vigías con catapulta: avisan, lanzan un barril que rueda por el suelo y lo recargan
        for (const v of vigias) {
            if (v.estado === 'derrotado') continue;
            const ev = actualizarVigia(v, p, dt);
            if (ev) {
                if (ev.tipo === 'avisa') { if (Sonido.barrilAviso) Sonido.barrilAviso(); }
                else if (ev.tipo === 'lanza') {
                    barriles.push(crearBarril(v.x + v.dir * 22, v.y, v.dir));
                    if (Sonido.barrilLanza) Sonido.barrilLanza();
                }
            }
            if (Math.abs(v.x - p.x) < 20 && Math.abs(v.y - p.y) < 26) {
                if (p.dashTime > 0) {
                    derrotarVigia(v); Sonido.impactoDash(); Sonido.derrotaEnemigo('dart');
                    shake = Math.max(shake, 3); freeze = Math.max(freeze, 1); estirar(1.25, 0.8);
                    for (let k = 0; k < 10; k++) particles.push({ x: v.x, y: v.y - 16, vx: (Math.random() - 0.5) * 170, vy: -40 - Math.random() * 110, life: 0.4 + Math.random() * 0.25, color: k % 2 ? '196,150,96' : '128,138,152' });
                } else if (vyAntes > 0 && p.y - v.y < 12) {
                    derrotarVigia(v); Sonido.impactoPisa(); Sonido.derrotaEnemigo('dart');
                    p.vy = -180; shake = Math.max(shake, 3); estirar(1.25, 0.78);
                    for (let k = 0; k < 8; k++) particles.push({ x: v.x, y: v.y - 12, vx: (Math.random() - 0.5) * 150, vy: -30 - Math.random() * 90, life: 0.35 + Math.random() * 0.2, color: k % 2 ? '196,150,96' : '128,138,152' });
                } else if (!enCaparazon && invuln <= 0) {
                    lives -= 1; invuln = 1; shake = 6; freeze = 3; p.vx = (v.x > p.x ? -1 : 1) * 150; p.vy = -140; estirar(1.3, 0.72);
                    Sonido.slimeDano();
                }
            }
        }
        // barriles rodantes: dañan al tocarlos; el caparazón de Tula los hace rebotar
        for (const b of barriles) {
            if (b.estado !== 'rueda') continue;
            if (actualizarBarril(b, dt, solidAt) === 'rompe') {
                if (Sonido.barrilRompe) Sonido.barrilRompe();
                shake = Math.max(shake, 1.5);
                for (let k = 0; k < 7; k++) particles.push({ x: b.x, y: b.y - 10, vx: (Math.random() - 0.5) * 150, vy: -30 - Math.random() * 85, life: 0.35 + Math.random() * 0.2, color: k % 2 ? '196,150,96' : '118,78,48' });
                continue;
            }
            if (tocaBarril(b, p, enCaparazon ? 26 : C.HIT_H)) {
                if (enCaparazon) {
                    if (rebotarBarril(b)) rebotaEnCaparazon();
                } else if (invuln <= 0) {
                    b.estado = 'roto';
                    lives -= 1; invuln = 1; shake = 6; freeze = 3; estirar(1.3, 0.72);
                    p.vx = (b.vx > 0 ? 1 : -1) * 150; p.vy = -140;
                    Sonido.slimeDano();
                    if (Sonido.barrilRompe) Sonido.barrilRompe();
                    for (let k = 0; k < 8; k++) particles.push({ x: b.x, y: b.y - 10, vx: (Math.random() - 0.5) * 160, vy: -30 - Math.random() * 90, life: 0.35 + Math.random() * 0.2, color: k % 2 ? '196,150,96' : '118,78,48' });
                }
            }
        }
        if (barriles.length) barriles = barriles.filter((b) => b.estado === 'rueda');
        // trampas del techo: aviso temblando -> caída -> impacto -> rota -> reaparece
        for (const tr of trampas) {
            const estadoAntes = tr.state;
            const esPiedra = tr.tipo === 'piedra';
            actualizarTrampa(tr, p, dt, solidAt);
            if (estadoAntes === 'idle' && tr.state === 'shake') (esPiedra ? Sonido.piedraAviso : Sonido.trampaAviso)();
            else if (estadoAntes === 'shake' && tr.state === 'fall') (esPiedra ? Sonido.piedraCae : Sonido.trampaCae)();
            else if (estadoAntes === 'fall' && tr.state === 'impact') {
                (esPiedra ? Sonido.piedraImpacto : Sonido.trampaImpacto)();
                shake = Math.max(shake, esPiedra ? 5 : 4);
                for (let i = 0; i < 12; i++) {
                    particles.push({
                        x: tr.x + (Math.random() - 0.5) * 16, y: tr.y - 4,
                        vx: (Math.random() - 0.5) * 180, vy: -Math.random() * 150,
                        life: 0.4 + Math.random() * 0.2, color: esPiedra ? '196,202,212' : '176,186,204'
                    });
                }
            }
            if (tocaTrampa(tr, p) && invuln <= 0) {
                lives -= 1; invuln = 1; shake = 6; freeze = 3; p.vx = (p.x < tr.x ? -1 : 1) * 140; p.vy = -140; estirar(1.3, 0.72);
                Sonido.slimeDano();
                (esPiedra ? Sonido.piedraGolpe : Sonido.trampaGolpe)();
            }
        }
        // pinchos del suelo: ciclo oculto -> aviso -> activo -> recogiendo
        for (const pi of pinchosSuelo) {
            const estadoAntes = pi.state;
            actualizarPinchos(pi, dt);
            if (estadoAntes === 'oculto' && pi.state === 'aviso') Sonido.pinchosAviso();
            else if (estadoAntes === 'aviso' && pi.state === 'activo') Sonido.pinchosSalen();
            if (tocaPinchos(pi, p) && invuln <= 0) {
                lives -= 1; invuln = 1; shake = 6; freeze = 3; p.vx = (p.x < pi.x ? -1 : 1) * 130; p.vy = -170; estirar(1.3, 0.72);
                Sonido.slimeDano();
                Sonido.pinchosGolpe();
            }
        }
        // rodillos serrados: ruedan de un lado a otro de su plataforma
        for (const ro of rodillos) {
            const xAntes = ro.x;
            actualizarRodillo(ro, dt, solidAt);
            ro._paso = (ro._paso || 0) + Math.abs(ro.x - xAntes);
            if (ro._paso >= 32 && Math.abs(ro.x - p.x) < 520) { ro._paso = 0; Sonido.rodilloRodar(); }
            if (tocaRodillo(ro, p) && invuln <= 0) {
                lives -= 1; invuln = 1; shake = 6; freeze = 3; p.vx = ro.dir * 150; p.vy = -140; estirar(1.3, 0.72);
                Sonido.slimeDano();
                Sonido.rodilloGolpe();
            }
        }
        // charcos ácidos: dañan al tocarlos y burbujean
        for (const ch of charcos) {
            if (actualizarCharco(ch, dt) && Math.abs(ch.x - p.x) < 480) Sonido.acidoBurbuja();
            if (tocaCharco(ch, p) && invuln <= 0) {
                lives -= 1; invuln = 1; shake = 5; freeze = 2; p.vx = (p.x < ch.x ? -1 : 1) * 130; p.vy = -170; estirar(1.25, 0.78);
                Sonido.slimeDano();
                Sonido.acidoGolpe();
            }
        }
        // lagos de ácido estático de la cueva (caer al lago cuesta 1 vida y vuelve a la banderita)
        for (const [lx0, lx1, ly] of (nivel.lagos || [])) {
            if (p.x >= lx0 && p.x <= lx1 && p.y > ly) {
                lives -= 1;
                Sonido.caidaAgua();
                if (lives <= 0) { Sonido.slimeMuerte(); reaparecer(false); lives = 3; }
                else reaparecer(false);
                break;
            }
        }
        // marea ácida: 4 zonas con su ciclo (sube -> alta -> baja -> reposo)
        for (const ev of actualizarMareas(mareasNivel, dt)) {
            if (ev.fase === 'sube' && Sonido.mareaSube) Sonido.mareaSube();
            else if (ev.fase === 'baja' && Sonido.mareaBaja) Sonido.mareaBaja();
        }
        for (const m of mareasNivel) {
            if (tocaMarea(m, p) && invuln <= 0) {
                lives -= 1; invuln = 1; shake = 5; freeze = 2;
                p.vx = (p.x < (m.x0 + m.x1) / 2 ? -1 : 1) * 120; p.vy = -190; estirar(1.25, 0.78);
                Sonido.slimeDano(); Sonido.acidoGolpe();
            }
        }
        // plataformas que se hunden: aguantan 2 s (1 s con el Saltarín de la del medio encima)
        const jumperIdx = enemies.findIndex((e) => e.type === 'jumper' && e.alive);
        const eventosHundibles = actualizarHundibles(hundibles, p, dt, {
            pesoExtra: (i, pl) => Boolean(pl.doble && jumperIdx >= 0 && Math.abs(enemies[jumperIdx].x - (pl.x + pl.w / 2)) < pl.w / 2 + 8)
        });
        for (const ev of eventosHundibles) {
            const pl = ev.pl;
            if (ev.tipo === 'aviso') {
                if (Sonido.plataformaAviso) Sonido.plataformaAviso();
                for (let k = 0; k < 4; k++) particles.push({ x: pl.x + Math.random() * pl.w, y: pl.y + 2, vx: (Math.random() - 0.5) * 40, vy: 20 + Math.random() * 30, life: 0.4, color: '196,170,240' });
                if (intentos === 1 && tiempo < 50 && nivel.hundibles && nivel.hundibles.length && Math.abs(pl.x - 3290) < 2) {
                    // pequeño aviso visual: chispas en la base
                }
            } else if (ev.tipo === 'hunde') {
                if (Sonido.plataformaHunde) Sonido.plataformaHunde();
                shake = Math.max(shake, 3);
                for (let k = 0; k < 12; k++) particles.push({ x: pl.x + Math.random() * pl.w, y: pl.y + 4, vx: (Math.random() - 0.5) * 110, vy: -30 - Math.random() * 80, life: 0.5 + Math.random() * 0.3, color: k % 2 ? '206,170,240' : '160,120,230' });
            } else if (ev.tipo === 'reaparece') {
                if (Sonido.plataformaReaparece) Sonido.plataformaReaparece();
                for (let k = 0; k < 8; k++) particles.push({ x: pl.x + Math.random() * pl.w, y: pl.y, vx: (Math.random() - 0.5) * 70, vy: -20 - Math.random() * 50, life: 0.45, color: '214,190,250' });
            }
        }
        // el Saltarín de la plataforma del medio baja con ella
        for (const pl of hundibles) {
            if (!pl.doble) continue;
            for (const en of enemies) {
                if (en.type === 'jumper' && Math.abs(en.homeX - (pl.x + pl.w / 2)) < pl.w / 2 + 8) { en.y = en.homeY = pl.y; }
            }
        }
        // Ruperto: la lengua atrae estrellas (objetos ligeros) que toca hasta su cuerpo
        if (personaje === 'ruperto' && lenguaRuperto && (lenguaRuperto.estado === 'enganchado' || lenguaRuperto.estado === 'fallo')) {
            const mx = p.x, my = p.y - 22;
            let tx, ty;
            if (lenguaRuperto.estado === 'enganchado') { tx = lenguaRuperto.ax; ty = lenguaRuperto.ay; }
            else { tx = lenguaRuperto.puntaX; ty = lenguaRuperto.puntaY; }
            for (const s of estrellas) {
                if (s.recogida) continue;
                if (distanciaSegmento(s.x, s.y, mx, my, tx, ty) <= RUPERTO.RADIO_JALON) {
                    s.x += (p.x - s.x) * Math.min(1, dt * 5);
                    s.y += (p.y - 22 - s.y) * Math.min(1, dt * 5);
                }
            }
        }
        // estrellas: se recogen tocándolas con el centro del slime
        const scx = p.x, scy = p.y - 22;
        for (const s of estrellas) {
            if (s.recogida) continue;
            if (Math.hypot(s.x - scx, s.y - scy) < 24) {
                s.recogida = true; estrellasRecogidas++;
                Sonido.estrellaRecoger(estrellasRecogidas);
                shake = Math.max(shake, 1.2);
                for (let k = 0; k < 6; k++) particles.push({
                    x: s.x, y: s.y, vx: (Math.random() - 0.5) * 120, vy: -Math.random() * 100,
                    life: 0.35 + Math.random() * 0.15, color: '255,230,110'
                });
            }
        }
        for (const sg of estrellasGrandes) {
            if (sg.recogida) continue;
            if (Math.hypot(sg.x - scx, sg.y - scy) < 26) {
                sg.recogida = true; estrellaGrandeRecogida = true;
                Sonido.estrellaGrande();
                shake = Math.max(shake, 3);
                for (let k = 0; k < 14; k++) particles.push({
                    x: sg.x, y: sg.y, vx: (Math.random() - 0.5) * 200, vy: -40 - Math.random() * 140,
                    life: 0.5 + Math.random() * 0.25, color: '255,236,140'
                });
            }
        }
        if (lives <= 0) { Sonido.slimeMuerte(); reaparecer(false); lives = 3; }
        shake = Math.max(0, shake - 0.25);
        if (!ganado) {
            tiempo += dt;
            if (Math.hypot(p.x - META.x, p.y - META.y) < 28) {
                ganado = true; ganadoT = 0; shake = 6; freeze = Math.max(freeze, 2); Sonido.metaGanada();
                const rec = records[nivelIdx];
                nuevoRecord = tiempo >= RECORD_MINIMO && (!rec || tiempo < rec);
                if (nuevoRecord) { records[nivelIdx] = +tiempo.toFixed(2); guardarRecords(); }
                finTimer = usaBanderas ? 6.5 : 6.0;
                // Celebración en el mundo: caen estrellitas de colores alrededor de la meta/puerta.
                // (Se dibujan como estrellas de 5 puntas en dibujarConfetiNivel, no como papelitos sueltos.)
            }
        } else if (nivel.jefe || nivelIdx + 1 < NIVELES.length) {
            finTimer -= dt;
            if (finTimer <= 0) { accionSiguienteResultado(); return; }
        }
        const limiteCaida = nivel.caidaY || H + 80;
        if (p.y > limiteCaida) {
            if (nivel.banderas) {
                lives -= 1;
                Sonido.caidaAgua();
                if (lives <= 0) { Sonido.slimeMuerte(); reaparecer(false); lives = 3; }
                else reaparecer(false);
            } else {
                reaparecer(false);
            }
        }
        cam.x = camaraX(p.x, W, MAP_W);
    }

    // ---- Dibujo procedural del castillo, puerta, letreros, banderas y cascada ----
    function dibujarCastilloFondo(c, cx, cy, s, ahora) {
        c.save();
        c.translate(cx, cy);
        c.scale(s, s);
        const piedra = '#8b96ae', piedraOsc = '#6e7991', piedraCl = '#a6b0c4', techo = '#51607a', hueco = '#354054';
        // muralla
        c.fillStyle = piedra; c.fillRect(-34, -30, 68, 30);
        c.fillStyle = piedraCl; c.fillRect(-34, -30, 68, 3);
        for (let x = -34; x < 34; x += 10) c.fillRect(x, -36, 6, 7);
        // torres laterales
        for (const tx of [-50, 34]) {
            c.fillStyle = tx < 0 ? piedraOsc : piedra; c.fillRect(tx, -56, 18, 56);
            c.fillStyle = piedraCl; c.fillRect(tx, -56, 18, 3);
            for (let x = tx - 1; x < tx + 19; x += 8) c.fillRect(x, -62, 5, 6);
            c.fillStyle = techo; c.beginPath(); c.moveTo(tx - 2, -62); c.lineTo(tx + 9, -76); c.lineTo(tx + 20, -62); c.closePath(); c.fill();
            c.fillStyle = '#4a5568'; c.fillRect(tx + 8, -88, 2, 12);
            c.fillStyle = '#d9534f'; c.beginPath(); c.moveTo(tx + 10, -88); c.lineTo(tx + 21 + Math.sin(ahora / 260 + tx) * 2, -84); c.lineTo(tx + 10, -80); c.closePath(); c.fill();
            c.fillStyle = hueco; c.fillRect(tx + 6, -42, 5, 9);
        }
        // torre central
        c.fillStyle = piedra; c.fillRect(-15, -64, 30, 34);
        c.fillStyle = piedraCl; c.fillRect(-15, -64, 30, 3);
        for (let x = -17; x < 17; x += 8) c.fillRect(x, -70, 5, 6);
        c.fillStyle = techo; c.beginPath(); c.moveTo(-18, -70); c.lineTo(0, -90); c.lineTo(18, -70); c.closePath(); c.fill();
        c.fillStyle = '#4a5568'; c.fillRect(-1, -104, 2, 16);
        c.fillStyle = '#e8b93e'; c.beginPath(); c.moveTo(1, -104); c.lineTo(13 + Math.sin(ahora / 240) * 2, -99); c.lineTo(1, -94); c.closePath(); c.fill();
        // puerta y ventanas
        c.fillStyle = hueco; c.beginPath(); c.moveTo(-8, 0); c.lineTo(-8, -12); c.quadraticCurveTo(0, -23, 8, -12); c.lineTo(8, 0); c.closePath(); c.fill();
        c.fillStyle = piedraOsc; c.fillRect(-15, -50, 4, 8); c.fillRect(11, -50, 4, 8);
        c.fillStyle = 'rgba(255,255,255,0.42)'; c.fillRect(-50, -28, 2, 18);
        c.restore();
    }

    function dibujarPuertaCastillo(c, x, y, ahora, apertura = 0) {
        const piedra = '#87859c', osc = '#3e3b55', clara = '#aaa7bd', puerta = '#221c2d';
        // torres
        for (const tx of [x - 72, x + 42]) {
            c.fillStyle = piedra; c.fillRect(tx, y - 150, 30, 150);
            c.strokeStyle = osc; c.lineWidth = 2; c.strokeRect(tx, y - 150, 30, 150);
            c.fillStyle = clara; c.fillRect(tx + 3, y - 147, 5, 144);
            for (let bx = tx - 2; bx < tx + 30; bx += 10) { c.fillStyle = piedra; c.fillRect(bx, y - 160, 7, 11); c.strokeStyle = osc; c.strokeRect(bx, y - 160, 7, 11); }
            c.fillStyle = '#3c3a52'; c.fillRect(tx + 14, y - 190, 2, 31);
            c.fillStyle = '#d94c4c'; c.beginPath(); c.moveTo(tx + 16, y - 190); c.quadraticCurveTo(tx + 30, y - 186 + Math.sin(ahora / 220) * 2, tx + 40, y - 182); c.quadraticCurveTo(tx + 29, y - 178, tx + 16, y - 174); c.closePath(); c.fill();
            c.fillStyle = '#f6d27a'; c.fillRect(tx + 20, y - 184, 4, 4);
            c.fillStyle = puerta; c.beginPath(); c.moveTo(tx + 10, y - 104); c.lineTo(tx + 10, y - 120); c.quadraticCurveTo(tx + 15, y - 130, tx + 20, y - 120); c.lineTo(tx + 20, y - 104); c.closePath(); c.fill();
        }
        // muro central con arco
        c.fillStyle = piedra; c.fillRect(x - 42, y - 106, 84, 106);
        c.strokeStyle = osc; c.lineWidth = 2; c.strokeRect(x - 42, y - 106, 84, 106);
        c.fillStyle = 'rgba(255,255,255,0.16)'; c.fillRect(x - 42, y - 106, 84, 5);
        c.fillStyle = osc; c.globalAlpha = 0.35;
        for (let k = 0; k < 4; k++) {
            c.fillRect(x - 40 + 4, y - 92 + k * 15, 22, 2);
            c.fillRect(x + 14, y - 84 + k * 15, 22, 2);
        }
        c.globalAlpha = 1;
        // arco de entrada
        c.fillStyle = osc;
        c.beginPath(); c.moveTo(x - 33, y); c.lineTo(x - 33, y - 58); c.quadraticCurveTo(x, y - 116, x + 33, y - 58); c.lineTo(x + 33, y); c.closePath(); c.fill();
        c.fillStyle = puerta;
        c.beginPath(); c.moveTo(x - 27, y); c.lineTo(x - 27, y - 54); c.quadraticCurveTo(x, y - 102, x + 27, y - 54); c.lineTo(x + 27, y); c.closePath(); c.fill();
        c.strokeStyle = 'rgba(150,140,120,0.45)'; c.lineWidth = 2;
        for (let gx = x - 18; gx <= x + 18; gx += 9) { c.beginPath(); c.moveTo(gx, y - 76); c.lineTo(gx, y); c.stroke(); }
        c.beginPath(); c.moveTo(x - 25, y - 40); c.lineTo(x + 25, y - 40); c.stroke();
        // estandartes rojos
        for (const lx of [x - 42, x + 26]) {
            c.fillStyle = '#c64242';
            c.beginPath(); c.moveTo(lx, y - 96); c.lineTo(lx + 16, y - 96); c.lineTo(lx + 16, y - 44); c.lineTo(lx + 8, y - 52); c.lineTo(lx, y - 44); c.closePath(); c.fill();
            c.strokeStyle = '#f0c85e'; c.lineWidth = 2; c.stroke();
            c.fillStyle = '#f0c85e'; c.beginPath(); c.arc(lx + 8, y - 74, 3, 0, Math.PI * 2); c.fill();
        }
        for (let bx = x - 42; bx < x + 42; bx += 12) { c.fillStyle = piedra; c.fillRect(bx, y - 114, 7, 9); c.strokeStyle = osc; c.strokeRect(bx, y - 114, 7, 9); }
        // Portal iluminado al ganar el nivel: la puerta se abre con luz dorada antes de mostrar el panel.
        if (apertura > 0) {
            const k = Math.max(0, Math.min(1, apertura));
            const ease = 1 - Math.pow(1 - k, 3);
            c.save();
            c.beginPath();
            c.moveTo(x - 25 * ease, y);
            c.lineTo(x - 25 * ease, y - 52 * ease);
            c.quadraticCurveTo(x, y - 98 * ease, x + 25 * ease, y - 52 * ease);
            c.lineTo(x + 25 * ease, y);
            c.closePath();
            c.clip();
            const g = c.createLinearGradient(0, y - 100, 0, y);
            g.addColorStop(0, `rgba(255,252,214,${(0.95 * ease).toFixed(3)})`);
            g.addColorStop(0.55, `rgba(255,224,102,${(0.9 * ease).toFixed(3)})`);
            g.addColorStop(1, `rgba(255,170,48,${(0.82 * ease).toFixed(3)})`);
            c.fillStyle = g;
            c.fillRect(x - 30, y - 104, 60, 106);
            c.strokeStyle = `rgba(255,255,255,${(0.45 * ease).toFixed(3)})`; c.lineWidth = 1.5;
            for (let i = 0; i < 5; i++) {
                const rx = x - 18 + i * 9;
                c.beginPath(); c.moveTo(rx, y); c.lineTo(x, y - 76); c.stroke();
            }
            c.restore();
            const gg = c.createRadialGradient(x, y - 46, 4, x, y - 46, 70 * ease + 12);
            gg.addColorStop(0, `rgba(255,238,150,${(0.5 * ease).toFixed(3)})`);
            gg.addColorStop(1, 'rgba(255,220,90,0)');
            c.fillStyle = gg; c.beginPath(); c.arc(x, y - 46, 82, 0, Math.PI * 2); c.fill();
        }
    }

    // Portal dorado de meta para todos los niveles (en Pradera la puerta del castillo tiene su apertura propia).
    function dibujarPortalMeta(ahora) {
        if (!ganado) return;
        const k = Math.max(0, Math.min(1, ganadoT / 0.75));
        if (k <= 0) return;
        const ease = 1 - Math.pow(1 - k, 3);
        const x = META.x, y = META.y + 13;
        ctx.save();
        const w = 25 * ease, h = 46 * ease;
        ctx.beginPath();
        ctx.moveTo(x - w, y);
        ctx.lineTo(x - w, y - h);
        ctx.quadraticCurveTo(x, y - h * 1.9, x + w, y - h);
        ctx.lineTo(x + w, y);
        ctx.closePath();
        const g = ctx.createLinearGradient(0, y - h * 1.9, 0, y);
        g.addColorStop(0, `rgba(255,252,214,${(0.82 * ease).toFixed(3)})`);
        g.addColorStop(0.5, `rgba(255,224,102,${(0.68 * ease).toFixed(3)})`);
        g.addColorStop(1, `rgba(255,170,48,${(0.45 * ease).toFixed(3)})`);
        ctx.fillStyle = g; ctx.fill();
        ctx.strokeStyle = `rgba(255,246,190,${(0.75 * ease).toFixed(3)})`; ctx.lineWidth = 2.5; ctx.stroke();
        ctx.strokeStyle = `rgba(255,248,200,${(0.8 * ease).toFixed(3)})`; ctx.lineCap = 'round';
        for (let i = 0; i < 6; i++) {
            const a = -Math.PI * 0.9 + i * Math.PI * 0.18;
            const r0 = 30 + 6 * Math.sin(ahora / 180 + i);
            const r1 = (46 + 10 * Math.sin(ahora / 150 + i * 1.3)) * ease;
            ctx.lineWidth = i % 2 === 0 ? 3 : 2;
            ctx.beginPath();
            ctx.moveTo(x + Math.cos(a) * r0 * ease, y - 26 + Math.sin(a) * r0 * ease);
            ctx.lineTo(x + Math.cos(a) * r1, y - 26 + Math.sin(a) * r1);
            ctx.stroke();
        }
        const rg = ctx.createRadialGradient(x, y - 30, 4, x, y - 30, 46 + 36 * ease);
        rg.addColorStop(0, `rgba(255,238,150,${(0.55 * ease).toFixed(3)})`);
        rg.addColorStop(1, 'rgba(255,220,90,0)');
        ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(x, y - 30, 46 + 36 * ease, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
    }

    function dibujarLetrero(c, x, y, lineas) {
        c.font = 'bold 8px system-ui';
        const wTexto = Math.max(...lineas.map((l) => c.measureText(l).width));
        const bw = Math.max(34, wTexto + 14), bh = 11 * lineas.length + 9;
        const bx = x - bw / 2, by = y - 26 - bh;
        c.fillStyle = '#6b4526'; c.fillRect(x - 2, by + bh - 2, 4, y - (by + bh) + 2);
        c.fillStyle = '#4a2f1a'; c.fillRect(x + 1, by + bh - 2, 1, y - (by + bh) + 2);
        c.fillStyle = '#c98f4f'; c.fillRect(bx, by, bw, bh);
        c.strokeStyle = '#5a3518'; c.lineWidth = 2; c.strokeRect(bx + 1, by + 1, bw - 2, bh - 2);
        c.fillStyle = 'rgba(255,235,190,0.35)'; c.fillRect(bx + 3, by + 3, bw - 6, 2);
        c.fillStyle = '#3a2110';
        c.textAlign = 'center'; c.textBaseline = 'middle';
        lineas.forEach((l, i) => c.fillText(l, x, by + 9 + i * 11));
        c.textAlign = 'left'; c.textBaseline = 'alphabetic';
    }

    function dibujarBandera(c, x, y, activa, ahora) {
        c.fillStyle = '#6b4526'; c.fillRect(x - 2, y - 64, 4, 64);
        c.fillStyle = '#4a2f1a'; c.fillRect(x + 1, y - 64, 1, 64);
        c.fillStyle = '#f0c85e'; c.beginPath(); c.arc(x, y - 66, 4, 0, Math.PI * 2); c.fill();
        const bx = x + 2, by = y - 62;
        const onda = activa ? Math.sin(ahora / 160 + x) * 3 : 0;
        c.fillStyle = activa ? '#d94b4b' : '#8a8fa0';
        c.beginPath();
        c.moveTo(bx, by);
        c.quadraticCurveTo(bx + 14, by + 1 + onda, bx + 28, by + 6 + onda);
        c.quadraticCurveTo(bx + 14, by + 10 - onda, bx, by + 16);
        c.closePath(); c.fill();
        if (activa) {
            c.fillStyle = 'rgba(255,255,255,0.9)';
            c.fillRect(bx + 6, by + 4 + onda * 0.5, 4, 4);
            c.fillRect(bx + 15, by + 6 + onda * 0.5, 4, 4);
            c.fillRect(bx + 11, by + 11, 3, 3);
            c.fillStyle = 'rgba(255,224,102,0.8)';
            c.beginPath(); c.arc(x, y - 72 - Math.sin(ahora / 260) * 2, 2.5, 0, Math.PI * 2); c.fill();
        } else {
            c.strokeStyle = 'rgba(255,255,255,0.35)'; c.lineWidth = 1;
            c.beginPath(); c.moveTo(bx, by); c.lineTo(bx + 26, by + 8); c.lineTo(bx, by + 15); c.stroke();
        }
        c.fillStyle = '#4a2f1a'; c.fillRect(x - 7, y - 3, 14, 3);
    }

    function dibujarCascada(c, x, ahora, agua) {
        if (!agua) {
            c.fillStyle = '#4a4640';
            c.beginPath(); c.moveTo(x - 34, 392); c.lineTo(x - 28, 300); c.lineTo(x - 10, 262); c.lineTo(x + 16, 270); c.lineTo(x + 34, 330); c.lineTo(x + 38, 392); c.closePath(); c.fill();
            c.fillStyle = '#605b52';
            c.beginPath(); c.moveTo(x - 28, 300); c.lineTo(x - 10, 262); c.lineTo(x + 10, 276); c.lineTo(x - 6, 330); c.lineTo(x - 16, 388); c.lineTo(x - 32, 388); c.closePath(); c.fill();
            c.fillStyle = '#3f6b3c';
            c.beginPath(); c.ellipse(x - 14, 270, 12, 6, -0.3, 0, Math.PI * 2); c.ellipse(x + 22, 336, 8, 5, 0.3, 0, Math.PI * 2); c.fill();
            c.fillStyle = '#6c665c'; c.fillRect(x - 12, 300, 10, 4); c.fillRect(x + 14, 350, 10, 5);
        } else {
            c.fillStyle = 'rgba(142,210,248,0.45)';
            c.fillRect(x - 8, 266, 16, 124);
            c.fillStyle = 'rgba(230,248,255,0.6)';
            for (let k = 0; k < 6; k++) {
                const yy = 272 + ((k * 23 + ahora / 28) % 112);
                c.fillRect(x - 7 + (k % 3) * 4, yy, 2, 12);
            }
            c.fillStyle = 'rgba(225,245,255,0.75)';
            c.beginPath(); c.ellipse(x, 390, 14 + Math.sin(ahora / 160) * 2, 3, 0, 0, Math.PI * 2); c.fill();
        }
    }

    // ---- Colinas de la Pradera: cueva grande al fondo, cuevita de cristales y boca de la cueva ----
    function dibujarCuevaGrandeFondo(c, cx, cy, s, ahora) {
        c.save();
        c.translate(cx, cy);
        c.scale(s, s);
        // montana de piedra con musgo
        c.fillStyle = '#6a647e';
        c.beginPath();
        c.moveTo(-118, 0); c.lineTo(-98, -52); c.lineTo(-64, -96); c.lineTo(-24, -122); c.lineTo(24, -128);
        c.lineTo(68, -106); c.lineTo(104, -62); c.lineTo(124, 0); c.closePath(); c.fill();
        c.fillStyle = '#837c98';
        c.beginPath();
        c.moveTo(-98, -52); c.lineTo(-64, -96); c.lineTo(-24, -122); c.lineTo(10, -110); c.lineTo(-34, -74); c.lineTo(-56, -24); c.lineTo(-106, -18); c.closePath(); c.fill();
        c.fillStyle = '#4f8a52';
        c.beginPath(); c.ellipse(-58, -94, 22, 9, -0.4, 0, Math.PI * 2); c.ellipse(38, -112, 26, 9, 0.2, 0, Math.PI * 2); c.fill();
        // boca de la cueva
        c.fillStyle = '#241c34';
        c.beginPath();
        c.moveTo(-44, 0); c.lineTo(-44, -44); c.quadraticCurveTo(0, -106, 44, -44); c.lineTo(44, 0); c.closePath(); c.fill();
        c.fillStyle = '#120d1e';
        c.beginPath();
        c.moveTo(-34, 0); c.lineTo(-34, -42); c.quadraticCurveTo(0, -90, 34, -42); c.lineTo(34, 0); c.closePath(); c.fill();
        // cristales que brillan en la penumbra
        const br = 0.55 + 0.45 * Math.sin(ahora / 420);
        for (const [gx, gy, gw, gh, col] of [[-30, -34, 9, 20, '160,120,230'], [-15, -40, 8, 16, '120,200,240'], [20, -36, 10, 22, '190,140,240'], [4, -20, 7, 13, '130,220,230']]) {
            c.fillStyle = `rgba(${col}, ${(0.55 + 0.35 * br).toFixed(2)})`;
            c.beginPath(); c.moveTo(gx, gy + gh); c.lineTo(gx + gw / 2, gy); c.lineTo(gx + gw, gy + gh); c.closePath(); c.fill();
        }
        c.fillStyle = 'rgba(220, 190, 255, 0.16)';
        c.beginPath(); c.ellipse(0, -40, 40, 44, 0, 0, Math.PI * 2); c.fill();
        c.restore();
    }

    function dibujarBocaCueva(c, x, y, ahora) {
        // y = suelo; arco de piedra con la boca de la cueva grande y banderines
        const roca = '#6f6884', rocaCl = '#8d86a4', rocaOsc = '#4a4460', hueco = '#100b1a';
        c.fillStyle = roca;
        c.beginPath();
        c.moveTo(x - 150, y); c.lineTo(x - 136, y - 96); c.lineTo(x - 96, y - 156); c.lineTo(x - 40, y - 190);
        c.lineTo(x + 26, y - 196); c.lineTo(x + 84, y - 168); c.lineTo(x + 124, y - 112); c.lineTo(x + 144, y); c.closePath(); c.fill();
        c.fillStyle = rocaCl;
        c.beginPath();
        c.moveTo(x - 136, y - 96); c.lineTo(x - 96, y - 156); c.lineTo(x - 40, y - 190); c.lineTo(x + 4, y - 184);
        c.lineTo(x - 46, y - 138); c.lineTo(x - 76, y - 70); c.lineTo(x - 128, y - 40); c.closePath(); c.fill();
        c.strokeStyle = rocaOsc; c.lineWidth = 3; c.lineJoin = 'round';
        c.beginPath();
        c.moveTo(x - 150, y); c.lineTo(x - 136, y - 96); c.lineTo(x - 96, y - 156); c.lineTo(x - 40, y - 190);
        c.lineTo(x + 26, y - 196); c.lineTo(x + 84, y - 168); c.lineTo(x + 124, y - 112); c.lineTo(x + 144, y); c.stroke();
        // musgo en la cima
        c.fillStyle = '#4e8a54';
        c.beginPath(); c.ellipse(x - 52, y - 174, 26, 10, -0.3, 0, Math.PI * 2); c.ellipse(x + 36, y - 186, 30, 10, 0.2, 0, Math.PI * 2); c.fill();
        // boca
        c.fillStyle = rocaOsc;
        c.beginPath(); c.moveTo(x - 68, y); c.lineTo(x - 68, y - 88); c.quadraticCurveTo(x, y - 172, x + 68, y - 88); c.lineTo(x + 68, y); c.closePath(); c.fill();
        c.fillStyle = hueco;
        c.beginPath(); c.moveTo(x - 56, y); c.lineTo(x - 56, y - 84); c.quadraticCurveTo(x, y - 154, x + 56, y - 84); c.lineTo(x + 56, y); c.closePath(); c.fill();
        // cristales dentro y resplandor
        const br = 0.55 + 0.45 * Math.sin(ahora / 380);
        for (const [gx, gy, gw, gh, col] of [[-46, y - 72, 12, 28, '160,120,230'], [26, y - 64, 13, 26, '190,140,240'], [-8, y - 44, 10, 20, '120,200,240'], [44, y - 38, 9, 18, '130,220,230']]) {
            c.fillStyle = `rgba(${col}, ${(0.55 + 0.35 * br).toFixed(2)})`;
            c.beginPath(); c.moveTo(x + gx, y + gy + gh); c.lineTo(x + gx + gw / 2, y + gy); c.lineTo(x + gx + gw, y + gy + gh); c.closePath(); c.fill();
        }
        c.fillStyle = `rgba(190, 160, 255, ${(0.10 + 0.06 * br).toFixed(3)})`;
        c.beginPath(); c.ellipse(x, y - 78, 52, 62, 0, 0, Math.PI * 2); c.fill();
        // banderines de la meta colgando a los lados
        for (const lado of [-1, 1]) {
            const bx = x + lado * 102;
            c.fillStyle = '#6b4526'; c.fillRect(bx - 2, y - 128, 4, 128);
            for (let k = 0; k < 3; k++) {
                c.fillStyle = k % 2 === 0 ? '#e6b93e' : '#d94c4c';
                const ty = y - 120 + k * 22;
                c.beginPath(); c.moveTo(bx + 2, ty); c.lineTo(bx + 22, ty + 5 + Math.sin(ahora / 240 + k) * 2); c.lineTo(bx + 2, ty + 14); c.closePath(); c.fill();
            }
        }
    }

    function dibujarCuevitaCristales(ahora) {
        if (!nivel.cuevita) return;
        const { x0, x1 } = nivel.cuevita;
        const br = 0.6 + 0.4 * Math.sin(ahora / 460);
        const cristal = (x, ySuelo, alto, ancho, col, haciaAbajo) => {
            const dir = haciaAbajo ? 1 : -1;
            ctx.fillStyle = `rgba(${col}, 0.85)`;
            ctx.beginPath();
            ctx.moveTo(x - ancho / 2, ySuelo);
            ctx.lineTo(x, ySuelo + dir * alto);
            ctx.lineTo(x + ancho / 2, ySuelo);
            ctx.closePath(); ctx.fill();
            ctx.fillStyle = `rgba(255,255,255,${(0.22 + 0.14 * br).toFixed(2)})`;
            ctx.beginPath(); ctx.moveTo(x, ySuelo + dir * alto); ctx.lineTo(x + ancho / 2, ySuelo); ctx.lineTo(x + ancho * 0.12, ySuelo); ctx.closePath(); ctx.fill();
            const g = ctx.createRadialGradient(x, ySuelo + dir * alto * 0.5, 2, x, ySuelo + dir * alto * 0.5, alto * 1.1);
            g.addColorStop(0, `rgba(${col}, ${(0.22 * br).toFixed(3)})`); g.addColorStop(1, `rgba(${col}, 0)`);
            ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, ySuelo + dir * alto * 0.5, alto * 1.1, 0, Math.PI * 2); ctx.fill();
        };
        // estalactitas de cristal colgando del techo de la cuevita
        for (const [cx, alto, ancho, col] of [[3070, 52, 20, '150,110,230'], [3150, 34, 16, '120,200,240'], [3230, 64, 22, '180,130,240'], [3340, 40, 18, '130,210,230'], [3420, 58, 22, '170,120,235'], [3540, 46, 18, '120,190,240'], [3610, 70, 24, '190,140,240']]) {
            cristal(cx, 40, alto, ancho, col, true);
        }
        // cristales del suelo (detrás de las plataformas y el secreto)
        for (const [cx, alto, ancho, col] of [[3050, 44, 20, '140,110,225'], [3120, 28, 16, '115,190,235'], [3460, 30, 16, '120,190,235'], [3560, 52, 22, '170,125,235'], [3620, 68, 26, '185,140,240'], [3650, 40, 18, '130,205,235']]) {
            cristal(cx, 390, alto, ancho, col, false);
        }
    }

    // ---- El Acantilado al Atardecer: torre del Saltarín Mayor al fondo y su puerta ----
    function dibujarTorreFondo(c, cx, cy, s, ahora) {
        c.save();
        c.translate(cx, cy);
        c.scale(s, s);
        const piedra = '#6d6484', piedraCl = '#8f87a8', piedraOsc = '#473f60', techo = '#7a3b4c';
        // base de roca
        c.fillStyle = '#3a3054';
        c.beginPath(); c.moveTo(-70, 0); c.lineTo(-52, -26); c.lineTo(-30, -34); c.lineTo(34, -38); c.lineTo(60, -24); c.lineTo(74, 0); c.closePath(); c.fill();
        // cuerpo de la torre
        c.fillStyle = piedra; c.fillRect(-30, -112, 60, 86);
        c.fillStyle = piedraCl; c.fillRect(-30, -112, 12, 86);
        c.fillStyle = piedraOsc; c.fillRect(20, -112, 10, 86);
        for (let yy = -100; yy < -30; yy += 20) { c.fillStyle = 'rgba(40,32,60,0.45)'; c.fillRect(-28, yy, 56, 2); }
        // almenas
        for (let x = -34; x < 34; x += 12) { c.fillStyle = piedra; c.fillRect(x, -122, 8, 12); }
        // tejado puntiagudo
        c.fillStyle = techo; c.beginPath(); c.moveTo(-36, -120); c.lineTo(0, -164); c.lineTo(36, -120); c.closePath(); c.fill();
        c.fillStyle = 'rgba(255,255,255,0.12)'; c.beginPath(); c.moveTo(-36, -120); c.lineTo(0, -164); c.lineTo(0, -120); c.closePath(); c.fill();
        // ventana iluminada
        c.fillStyle = '#ffd98a'; c.beginPath(); c.moveTo(-6, -84); c.lineTo(-6, -98); c.quadraticCurveTo(0, -106, 6, -98); c.lineTo(6, -84); c.closePath(); c.fill();
        c.fillStyle = 'rgba(255, 220, 140, 0.25)'; c.beginPath(); c.arc(0, -92, 20, 0, Math.PI * 2); c.fill();
        // puerta
        c.fillStyle = '#2a1f3a'; c.beginPath(); c.moveTo(-10, -26); c.lineTo(-10, -44); c.quadraticCurveTo(0, -56, 10, -44); c.lineTo(10, -26); c.closePath(); c.fill();
        // mástil y banderín
        c.fillStyle = '#4a3a2a'; c.fillRect(-1, -188, 3, 26);
        c.fillStyle = '#e8b93e'; c.beginPath(); c.moveTo(2, -188); c.lineTo(22 + Math.sin(ahora / 260) * 3, -180); c.lineTo(2, -172); c.closePath(); c.fill();
        // brillo de resortes en los laterales
        c.strokeStyle = 'rgba(255, 224, 140, 0.85)'; c.lineWidth = 2;
        for (const lado of [-1, 1]) {
            const bx = lado * 44;
            c.beginPath();
            for (let k = 0; k < 4; k++) c.lineTo(bx + lado * (k % 2 ? 6 : 0), -58 + k * 6);
            c.stroke();
        }
        c.restore();
    }

    function dibujarPuertaTorre(c, x, y, ahora) {
        // torre del Saltarín Mayor en primer plano (y = suelo)
        const piedra = '#7a7094', piedraCl = '#a199bc', piedraOsc = '#463d60', techo = '#8a4256', madera = '#5a3a24', maderaOsc = '#35200f';
        // cuerpo de la torre
        c.fillStyle = piedra; c.fillRect(x - 64, y - 200, 128, 200);
        c.fillStyle = piedraCl; c.fillRect(x - 64, y - 200, 16, 200);
        c.fillStyle = piedraOsc; c.fillRect(x + 48, y - 200, 16, 200);
        for (let yy = y - 186; yy < y - 20; yy += 22) {
            c.fillStyle = 'rgba(40, 30, 62, 0.4)'; c.fillRect(x - 62, yy, 124, 2);
        }
        // almenas
        for (let bx = x - 70; bx < x + 70; bx += 16) {
            c.fillStyle = piedra; c.fillRect(bx, y - 216, 11, 18);
            c.strokeStyle = piedraOsc; c.lineWidth = 2; c.strokeRect(bx, y - 216, 11, 18);
        }
        c.fillStyle = piedraOsc; c.fillRect(x - 70, y - 204, 140, 6);
        // tejado
        c.fillStyle = techo; c.beginPath(); c.moveTo(x - 78, y - 214); c.lineTo(x, y - 286); c.lineTo(x + 78, y - 214); c.closePath(); c.fill();
        c.strokeStyle = '#3f1c2a'; c.lineWidth = 3; c.stroke();
        c.fillStyle = 'rgba(255, 220, 190, 0.14)'; c.beginPath(); c.moveTo(x - 78, y - 214); c.lineTo(x, y - 286); c.lineTo(x, y - 214); c.closePath(); c.fill();
        // puerta arqueada de madera
        c.fillStyle = piedraOsc; c.beginPath(); c.moveTo(x - 44, y); c.lineTo(x - 44, y - 84); c.quadraticCurveTo(x, y - 140, x + 44, y - 84); c.lineTo(x + 44, y); c.closePath(); c.fill();
        c.fillStyle = madera; c.beginPath(); c.moveTo(x - 36, y); c.lineTo(x - 36, y - 80); c.quadraticCurveTo(x, y - 128, x + 36, y - 80); c.lineTo(x + 36, y); c.closePath(); c.fill();
        c.strokeStyle = maderaOsc; c.lineWidth = 3;
        for (const gx of [-20, 0, 20]) { c.beginPath(); c.moveTo(x + gx, y - 96 + Math.abs(gx) * 0.6); c.lineTo(x + gx, y); c.stroke(); }
        c.beginPath(); c.moveTo(x - 34, y - 50); c.lineTo(x + 34, y - 50); c.stroke();
        c.fillStyle = '#f0c85e'; c.beginPath(); c.arc(x, y - 58, 5, 0, Math.PI * 2); c.fill();
        // ventanas con luz
        for (const wx of [x - 46, x + 46]) {
            c.fillStyle = '#ffd88a'; c.beginPath(); c.moveTo(wx - 7, y - 120); c.lineTo(wx - 7, y - 138); c.quadraticCurveTo(wx, y - 148, wx + 7, y - 138); c.lineTo(wx + 7, y - 120); c.closePath(); c.fill();
            c.fillStyle = 'rgba(255, 216, 140, 0.22)'; c.beginPath(); c.arc(wx, y - 130, 20, 0, Math.PI * 2); c.fill();
        }
        // banderines a los lados
        for (const lado of [-1, 1]) {
            const bx = x + lado * 86;
            c.fillStyle = '#4a3220'; c.fillRect(bx - 2, y - 150, 4, 150);
            for (let k = 0; k < 4; k++) {
                c.fillStyle = k % 2 === 0 ? '#e9b93d' : '#d8524c';
                const ty = y - 142 + k * 20;
                c.beginPath(); c.moveTo(bx + 2, ty); c.lineTo(bx + 24, ty + 5 + Math.sin(ahora / 220 + k) * 2); c.lineTo(bx + 2, ty + 14); c.closePath(); c.fill();
            }
        }
        // resorte gigante decorativo sobre la puerta (icono del Saltarín Mayor)
        c.strokeStyle = '#d8d2e6'; c.lineWidth = 3;
        c.beginPath();
        for (let k = 0; k < 5; k++) c.lineTo(x - 10 + (k % 2 ? 20 : 0), y - 158 - k * 5);
        c.stroke();
        c.fillStyle = '#f08a2c'; c.beginPath(); c.ellipse(x, y - 186, 12, 8, 0, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#fff'; c.beginPath(); c.arc(x - 4, y - 188, 2.4, 0, Math.PI * 2); c.arc(x + 4, y - 188, 2.4, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#2a1a12'; c.beginPath(); c.arc(x - 4, y - 188, 1.1, 0, Math.PI * 2); c.arc(x + 4, y - 188, 1.1, 0, Math.PI * 2); c.fill();
    }

    // ---- Mundo 2 · El Bosque Sombrío: boca de la cueva del ácido, hongos, lianas y la jaula de Brisa ----
    function dibujarBocaAcido(c, x, y, ahora, avance) {
        const pulso = 0.85 + 0.15 * Math.sin(ahora / 260);
        c.save();
        // roca exterior de la cueva
        c.fillStyle = '#2c2a3e';
        c.beginPath();
        c.moveTo(x - 120, y); c.lineTo(x - 108, y - 70); c.quadraticCurveTo(x - 92, y - 150, x - 30, y - 174);
        c.quadraticCurveTo(x + 30, y - 190, x + 84, y - 132); c.quadraticCurveTo(x + 110, y - 90, x + 122, y); c.closePath(); c.fill();
        // musgo
        c.fillStyle = '#3d5a44'; c.beginPath(); c.ellipse(x - 56, y - 156, 26, 9, -0.4, 0, Math.PI * 2); c.fill();
        c.beginPath(); c.ellipse(x + 46, y - 170, 22, 8, 0.35, 0, Math.PI * 2); c.fill();
        // boca
        c.fillStyle = '#14101f';
        c.beginPath();
        c.moveTo(x - 68, y); c.lineTo(x - 64, y - 74); c.quadraticCurveTo(x - 58, y - 132, x, y - 136);
        c.quadraticCurveTo(x + 58, y - 132, x + 64, y - 74); c.lineTo(x + 68, y); c.closePath(); c.fill();
        // resplandor morado interior que crece con el avance
        const fuerza = 0.65 + 0.35 * avance;
        const gr = c.createRadialGradient(x, y - 54, 4, x, y - 54, 86);
        gr.addColorStop(0, `rgba(218, 164, 255, ${(0.6 * pulso * fuerza).toFixed(3)})`);
        gr.addColorStop(0.55, `rgba(150, 84, 220, ${(0.45 * pulso * fuerza).toFixed(3)})`);
        gr.addColorStop(1, 'rgba(60, 30, 100, 0)');
        c.fillStyle = gr;
        c.beginPath(); c.ellipse(x, y - 60, 62, 72, 0, 0, Math.PI * 2); c.fill();
        // dientes de roca en el borde superior
        c.fillStyle = '#332f47';
        for (const dx of [-46, -22, 8, 32]) {
            c.beginPath(); c.moveTo(x + dx, y - 126 + Math.abs(dx) * 0.2); c.lineTo(x + dx + 8, y - 98 + Math.abs(dx) * 0.15); c.lineTo(x + dx + 15, y - 124 + Math.abs(dx) * 0.2); c.closePath(); c.fill();
        }
        // burbujas moradas que suben del ácido
        for (let k = 0; k < 6; k++) {
            const t = (ahora / (1400 + k * 120) + k * 0.27) % 1;
            const bx = x - 36 + k * 14 + Math.sin(ahora / 320 + k * 2) * 5;
            const by = y - 4 - t * 96;
            c.fillStyle = `rgba(228, 192, 255, ${((1 - t) * 0.75).toFixed(3)})`;
            c.beginPath(); c.arc(bx, by, 2.4 + (k % 2) * 1.4, 0, Math.PI * 2); c.fill();
        }
        c.restore();
    }

    function dibujarHongos(ahora) {
        for (const h of hongos) {
            const x = Math.round(h.x), y = Math.round(h.y);
            const infla = h.infla ? 1 + 0.09 * Math.abs(Math.sin(ahora / 45)) : 1;
            // resplandor
            const g = ctx.createRadialGradient(x, y - 30, 2, x, y - 30, 44);
            g.addColorStop(0, h.infla ? 'rgba(202, 150, 255, 0.36)' : 'rgba(170, 120, 236, 0.22)');
            g.addColorStop(1, 'rgba(120, 80, 200, 0)');
            ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y - 30, 44, 0, Math.PI * 2); ctx.fill();
            // tallo
            ctx.fillStyle = '#e6dcc4'; ctx.fillRect(x - 6, y - 24, 12, 24);
            ctx.fillStyle = '#c9bea4'; ctx.fillRect(x - 6, y - 24, 4, 24);
            ctx.fillStyle = '#b3a88e'; ctx.fillRect(x - 8, y - 4, 16, 4);
            // carita dormilona
            ctx.fillStyle = '#5a4a63'; ctx.fillRect(x - 4, y - 15, 3, 2); ctx.fillRect(x + 1, y - 15, 3, 2);
            ctx.fillRect(x - 2, y - 10, 4, 1.6);
            // sombrero
            ctx.save(); ctx.translate(x, y - 24); ctx.scale(infla, infla);
            ctx.fillStyle = '#8d4fc4';
            ctx.beginPath(); ctx.ellipse(0, 2, 25, 19, 0, Math.PI, Math.PI * 2); ctx.closePath(); ctx.fill();
            ctx.fillStyle = '#6a3a9e'; ctx.fillRect(-25, 1, 50, 4);
            ctx.fillStyle = 'rgba(255,255,255,0.16)'; ctx.beginPath(); ctx.ellipse(-8, -7, 8, 5, -0.4, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#f1d6ff';
            for (const [sx, sy, sr] of [[-12, -2, 3.2], [3, -9, 3.8], [13, 0, 2.6], [-2, 2, 2.2]]) { ctx.beginPath(); ctx.arc(sx, sy, sr, 0, Math.PI * 2); ctx.fill(); }
            ctx.restore();
            // nube de esporas
            if (h.nube) {
                const n = h.nube;
                const k = Math.max(0, Math.min(1, 1 - n.t / n.dur));
                for (let j = 0; j < 9; j++) {
                    const ang = j * Math.PI * 2 / 9 + n.t * 0.8;
                    const rad = n.r * (0.3 + 0.5 * ((j * 37) % 10) / 10);
                    const px = n.x + Math.cos(ang) * rad;
                    const py = n.y + Math.sin(ang) * rad * 0.8;
                    ctx.fillStyle = `rgba(216, 240, 152, ${(0.32 * k + 0.1).toFixed(3)})`;
                    ctx.beginPath(); ctx.arc(px, py, 5 + (j % 3) * 2, 0, Math.PI * 2); ctx.fill();
                }
                ctx.strokeStyle = `rgba(226, 246, 170, ${(0.22 * k).toFixed(3)})`;
                ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2); ctx.stroke();
                // motitas brillantes
                for (let j = 0; j < 5; j++) {
                    const a2 = n.t * 2.2 + j * 1.3;
                    ctx.fillStyle = `rgba(246, 255, 200, ${(0.6 * k).toFixed(3)})`;
                    ctx.fillRect(Math.round(n.x + Math.cos(a2) * n.r * 0.55), Math.round(n.y + Math.sin(a2) * n.r * 0.45), 2, 2);
                }
            }
            // aviso: se infla y marca «!»
            if (h.infla) {
                ctx.fillStyle = 'rgba(244, 226, 255, 0.9)'; ctx.font = 'bold 15px system-ui, sans-serif'; ctx.textAlign = 'center';
                ctx.fillText('!', x, y - 56);
                ctx.textAlign = 'left';
            }
        }
    }

    function dibujarLianasMundo(ahora) {
        for (const l of lianas) {
            const b = puntoLiana(l);
            // hojas en el anclaje
            ctx.fillStyle = '#2f5a3c';
            ctx.beginPath(); ctx.ellipse(l.ax - 8, l.ay + 2, 11, 5, -0.5, 0, Math.PI * 2); ctx.fill();
            ctx.beginPath(); ctx.ellipse(l.ax + 9, l.ay + 1, 11, 5, 0.5, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#4f7d4c';
            ctx.beginPath(); ctx.ellipse(l.ax - 5, l.ay, 7, 3, -0.5, 0, Math.PI * 2); ctx.fill();
            // cuerda
            ctx.strokeStyle = '#243c28'; ctx.lineWidth = 5; ctx.lineCap = 'round';
            ctx.beginPath(); ctx.moveTo(l.ax, l.ay); ctx.lineTo(b.x, b.y); ctx.stroke();
            ctx.strokeStyle = l.estado === 'colgada' ? '#9ad06e' : '#6ea85a'; ctx.lineWidth = 3;
            ctx.beginPath(); ctx.moveTo(l.ax, l.ay); ctx.lineTo(b.x, b.y); ctx.stroke();
            ctx.lineCap = 'butt';
            // nudillo
            ctx.fillStyle = '#35633f'; ctx.beginPath(); ctx.arc(b.x, b.y, 8, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#7cbb5c'; ctx.beginPath(); ctx.arc(b.x, b.y, 5.5, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = 'rgba(255,255,255,0.4)'; ctx.beginPath(); ctx.arc(b.x - 2, b.y - 2, 2, 0, Math.PI * 2); ctx.fill();
        }
    }

    function dibujarJaulaBrisa(ahora) {
        if (!jaula) return;
        const x = jaula.x, y = jaula.y;
        const abierta = jaula.estado === 'abierta';
        const cy = y + 46 + (abierta ? jaula.caida : 0);
        ctx.save();
        if (!abierta) {
            // cuerda desde la rama hasta el nudo
            ctx.strokeStyle = '#3a2a1c'; ctx.lineWidth = 4;
            ctx.beginPath(); ctx.moveTo(x, y - 72); ctx.lineTo(x, y - 4); ctx.stroke();
            ctx.strokeStyle = '#8a6a44'; ctx.lineWidth = 2;
            ctx.beginPath(); ctx.moveTo(x, y - 72); ctx.lineTo(x, y - 4); ctx.stroke();
            // nudo
            ctx.fillStyle = '#6b4a2a'; ctx.beginPath(); ctx.arc(x, y + 2, 9, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#a97a4c'; ctx.beginPath(); ctx.arc(x, y + 2, 6, 0, Math.PI * 2); ctx.fill();
            // cuerda de la jaula
            ctx.strokeStyle = '#3a2a1c'; ctx.lineWidth = 4;
            ctx.beginPath(); ctx.moveTo(x, y + 8); ctx.lineTo(x, cy - 22); ctx.stroke();
        } else {
            // trozo de cuerda roto colgando
            ctx.strokeStyle = '#3a2a1c'; ctx.lineWidth = 4;
            ctx.beginPath(); ctx.moveTo(x, y - 72); ctx.lineTo(x + Math.sin(ahora / 160) * 4, y - 22); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(x, y + 8); ctx.lineTo(x, y + 20); ctx.stroke();
        }
        // jaula de ramas: cúpula y barrotes
        const cw = 26, chTop = cy - 24, chBot = cy + 22;
        const wobble = abierta ? Math.sin(ahora / 60) * 0.06 * Math.max(0, 1 - jaula.t) : 0;
        ctx.translate(x, cy); ctx.rotate(wobble); ctx.translate(-x, -cy);
        ctx.strokeStyle = '#2e2014'; ctx.lineWidth = 5;
        ctx.beginPath(); ctx.moveTo(x - cw, chBot); ctx.lineTo(x - cw, chTop + 6); ctx.quadraticCurveTo(x, chTop - 22, x + cw, chTop + 6); ctx.lineTo(x + cw, chBot); ctx.closePath(); ctx.stroke();
        ctx.strokeStyle = '#7d5a34'; ctx.lineWidth = 2.6;
        ctx.beginPath(); ctx.moveTo(x - cw, chBot); ctx.lineTo(x - cw, chTop + 6); ctx.quadraticCurveTo(x, chTop - 22, x + cw, chTop + 6); ctx.lineTo(x + cw, chBot); ctx.closePath(); ctx.stroke();
        for (const bx of [x - cw / 2, x + cw / 2]) {
            const extra = abierta && jaula.t < 0.4 ? (bx < x ? -7 : 7) : 0;
            ctx.beginPath(); ctx.moveTo(bx, chBot); ctx.quadraticCurveTo(bx + extra, (chTop + chBot) / 2, bx, chTop - 4); ctx.stroke();
        }
        ctx.beginPath(); ctx.moveTo(x - cw, chTop + 4); ctx.quadraticCurveTo(x, chTop - 6, x + cw, chTop + 4); ctx.stroke();
        ctx.fillStyle = '#4f7d4c';
        ctx.beginPath(); ctx.ellipse(x - cw, chTop + 2, 9, 4, -0.6, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.ellipse(x + cw, chBot - 2, 9, 4, 0.5, 0, Math.PI * 2); ctx.fill();
        if (!brisaRescatada) {
            // Brisa dormida dentro de la jaula (murciélaga morada)
            const by = cy + 2 + Math.sin(ahora / 420) * 1.5;
            ctx.fillStyle = '#52357f';
            ctx.beginPath(); ctx.moveTo(x - 12, by - 4); ctx.quadraticCurveTo(x - 27, by + 10, x - 12, by + 17); ctx.closePath(); ctx.fill();
            ctx.beginPath(); ctx.moveTo(x + 12, by - 4); ctx.quadraticCurveTo(x + 27, by + 10, x + 12, by + 17); ctx.closePath(); ctx.fill();
            ctx.fillStyle = '#6f4aa8'; ctx.beginPath(); ctx.ellipse(x, by, 13, 15, 0, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#8e6bd0'; ctx.beginPath(); ctx.ellipse(x - 3, by - 3, 6, 8, 0, 0, Math.PI * 2); ctx.fill();
            // orejas
            ctx.fillStyle = '#5a3a8c';
            ctx.beginPath(); ctx.moveTo(x - 11, by - 11); ctx.lineTo(x - 13, by - 23); ctx.lineTo(x - 3, by - 14); ctx.closePath(); ctx.fill();
            ctx.beginPath(); ctx.moveTo(x + 11, by - 11); ctx.lineTo(x + 13, by - 23); ctx.lineTo(x + 3, by - 14); ctx.closePath(); ctx.fill();
            ctx.fillStyle = '#c9a6f2';
            ctx.beginPath(); ctx.moveTo(x - 9, by - 13); ctx.lineTo(x - 11, by - 20); ctx.lineTo(x - 5, by - 14); ctx.closePath(); ctx.fill();
            ctx.beginPath(); ctx.moveTo(x + 9, by - 13); ctx.lineTo(x + 11, by - 20); ctx.lineTo(x + 5, by - 14); ctx.closePath(); ctx.fill();
            // ojos cerrados
            ctx.strokeStyle = '#2e1d4c'; ctx.lineWidth = 1.6;
            ctx.beginPath(); ctx.arc(x - 5, by - 2, 3, 0.2, Math.PI - 0.2); ctx.stroke();
            ctx.beginPath(); ctx.arc(x + 5, by - 2, 3, 0.2, Math.PI - 0.2); ctx.stroke();
        }
        ctx.restore();
        if (abierta) {
            // Brisa liberada: sale volando hacia arriba a la izquierda con destellos
            const t = jaula.t;
            const k = Math.min(1, t / 1.8);
            const bx = x - 70 * k + Math.sin(t * 5) * 8;
            const by = cy - 10 - 150 * k - Math.abs(Math.sin(t * 7)) * 6;
            if (t < 4.2) {
                const ala = Math.sin(t * 16) * 0.7;
                ctx.save(); ctx.globalAlpha = t > 3.2 ? Math.max(0, (4.2 - t)) : 1;
                ctx.translate(bx, by);
                ctx.fillStyle = '#8e6bd0';
                for (const s of [-1, 1]) {
                    ctx.save(); ctx.translate(s * 8, -2); ctx.scale(s, 1); ctx.rotate(ala);
                    ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(24, -12, 30, 4); ctx.quadraticCurveTo(18, 6, 12, 14); ctx.quadraticCurveTo(8, 6, 0, 8); ctx.closePath(); ctx.fill();
                    ctx.restore();
                }
                ctx.fillStyle = '#6f4aa8'; ctx.beginPath(); ctx.ellipse(0, 0, 11, 13, 0, 0, Math.PI * 2); ctx.fill();
                ctx.fillStyle = '#5a3a8c';
                ctx.beginPath(); ctx.moveTo(-9, -9); ctx.lineTo(-11, -20); ctx.lineTo(-2, -12); ctx.closePath(); ctx.fill();
                ctx.beginPath(); ctx.moveTo(9, -9); ctx.lineTo(11, -20); ctx.lineTo(2, -12); ctx.closePath(); ctx.fill();
                ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(-4, -2, 2.6, 0, Math.PI * 2); ctx.arc(4, -2, 2.6, 0, Math.PI * 2); ctx.fill();
                ctx.fillStyle = '#2e1d4c'; ctx.beginPath(); ctx.arc(-4, -2, 1.2, 0, Math.PI * 2); ctx.arc(4, -2, 1.2, 0, Math.PI * 2); ctx.fill();
                ctx.strokeStyle = '#2e1d4c'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.arc(0, 2, 3, 0.2, Math.PI - 0.2); ctx.stroke();
                ctx.restore();
                if (t < 1.8) {
                    // corazoncitos
                    for (let j = 0; j < 3; j++) {
                        const hx = x - 20 - j * 18 + Math.sin(t * 4 + j) * 6, hy = cy - 14 - t * 26 - j * 12;
                        ctx.fillStyle = `rgba(255, 150, 190, ${Math.max(0, 1 - t / 1.8).toFixed(3)})`;
                        ctx.beginPath(); ctx.arc(hx - 3, hy, 3.4, 0, Math.PI * 2); ctx.arc(hx + 3, hy, 3.4, 0, Math.PI * 2); ctx.fill();
                        ctx.beginPath(); ctx.moveTo(hx - 6.4, hy + 1.5); ctx.lineTo(hx, hy + 9.5); ctx.lineTo(hx + 6.4, hy + 1.5); ctx.closePath(); ctx.fill();
                    }
                }
            }
        }
    }

    // ---- Mundo 2 · La Cueva de la Marea Ácida: lagos, marea, plataformas que se hunden y compuerta ----
    function dibujarAcidoCuerpo(x0, x1, y, ahora, alfa = 1) {
        const base = 452;
        if (y >= base) return;
        ctx.save();
        const g = ctx.createLinearGradient(0, y, 0, base);
        g.addColorStop(0, `rgba(196, 128, 250, ${(0.82 * alfa).toFixed(3)})`);
        g.addColorStop(0.35, `rgba(148, 82, 220, ${(0.78 * alfa).toFixed(3)})`);
        g.addColorStop(1, `rgba(74, 30, 122, ${(0.86 * alfa).toFixed(3)})`);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(x0, base);
        for (let x = x0; x <= x1; x += 8) ctx.lineTo(x, y + Math.sin(x / 26 + ahora / 320) * 3.2 + Math.sin(x / 61 - ahora / 210) * 1.6);
        ctx.lineTo(x1, base);
        ctx.closePath(); ctx.fill();
        // cresta y espuma
        ctx.strokeStyle = `rgba(238, 200, 255, ${(0.75 * alfa).toFixed(3)})`;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        for (let x = x0; x <= x1; x += 8) {
            const yy = y + Math.sin(x / 26 + ahora / 320) * 3.2;
            if (x === x0) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
        }
        ctx.stroke();
        // burbujas que suben
        const nb = Math.max(2, Math.floor((x1 - x0) / 90));
        for (let k = 0; k < nb; k++) {
            const ciclo = (ahora / 1600 + k * 0.31) % 1;
            const bx = x0 + 14 + ((k * 67 + 23) % Math.max(1, x1 - x0 - 28));
            const by = base - 6 - ciclo * Math.max(8, base - y - 10);
            ctx.fillStyle = `rgba(228, 194, 255, ${((1 - ciclo) * 0.7 * alfa).toFixed(3)})`;
            ctx.beginPath(); ctx.arc(bx + Math.sin(ahora / 300 + k) * 4, by, 2.2 + (k % 2) * 1.2, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
    }

    function dibujarLagos(ahora) {
        for (const [lx0, lx1, ly] of (nivel.lagos || [])) dibujarAcidoCuerpo(lx0, lx1, ly, ahora, 0.97);
    }

    function dibujarMareas(ahora) {
        for (const m of mareasNivel) {
            dibujarAcidoCuerpo(m.x0, m.x1, m.nivel, ahora, 0.86);
            if (m.fase === 'sube' || m.fase === 'alta') {
                const a = 0.18 + 0.12 * Math.sin(ahora / 140);
                ctx.fillStyle = `rgba(240, 206, 255, ${a.toFixed(3)})`;
                for (let k = 0; k < 6; k++) {
                    const bx = m.x0 + 20 + ((k * 53 + ahora / 12) % Math.max(1, m.x1 - m.x0 - 40));
                    ctx.fillRect(bx, m.nivel + 5 + (k % 2) * 5, 3, 3);
                }
            }
        }
    }

    function dibujarBancos(ahora) {
        for (const [bx, by, bw] of (nivel.bancos || [])) {
            ctx.fillStyle = '#2f2a48'; ctx.fillRect(bx, by, bw, 14);
            ctx.fillStyle = '#4a426d'; ctx.fillRect(bx, by, bw, 4);
            ctx.fillStyle = '#6f5a9c';
            ctx.beginPath(); ctx.ellipse(bx + bw * 0.3, by, 10, 3, 0, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = 'rgba(196, 140, 250, 0.25)'; ctx.fillRect(bx, by + 12, bw, 3);
        }
    }

    function dibujarHundibles(ahora) {
        for (const pl of hundibles) {
            if (pl.estado === 'hundida') {
                for (let k = 0; k < 3; k++) {
                    const t = (ahora / 500 + k * 0.33) % 1;
                    ctx.strokeStyle = `rgba(228, 196, 255, ${((1 - t) * 0.5).toFixed(3)})`;
                    ctx.lineWidth = 1.6;
                    ctx.beginPath(); ctx.ellipse(pl.x + pl.w * (0.25 + 0.25 * k), pl.y0 + 8, 8 + t * 14, 3 + t * 3, 0, 0, Math.PI * 2); ctx.stroke();
                }
                continue;
            }
            const hundiendo = pl.estado === 'hundiendo';
            const jx = hundiendo ? Math.sin(ahora / 26) * 1.2 : 0;
            const x = Math.round(pl.x + jx), y = Math.round(pl.y);
            ctx.save();
            // resplandor flotante
            const gl = ctx.createRadialGradient(x + pl.w / 2, y + pl.h, 4, x + pl.w / 2, y + pl.h, pl.w * 0.7);
            gl.addColorStop(0, 'rgba(170, 110, 242, 0.34)');
            gl.addColorStop(1, 'rgba(120, 70, 200, 0)');
            ctx.fillStyle = gl; ctx.fillRect(x - 20, y - 6, pl.w + 40, 44);
            // losa de piedra flotante
            ctx.fillStyle = hundiendo ? '#5d4f88' : '#665a96';
            ctx.beginPath();
            ctx.moveTo(x + 6, y); ctx.lineTo(x + pl.w - 6, y); ctx.lineTo(x + pl.w, y + 5); ctx.lineTo(x + pl.w - 10, y + pl.h); ctx.lineTo(x + 10, y + pl.h); ctx.lineTo(x, y + 5); ctx.closePath(); ctx.fill();
            ctx.fillStyle = '#8f80c4'; ctx.fillRect(x + 6, y, pl.w - 12, 4);
            ctx.fillStyle = 'rgba(230, 210, 255, 0.4)'; ctx.fillRect(x + 10, y, pl.w - 24, 2);
            if (hundiendo) {
                ctx.fillStyle = `rgba(255, 180, 120, ${(0.5 + 0.4 * Math.sin(ahora / 70)).toFixed(3)})`;
                for (let k = 0; k < 3; k++) ctx.fillRect(x + pl.w / 2 - 16 + k * 12, y + 7, 7, 3);
                ctx.strokeStyle = 'rgba(30, 20, 50, 0.65)'; ctx.lineWidth = 1.5;
                ctx.beginPath(); ctx.moveTo(x + pl.w * 0.3, y + 5); ctx.lineTo(x + pl.w * 0.38, y + pl.h - 2); ctx.moveTo(x + pl.w * 0.66, y + 4); ctx.lineTo(x + pl.w * 0.58, y + pl.h - 1); ctx.stroke();
            }
            ctx.restore();
        }
    }

    function dibujarCompuertaAcido(c, x, y, ahora, avance) {
        const pulso = 0.85 + 0.15 * Math.sin(ahora / 280);
        c.save();
        // muro de piedra con la compuerta
        c.fillStyle = '#3a3352';
        c.beginPath();
        c.moveTo(x - 120, y); c.lineTo(x - 110, y - 128); c.lineTo(x - 76, y - 172); c.lineTo(x + 76, y - 172); c.lineTo(x + 110, y - 128); c.lineTo(x + 120, y); c.closePath(); c.fill();
        // sillares
        c.strokeStyle = 'rgba(22, 16, 36, 0.5)'; c.lineWidth = 2;
        for (let yy = y - 152; yy < y; yy += 26) {
            const m = Math.max(0, (yy - (y - 152))) * 0.3;
            c.beginPath(); c.moveTo(x - 112 + m, yy); c.lineTo(x + 112 - m, yy); c.stroke();
        }
        // arco de la compuerta
        c.fillStyle = '#171226';
        c.beginPath();
        c.moveTo(x - 64, y); c.lineTo(x - 64, y - 86); c.quadraticCurveTo(x - 60, y - 146, x, y - 150);
        c.quadraticCurveTo(x + 60, y - 146, x + 64, y - 86); c.lineTo(x + 64, y); c.closePath(); c.fill();
        // resplandor del ácido detrás de la compuerta
        const gr = c.createRadialGradient(x, y - 58, 4, x, y - 58, 84);
        gr.addColorStop(0, `rgba(214, 154, 255, ${(0.58 * pulso).toFixed(3)})`);
        gr.addColorStop(0.55, `rgba(150, 84, 220, ${(0.44 * pulso).toFixed(3)})`);
        gr.addColorStop(1, 'rgba(60, 30, 100, 0)');
        c.fillStyle = gr; c.beginPath(); c.ellipse(x, y - 62, 60, 76, 0, 0, Math.PI * 2); c.fill();
        // las tres válvulas dibujadas en la piedra (ruedas con radios)
        const valvulas = [[x - 34, y - 80, 12], [x, y - 108, 15], [x + 34, y - 80, 12]];
        for (const [vx, vy, vr] of valvulas) {
            c.fillStyle = '#2c2444'; c.beginPath(); c.arc(vx, vy, vr + 4, 0, Math.PI * 2); c.fill();
            c.strokeStyle = '#9c8fc8'; c.lineWidth = 3; c.beginPath(); c.arc(vx, vy, vr, 0, Math.PI * 2); c.stroke();
            c.strokeStyle = '#c9b6ee'; c.lineWidth = 2.2;
            for (let k = 0; k < 3; k++) {
                const a = k * Math.PI / 3 + 0.3;
                c.beginPath(); c.moveTo(vx - Math.cos(a) * vr, vy - Math.sin(a) * vr); c.lineTo(vx + Math.cos(a) * vr, vy + Math.sin(a) * vr); c.stroke();
            }
            c.fillStyle = '#ffe08a'; c.beginPath(); c.arc(vx, vy, vr * 0.28, 0, Math.PI * 2); c.fill();
        }
        // musgo y burbujas
        c.fillStyle = '#3d5a44'; c.beginPath(); c.ellipse(x - 88, y - 150, 22, 8, -0.4, 0, Math.PI * 2); c.fill();
        c.beginPath(); c.ellipse(x + 82, y - 158, 20, 7, 0.3, 0, Math.PI * 2); c.fill();
        for (let k = 0; k < 5; k++) {
            const t = (ahora / (1500 + k * 130) + k * 0.23) % 1;
            const bx = x - 40 + k * 20 + Math.sin(ahora / 300 + k * 2) * 5;
            const by = y - 4 - t * 96;
            c.fillStyle = `rgba(228, 192, 255, ${((1 - t) * 0.7).toFixed(3)})`;
            c.beginPath(); c.arc(bx, by, 2.4 + (k % 2) * 1.3, 0, Math.PI * 2); c.fill();
        }
        c.restore();
    }

    // ---- Mundo 2 · El Lago de Ácido: balsas, lago, corrientes, válvulas, Ruperto y la isla del Guardián ----
    function dibujarBalsas(ahora) {
        for (const b of balsas) {
            const x = Math.round(b.x), y = Math.round(b.y);
            const bob = Math.sin(ahora / 420 + b.x0 * 0.01) * 1.0;
            ctx.fillStyle = 'rgba(46, 20, 84, 0.4)';
            ctx.fillRect(x - 4, y + b.h + 2 + bob, b.w + 8, 4);
            // troncos de la balsa
            ctx.fillStyle = '#6e4a28';
            ctx.fillRect(x + 6, y + bob, b.w - 12, b.h);
            ctx.beginPath(); ctx.arc(x + 6, y + bob + b.h / 2, b.h / 2, 0, Math.PI * 2); ctx.arc(x + b.w - 6, y + bob + b.h / 2, b.h / 2, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#8a6238'; ctx.fillRect(x + 8, y + bob, b.w - 16, 5);
            ctx.fillStyle = '#a87c4c'; ctx.fillRect(x + 12, y + bob + 1, b.w - 26, 2);
            // cuerdas y poste con farolillo
            ctx.strokeStyle = '#3a2412'; ctx.lineWidth = 2;
            for (const lx of [0.28, 0.72]) { ctx.beginPath(); ctx.moveTo(x + b.w * lx, y + bob); ctx.lineTo(x + b.w * lx, y + b.h + bob); ctx.stroke(); }
            ctx.fillStyle = '#4a2f18'; ctx.fillRect(x + 5, y - 2 + bob, 4, 9);
            ctx.fillStyle = '#ffd98a'; ctx.beginPath(); ctx.arc(x + 7, y - 2 + bob, 2.6, 0, Math.PI * 2); ctx.fill();
        }
    }

    function dibujarLagoAcido(ahora) {
        if (!lago) return;
        dibujarAcidoCuerpo(lago.x0, lago.x1, lago.nivel, ahora, 0.93);
        // brillo de la superficie y algún remolino
        ctx.fillStyle = 'rgba(238, 206, 255, 0.16)';
        for (let k = 0; k < 12; k++) {
            const bx = lago.x0 + 30 + ((k * 413 + ahora / 14) % Math.max(1, lago.x1 - lago.x0 - 60));
            ctx.fillRect(bx, lago.nivel + 8 + (k % 3) * 9, 16 + (k % 3) * 8, 2);
        }
    }

    function dibujarCorrientes(ahora) {
        for (const c of corrientes) {
            // líneas de corriente que empujan hacia la derecha
            ctx.strokeStyle = 'rgba(190, 224, 255, 0.16)'; ctx.lineWidth = 2;
            for (let k = 0; k < 6; k++) {
                const y = c.y0 + 40 + k * ((c.y1 - c.y0) / 6);
                const off = (ahora / 9 + k * 90) % 160;
                for (let x = c.x0 + off - 160; x < c.x1; x += 160) {
                    const x0 = Math.max(c.x0, x), x1 = Math.min(c.x1, x + 70);
                    if (x1 > x0) { ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x1, y); ctx.stroke(); }
                }
            }
            // burbujas que marcan la corriente
            for (let k = 0; k < 10; k++) {
                const t = (ahora / 2600 + k * 0.37) % 1;
                const bx = c.x0 + ((k * 173 + t * (c.x1 - c.x0)) % Math.max(1, c.x1 - c.x0));
                const by = c.y0 + 30 + ((k * 53) % Math.max(1, c.y1 - c.y0 - 60));
                ctx.fillStyle = `rgba(190, 224, 255, ${(0.18 + 0.12 * Math.sin(ahora / 400 + k)).toFixed(3)})`;
                ctx.beginPath(); ctx.arc(bx, by, 2.2 + (k % 3) * 0.8, 0, Math.PI * 2); ctx.fill();
            }
        }
    }

    function dibujarValvulas(ahora) {
        for (const v of valvulas) {
            const x = Math.round(v.x), y = Math.round(v.y);
            const prensa = v.estado === 'prensa';
            const yv = prensa ? y + 16 : y;
            ctx.save();
            // base de piedra sobre la plataforma
            ctx.fillStyle = '#3a3552'; ctx.fillRect(x - 26, y + 16, 52, 7);
            ctx.fillStyle = '#5a5478'; ctx.fillRect(x - 26, y + 16, 52, 2);
            if (!prensa) {
                const gl = ctx.createRadialGradient(x, y + 4, 2, x, y + 4, 42);
                gl.addColorStop(0, 'rgba(255, 220, 130, 0.25)'); gl.addColorStop(1, 'rgba(255, 220, 130, 0)');
                ctx.fillStyle = gl; ctx.fillRect(x - 44, y - 36, 88, 72);
            }
            // cuerpo de la válvula
            ctx.fillStyle = '#4c4668'; ctx.fillRect(x - 20, yv, 40, 22);
            ctx.fillStyle = '#6f6894'; ctx.fillRect(x - 20, yv, 40, 5);
            ctx.fillStyle = '#2e2944'; ctx.fillRect(x - 20, yv + 17, 40, 5);
            // volante
            ctx.strokeStyle = '#c8b8ee'; ctx.lineWidth = 3.5;
            ctx.beginPath(); ctx.arc(x, yv - 4, 11, 0, Math.PI * 2); ctx.stroke();
            ctx.strokeStyle = '#8f80c4'; ctx.lineWidth = 2.4;
            for (let k = 0; k < 3; k++) {
                const a = k * Math.PI / 3 + 0.2;
                ctx.beginPath(); ctx.moveTo(x - Math.cos(a) * 10, yv - 4 - Math.sin(a) * 10); ctx.lineTo(x + Math.cos(a) * 10, yv - 4 + Math.sin(a) * 10); ctx.stroke();
            }
            ctx.fillStyle = prensa ? '#7d8f6f' : '#ffe08a'; ctx.beginPath(); ctx.arc(x, yv - 4, 3, 0, Math.PI * 2); ctx.fill();
            if (!prensa) {
                const bobF = Math.sin(ahora / 240) * 2;
                ctx.fillStyle = 'rgba(255, 224, 140, 0.85)';
                ctx.beginPath(); ctx.moveTo(x, yv - 26 + bobF); ctx.lineTo(x - 6, yv - 34 + bobF); ctx.lineTo(x + 6, yv - 34 + bobF); ctx.closePath(); ctx.fill();
            } else if (v.t < 1.2) {
                const k = 1 - v.t / 1.2;
                for (let j = 0; j < 5; j++) {
                    const px = x - 22 + j * 11 + Math.sin(v.t * 6 + j) * 6;
                    const py = yv - 10 - v.t * 40 - j * 4;
                    ctx.fillStyle = `rgba(180, 240, 170, ${(0.5 * k).toFixed(3)})`;
                    ctx.beginPath(); ctx.arc(px, py, 5 + j % 2 * 2, 0, Math.PI * 2); ctx.fill();
                }
            }
            ctx.restore();
        }
    }

    function dibujarRuperto(ahora) {
        const r = nivel.ruperto;
        if (!r || !lago) return;
        if (!secoEnLago(lago, r.y)) return; // aún bajo el ácido
        const x = Math.round(r.x), y = Math.round(r.y);
        const salto = rupertoRescatado ? Math.abs(Math.sin(ahora / 180)) * 10 : 0;
        ctx.save();
        ctx.fillStyle = 'rgba(10, 8, 24, 0.3)'; ctx.beginPath(); ctx.ellipse(x, y + 1, 15, 4, 0, 0, Math.PI * 2); ctx.fill();
        ctx.translate(x, y - salto);
        // sprite de Ruperto (48x48, ancla pies (24, 44))
        if (rupertoImg.complete && rupertoImg.naturalWidth) {
            let f;
            if (!rupertoRescatado) f = 11; // triste/atrapado
            else f = salto > 4 ? 6 : (Math.floor(ahora / 240) % 2); // salta contento o idle
            ctx.drawImage(rupertoImg, f * 48, 0, 48, 48, -24, -44, 48, 48);
        } else {
            ctx.fillStyle = '#49b3a6'; ctx.beginPath(); ctx.ellipse(0, -14, 14, 13, 0, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#f8f6ea'; ctx.beginPath(); ctx.arc(-7, -24, 4, 0, Math.PI * 2); ctx.arc(7, -24, 4, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
        if (!rupertoRescatado) {
            for (let k = 0; k < 2; k++) {
                const t = (ahora / 900 + k * 0.5) % 1;
                ctx.fillStyle = `rgba(230, 244, 255, ${((1 - t) * 0.7).toFixed(3)})`;
                ctx.beginPath(); ctx.arc(x + 20 + k * 6, y - 42 - t * 18, 2.4 + k, 0, Math.PI * 2); ctx.fill();
            }
        }
    }

    function dibujarIslaGuardian(c, x, y, ahora, avance) {
        const pulso = 0.85 + 0.15 * Math.sin(ahora / 300);
        c.save();
        // puente de roca que sale hacia la isla
        c.fillStyle = '#3a3352';
        c.beginPath(); c.moveTo(x - 150, y); c.quadraticCurveTo(x - 110, y - 34, x - 60, y - 30); c.lineTo(x - 60, y); c.closePath(); c.fill();
        c.fillStyle = '#4c4468'; c.fillRect(x - 132, y - 18, 64, 5);
        // isla del Guardián con arco y tres válvulas
        c.fillStyle = '#2c2742';
        c.beginPath(); c.moveTo(x - 70, y); c.quadraticCurveTo(x - 40, y - 90, x + 6, y - 104); c.quadraticCurveTo(x + 62, y - 88, x + 86, y); c.closePath(); c.fill();
        c.fillStyle = '#14101f';
        c.beginPath(); c.moveTo(x - 34, y); c.lineTo(x - 34, y - 54); c.quadraticCurveTo(x, y - 92, x + 34, y - 54); c.lineTo(x + 34, y); c.closePath(); c.fill();
        const gr = c.createRadialGradient(x, y - 36, 3, x, y - 36, 62);
        gr.addColorStop(0, `rgba(214, 154, 255, ${(0.55 * pulso).toFixed(3)})`);
        gr.addColorStop(0.6, `rgba(150, 84, 220, ${(0.4 * pulso).toFixed(3)})`);
        gr.addColorStop(1, 'rgba(60, 30, 100, 0)');
        c.fillStyle = gr; c.beginPath(); c.ellipse(x, y - 40, 44, 52, 0, 0, Math.PI * 2); c.fill();
        for (const [vx, vy, vr] of [[x - 18, y - 48, 8], [x, y - 64, 10], [x + 18, y - 48, 8]]) {
            c.fillStyle = '#2c2444'; c.beginPath(); c.arc(vx, vy, vr + 3, 0, Math.PI * 2); c.fill();
            c.strokeStyle = '#b3a4dd'; c.lineWidth = 2.4; c.beginPath(); c.arc(vx, vy, vr, 0, Math.PI * 2); c.stroke();
            c.strokeStyle = '#d7c6f4'; c.lineWidth = 1.8;
            for (let k = 0; k < 3; k++) { const a = k * Math.PI / 3 + 0.3; c.beginPath(); c.moveTo(vx - Math.cos(a) * vr, vy - Math.sin(a) * vr); c.lineTo(vx + Math.cos(a) * vr, vy + Math.sin(a) * vr); c.stroke(); }
            c.fillStyle = '#ffe08a'; c.beginPath(); c.arc(vx, vy, vr * 0.28, 0, Math.PI * 2); c.fill();
        }
        for (let k = 0; k < 6; k++) {
            const t = (ahora / (1400 + k * 120) + k * 0.23) % 1;
            const bx = x - 40 + k * 16 + Math.sin(ahora / 300 + k * 2) * 5;
            const by = y - 2 - t * 78;
            c.fillStyle = `rgba(228, 192, 255, ${((1 - t) * 0.7).toFixed(3)})`;
            c.beginPath(); c.arc(bx, by, 2.4 + (k % 2) * 1.3, 0, Math.PI * 2); c.fill();
        }
        c.restore();
    }

    // ---- Mundo 3 · El Camino a la Fortaleza: fortaleza de madera al fondo, puerta, redes y Tula ----
    function dibujarFortalezaFondo(c, cx, cy, s, ahora) {
        c.save(); c.translate(cx, cy); c.scale(s, s);
        const madera = '#5a3c3a', maderaOsc = '#3f2828', maderaCl = '#7a5448', techo = '#8a3c3c';
        // empalizada
        for (let x = -86; x <= 86; x += 17) {
            c.fillStyle = x % 34 === 0 ? maderaCl : madera; c.fillRect(x - 6, -56, 12, 58);
            c.beginPath(); c.moveTo(x - 6, -56); c.lineTo(x, -68); c.lineTo(x + 6, -56); c.closePath(); c.fill();
        }
        // torre izquierda
        c.fillStyle = madera; c.fillRect(-78, -128, 40, 74);
        c.fillStyle = maderaCl; c.fillRect(-78, -128, 10, 74);
        c.fillStyle = maderaOsc; c.fillRect(-72, -112, 12, 16);
        // torre derecha (más alta, la del Capitán)
        c.fillStyle = madera; c.fillRect(34, -156, 44, 102);
        c.fillStyle = maderaCl; c.fillRect(34, -156, 11, 102);
        c.fillStyle = maderaOsc; c.fillRect(42, -138, 12, 18); c.fillRect(62, -138, 8, 14);
        // tejados
        c.fillStyle = techo; c.beginPath(); c.moveTo(-86, -128); c.lineTo(-58, -160); c.lineTo(-30, -128); c.closePath(); c.fill();
        c.beginPath(); c.moveTo(26, -156); c.lineTo(56, -196); c.lineTo(86, -156); c.closePath(); c.fill();
        // banderas piratas ondeando
        for (const [fx, fy, fw] of [[-58, -160, 22], [56, -196, 26]]) {
            c.fillStyle = '#3a2a22'; c.fillRect(fx - 1, fy - 30, 3, 32);
            const wv = Math.sin(ahora / 260 + fx) * 3;
            c.fillStyle = '#22202c'; c.beginPath(); c.moveTo(fx + 2, fy - 30); c.lineTo(fx + fw + wv, fy - 25); c.lineTo(fx + fw * 0.8 + wv, fy - 14); c.lineTo(fx + 2, fy - 12); c.closePath(); c.fill();
            c.fillStyle = '#e8e2d2'; c.beginPath(); c.arc(fx + fw * 0.5, fy - 21, 3.4, 0, Math.PI * 2); c.fill();
            c.fillStyle = '#22202c'; c.beginPath(); c.arc(fx + fw * 0.5 - 1.3, fy - 21.6, 1, 0, Math.PI * 2); c.arc(fx + fw * 0.5 + 1.3, fy - 21.6, 1, 0, Math.PI * 2); c.fill();
        }
        // puerta
        c.fillStyle = maderaOsc; c.beginPath(); c.moveTo(-18, 0); c.lineTo(-18, -42); c.quadraticCurveTo(0, -62, 18, -42); c.lineTo(18, 0); c.closePath(); c.fill();
        c.fillStyle = '#2a1a1a'; c.beginPath(); c.moveTo(-11, 0); c.lineTo(-11, -38); c.quadraticCurveTo(0, -52, 11, -38); c.lineTo(11, 0); c.closePath(); c.fill();
        c.restore();
    }

    function dibujarPuertaFortaleza(c, x, y, ahora) {
        const madera = '#6a4632', maderaCl = '#8f6244', maderaOsc = '#3c261a', techo = '#8a3c3c';
        c.save();
        // empalizada lateral
        for (const lado of [-1, 1]) {
            for (let k = 0; k < 5; k++) {
                const px = x + lado * (64 + k * 20);
                c.fillStyle = k % 2 ? maderaCl : madera; c.fillRect(px - 8, y - 118 - (k % 2) * 8, 16, 118 + (k % 2) * 8);
                c.fillStyle = maderaOsc; c.fillRect(px - 8, y - 122 - (k % 2) * 8, 16, 5);
                c.beginPath(); c.moveTo(px - 8, y - 122 - (k % 2) * 8); c.lineTo(px, y - 134 - (k % 2) * 8); c.lineTo(px + 8, y - 122 - (k % 2) * 8); c.closePath(); c.fill();
            }
        }
        // torres gemelas
        for (const lado of [-1, 1]) {
            const tx = x + lado * 74;
            c.fillStyle = madera; c.fillRect(tx - 30, y - 164, 60, 164);
            c.fillStyle = maderaCl; c.fillRect(tx - 30, y - 164, 12, 164);
            c.fillStyle = maderaOsc; c.fillRect(tx + 16, y - 164, 14, 164);
            for (let yy = y - 150; yy < y - 10; yy += 24) { c.fillStyle = 'rgba(40, 24, 16, 0.45)'; c.fillRect(tx - 29, yy, 58, 2); }
            // tejado
            c.fillStyle = techo; c.beginPath(); c.moveTo(tx - 38, y - 162); c.lineTo(tx, y - 222); c.lineTo(tx + 38, y - 162); c.closePath(); c.fill();
            c.strokeStyle = '#47201e'; c.lineWidth = 3; c.stroke();
            // ventana con luz
            c.fillStyle = '#ffd98a'; c.fillRect(tx - 7, y - 140, 14, 20);
            c.fillStyle = 'rgba(255, 216, 140, 0.22)'; c.beginPath(); c.arc(tx, y - 130, 22, 0, Math.PI * 2); c.fill();
            // bandera pirata
            const bx = tx, by = y - 222, wv = Math.sin(ahora / 240 + lado) * 3;
            c.fillStyle = '#3a2a22'; c.fillRect(bx - 1.5, by - 42, 3, 44);
            c.fillStyle = '#23212e'; c.beginPath(); c.moveTo(bx + 2, by - 42); c.lineTo(bx + 34 + wv, by - 36); c.lineTo(bx + 28 + wv, by - 22); c.lineTo(bx + 2, by - 20); c.closePath(); c.fill();
            c.fillStyle = '#e8e2d2'; c.beginPath(); c.arc(bx + 17, by - 31, 5, 0, Math.PI * 2); c.fill();
            c.fillStyle = '#23212e'; c.beginPath(); c.arc(bx + 15, by - 32, 1.5, 0, Math.PI * 2); c.arc(bx + 19, by - 32, 1.5, 0, Math.PI * 2); c.fill();
            c.fillRect(bx + 15, by - 28, 4, 1.6);
        }
        // arco de entrada de madera
        c.fillStyle = maderaOsc; c.beginPath(); c.moveTo(x - 46, y); c.lineTo(x - 46, y - 96); c.quadraticCurveTo(x, y - 160, x + 46, y - 96); c.lineTo(x + 46, y); c.closePath(); c.fill();
        c.fillStyle = '#2a1912'; c.beginPath(); c.moveTo(x - 34, y); c.lineTo(x - 34, y - 90); c.quadraticCurveTo(x, y - 140, x + 34, y - 90); c.lineTo(x + 34, y); c.closePath(); c.fill();
        c.strokeStyle = madera; c.lineWidth = 4;
        for (const gx of [-18, 0, 18]) { c.beginPath(); c.moveTo(x + gx, y - 120 + Math.abs(gx) * 0.5); c.lineTo(x + gx, y); c.stroke(); }
        c.beginPath(); c.moveTo(x - 34, y - 48); c.lineTo(x + 34, y - 48); c.stroke();
        // calavera en el arco
        c.fillStyle = '#ece6d6'; c.beginPath(); c.arc(x, y - 132, 10, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#2a1912'; c.beginPath(); c.arc(x - 3.6, y - 133, 2.4, 0, Math.PI * 2); c.arc(x + 3.6, y - 133, 2.4, 0, Math.PI * 2); c.fill();
        c.fillRect(x - 3, y - 127, 6, 2.2);
        // antorcha
        c.fillStyle = '#4a3220'; c.fillRect(x - 58, y - 70, 5, 26);
        c.fillStyle = '#ff9a3c'; c.beginPath(); c.ellipse(x - 55.5, y - 76 + Math.sin(ahora / 120) * 2, 5, 8, 0, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#ffe08a'; c.beginPath(); c.ellipse(x - 55.5, y - 75 + Math.sin(ahora / 120) * 2, 2.6, 4.4, 0, 0, Math.PI * 2); c.fill();
        c.restore();
    }

    function dibujarPuertaTorres(c, x, y, ahora) {
        // Puerta interior de piedra que sube a Las Torres y el Tejado (meta de El Interior de la Fortaleza).
        const piedra = '#77738c', piedraOsc = '#3c384e', madera = '#5a3b2c', maderaOsc = '#33201a', hierro = '#3a3d4c';
        c.save();
        c.fillStyle = piedraOsc;
        c.beginPath(); c.moveTo(x - 52, y); c.lineTo(x - 52, y - 96); c.quadraticCurveTo(x, y - 164, x + 52, y - 96); c.lineTo(x + 52, y); c.closePath(); c.fill();
        c.fillStyle = piedra;
        c.beginPath(); c.moveTo(x - 44, y); c.lineTo(x - 44, y - 94); c.quadraticCurveTo(x, y - 148, x + 44, y - 94); c.lineTo(x + 44, y); c.closePath(); c.fill();
        c.strokeStyle = piedraOsc; c.lineWidth = 2;
        for (let k = -2; k <= 2; k++) {
            if (!k) continue;
            c.beginPath(); c.moveTo(x + k * 16, y - 2); c.lineTo(x + k * 16, y - 92); c.stroke();
        }
        // puerta de madera con flejes de hierro
        c.fillStyle = maderaOsc;
        c.beginPath(); c.moveTo(x - 32, y); c.lineTo(x - 32, y - 86); c.quadraticCurveTo(x, y - 130, x + 32, y - 86); c.lineTo(x + 32, y); c.closePath(); c.fill();
        c.fillStyle = madera;
        c.beginPath(); c.moveTo(x - 26, y); c.lineTo(x - 26, y - 84); c.quadraticCurveTo(x, y - 120, x + 26, y - 84); c.lineTo(x + 26, y); c.closePath(); c.fill();
        c.strokeStyle = maderaOsc; c.lineWidth = 2;
        for (const gx of [-13, 0, 13]) { c.beginPath(); c.moveTo(x + gx, y - 112 + Math.abs(gx) * 0.6); c.lineTo(x + gx, y); c.stroke(); }
        c.fillStyle = hierro; c.fillRect(x - 26, y - 44, 52, 5); c.fillRect(x - 26, y - 90, 52, 5);
        c.fillStyle = '#8a90a4';
        for (const [rx, ry] of [[-21, -42], [21, -42], [-21, -88], [21, -88]]) { c.beginPath(); c.arc(x + rx, y + ry, 2, 0, Math.PI * 2); c.fill(); }
        // emblema: flecha hacia las torres
        c.fillStyle = '#e8c25e'; c.beginPath(); c.moveTo(x, y - 100); c.lineTo(x + 10, y - 82); c.lineTo(x + 4, y - 82); c.lineTo(x + 4, y - 68); c.lineTo(x - 4, y - 68); c.lineTo(x - 4, y - 82); c.lineTo(x - 10, y - 82); c.closePath(); c.fill();
        // antorchas a los lados
        for (const lado of [-1, 1]) {
            const tx = x + lado * 60, flk = Math.sin(ahora / 110 + lado) * 1.6;
            c.fillStyle = '#3a2a26'; c.fillRect(tx - 2, y - 76, 4, 22);
            c.fillStyle = '#5a4238'; c.fillRect(tx - 5, y - 80, 10, 4);
            c.fillStyle = '#ff9a3c'; c.beginPath(); c.ellipse(tx, y - 88 + flk * 0.4, 4.5, 8, 0, 0, Math.PI * 2); c.fill();
            c.fillStyle = '#ffe08a'; c.beginPath(); c.ellipse(tx, y - 87 + flk * 0.4, 2.2, 4.4, 0, 0, Math.PI * 2); c.fill();
        }
        // cartel «TORRES»
        c.fillStyle = '#2f2024'; c.fillRect(x - 26, y - 166, 52, 15);
        c.strokeStyle = '#e8c25e'; c.lineWidth = 1.5; c.strokeRect(x - 25, y - 165, 50, 13);
        c.fillStyle = '#ffe9a8'; c.font = 'bold 9px system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
        c.fillText('TORRES', x, y - 158);
        c.textAlign = 'left'; c.textBaseline = 'alphabetic';
        c.restore();
    }

    function dibujarBocaCapitan(c, x, y, ahora) {
        // Torre-trampilla del Capitán en lo alto del tejado (meta de Las Torres y el Tejado).
        const piedra = '#6d6884', piedraOsc = '#3b3650', piedraCl = '#9590ac', teja = '#9c4a3a', tejaOsc = '#6d3028', tejaCl = '#c2664c', madera = '#5a3b2c';
        c.save();
        // cuerpo de la torreta
        c.fillStyle = piedra; c.fillRect(x - 46, y - 118, 92, 118);
        c.fillStyle = piedraCl; c.fillRect(x - 46, y - 118, 10, 118);
        c.fillStyle = piedraOsc; c.fillRect(x + 34, y - 118, 12, 118);
        c.strokeStyle = piedraOsc; c.lineWidth = 2;
        for (let yy = y - 96; yy < y; yy += 24) { c.beginPath(); c.moveTo(x - 44, yy); c.lineTo(x + 44, yy); c.stroke(); }
        // almenas
        for (let bx = x - 48; bx < x + 46; bx += 16) { c.fillStyle = piedra; c.fillRect(bx, y - 130, 10, 14); c.strokeRect(bx, y - 130, 10, 14); }
        // tejado cónico de tejas
        c.fillStyle = tejaOsc; c.beginPath(); c.moveTo(x - 56, y - 128); c.lineTo(x, y - 190); c.lineTo(x + 56, y - 128); c.closePath(); c.fill();
        c.fillStyle = teja; c.beginPath(); c.moveTo(x - 48, y - 128); c.lineTo(x, y - 182); c.lineTo(x + 48, y - 128); c.closePath(); c.fill();
        c.strokeStyle = tejaCl; c.lineWidth = 2;
        for (let k = -2; k <= 2; k++) { c.beginPath(); c.moveTo(x + k * 12, y - 128); c.lineTo(x + k * 4, y - 166); c.stroke(); }
        // veleta con bandera pirata
        c.fillStyle = '#2e2438'; c.fillRect(x - 1.5, y - 214, 3, 26);
        const wv = Math.sin(ahora / 240) * 3;
        c.fillStyle = '#23212e'; c.beginPath(); c.moveTo(x + 2, y - 214); c.lineTo(x + 32 + wv, y - 208); c.lineTo(x + 26 + wv, y - 196); c.lineTo(x + 2, y - 194); c.closePath(); c.fill();
        c.fillStyle = '#e8e2d2'; c.beginPath(); c.arc(x + 15, y - 204, 4, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#23212e'; c.beginPath(); c.arc(x + 13.5, y - 204.6, 1.2, 0, Math.PI * 2); c.arc(x + 16.5, y - 204.6, 1.2, 0, Math.PI * 2); c.fill();
        // arco de entrada con trampilla de madera
        c.fillStyle = piedraOsc; c.beginPath(); c.moveTo(x - 26, y); c.lineTo(x - 26, y - 48); c.quadraticCurveTo(x, y - 82, x + 26, y - 48); c.lineTo(x + 26, y); c.closePath(); c.fill();
        c.fillStyle = madera; c.beginPath(); c.moveTo(x - 20, y); c.lineTo(x - 20, y - 46); c.quadraticCurveTo(x, y - 72, x + 20, y - 46); c.lineTo(x + 20, y); c.closePath(); c.fill();
        c.strokeStyle = '#33201a'; c.lineWidth = 2;
        for (const gx of [-10, 0, 10]) { c.beginPath(); c.moveTo(x + gx, y - 66 + Math.abs(gx) * 0.7); c.lineTo(x + gx, y); c.stroke(); }
        c.fillStyle = '#3a3d4c'; c.fillRect(x - 20, y - 32, 40, 4);
        // flecha dorada
        c.fillStyle = '#e8c25e'; c.beginPath(); c.moveTo(x, y - 76); c.lineTo(x + 8, y - 58); c.lineTo(x + 3, y - 58); c.lineTo(x + 3, y - 44); c.lineTo(x - 3, y - 44); c.lineTo(x - 3, y - 58); c.lineTo(x - 8, y - 58); c.closePath(); c.fill();
        // cartel «CAPITÁN»
        c.fillStyle = '#2f2024'; c.fillRect(x - 34, y - 112, 68, 15);
        c.strokeStyle = '#e8c25e'; c.lineWidth = 1.5; c.strokeRect(x - 33, y - 111, 66, 13);
        c.fillStyle = '#ffe9a8'; c.font = 'bold 9px system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
        c.fillText('CAPITÁN', x, y - 104);
        c.textAlign = 'left'; c.textBaseline = 'alphabetic';
        // farolillos cálidos a los lados
        for (const lado of [-1, 1]) {
            const lx = x + lado * 54, flk = Math.sin(ahora / 120 + lado) * 1.5;
            c.fillStyle = 'rgba(255, 190, 90, 0.22)'; c.beginPath(); c.arc(lx, y - 66, 18, 0, Math.PI * 2); c.fill();
            c.fillStyle = '#3a2a26'; c.fillRect(lx - 1.5, y - 74, 3, 14);
            c.fillStyle = '#ffcf6e'; c.fillRect(lx - 4, y - 66 + flk * 0.3, 8, 10);
            c.fillStyle = '#fff0b8'; c.fillRect(lx - 1.5, y - 64 + flk * 0.3, 3, 5);
        }
        c.restore();
    }

    function dibujarRafagas(ahora) {
        for (const r of rafagas) {
            const cx = (r.x0 + r.x1) / 2;
            if (Math.abs(cx - p.x) > 700) continue;
            const w = r.x1 - r.x0, alto = r.y1 - r.y0;
            if (r.estado === 'racha') {
                ctx.save();
                ctx.fillStyle = 'rgba(214, 232, 255, 0.07)';
                ctx.fillRect(r.x0, r.y0, w, alto);
                ctx.strokeStyle = 'rgba(240, 248, 255, 0.55)';
                ctx.lineWidth = 2;
                for (let k = 0; k < 10; k++) {
                    const vel = 260 + (k % 3) * 70;
                    const prog = ((((ahora / 1000) * vel) + k * 73) % w + w) % w;
                    const sx = r.dir < 0 ? r.x1 - prog : r.x0 + prog;
                    const sy = r.y0 + 30 + ((k * 53) % Math.max(40, alto - 60));
                    const len = 18 + (k % 4) * 9;
                    ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx + len * r.dir, sy); ctx.stroke();
                    ctx.beginPath(); ctx.moveTo(sx - 6 * r.dir, sy + 4); ctx.lineTo(sx + (len - 8) * r.dir, sy + 4); ctx.stroke();
                }
                ctx.restore();
            } else if (r.estado === 'aviso') {
                const pul = 0.5 + 0.5 * Math.sin(ahora / 110);
                const col = `rgba(255, 232, 160, ${(0.45 + 0.4 * pul).toFixed(3)})`;
                ctx.save();
                ctx.strokeStyle = col; ctx.lineWidth = 2.2;
                const ax = r.dir < 0 ? r.x0 + 26 : r.x1 - 26;
                for (let k = 0; k < 3; k++) {
                    const yy = r.y0 + 46 + k * 26 + Math.sin(ahora / 180 + k) * 3;
                    const off = (ahora / 14) % 12;
                    const bx = ax - r.dir * off;
                    ctx.beginPath();
                    ctx.moveTo(bx - 7 * r.dir, yy - 5); ctx.lineTo(bx + 7 * r.dir, yy); ctx.lineTo(bx - 7 * r.dir, yy + 5);
                    ctx.stroke();
                }
                ctx.restore();
            }
        }
    }

    function dibujarRedesMundo(ahora) {
        for (const red of redes) {
            const x = Math.round(red.x), y = Math.round(red.y);
            if (nivel.tema === 'fortaleza' || nivel.tema === 'tejado') {
                // viga de madera del interior / del tejado
                ctx.fillStyle = '#2f2024'; ctx.fillRect(x - 46, y - 88, 92, 8);
                ctx.fillStyle = '#4c3430'; ctx.fillRect(x - 42, y - 88, 84, 2.5);
                ctx.fillStyle = 'rgba(20,12,14,0.5)'; ctx.fillRect(x - 46, y - 81, 92, 2);
            } else {
                // rama de la que cuelga
                ctx.fillStyle = '#3d2a1a'; ctx.fillRect(x - 44, y - 86, 88, 7);
                ctx.fillStyle = '#5a3f28'; ctx.fillRect(x - 40, y - 86, 76, 2.5);
                // hojas de camuflaje
                for (const [ox, oy, col] of [[-34, -82, '#3f6b3a'], [30, -80, '#4f7f44'], [-24, -88, '#568a48'], [36, -88, '#3a6338']]) {
                    ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(x + ox, y + oy, 12, 5, ox * 0.02, 0, Math.PI * 2); ctx.fill();
                }
            }
            const colgando = red.estado === 'atrapa';
            const enfriando = red.estado === 'enfriar';
            // cuerdas
            ctx.strokeStyle = '#4a3424'; ctx.lineWidth = 2.4;
            for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(x + s * 30, y - 80); ctx.lineTo(x + s * (colgando ? 24 : 20), y - 34); ctx.stroke(); }
            // bolsa de la red (malla)
            const cy = y - 28 + (colgando ? Math.sin(ahora / 90) * 2 : Math.sin(ahora / 420 + red.x * 0.01) * 2);
            const rx = colgando ? 26 : 22, ry = colgando ? 30 : 24;
            ctx.save();
            ctx.globalAlpha = enfriando ? 0.55 : 1;
            ctx.fillStyle = colgando ? 'rgba(232, 220, 190, 0.32)' : 'rgba(232, 220, 190, 0.16)';
            ctx.beginPath(); ctx.ellipse(x, cy, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = colgando ? '#d8ccb0' : '#a89a80'; ctx.lineWidth = 1.8;
            ctx.beginPath(); ctx.ellipse(x, cy, rx, ry, 0, 0, Math.PI * 2); ctx.stroke();
            ctx.save(); ctx.beginPath(); ctx.ellipse(x, cy, rx, ry, 0, 0, Math.PI * 2); ctx.clip();
            ctx.strokeStyle = colgando ? 'rgba(244, 236, 214, 0.75)' : 'rgba(214, 202, 176, 0.6)'; ctx.lineWidth = 1.4;
            for (let k = -2; k <= 2; k++) { ctx.beginPath(); ctx.moveTo(x + k * 10, cy - ry); ctx.lineTo(x + k * 10, cy + ry); ctx.stroke(); }
            for (let k = -2; k <= 2; k++) { ctx.beginPath(); ctx.moveTo(x - rx, cy + k * 10); ctx.lineTo(x + rx, cy + k * 10); ctx.stroke(); }
            ctx.restore();
            ctx.restore();
            if (!colgando && !enfriando) {
                const tw = (Math.sin(ahora / 260 + red.x) + 1) / 2;
                ctx.fillStyle = `rgba(190, 240, 160, ${(0.35 + 0.4 * tw).toFixed(3)})`;
                ctx.beginPath(); ctx.arc(x - 18, y - 70, 2.2, 0, Math.PI * 2); ctx.arc(x + 20, y - 74, 1.8, 0, Math.PI * 2); ctx.fill();
            }
        }
    }

    function dibujarTulaRescate(ahora) {
        if (!tulaRescate) return;
        const t = tulaRescate;
        const x = Math.round(t.x), y = Math.round(t.y);
        const libre = t.estado === 'libre';
        ctx.save();
        // punto marcado por estrellitas (cuando aún está atrapada)
        if (!libre) {
            for (let k = 0; k < 3; k++) {
                const sx = t.puntoX + (k - 1) * 15, sy = y - 52 + Math.sin(ahora / 240 + k * 1.4) * 3;
                const al = 0.55 + 0.4 * Math.abs(Math.sin(ahora / 300 + k));
                ctx.fillStyle = `rgba(255, 232, 130, ${al.toFixed(3)})`;
                ctx.beginPath();
                for (let j = 0; j < 10; j++) { const r = j % 2 === 0 ? 6 : 2.6, a = -Math.PI / 2 + j * Math.PI / 5; ctx.lineTo(sx + Math.cos(a) * r, sy + Math.sin(a) * r); }
                ctx.closePath(); ctx.fill();
            }
            ctx.fillStyle = 'rgba(255, 232, 130, 0.22)';
            ctx.beginPath(); ctx.ellipse(t.puntoX, y - 2, 26, 5, 0, 0, Math.PI * 2); ctx.fill();
        }
        // sombra
        ctx.fillStyle = 'rgba(30, 18, 24, 0.28)'; ctx.beginPath(); ctx.ellipse(x, y + 1, 34, 7, 0, 0, Math.PI * 2); ctx.fill();
        // Tula (tortuga café tranquila)
        const salto = libre ? Math.abs(Math.sin(ahora / 170)) * 9 : 0;
        const balanceo = libre ? Math.sin(ahora / 90) * 0.05 : 0;
        ctx.save(); ctx.translate(x, y - salto); ctx.rotate(balanceo);
        // sprite de Tula (48x48, ancla pies (24, 44))
        if (tulaImg.complete && tulaImg.naturalWidth) {
            let f;
            if (!libre) f = 11; // triste/atrapada bajo la red
            else f = salto > 4 ? 6 : (Math.floor(ahora / 280) % 2); // salta contenta o idle
            ctx.drawImage(tulaImg, f * 48, 0, 48, 48, -24, -44, 48, 48);
        } else {
            ctx.fillStyle = '#8b5e3c'; ctx.beginPath(); ctx.ellipse(0, -22, 26, 18, 0, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
        // red grande: cuerdas y cúpula con 3 nudos (uno por rebote que falta)
        if (!libre) {
            const restantes = Math.max(0, t.cuerdas - t.rebotes);
            ctx.fillStyle = '#4a3424';
            ctx.fillRect(x - 58, y - 64, 6, 64); ctx.fillRect(x + 52, y - 64, 6, 64);
            ctx.save();
            ctx.strokeStyle = '#4a3424'; ctx.lineWidth = 3;
            ctx.beginPath(); ctx.moveTo(x - 56, y - 58); ctx.quadraticCurveTo(x, y - 118, x + 56, y - 58); ctx.stroke();
            ctx.strokeStyle = 'rgba(244, 236, 214, 0.85)'; ctx.lineWidth = 1.6;
            ctx.beginPath(); ctx.moveTo(x - 52, y - 58); ctx.quadraticCurveTo(x, y - 110, x + 52, y - 58); ctx.stroke();
            for (let k = -3; k <= 3; k++) {
                ctx.beginPath(); ctx.moveTo(x + k * 2, y - 98 + Math.abs(k) * 5); ctx.quadraticCurveTo(x + k * 16, y - 78, x + k * 18, y - 44 + Math.abs(k) * 4); ctx.stroke();
            }
            for (const yy of [y - 82, y - 66, y - 50]) {
                ctx.beginPath(); ctx.moveTo(x - 54 + (y - 58 - yy) * 0.5, yy); ctx.quadraticCurveTo(x, yy + 8, x + 54 - (y - 58 - yy) * 0.5, yy); ctx.stroke();
            }
            ctx.restore();
            // nudos/cuerdas que quedan por cortar
            for (let k = 0; k < restantes; k++) {
                const nx = x - 34 + k * 34, ny = y - 72 + (k % 2) * 4;
                ctx.strokeStyle = '#c9a24a'; ctx.lineWidth = 3.4;
                ctx.beginPath(); ctx.moveTo(nx - 6, ny); ctx.lineTo(nx + 6, ny + 6); ctx.moveTo(nx + 6, ny); ctx.lineTo(nx - 6, ny + 6); ctx.stroke();
            }
        } else {
            // red abierta: estacas con cuerdas rotas y jirones caídos
            ctx.fillStyle = '#4a3424'; ctx.fillRect(x - 58, y - 34, 6, 34); ctx.fillRect(x + 52, y - 34, 6, 34);
            ctx.strokeStyle = 'rgba(214, 202, 176, 0.7)'; ctx.lineWidth = 1.8;
            if (t.t < 1.2) {
                const k = Math.min(1, t.t / 1.2);
                ctx.save(); ctx.globalAlpha = 1 - k * 0.5;
                ctx.beginPath(); ctx.moveTo(x - 55, y - 34); ctx.quadraticCurveTo(x - 70 - k * 20, y - 60, x - 56, y - 70 - k * 10); ctx.stroke();
                ctx.beginPath(); ctx.moveTo(x + 49, y - 34); ctx.quadraticCurveTo(x + 66 + k * 20, y - 56, x + 50, y - 68 - k * 10); ctx.stroke();
                ctx.restore();
            }
            if (t.t < 1.6) {
                for (let k = 0; k < 4; k++) {
                    const a = k * 1.6 + t.t * 3, r = 26 + t.t * 18;
                    ctx.fillStyle = `rgba(255, 230, 120, ${(Math.max(0, 1 - t.t / 1.6)).toFixed(3)})`;
                    ctx.beginPath(); ctx.arc(x + Math.cos(a) * r, y - 44 + Math.sin(a) * r * 0.6, 3, 0, Math.PI * 2); ctx.fill();
                }
            }
        }
        ctx.restore();
    }

    function dibujarTablas(ahora) {
        for (const t of tablas) {
            if (t.estado === 'fuera') continue;
            ctx.save();
            let dy = 0, tilt = 0;
            if (t.estado === 'aviso') { dy = Math.sin(ahora / 22) * 1.5; tilt = Math.sin(ahora / 30) * 0.035; }
            else if (t.estado === 'cae') { dy = t.caida; tilt = ((t.x / 37) % 1) * 0.3; }
            ctx.translate(t.x + t.w / 2, t.y + t.h / 2 + dy);
            ctx.rotate(tilt);
            if (nivel.tema === 'tejado') {
                // tejas de barro del tejado (frágiles igual que las tablas)
                ctx.fillStyle = t.estado === 'aviso' ? '#c96a45' : '#a84f36';
                ctx.fillRect(-t.w / 2, -t.h / 2, t.w, t.h);
                ctx.fillStyle = 'rgba(255,214,170,0.4)'; ctx.fillRect(-t.w / 2, -t.h / 2, t.w, 3);
                ctx.strokeStyle = '#5e2a20'; ctx.lineWidth = 2; ctx.strokeRect(-t.w / 2 + 1, -t.h / 2 + 1, t.w - 2, t.h - 2);
                ctx.strokeStyle = 'rgba(70,28,20,0.5)'; ctx.lineWidth = 1;
                ctx.beginPath();
                ctx.moveTo(-t.w / 2 + 6, -t.h / 2 + 3); ctx.lineTo(0, t.h / 2 - 3);
                ctx.moveTo(t.w / 2 - 6, -t.h / 2 + 3); ctx.lineTo(0, t.h / 2 - 3);
                ctx.stroke();
                if (t.estado === 'aviso') {
                    ctx.strokeStyle = 'rgba(40,16,12,0.75)'; ctx.lineWidth = 1.5;
                    ctx.beginPath(); ctx.moveTo(-4, -t.h / 2 + 2); ctx.lineTo(1, 1); ctx.lineTo(-2, t.h / 2 - 2); ctx.stroke();
                }
            } else {
                ctx.fillStyle = t.estado === 'aviso' ? '#b9834f' : '#9a6a3c';
                ctx.fillRect(-t.w / 2, -t.h / 2, t.w, t.h);
                ctx.fillStyle = 'rgba(255,225,180,0.35)'; ctx.fillRect(-t.w / 2, -t.h / 2, t.w, 3);
                ctx.strokeStyle = '#5a3a20'; ctx.lineWidth = 2; ctx.strokeRect(-t.w / 2 + 1, -t.h / 2 + 1, t.w - 2, t.h - 2);
                ctx.strokeStyle = 'rgba(80,50,26,0.55)'; ctx.lineWidth = 1;
                ctx.beginPath(); ctx.moveTo(-t.w / 2 + 8, -3); ctx.lineTo(-t.w / 2 + 18, 2); ctx.moveTo(t.w / 2 - 22, -2); ctx.lineTo(t.w / 2 - 9, 3); ctx.stroke();
                if (t.estado === 'aviso') {
                    ctx.strokeStyle = 'rgba(40,24,14,0.7)'; ctx.lineWidth = 1.5;
                    ctx.beginPath(); ctx.moveTo(-6, -t.h / 2 + 2); ctx.lineTo(-1, 2); ctx.lineTo(5, -4); ctx.stroke();
                }
            }
            ctx.restore();
        }
    }

    // Ruperto: lengua-gancho dibujada desde la boca hasta el agarre (o estela de fallo/recogida)
    function dibujarLenguaRuperto() {
        if (personaje !== 'ruperto' || !lenguaRuperto) return;
        const l = lenguaRuperto;
        const mx = p.x, my = p.y - 22;
        let tx = null, ty = null, alpha = 1;
        if (l.estado === 'enganchado') {
            const k = Math.max(0, Math.min(1, l.t / 0.07));
            tx = mx + (l.ax - mx) * k; ty = my + (l.ay - my) * k;
        } else if (l.estado === 'fallo') {
            const k = Math.max(0, Math.min(1, l.t / RUPERTO.FALLO_TIEMPO));
            const ext = k < 0.5 ? k * 2 : (1 - k) * 2;
            tx = mx + (l.puntaX - mx) * ext; ty = my + (l.puntaY - my) * ext;
            alpha = Math.max(0.2, 1 - k * 0.4);
        } else if (l.retra > 0 && l.ultimo) {
            const k = Math.max(0, Math.min(1, l.retra / RUPERTO.RETRAE_VISUAL));
            tx = mx + (l.ultimo.ax - mx) * k; ty = my + (l.ultimo.ay - my) * k;
            alpha = k;
        }
        if (tx === null || Math.hypot(tx - mx, ty - my) < 2) return;
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.lineCap = 'round';
        ctx.strokeStyle = '#7a2a45'; ctx.lineWidth = 6.5; ctx.beginPath(); ctx.moveTo(mx, my); ctx.lineTo(tx, ty); ctx.stroke();
        ctx.strokeStyle = '#ef7fa4'; ctx.lineWidth = 3.8; ctx.beginPath(); ctx.moveTo(mx, my); ctx.lineTo(tx, ty); ctx.stroke();
        ctx.strokeStyle = 'rgba(255, 224, 234, 0.8)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(mx, my - 1); ctx.lineTo(tx, ty - 1); ctx.stroke();
        // punta/gancho
        ctx.fillStyle = '#d85880'; ctx.beginPath(); ctx.arc(tx, ty, 4.6, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffd9e5'; ctx.beginPath(); ctx.arc(tx - 1.2, ty - 1.2, 1.7, 0, Math.PI * 2); ctx.fill();
        if (l.estado === 'enganchado') {
            ctx.strokeStyle = 'rgba(255, 236, 244, 0.85)'; ctx.lineWidth = 2;
            ctx.beginPath(); ctx.arc(l.ax, l.ay, 6.5, 0, Math.PI * 2); ctx.stroke();
        }
        ctx.restore();
    }

    function rectRedondeado(ctx, x, y, w, h, r) {
        const rad = Math.min(r, w / 2, h / 2);
        ctx.beginPath();
        ctx.moveTo(x + rad, y);
        ctx.lineTo(x + w - rad, y);
        ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
        ctx.lineTo(x + w, y + h - rad);
        ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
        ctx.lineTo(x + rad, y + h);
        ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
        ctx.lineTo(x, y + rad);
        ctx.quadraticCurveTo(x, y, x + rad, y);
        ctx.closePath();
    }

    // Corazón vectorial del HUD (lleno o vacío) para no depender de glifos de la fuente.
    function dibujarCorazonHUD(cx, cy, tam, lleno) {
        ctx.save();
        ctx.translate(cx, cy);
        const trazar = () => {
            ctx.beginPath();
            ctx.moveTo(0, tam * 0.86);
            ctx.bezierCurveTo(-tam * 1.28, tam * 0.06, -tam * 0.72, -tam * 0.96, 0, -tam * 0.34);
            ctx.bezierCurveTo(tam * 0.72, -tam * 0.96, tam * 1.28, tam * 0.06, 0, tam * 0.86);
            ctx.closePath();
        };
        if (lleno) {
            ctx.save(); ctx.translate(0, 2.5); trazar(); ctx.fillStyle = 'rgba(8, 12, 24, 0.35)'; ctx.fill(); ctx.restore();
            trazar();
            const grad = ctx.createLinearGradient(0, -tam, 0, tam);
            grad.addColorStop(0, '#ff9d9d'); grad.addColorStop(0.45, '#f24d63'); grad.addColorStop(1, '#c51f44');
            ctx.fillStyle = grad; ctx.fill();
            ctx.lineJoin = 'round'; ctx.lineWidth = Math.max(2, tam * 0.22); ctx.strokeStyle = '#3c1020'; ctx.stroke();
            ctx.fillStyle = 'rgba(255,255,255,0.78)';
            ctx.beginPath(); ctx.ellipse(-tam * 0.36, -tam * 0.36, tam * 0.22, tam * 0.14, -0.55, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = 'rgba(255,255,255,0.38)';
            ctx.beginPath(); ctx.arc(tam * 0.3, -tam * 0.42, tam * 0.085, 0, Math.PI * 2); ctx.fill();
        } else {
            trazar();
            ctx.fillStyle = 'rgba(10, 16, 30, 0.34)'; ctx.fill();
            ctx.lineJoin = 'round'; ctx.lineWidth = Math.max(1.8, tam * 0.18); ctx.strokeStyle = 'rgba(255,255,255,0.58)'; ctx.stroke();
        }
        ctx.restore();
    }

    // Título grande de entrada al nivel: aparece, se mantiene 1 s y se desvanece suavemente en el siguiente segundo.
    function dibujarTituloNivel() {
        if (tituloNivelT >= TITULO_NIVEL_HOLD + TITULO_NIVEL_FADE) return;
        const t = tituloNivelT;
        let alpha = 1;
        if (t > TITULO_NIVEL_HOLD) {
            const k = Math.max(0, Math.min(1, (t - TITULO_NIVEL_HOLD) / TITULO_NIVEL_FADE));
            alpha = 1 - k * k * (3 - 2 * k);
        }
        const intro = Math.max(0, Math.min(1, t / 0.22));
        const ease = 1 - Math.pow(1 - intro, 3);
        const escala = 0.92 + 0.08 * ease;
        const fade = t > TITULO_NIVEL_HOLD ? (t - TITULO_NIVEL_HOLD) / TITULO_NIVEL_FADE : 0;
        const desliz = (1 - ease) * 8 - fade * 8;
        const texto = `Nivel ${nivelIdx + 1}: ${nivel.nombre}`;
        const fuente = (px) => `900 ${px}px "Trebuchet MS", "Segoe UI", system-ui, sans-serif`;
        let fs = 56;
        ctx.save();
        ctx.font = fuente(fs);
        while (ctx.measureText(texto).width > W - 104 && fs > 28) { fs -= 2; ctx.font = fuente(fs); }
        const anchoTexto = ctx.measureText(texto).width;
        const anchoCaja = Math.min(W - 44, anchoTexto + 74);
        const altoCaja = fs + 34;
        ctx.globalAlpha = alpha;
        ctx.translate(W / 2, 148 + desliz);
        ctx.scale(escala, escala);
        ctx.fillStyle = 'rgba(6, 10, 20, 0.22)';
        rectRedondeado(ctx, -anchoCaja / 2 + 3, -altoCaja / 2 + 5, anchoCaja, altoCaja, 18); ctx.fill();
        ctx.fillStyle = 'rgba(13, 21, 38, 0.68)';
        rectRedondeado(ctx, -anchoCaja / 2, -altoCaja / 2, anchoCaja, altoCaja, 18); ctx.fill();
        ctx.strokeStyle = 'rgba(255, 224, 102, 0.80)'; ctx.lineWidth = 2.5;
        rectRedondeado(ctx, -anchoCaja / 2 + 1, -altoCaja / 2 + 1, anchoCaja - 2, altoCaja - 2, 17); ctx.stroke();
        // pequeños rombos dorados a los lados
        ctx.fillStyle = 'rgba(255, 224, 102, 0.9)';
        for (const lado of [-1, 1]) {
            const dx = lado * (anchoCaja / 2 + 17);
            ctx.beginPath(); ctx.moveTo(dx, -6); ctx.lineTo(dx + 5, 0); ctx.lineTo(dx, 6); ctx.lineTo(dx - 5, 0); ctx.closePath(); ctx.fill();
        }
        ctx.font = fuente(fs);
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
        ctx.lineWidth = Math.max(6, fs * 0.13);
        ctx.strokeStyle = 'rgba(20, 30, 24, 0.94)';
        ctx.strokeText(texto, 0, 1);
        const grad = ctx.createLinearGradient(0, -fs / 2, 0, fs / 2);
        grad.addColorStop(0, '#fff9d8'); grad.addColorStop(0.52, '#ffe066'); grad.addColorStop(1, '#f2ae2e');
        ctx.fillStyle = grad;
        ctx.fillText(texto, 0, 1);
        ctx.restore();
        ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    }

    // HUD limpio de los niveles: corazones animados arriba a la izquierda e intentos arriba a la derecha.
    function dibujarHUDNivel() {
        const tam = 11, x0 = 28, y0 = 27, sep = 32;
        const latido = 1 + 0.055 * Math.sin(tiempo * 4.5);
        const sacudida = corazonesGolpe > 0 ? Math.sin(tiempo * 58) * 3.2 * corazonesGolpe : 0;
        for (let i = 0; i < 3; i++) {
            const lleno = i < lives;
            let escala = lleno ? latido * (1 + 0.03 * Math.sin(tiempo * 4.5 - i * 0.55)) : 1;
            let alpha = lleno ? 1 : 0.78;
            if (!lleno && i === lives && corazonesGolpe > 0) {
                escala = 1 + 0.45 * corazonesGolpe;
                alpha = 0.45 + 0.55 * corazonesGolpe;
            }
            ctx.save();
            ctx.globalAlpha = alpha;
            const dx = lleno ? 0 : sacudida * (i === lives ? 1 : 0.4);
            const dy = lleno ? Math.sin(tiempo * 4.5 - i * 0.55) * 0.9 : 0;
            ctx.translate(x0 + i * sep + dx, y0 + dy);
            ctx.scale(escala, escala);
            dibujarCorazonHUD(0, 0, tam, lleno);
            ctx.restore();
        }
        // Tiempo transcurrido en el centro superior, entre corazones e intentos.
        const segundosTotales = Math.max(0, Math.floor(tiempo));
        const reloj = `${String(Math.floor(segundosTotales / 60)).padStart(2, '0')}:${String(segundosTotales % 60).padStart(2, '0')}`;
        ctx.save();
        ctx.font = '800 18px "Trebuchet MS", "Segoe UI", system-ui, sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
        ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(10, 16, 32, 0.86)';
        ctx.strokeText(reloj, W / 2, 27);
        ctx.fillStyle = '#fff4c2';
        ctx.fillText(reloj, W / 2, 27);
        ctx.restore();
        const texto = `Intentos ${intentos}`;
        ctx.save();
        ctx.font = '800 18px "Trebuchet MS", "Segoe UI", system-ui, sans-serif';
        ctx.textAlign = 'right'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
        ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(10, 16, 32, 0.86)';
        ctx.strokeText(texto, W - 20, 27);
        ctx.fillStyle = '#fff4c2';
        ctx.fillText(texto, W - 20, 27);
        ctx.restore();
        ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    }

    function trazarEstrella(c, cx, cy, r, rot = 0) {
        c.beginPath();
        for (let i = 0; i < 10; i++) {
            const rr = i % 2 === 0 ? r : r * 0.45;
            const a = rot + i * Math.PI / 5 - Math.PI / 2;
            const px = cx + Math.cos(a) * rr, py = cy + Math.sin(a) * rr;
            if (i === 0) c.moveTo(px, py); else c.lineTo(px, py);
        }
        c.closePath();
    }

    function dibujarIconoReloj(cx, cy, r) {
        ctx.save(); ctx.translate(cx, cy);
        ctx.fillStyle = 'rgba(170,215,255,0.18)'; ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#bfe6ff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = '#fff4c2'; ctx.lineWidth = 1.8; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -r * 0.55); ctx.moveTo(0, 0); ctx.lineTo(r * 0.42, r * 0.18); ctx.stroke();
        ctx.restore();
    }

    function dibujarIconoEstrella(cx, cy, r) {
        ctx.save();
        trazarEstrella(ctx, cx, cy + 0.6, r, 0);
        ctx.fillStyle = 'rgba(10, 16, 30, 0.35)'; ctx.fill();
        trazarEstrella(ctx, cx, cy, r, 0);
        const g = ctx.createLinearGradient(0, cy - r, 0, cy + r);
        g.addColorStop(0, '#fff3a8'); g.addColorStop(0.55, '#ffd23f'); g.addColorStop(1, '#f09c1c');
        ctx.fillStyle = g; ctx.fill();
        ctx.strokeStyle = '#5a390d'; ctx.lineWidth = 1.6; ctx.lineJoin = 'round'; ctx.stroke();
        ctx.restore();
    }

    // Momento de la estrella grande (20+ estrellitas): aparece con rebote, brillo, rayos y destellos.
    function dibujarEstrellaGrandeMomento() {
        if (!ganado || !Array.isArray(nivel.estrellas) || estrellasRecogidas < 20) return;
        const t = ganadoT;
        if (t < 0.12) return;
        const k = Math.max(0, Math.min(1, (t - 0.12) / 0.55));
        const c1 = 1.70158, c3 = c1 + 1;
        const pop = k <= 0 ? 0 : 1 + c3 * Math.pow(k - 1, 3) + c1 * Math.pow(k - 1, 2);
        const cx = W * 0.72, cy = 126;
        const r = 45 * pop * (1 + 0.035 * Math.sin(t * 4.2));
        if (r <= 0.5) return;
        const alpha = Math.min(1, k * 2.5);
        ctx.save();
        ctx.globalAlpha = alpha;
        const pulso = 1 + 0.08 * Math.sin(t * 5.0);
        const rg = ctx.createRadialGradient(cx, cy, 4, cx, cy, 118 * pulso);
        rg.addColorStop(0, 'rgba(255,246,180,0.72)'); rg.addColorStop(0.38, 'rgba(255,214,90,0.38)'); rg.addColorStop(1, 'rgba(255,190,60,0)');
        ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(cx, cy, 122 * pulso, 0, Math.PI * 2); ctx.fill();
        ctx.save(); ctx.translate(cx, cy); ctx.rotate(t * 0.45);
        ctx.strokeStyle = 'rgba(255,238,160,0.78)'; ctx.lineCap = 'round';
        for (let i = 0; i < 12; i++) {
            const a = i * Math.PI / 6;
            const r0 = 58, r1 = i % 2 === 0 ? 82 : 70;
            ctx.lineWidth = i % 2 === 0 ? 4 : 2.5;
            ctx.beginPath(); ctx.moveTo(Math.cos(a) * r0, Math.sin(a) * r0); ctx.lineTo(Math.cos(a) * r1, Math.sin(a) * r1); ctx.stroke();
        }
        ctx.restore();
        ctx.save(); ctx.translate(cx, cy); ctx.rotate(Math.sin(t * 1.4) * 0.08);
        trazarEstrella(ctx, 0, 0, r, 0);
        const sg = ctx.createLinearGradient(0, -r, 0, r);
        sg.addColorStop(0, '#fffbe2'); sg.addColorStop(0.48, '#ffe25c'); sg.addColorStop(1, '#f29f1f');
        ctx.fillStyle = sg; ctx.fill();
        ctx.lineJoin = 'round'; ctx.lineWidth = 4; ctx.strokeStyle = '#5b3508'; ctx.stroke();
        ctx.save(); ctx.scale(0.48, 0.48); trazarEstrella(ctx, -3, -4, r, 0); ctx.fillStyle = 'rgba(255,255,255,0.34)'; ctx.fill(); ctx.restore();
        const hl = ctx.createLinearGradient(-r * 0.45, -r * 0.65, r * 0.1, 0);
        hl.addColorStop(0, 'rgba(255,255,255,0.9)'); hl.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.beginPath(); ctx.ellipse(-r * 0.28, -r * 0.44, r * 0.25, r * 0.12, -0.65, 0, Math.PI * 2); ctx.fillStyle = hl; ctx.fill();
        ctx.restore();
        for (let i = 0; i < 6; i++) {
            const a = i * 1.05 + t * 0.7;
            const d = 72 + Math.sin(t * 3 + i) * 10;
            const sx = cx + Math.cos(a) * d, sy = cy + Math.sin(a) * d * 0.72;
            const sr = 3.5 + 2.5 * (0.5 + 0.5 * Math.sin(t * 6 + i * 1.7));
            const st = Math.sin(t * 5 + i);
            ctx.save(); ctx.globalAlpha = alpha * (0.55 + 0.45 * st * st);
            ctx.fillStyle = '#fff7c8';
            ctx.beginPath();
            ctx.moveTo(sx, sy - sr); ctx.quadraticCurveTo(sx + sr * 0.22, sy - sr * 0.22, sx + sr, sy);
            ctx.quadraticCurveTo(sx + sr * 0.22, sy + sr * 0.22, sx, sy + sr);
            ctx.quadraticCurveTo(sx - sr * 0.22, sy + sr * 0.22, sx - sr, sy);
            ctx.quadraticCurveTo(sx - sr * 0.22, sy - sr * 0.22, sx, sy - sr);
            ctx.fill();
            ctx.restore();
        }
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
        ctx.font = '900 16px "Trebuchet MS", "Segoe UI", system-ui, sans-serif';
        const labelY = cy + 76;
        ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(20, 24, 20, 0.9)'; ctx.strokeText('¡ESTRELLA GRANDE!', cx, labelY);
        ctx.fillStyle = '#ffe066'; ctx.fillText('¡ESTRELLA GRANDE!', cx, labelY);
        ctx.font = '700 11px "Trebuchet MS", "Segoe UI", system-ui, sans-serif';
        ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(12, 18, 32, 0.86)'; ctx.strokeText('Desbloquea protagonistas', cx, labelY + 16);
        ctx.fillStyle = '#fff7d8'; ctx.fillText('Desbloquea protagonistas', cx, labelY + 16);
        ctx.restore();
        ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    }

    // Confeti de estrellitas cayendo unos segundos al ganar un nivel (sin papelitos rectangulares).
    function dibujarConfetiNivel() {
        if (!ganado) return;
        const t = ganadoT;
        const fade = Math.min(1, t / 0.3) * Math.max(0, Math.min(1, (5.5 - t) / 1.3));
        if (fade <= 0) return;
        ctx.save();
        ctx.globalAlpha = fade;
        const colores = ['#ffe066', '#ffd23f', '#ffb347', '#bfe6ff', '#f7a8ff', '#fff2b0', '#a8e65c'];
        for (let i = 0; i < 30; i++) {
            const x = ((i * 137.5) % 760) + 18 + Math.sin(t * 1.3 + i) * 20;
            const speed = 38 + (i % 6) * 10;
            const y = ((t * speed + i * 47) % 510) - 24;
            const size = 4.5 + (i % 4) * 1.8;
            const rot = t * (1.2 + (i % 3) * 0.45) + i;
            ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
            trazarEstrella(ctx, 0, 0, size * 1.35, 0);
            ctx.fillStyle = colores[i % colores.length]; ctx.fill();
            ctx.lineJoin = 'round'; ctx.lineWidth = 1.2; ctx.strokeStyle = 'rgba(90, 55, 12, 0.45)'; ctx.stroke();
            ctx.restore();
        }
        ctx.restore();
    }

    function dibujarBotonResultado(r, texto, primario, hover) {
        ctx.save();
        ctx.fillStyle = primario ? '#7a4a0c' : '#0b1224';
        rectRedondeado(ctx, r.x, r.y + 3, r.w, r.h, 10); ctx.fill();
        const grad = ctx.createLinearGradient(0, r.y, 0, r.y + r.h);
        if (primario) {
            grad.addColorStop(0, hover ? '#fff6ba' : '#ffe88c');
            grad.addColorStop(0.52, hover ? '#ffdb63' : '#ffd052');
            grad.addColorStop(1, hover ? '#ffbf3d' : '#f3a921');
        } else {
            grad.addColorStop(0, hover ? '#49609c' : '#344572');
            grad.addColorStop(1, hover ? '#30457a' : '#26355a');
        }
        ctx.fillStyle = grad;
        rectRedondeado(ctx, r.x, r.y, r.w, r.h, 10); ctx.fill();
        ctx.lineWidth = primario ? 2 : 1.5;
        ctx.strokeStyle = primario ? (hover ? '#fffbe0' : 'rgba(255,246,206,0.9)') : (hover ? 'rgba(255,255,255,0.65)' : 'rgba(255,255,255,0.26)');
        rectRedondeado(ctx, r.x + 0.75, r.y + 0.75, r.w - 1.5, r.h - 1.5, 9.5); ctx.stroke();
        ctx.font = '800 15px "Trebuchet MS", "Segoe UI", system-ui, sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillStyle = primario ? '#2c2410' : '#f2f6ff';
        ctx.fillText(texto, r.x + r.w / 2, r.y + r.h / 2 + 1, r.w - 12);
        ctx.restore();
    }

    // Panel compacto de fin de nivel: entra después de la celebración, a la izquierda y semitransparente.
    function dibujarPanelResultado() {
        if (!resultadoVisible()) { botonesResultado = { siguiente: null, repetir: null }; return; }
        const esUltimo = nivelIdx === NIVELES.length - 1;
        const conEstrellas = Array.isArray(nivel.estrellas);
        const total = conEstrellas ? nivel.estrellas.length : 0;
        const granEstrella = conEstrellas && estrellasRecogidas >= 20;
        const rescates = [];
        if (nivel.rescate && brisaRescatada) rescates.push('¡Brisa rescatada!');
        if (nivel.lago && rupertoRescatado) rescates.push('¡Ruperto rescatado!');
        if (nivel.tula && tulaRescatada) rescates.push('¡Tula rescatada!');
        const x0 = 18, ancho = 332, pad = 16, inner = ancho - pad * 2;
        const hint = conEstrellas && !granEstrella;
        let alto = 14 + 26 + 8 + 24 + 18;
        if (hint) alto += 16 + 10;
        if (granEstrella) alto += 17;
        if (estrellaGrandeRecogida) alto += 15;
        alto += rescates.length * 15;
        alto += 8 + 20 + 8 + 38 + 14;
        const y0 = 74;
        const ta = Math.max(0, Math.min(1, (ganadoT - PANEL_RESULTADO_RETARDO) / PANEL_RESULTADO_ENTRADA));
        const ease = 1 - Math.pow(1 - ta, 3);
        ctx.save();
        ctx.globalAlpha = ta;
        ctx.translate(-(1 - ease) * 26, 0);
        ctx.fillStyle = 'rgba(4, 8, 18, 0.28)';
        rectRedondeado(ctx, x0 + 4, y0 + 6, ancho, alto, 16); ctx.fill();
        const bg = ctx.createLinearGradient(0, y0, 0, y0 + alto);
        bg.addColorStop(0, 'rgba(20, 32, 58, 0.88)'); bg.addColorStop(1, 'rgba(12, 20, 38, 0.86)');
        ctx.fillStyle = bg; rectRedondeado(ctx, x0, y0, ancho, alto, 16); ctx.fill();
        ctx.strokeStyle = 'rgba(255, 224, 102, 0.82)'; ctx.lineWidth = 2;
        rectRedondeado(ctx, x0 + 1, y0 + 1, ancho - 2, alto - 2, 15); ctx.stroke();
        const cx = x0 + ancho / 2;
        let y = y0 + 14;
        const titulo = esUltimo ? '¡Juego completado!' : `¡Nivel ${nivelIdx + 1} superado!`;
        let fsTitulo = 23;
        ctx.font = `900 ${fsTitulo}px "Trebuchet MS", "Segoe UI", system-ui, sans-serif`;
        while (ctx.measureText(titulo).width > inner && fsTitulo > 16) {
            fsTitulo -= 1;
            ctx.font = `900 ${fsTitulo}px "Trebuchet MS", "Segoe UI", system-ui, sans-serif`;
        }
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
        ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(12, 18, 32, 0.9)'; ctx.strokeText(titulo, cx, y + 13);
        const tg = ctx.createLinearGradient(0, y - 1, 0, y + 27);
        tg.addColorStop(0, '#fff8d0'); tg.addColorStop(0.55, '#ffe066'); tg.addColorStop(1, '#f4b334');
        ctx.fillStyle = tg; ctx.fillText(titulo, cx, y + 13);
        y += 26 + 8;
        const datos = [];
        if (conEstrellas) datos.push(['estrella', `${estrellasRecogidas}/${total}`]);
        datos.push(['corazon', `${lives}/3`]);
        datos.push(['reloj', `${tiempo.toFixed(1)} s`]);
        const celdas = datos.length;
        const celdaW = inner / celdas;
        ctx.font = '800 16px "Trebuchet MS", "Segoe UI", system-ui, sans-serif';
        for (let i = 0; i < celdas; i++) {
            const [tipo, valor] = datos[i];
            const cxc = x0 + pad + celdaW * (i + 0.5);
            const tw = ctx.measureText(valor).width;
            const iconW = 18, gap = 5;
            const totalW = iconW + gap + tw;
            const ix = cxc - totalW / 2 + iconW / 2;
            const tx = cxc - totalW / 2 + iconW + gap;
            const yy = y + 12;
            if (tipo === 'estrella') dibujarIconoEstrella(ix, yy, 9);
            else if (tipo === 'corazon') dibujarCorazonHUD(ix, yy + 0.5, 7, true);
            else dibujarIconoReloj(ix, yy, 8.5);
            ctx.font = '800 16px "Trebuchet MS", "Segoe UI", system-ui, sans-serif';
            ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
            ctx.fillStyle = '#f5f8ff'; ctx.fillText(valor, tx, yy + 1);
        }
        y += 24;
        let meta = intentos === 1 ? '1 intento' : `${intentos} intentos`;
        if (nuevoRecord) meta += '  ·  ¡Nuevo récord!';
        else if (records[nivelIdx] !== undefined) meta += `  ·  récord ${records[nivelIdx].toFixed(1)} s`;
        ctx.font = '700 12px "Trebuchet MS", "Segoe UI", system-ui, sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillStyle = nuevoRecord ? '#ffe58a' : '#c9d8f2';
        ctx.fillText(meta, cx, y + 8, inner);
        y += 18;
        if (hint) {
            ctx.font = '600 11px "Trebuchet MS", "Segoe UI", system-ui, sans-serif';
            ctx.fillStyle = '#b9c9e6';
            ctx.fillText(`Reúne 20 estrellitas para la estrella grande (${Math.min(20, estrellasRecogidas)}/20)`, cx, y + 8, inner);
            y += 16;
            const barW = 188, barH = 5, barX = cx - barW / 2;
            ctx.fillStyle = 'rgba(255,255,255,0.14)';
            rectRedondeado(ctx, barX, y, barW, barH, 2.5); ctx.fill();
            const pct = Math.max(0, Math.min(1, estrellasRecogidas / 20));
            if (pct > 0) {
                const bg2 = ctx.createLinearGradient(barX, 0, barX + barW, 0);
                bg2.addColorStop(0, '#a8e65c'); bg2.addColorStop(1, '#ffe066');
                ctx.fillStyle = bg2;
                rectRedondeado(ctx, barX, y, Math.max(4, barW * pct), barH, 2.5); ctx.fill();
            }
            y += 10;
        } else if (granEstrella) {
            ctx.font = '700 11px "Trebuchet MS", "Segoe UI", system-ui, sans-serif';
            ctx.fillStyle = '#ffe066';
            ctx.fillText('¡Estrella grande conseguida!', cx, y + 8, inner);
            y += 17;
        }
        if (estrellaGrandeRecogida) {
            ctx.font = '600 11px "Trebuchet MS", "Segoe UI", system-ui, sans-serif';
            ctx.fillStyle = '#f4e7ff';
            ctx.fillText('✦ Secreto encontrado', cx, y + 7, inner);
            y += 15;
        }
        for (const r of rescates) {
            ctx.font = '700 12px "Trebuchet MS", "Segoe UI", system-ui, sans-serif';
            ctx.fillStyle = '#b8ef9a';
            ctx.fillText(`✦ ${r}`, cx, y + 7, inner);
            y += 15;
        }
        y += 8;
        const siguiente = nivel.jefe ? `Te espera ${JEFES_NIVEL[nivel.jefe]}` : (esUltimo ? 'Fin de la aventura' : `Siguiente: ${NIVELES[nivelIdx + 1].nombre}`);
        let fsSig = 14;
        ctx.font = `800 ${fsSig}px "Trebuchet MS", "Segoe UI", system-ui, sans-serif`;
        while (ctx.measureText(siguiente).width > inner && fsSig > 11) {
            fsSig -= 1;
            ctx.font = `800 ${fsSig}px "Trebuchet MS", "Segoe UI", system-ui, sans-serif`;
        }
        ctx.fillStyle = '#fff4c2';
        ctx.fillText(siguiente, cx, y + 9);
        y += 20 + 8;
        const btnH = 38, gapBtn = 10, btnW = (inner - gapBtn) / 2;
        const rSig = { x: x0 + pad, y, w: btnW, h: btnH };
        const rRep = { x: x0 + pad + btnW + gapBtn, y, w: btnW, h: btnH };
        botonesResultado = { siguiente: rSig, repetir: rRep };
        dibujarBotonResultado(rSig, esUltimo ? 'Ver final ▶' : 'Siguiente ▶', true, botonHover === 'siguiente');
        dibujarBotonResultado(rRep, 'Repetir', false, botonHover === 'repetir');
        ctx.restore();
        ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    }

    function draw() {
        const ox = shake ? (Math.random() - 0.5) * shake * 2 : 0;
        const oy = shake ? (Math.random() - 0.5) * shake * 2 : 0;

        // fondo en coordenadas de pantalla, con parallax y tema del nivel
        const colina = (cx, cy, rx, ry, color) => {
            ctx.fillStyle = color;
            ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, Math.PI, Math.PI * 2); ctx.fill();
        };
        const capa = (par, colinas) => {
            const off = -((cam.x * par) % W);
            for (const s of [off, off + W]) for (const [cx, cy, rx, ry, color] of colinas) colina(cx + s, cy, rx, ry, color);
        };
        const tema = nivel.tema;
        const esColinas = tema === 'colinas';
        if (tema === 'cueva') {
            // la cueva procedural se repite como pared lejana con parallax suave
            ctx.fillStyle = '#05090c'; ctx.fillRect(0, 0, W, H);
            const off = -((cam.x * 0.35) % W);
            for (const s of [off, off + W]) ctx.drawImage(cuevaImg, s, 0);
            ctx.fillStyle = 'rgba(4, 10, 14, 0.18)'; ctx.fillRect(0, 0, W, H);
            Sonido.ambiente(1);
        } else if (tema === 'atardecer') {
            const g = ctx.createLinearGradient(0, 0, 0, H);
            g.addColorStop(0, '#3d2558'); g.addColorStop(0.45, '#b0475f'); g.addColorStop(0.78, '#ef8a4a'); g.addColorStop(1, '#f6c56b');
            ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
            ctx.fillStyle = 'rgba(255,225,160,0.25)';
            ctx.beginPath(); ctx.arc(640, 250, 86, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#ffe1a0';
            ctx.beginPath(); ctx.arc(640, 250, 58, 0, Math.PI * 2); ctx.fill();
            capa(0.15, [[220, 420, 380, 190, '#8a4f6e'], [620, 430, 330, 150, '#7b4566']]);
            capa(0.35, [[80, 440, 300, 130, '#5f3557'], [520, 450, 360, 120, '#5a3152'], [300, 460, 420, 100, '#472646']]);
            Sonido.ambiente(0);
        } else if (tema === 'acantilado') {
            // El Acantilado al Atardecer: el cielo pasa de azul a naranja y morado conforme avanzas.
            const avance = Math.max(0, Math.min(1, p.x / META.x));
            const mezcla = (a, b, k) => a.map((v, i) => Math.round(v + (b[i] - v) * k));
            const c0 = mezcla([88, 154, 214], [34, 24, 70], avance);
            const c1 = mezcla([170, 208, 234], [206, 96, 96], avance);
            const c2 = mezcla([244, 230, 190], [246, 156, 78], avance);
            const g = ctx.createLinearGradient(0, 0, 0, H);
            g.addColorStop(0, `rgb(${c0.join(',')})`);
            g.addColorStop(0.55, `rgb(${c1.join(',')})`);
            g.addColorStop(1, `rgb(${c2.join(',')})`);
            ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
            const ahoraBg = performance.now();
            // sol que se va poniendo poco a poco
            const solX = 670, solY = 230 + 100 * avance;
            ctx.fillStyle = 'rgba(255, 222, 150, 0.26)'; ctx.beginPath(); ctx.arc(solX, solY, 90, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = avance < 0.5 ? '#ffe2a2' : '#ffb45e'; ctx.beginPath(); ctx.arc(solX, solY, 58, 0, Math.PI * 2); ctx.fill();
            // nubes cálidas
            for (const [nx, ny, ns] of [[120, 78, 1.0], [430, 52, 0.8], [300, 122, 0.55], [600, 150, 0.45]]) {
                const nxp = ((nx - cam.x * 0.05 * 1.2) % (W + 180) + (W + 180)) % (W + 180) - 90;
                ctx.fillStyle = 'rgba(255, 238, 222, 0.72)';
                ctx.beginPath();
                ctx.ellipse(nxp, ny, 34 * ns, 12 * ns, 0, 0, Math.PI * 2);
                ctx.ellipse(nxp - 20 * ns, ny + 4 * ns, 20 * ns, 9 * ns, 0, 0, Math.PI * 2);
                ctx.ellipse(nxp + 20 * ns, ny + 3 * ns, 22 * ns, 10 * ns, 0, 0, Math.PI * 2);
                ctx.fill();
            }
            // montañas lejanas
            capa(0.15, [[220, 420, 380, 190, avance < 0.5 ? '#8f93bd' : '#6c5c92'], [620, 430, 330, 150, '#63567f']]);
            // torre del Saltarín Mayor al fondo, crece con el avance
            if (avance > 0.12) {
                const ts = 0.3 + 0.95 * Math.min(1, (avance - 0.12) / 0.78);
                dibujarTorreFondo(ctx, 640, 322, ts, ahoraBg);
            }
            capa(0.35, [[80, 440, 300, 130, '#51416f'], [520, 450, 360, 120, '#493a63'], [300, 460, 420, 100, '#3a2d55']]);
            // riscos oscuros con hierba
            for (const [rx, rw, rh, par] of [[0, 180, 120, 0.5], [270, 150, 150, 0.62], [520, 220, 112, 0.46], [710, 150, 162, 0.55]]) {
                const off = -((cam.x * par) % (W + 320));
                for (const sft of [off, off + W + 320]) {
                    const x0 = rx + sft;
                    if (x0 > W + 20 || x0 + rw < -20) continue;
                    ctx.fillStyle = '#2a2040';
                    ctx.beginPath(); ctx.moveTo(x0, 390); ctx.lineTo(x0 + rw * 0.22, 390 - rh); ctx.lineTo(x0 + rw * 0.72, 390 - rh * 0.82); ctx.lineTo(x0 + rw, 390); ctx.closePath(); ctx.fill();
                    ctx.fillStyle = 'rgba(104, 142, 96, 0.55)';
                    ctx.fillRect(x0 + rw * 0.22, 390 - rh, rw * 0.5, 4);
                }
            }
            Sonido.ambiente(0);
        } else if (tema === 'bosque') {
            // El Bosque Sombrío: noche, luna, árboles en silueta, niebla, luciérnagas y el resplandor morado de la cueva del ácido.
            const ahoraBg = performance.now();
            const g = ctx.createLinearGradient(0, 0, 0, H);
            g.addColorStop(0, '#0a0e24'); g.addColorStop(0.5, '#152040'); g.addColorStop(1, '#232a4c');
            ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
            // luna
            ctx.fillStyle = 'rgba(220, 232, 255, 0.16)'; ctx.beginPath(); ctx.arc(660, 90, 58, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#e8efff'; ctx.beginPath(); ctx.arc(660, 90, 34, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#c9d6f2'; ctx.beginPath(); ctx.arc(650, 80, 7, 0, Math.PI * 2); ctx.arc(672, 100, 5, 0, Math.PI * 2); ctx.fill();
            // estrellas
            for (let k = 0; k < 26; k++) {
                const sx = (k * 197 + 53) % W, sy = 14 + (k * 67) % 170;
                ctx.fillStyle = `rgba(226, 236, 255, ${(0.35 + 0.3 * Math.sin(ahoraBg / 900 + k)).toFixed(3)})`;
                ctx.fillRect(sx, sy, 2, 2);
            }
            // resplandor morado de la cueva del ácido al fondo: crece tramo a tramo
            const avanceB = Math.max(0, Math.min(1, p.x / META.x));
            if (avanceB > 0.08) {
                const k = Math.min(1, (avanceB - 0.08) / 0.8);
                const r = 90 + 140 * k;
                const gr = ctx.createRadialGradient(640, 336, 8, 640, 336, r);
                gr.addColorStop(0, `rgba(196, 128, 255, ${(0.34 + 0.42 * k).toFixed(3)})`);
                gr.addColorStop(0.55, `rgba(130, 70, 210, ${(0.2 + 0.24 * k).toFixed(3)})`);
                gr.addColorStop(1, 'rgba(60, 30, 110, 0)');
                ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(640, 336, r, 0, Math.PI * 2); ctx.fill();
                ctx.fillStyle = 'rgba(20, 14, 36, 0.85)';
                ctx.beginPath(); ctx.moveTo(556, 390); ctx.quadraticCurveTo(596, 390 - 120 * k, 640, 390 - 130 * k);
                ctx.quadraticCurveTo(690, 390 - 116 * k, 724, 390); ctx.closePath(); ctx.fill();
            }
            // tres capas de árboles en silueta con parallax
            const bosqueCapa = (par, col, alto, n, ancho) => {
                const off = -((cam.x * par) % (W + 220));
                ctx.fillStyle = col;
                for (let rep = 0; rep < 2; rep++) {
                    for (let k = 0; k < n; k++) {
                        const tx = k * ancho + ((k * 53) % 70) + off + rep * (W + 220);
                        const th = alto + ((k * 37) % 60);
                        ctx.fillRect(tx, 390 - th * 0.55, 16 + (k % 3) * 5, th * 0.55 + 20);
                        ctx.beginPath(); ctx.arc(tx + 10, 390 - th * 0.62, 34 + (k % 4) * 8, 0, Math.PI * 2);
                        ctx.arc(tx - 16, 390 - th * 0.46, 26 + (k % 3) * 7, 0, Math.PI * 2);
                        ctx.arc(tx + 38, 390 - th * 0.44, 28 + (k % 2) * 8, 0, Math.PI * 2); ctx.fill();
                    }
                }
            };
            bosqueCapa(0.12, '#1b2748', 300, 5, 190);
            bosqueCapa(0.28, '#13203a', 280, 6, 160);
            bosqueCapa(0.5, '#0b1528', 260, 5, 190);
            // niebla baja
            for (let k = 0; k < 3; k++) {
                ctx.fillStyle = `rgba(146, 164, 214, ${(0.07 + k * 0.02).toFixed(3)})`;
                const fx = ((ahoraBg / (60 + k * 25) + k * 260) % (W + 240)) - 120;
                ctx.beginPath(); ctx.ellipse(fx, 372 + k * 10, 190, 22, 0, 0, Math.PI * 2); ctx.fill();
            }
            // luciérnagas que parpadean
            for (let k = 0; k < 16; k++) {
                const bx = ((k * 151 + Math.sin(ahoraBg / 2100 + k) * 46) % W + W) % W;
                const by = 170 + ((k * 83) % 210) + Math.sin(ahoraBg / 1300 + k * 1.7) * 22;
                const a = 0.35 + 0.55 * Math.abs(Math.sin(ahoraBg / 700 + k * 1.3));
                ctx.fillStyle = `rgba(220, 255, 130, ${a.toFixed(3)})`;
                ctx.beginPath(); ctx.arc(bx, by, 2.2, 0, Math.PI * 2); ctx.fill();
                ctx.fillStyle = `rgba(200, 255, 120, ${(a * 0.25).toFixed(3)})`;
                ctx.beginPath(); ctx.arc(bx, by, 7, 0, Math.PI * 2); ctx.fill();
            }
            Sonido.ambiente(0);
        } else if (tema === 'marea') {
            // La Cueva de la Marea Ácida: cueva morada con cristales, resplandor del ácido y la compuerta de 3 válvulas al fondo.
            const ahoraBg = performance.now();
            const g = ctx.createLinearGradient(0, 0, 0, H);
            g.addColorStop(0, '#120a26'); g.addColorStop(0.5, '#24123f'); g.addColorStop(1, '#3a1b54');
            ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
            // estalactitas de fondo con parallax
            ctx.fillStyle = '#1c1033';
            for (const [sx, sw, sh, par] of [[40, 46, 120, 0.2], [150, 30, 70, 0.25], [260, 52, 150, 0.18], [430, 34, 90, 0.24], [560, 50, 130, 0.2], [690, 36, 80, 0.26], [770, 42, 105, 0.22]]) {
                const x0 = ((sx - cam.x * par) % (W + 160) + (W + 160)) % (W + 160) - 80;
                ctx.beginPath(); ctx.moveTo(x0, 0); ctx.lineTo(x0 + sw / 2, sh); ctx.lineTo(x0 + sw, 0); ctx.closePath(); ctx.fill();
            }
            // cristales lejanos con brillo
            const br = 0.55 + 0.45 * Math.sin(ahoraBg / 1800);
            for (const [cx, cy, cw, ch, col] of [[90, 250, 26, 74, '150,110,235'], [210, 300, 22, 56, '110,190,240'], [360, 280, 24, 64, '170,130,240'], [520, 310, 22, 52, '130,205,240'], [640, 260, 28, 80, '165,120,235'], [760, 300, 20, 56, '115,185,235']]) {
                ctx.fillStyle = `rgba(${col}, ${(0.26 + 0.14 * br).toFixed(3)})`;
                ctx.beginPath(); ctx.moveTo(cx - cw / 2, cy + ch); ctx.lineTo(cx, cy); ctx.lineTo(cx + cw / 2, cy + ch); ctx.closePath(); ctx.fill();
                ctx.fillStyle = `rgba(${col}, ${(0.08 + 0.05 * br).toFixed(3)})`;
                ctx.beginPath(); ctx.arc(cx, cy + ch * 0.5, cw * 2.1, 0, Math.PI * 2); ctx.fill();
            }
            // resplandor del ácido desde abajo (respira con el tiempo)
            const resp = 0.5 + 0.5 * Math.sin(ahoraBg / 1300);
            const lake = ctx.createLinearGradient(0, 300, 0, H);
            lake.addColorStop(0, 'rgba(150, 80, 220, 0)');
            lake.addColorStop(0.7, `rgba(170, 96, 236, ${(0.10 + 0.05 * resp).toFixed(3)})`);
            lake.addColorStop(1, `rgba(196, 130, 250, ${(0.22 + 0.08 * resp).toFixed(3)})`);
            ctx.fillStyle = lake; ctx.fillRect(0, 300, W, H - 300);
            // compuerta grande con tres válvulas al fondo: crece con el avance
            const avanceM = Math.max(0, Math.min(1, p.x / META.x));
            const alfaComp = Math.max(0, Math.min(1, (0.97 - avanceM) / 0.12));
            if (avanceM > 0.1 && alfaComp > 0.02) {
                const k = 0.3 + 0.8 * Math.min(1, (avanceM - 0.1) / 0.8);
                ctx.save(); ctx.globalAlpha = alfaComp; ctx.translate(642, 336); ctx.scale(k, k);
                const gr2 = ctx.createRadialGradient(0, -58, 4, 0, -58, 96);
                gr2.addColorStop(0, `rgba(206, 146, 255, ${(0.32 + 0.3 * Math.min(1, (avanceM - 0.1) / 0.8)).toFixed(3)})`);
                gr2.addColorStop(1, 'rgba(90, 40, 150, 0)');
                ctx.fillStyle = gr2; ctx.beginPath(); ctx.arc(0, -58, 96, 0, Math.PI * 2); ctx.fill();
                ctx.fillStyle = 'rgba(26, 16, 44, 0.92)';
                ctx.beginPath(); ctx.moveTo(-66, 0); ctx.lineTo(-62, -96); ctx.quadraticCurveTo(0, -170, 62, -96); ctx.lineTo(66, 0); ctx.closePath(); ctx.fill();
                ctx.strokeStyle = 'rgba(150, 120, 196, 0.5)'; ctx.lineWidth = 4;
                ctx.beginPath(); ctx.moveTo(-58, -94); ctx.quadraticCurveTo(0, -160, 58, -94); ctx.stroke();
                for (const [vx, vy, vr] of [[-30, -74, 13], [0, -100, 16], [30, -74, 13]]) {
                    ctx.fillStyle = `rgba(206, 150, 255, ${(0.55 + 0.25 * resp).toFixed(3)})`;
                    ctx.beginPath(); ctx.arc(vx, vy, vr, 0, Math.PI * 2); ctx.fill();
                    ctx.strokeStyle = '#2a1842'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(vx, vy, vr, 0, Math.PI * 2); ctx.stroke();
                    ctx.beginPath(); ctx.moveTo(vx - vr * 0.7, vy); ctx.lineTo(vx + vr * 0.7, vy); ctx.moveTo(vx, vy - vr * 0.7); ctx.lineTo(vx, vy + vr * 0.7); ctx.stroke();
                }
                ctx.restore();
            }
            Sonido.ambiente(1);
        } else if (tema === 'lago') {
            // El Lago de Ácido: caverna enorme con cristales gigantes, resplandor del lago y la isla del Guardián al fondo.
            const ahoraBg = performance.now();
            const g = ctx.createLinearGradient(0, 0, 0, H);
            g.addColorStop(0, '#0d0a24'); g.addColorStop(0.5, '#1c123e'); g.addColorStop(1, '#2d1a54');
            ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
            // techo de la caverna con estalactitas lejanas
            ctx.fillStyle = '#140f2c';
            for (const [sx, sw, sh, par] of [[30, 70, 150, 0.15], [170, 40, 90, 0.2], [300, 80, 180, 0.14], [500, 46, 100, 0.22], [620, 70, 150, 0.16], [740, 54, 110, 0.2]]) {
                const x0 = ((sx - cam.x * par) % (W + 200) + (W + 200)) % (W + 200) - 100;
                ctx.beginPath(); ctx.moveTo(x0, 0); ctx.lineTo(x0 + sw / 2, sh); ctx.lineTo(x0 + sw, 0); ctx.closePath(); ctx.fill();
            }
            // cristales gigantes lejanos (islas de fondo)
            const br = 0.55 + 0.45 * Math.sin(ahoraBg / 1700);
            for (const [cx, cy, cw, ch, col, par] of [[70, 200, 44, 190, '150,110,235', 0.18], [190, 250, 30, 130, '110,190,240', 0.24], [360, 230, 40, 160, '170,130,240', 0.2], [530, 260, 30, 120, '130,205,240', 0.26], [660, 210, 46, 190, '165,120,235', 0.2], [780, 250, 32, 140, '115,185,235', 0.24]]) {
                const x0 = ((cx - cam.x * par) % (W + 260) + (W + 260)) % (W + 260) - 130;
                ctx.fillStyle = `rgba(${col}, ${(0.22 + 0.12 * br).toFixed(3)})`;
                ctx.beginPath(); ctx.moveTo(x0 - cw / 2, cy + ch); ctx.lineTo(x0, cy); ctx.lineTo(x0 + cw / 2, cy + ch); ctx.closePath(); ctx.fill();
                ctx.fillStyle = `rgba(${col}, ${(0.07 + 0.05 * br).toFixed(3)})`;
                ctx.beginPath(); ctx.arc(x0, cy + ch * 0.5, cw * 2.0, 0, Math.PI * 2); ctx.fill();
            }
            // resplandor del lago desde abajo (respira)
            const resp = 0.5 + 0.5 * Math.sin(ahoraBg / 1500);
            const lake = ctx.createLinearGradient(0, 250, 0, H);
            lake.addColorStop(0, 'rgba(150, 80, 220, 0)');
            lake.addColorStop(0.65, `rgba(170, 96, 236, ${(0.10 + 0.05 * resp).toFixed(3)})`);
            lake.addColorStop(1, `rgba(200, 136, 250, ${(0.24 + 0.08 * resp).toFixed(3)})`);
            ctx.fillStyle = lake; ctx.fillRect(0, 250, W, H - 250);
            // la isla del Guardián al fondo (crece con el avance): silueta enorme dormida
            const avanceL = Math.max(0, Math.min(1, p.x / META.x));
            if (avanceL > 0.1) {
                const k = 0.3 + 0.8 * Math.min(1, (avanceL - 0.1) / 0.8);
                const alfa = Math.max(0, Math.min(1, (0.97 - avanceL) / 0.12));
                if (alfa > 0.02) {
                    ctx.save(); ctx.globalAlpha = alfa; ctx.translate(640, 336); ctx.scale(k, k);
                    ctx.fillStyle = 'rgba(22, 14, 40, 0.9)';
                    ctx.beginPath(); ctx.moveTo(-90, 0); ctx.quadraticCurveTo(-60, -30, 0, -34); ctx.quadraticCurveTo(64, -30, 94, 0); ctx.closePath(); ctx.fill();
                    const respG = Math.sin(ahoraBg / 900) * 3;
                    ctx.fillStyle = 'rgba(96, 48, 150, 0.85)';
                    ctx.beginPath(); ctx.ellipse(0, -78 + respG, 46, 40, 0, 0, Math.PI * 2); ctx.fill();
                    ctx.beginPath(); ctx.ellipse(-34, -52 + respG, 20, 24, -0.3, 0, Math.PI * 2); ctx.fill();
                    ctx.beginPath(); ctx.ellipse(36, -54 + respG, 20, 24, 0.3, 0, Math.PI * 2); ctx.fill();
                    ctx.strokeStyle = 'rgba(20, 12, 34, 0.9)'; ctx.lineWidth = 4;
                    ctx.beginPath(); ctx.arc(-17, -86 + respG, 9, 0.15, Math.PI - 0.15); ctx.stroke();
                    ctx.beginPath(); ctx.arc(17, -86 + respG, 9, 0.15, Math.PI - 0.15); ctx.stroke();
                    for (let j = 0; j < 5; j++) {
                        const tt = (ahoraBg / 1600 + j * 0.21) % 1;
                        ctx.fillStyle = `rgba(214, 190, 255, ${((1 - tt) * 0.6).toFixed(3)})`;
                        ctx.beginPath(); ctx.arc(-40 + j * 20, -40 - tt * 90, 3 + (j % 2) * 2, 0, Math.PI * 2); ctx.fill();
                    }
                    ctx.restore();
                }
            }
            Sonido.ambiente(1);
        } else if (tema === 'amanecer') {
            // El Camino a la Fortaleza: amanecer dorado con la fortaleza de madera al fondo que crece tramo a tramo.
            const ahoraBg = performance.now();
            const g = ctx.createLinearGradient(0, 0, 0, H);
            g.addColorStop(0, '#2c3a6e'); g.addColorStop(0.38, '#b0567a'); g.addColorStop(0.68, '#f29a58'); g.addColorStop(1, '#ffd684');
            ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
            const avance = Math.max(0, Math.min(1, p.x / META.x));
            // sol saliendo
            const solY = 330 - 40 * avance;
            ctx.fillStyle = 'rgba(255, 232, 160, 0.28)'; ctx.beginPath(); ctx.arc(650, solY, 110, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = 'rgba(255, 232, 160, 0.35)'; ctx.beginPath(); ctx.arc(650, solY, 72, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#ffe9a8'; ctx.beginPath(); ctx.arc(650, solY, 48, 0, Math.PI * 2); ctx.fill();
            // rayos suaves
            ctx.save(); ctx.translate(650, solY);
            ctx.strokeStyle = 'rgba(255, 236, 170, 0.22)'; ctx.lineWidth = 5;
            for (let k = 0; k < 9; k++) {
                const a = Math.PI + (k - 4) * 0.24 + Math.sin(ahoraBg / 2600) * 0.03;
                ctx.beginPath(); ctx.moveTo(Math.cos(a) * 60, Math.sin(a) * 60); ctx.lineTo(Math.cos(a) * (190 + (k % 2) * 40), Math.sin(a) * (190 + (k % 2) * 40)); ctx.stroke();
            }
            ctx.restore();
            // nubes cálidas
            for (const [nx, ny, ns, par] of [[120, 84, 1.0, 1], [430, 62, 0.8, 1.3], [640, 120, 0.55, 0.9], [300, 132, 0.5, 1.7]]) {
                const nxp = ((nx - cam.x * 0.05 * par) % (W + 180) + (W + 180)) % (W + 180) - 90;
                ctx.fillStyle = 'rgba(255, 226, 206, 0.62)';
                ctx.beginPath();
                ctx.ellipse(nxp, ny, 36 * ns, 12 * ns, 0, 0, Math.PI * 2);
                ctx.ellipse(nxp - 22 * ns, ny + 4 * ns, 20 * ns, 9 * ns, 0, 0, Math.PI * 2);
                ctx.ellipse(nxp + 22 * ns, ny + 3 * ns, 22 * ns, 10 * ns, 0, 0, Math.PI * 2);
                ctx.fill();
            }
            // montañas lejanas
            capa(0.14, [[220, 420, 380, 190, '#8a6a92'], [620, 430, 330, 150, '#7a5a86']]);
            // fortaleza de madera al fondo: crece con el avance
            if (avance > 0.08) {
                const fs = 0.26 + 0.85 * Math.min(1, (avance - 0.08) / 0.82);
                dibujarFortalezaFondo(ctx, 660, 336, fs, ahoraBg);
            }
            capa(0.34, [[80, 440, 300, 130, '#5c4a70'], [520, 450, 360, 120, '#544468'], [300, 460, 420, 100, '#463a5c']]);
            // árboles cercanos en silueta cálida
            const arbolAmanecer = (x, y, s) => {
                ctx.fillStyle = '#3d2c44'; ctx.fillRect(x - 2.5 * s, y - 12 * s, 5 * s, 14 * s);
                ctx.fillStyle = '#4c3a52'; ctx.beginPath(); ctx.arc(x, y - 18 * s, 11 * s, 0, Math.PI * 2); ctx.fill();
                ctx.fillStyle = '#5c4a60'; ctx.beginPath(); ctx.arc(x - 7 * s, y - 12 * s, 7 * s, 0, Math.PI * 2); ctx.arc(x + 7 * s, y - 12 * s, 7 * s, 0, Math.PI * 2); ctx.fill();
            };
            const offA = -((cam.x * 0.35) % W);
            for (const sft of [offA, offA + W]) for (const [ax, ay, as] of [[36, 362, 1], [96, 356, 0.8], [170, 364, 0.9], [500, 356, 0.85], [570, 360, 0.75], [742, 356, 0.95], [786, 364, 0.8]]) arbolAmanecer(ax + sft, ay, as);
            // pájaros lejanos
            ctx.strokeStyle = 'rgba(60, 38, 60, 0.5)'; ctx.lineWidth = 2;
            for (let k = 0; k < 5; k++) {
                const bx = ((k * 171 + ahoraBg / 90) % (W + 80)) - 40, by = 96 + (k % 3) * 22 + Math.sin(ahoraBg / 700 + k) * 6;
                ctx.beginPath(); ctx.moveTo(bx - 7, by); ctx.quadraticCurveTo(bx - 3, by - 5, bx, by); ctx.quadraticCurveTo(bx + 3, by - 5, bx + 7, by); ctx.stroke();
            }
            Sonido.ambiente(0);
        } else if (tema === 'tejado') {
            // Mundo 3 · Nivel 3: Las Torres y el Tejado — atardecer profundo entre torres, tejados y chimeneas.
            const ahoraBg = performance.now();
            const g = ctx.createLinearGradient(0, 0, 0, H);
            g.addColorStop(0, '#1a2350'); g.addColorStop(0.42, '#5d4a86'); g.addColorStop(0.72, '#d97868'); g.addColorStop(1, '#f7bd74');
            ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
            // estrellas tenues arriba
            for (let k = 0; k < 26; k++) {
                const sx = (k * 137 + 61) % W, sy = 16 + ((k * 53) % 130);
                const tw = 0.35 + 0.35 * Math.sin(ahoraBg / 700 + k * 1.7);
                ctx.fillStyle = `rgba(255, 240, 220, ${tw.toFixed(3)})`;
                ctx.fillRect(sx, sy, 2, 2);
            }
            // sol poniente
            ctx.fillStyle = 'rgba(255, 220, 150, 0.26)'; ctx.beginPath(); ctx.arc(630, 318, 118, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = 'rgba(255, 214, 140, 0.4)'; ctx.beginPath(); ctx.arc(630, 318, 76, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#ffe2a0'; ctx.beginPath(); ctx.arc(630, 318, 48, 0, Math.PI * 2); ctx.fill();
            // nubes largas de atardecer
            for (const [nx, ny, ns, par] of [[110, 92, 1.1, 1], [470, 70, 0.8, 1.4], [680, 128, 0.6, 0.9], [280, 140, 0.5, 1.8]]) {
                const nxp = ((nx - cam.x * 0.05 * par) % (W + 200) + (W + 200)) % (W + 200) - 100;
                ctx.fillStyle = 'rgba(255, 208, 196, 0.5)';
                ctx.beginPath();
                ctx.ellipse(nxp, ny, 44 * ns, 10 * ns, 0, 0, Math.PI * 2);
                ctx.ellipse(nxp - 26 * ns, ny + 4 * ns, 24 * ns, 8 * ns, 0, 0, Math.PI * 2);
                ctx.ellipse(nxp + 28 * ns, ny + 3 * ns, 26 * ns, 9 * ns, 0, 0, Math.PI * 2);
                ctx.fill();
            }
            // montañas lejanas
            capa(0.12, [[180, 430, 380, 170, '#4c3c70'], [640, 440, 340, 150, '#453464']]);
            const torre = (x, baseY, w, h, col, colLuz, colTecho, ventana) => {
                ctx.fillStyle = col; ctx.fillRect(x - w / 2, baseY - h, w, h);
                ctx.fillStyle = colLuz; ctx.fillRect(x - w / 2, baseY - h, Math.max(3, w * 0.2), h);
                ctx.fillStyle = 'rgba(20, 16, 34, 0.35)';
                for (let yy = baseY - h + 14; yy < baseY; yy += 26) ctx.fillRect(x - w / 2 + 2, yy, w - 4, 2);
                ctx.fillStyle = colTecho; ctx.beginPath(); ctx.moveTo(x - w * 0.62, baseY - h); ctx.lineTo(x, baseY - h - w * 0.7); ctx.lineTo(x + w * 0.62, baseY - h); ctx.closePath(); ctx.fill();
                if (ventana) {
                    for (let k = 0; k < Math.floor(h / 46); k++) {
                        const wy = baseY - h + 22 + k * 44;
                        ctx.fillStyle = '#ffd27a'; ctx.fillRect(x - 3, wy, 6, 10);
                        ctx.fillStyle = 'rgba(255, 200, 110, 0.22)'; ctx.beginPath(); ctx.arc(x, wy + 5, 12, 0, Math.PI * 2); ctx.fill();
                    }
                }
            };
            // capa de torres lejanas (parallax 0.28)
            const offT1 = -((cam.x * 0.28) % 620);
            for (const sft of [offT1, offT1 + 620, offT1 + 1240]) {
                torre(96 + sft, 408, 54, 156, '#463a66', '#534678', '#6d3a5e', false);
                torre(248 + sft, 408, 40, 106, '#3f3460', '#4b3f70', '#623458', false);
                torre(430 + sft, 412, 68, 196, '#493c6a', '#57497e', '#744062', true);
                torre(566 + sft, 410, 44, 126, '#413562', '#4d4172', '#683a5c', false);
            }
            // gran torre del Capitán al fondo: crece con el avance
            const avanceT = Math.max(0, Math.min(1, p.x / META.x));
            if (avanceT > 0.15) {
                const tt = Math.min(1, (avanceT - 0.15) / 0.75);
                const wT = 44 + 70 * tt, hT = 120 + 190 * tt;
                torre(668, 420, wT, hT, '#3a2f58', '#4a3d6c', '#7c3c4c', true);
                const byF = 420 - hT - wT * 0.7;
                ctx.fillStyle = '#2e2438'; ctx.fillRect(667, byF - 30, 3, 32);
                const wvF = Math.sin(ahoraBg / 240) * 3;
                ctx.fillStyle = '#23212e'; ctx.beginPath(); ctx.moveTo(670, byF - 30); ctx.lineTo(700 + wvF, byF - 24); ctx.lineTo(694 + wvF, byF - 12); ctx.lineTo(670, byF - 10); ctx.closePath(); ctx.fill();
                ctx.fillStyle = '#e8e2d2'; ctx.beginPath(); ctx.arc(684, byF - 20, 4, 0, Math.PI * 2); ctx.fill();
            }
            // tejados y torres cercanas en silueta (parallax 0.55)
            const offT2 = -((cam.x * 0.55) % 420);
            for (const sft of [offT2, offT2 + 420, offT2 + 840]) {
                ctx.fillStyle = '#33274a'; ctx.fillRect(24 + sft, 350, 120, 60);
                ctx.fillStyle = '#8a4350'; ctx.beginPath(); ctx.moveTo(10 + sft, 352); ctx.lineTo(84 + sft, 312); ctx.lineTo(158 + sft, 352); ctx.closePath(); ctx.fill();
                ctx.fillStyle = '#a45a5c'; ctx.beginPath(); ctx.moveTo(30 + sft, 346); ctx.lineTo(84 + sft, 318); ctx.lineTo(138 + sft, 346); ctx.closePath(); ctx.fill();
                ctx.fillStyle = '#3d3054'; ctx.fillRect(124 + sft, 300, 14, 30);
                for (let k = 0; k < 3; k++) {
                    const ph = (ahoraBg / 1400 + k * 0.33) % 1;
                    ctx.fillStyle = `rgba(210, 190, 210, ${(0.28 * (1 - ph)).toFixed(3)})`;
                    ctx.beginPath(); ctx.arc(131 + sft + Math.sin(ph * 5 + k) * 6, 294 - ph * 34, 5 + ph * 7, 0, Math.PI * 2); ctx.fill();
                }
                ctx.fillStyle = '#2e2444'; ctx.fillRect(236 + sft, 236, 76, 174);
                ctx.fillStyle = '#3b2f56'; ctx.fillRect(236 + sft, 236, 14, 174);
                ctx.fillStyle = '#7a3c4e'; ctx.beginPath(); ctx.moveTo(228 + sft, 238); ctx.lineTo(274 + sft, 188); ctx.lineTo(320 + sft, 238); ctx.closePath(); ctx.fill();
                ctx.fillStyle = '#ffd27a'; ctx.fillRect(266 + sft, 268, 10, 16);
                ctx.fillStyle = 'rgba(255, 200, 110, 0.2)'; ctx.beginPath(); ctx.arc(271 + sft, 276, 20, 0, Math.PI * 2); ctx.fill();
                ctx.strokeStyle = '#241c34'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(274 + sft, 188); ctx.lineTo(274 + sft, 168); ctx.stroke();
                ctx.fillStyle = '#241c34'; ctx.beginPath(); ctx.moveTo(274 + sft, 168); ctx.lineTo(292 + sft, 172); ctx.lineTo(274 + sft, 176); ctx.closePath(); ctx.fill();
            }
            Sonido.ambiente(0);
        } else if (tema === 'fortaleza') {
            // Mundo 3 · Nivel 2: interior de la fortaleza de piedra y madera, con antorchas,
            // ventanas saeteras al atardecer, estandartes piratas y la bodega del Capitán al final.
            const ah = performance.now();
            const g = ctx.createLinearGradient(0, 0, 0, H);
            g.addColorStop(0, '#241c2c'); g.addColorStop(0.55, '#33273a'); g.addColorStop(1, '#1d1622');
            ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
            // pared de ladrillos de piedra con parallax suave
            const px = cam.x * 0.55;
            for (let row = 0; row < 12; row++) {
                const y = row * 34 - 12;
                const off = (row % 2 ? 30 : 0) - (px % 68);
                for (let x = off - 68; x < W + 68; x += 68) {
                    const tono = (row * 7 + Math.floor((x + px) / 68) * 13) & 3;
                    ctx.fillStyle = ['#3a2e42', '#352a3d', '#403348', '#312738'][tono];
                    ctx.fillRect(Math.round(x) + 1, y + 1, 66, 32);
                    ctx.fillStyle = 'rgba(20, 14, 26, 0.55)';
                    ctx.fillRect(Math.round(x), y, 68, 2);
                    ctx.fillRect(Math.round(x), y, 2, 34);
                }
            }
            // zócalo de piedra más oscuro
            ctx.fillStyle = 'rgba(22, 16, 26, 0.55)'; ctx.fillRect(0, 352, W, 98);
            // ventanas saeteras con luz de atardecer
            for (let k = -1; k < 3; k++) {
                const wx = 120 + k * 760 - ((cam.x * 0.78) % 760);
                ctx.fillStyle = '#6b4a52'; ctx.fillRect(wx - 20, 84, 40, 96);
                ctx.fillStyle = '#ffb35c'; ctx.fillRect(wx - 14, 90, 28, 84);
                ctx.fillStyle = '#ffd98a'; ctx.fillRect(wx - 8, 128, 16, 46);
                ctx.fillStyle = '#2c1e28'; ctx.fillRect(wx - 2, 90, 4, 84); ctx.fillRect(wx - 14, 126, 28, 4);
                ctx.fillRect(wx - 20, 80, 40, 6);
                const gl = ctx.createRadialGradient(wx, 130, 4, wx, 130, 110);
                gl.addColorStop(0, 'rgba(255, 180, 96, 0.22)'); gl.addColorStop(1, 'rgba(255, 180, 96, 0)');
                ctx.fillStyle = gl; ctx.fillRect(wx - 110, 20, 220, 220);
            }
            // vigas de madera verticales y viga superior
            const bxOff = -((cam.x * 0.78) % 260);
            for (let bx = bxOff - 260; bx < W + 260; bx += 260) {
                ctx.fillStyle = '#2e2028'; ctx.fillRect(Math.round(bx), 0, 22, 450);
                ctx.fillStyle = '#44303a'; ctx.fillRect(Math.round(bx) + 3, 0, 5, 450);
                ctx.fillStyle = '#231820'; ctx.fillRect(Math.round(bx) + 17, 0, 5, 450);
            }
            ctx.fillStyle = '#2a1c24'; ctx.fillRect(0, 0, W, 24);
            ctx.fillStyle = '#46323c'; ctx.fillRect(0, 22, W, 5);
            // antorchas con llama parpadeante
            for (let tx = 260 - ((cam.x * 0.78 + 90) % 520) - 520; tx < W + 520; tx += 520) {
                const x = Math.round(tx);
                const flk = Math.sin(ah / 90 + x) * 2 + Math.sin(ah / 37 + x * 0.3) * 1.2;
                const gl = ctx.createRadialGradient(x, 150, 4, x, 150, 120);
                gl.addColorStop(0, 'rgba(255, 170, 70, 0.25)'); gl.addColorStop(1, 'rgba(255, 170, 70, 0)');
                ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(x, 150, 120, 0, Math.PI * 2); ctx.fill();
                ctx.fillStyle = '#3a2a26'; ctx.fillRect(x - 3, 154, 6, 26);
                ctx.fillStyle = '#5a4238'; ctx.fillRect(x - 7, 150, 14, 5);
                ctx.fillStyle = '#ff9a3c'; ctx.beginPath(); ctx.ellipse(x, 144 + flk * 0.4, 5.5, 9.5 + flk * 0.5, 0, 0, Math.PI * 2); ctx.fill();
                ctx.fillStyle = '#ffe08a'; ctx.beginPath(); ctx.ellipse(x, 146 + flk * 0.4, 2.8, 5.2, 0, 0, Math.PI * 2); ctx.fill();
            }
            // estandartes piratas colgando
            for (let ex = 390 - ((cam.x * 0.9) % 780) - 780; ex < W + 780; ex += 780) {
                const x = Math.round(ex);
                const wv = Math.sin(ah / 420 + x) * 3;
                ctx.fillStyle = '#5c1f28'; ctx.beginPath(); ctx.moveTo(x - 22, 30); ctx.lineTo(x + 22, 30); ctx.lineTo(x + 22, 118); ctx.lineTo(x + wv, 136); ctx.lineTo(x - 22, 118); ctx.closePath(); ctx.fill();
                ctx.fillStyle = '#7c2a34'; ctx.fillRect(x - 22, 30, 44, 8);
                ctx.fillStyle = '#e8e0d0'; ctx.beginPath(); ctx.arc(x, 76, 11, 0, Math.PI * 2); ctx.fill();
                ctx.fillStyle = '#22202c'; ctx.beginPath(); ctx.arc(x - 4, 74, 2.6, 0, Math.PI * 2); ctx.arc(x + 4, 74, 2.6, 0, Math.PI * 2); ctx.fill();
                ctx.fillRect(x - 4, 82, 8, 3);
            }
            // bodega del Capitán al fondo: barriles y cajas apilados
            if (cam.x > 3900) {
                const bOff = cam.x * 0.92;
                for (let sx = 4340; sx < 6000; sx += 210) {
                    const x = sx - bOff;
                    if (x < -140 || x > W + 140) continue;
                    for (const [ox, oy, r] of [[20, 352, 16], [48, 356, 13], [78, 350, 17]]) {
                        ctx.fillStyle = '#2a1c20'; ctx.beginPath(); ctx.ellipse(x + ox, oy, r, r + 8, 0, 0, Math.PI * 2); ctx.fill();
                        ctx.fillStyle = '#3c2a2c'; ctx.beginPath(); ctx.ellipse(x + ox, oy, r - 3, r + 5, 0, 0, Math.PI * 2); ctx.fill();
                        ctx.fillStyle = '#6a6270'; ctx.fillRect(x + ox - r + 1, oy - 6, r * 2 - 2, 2.5); ctx.fillRect(x + ox - r + 1, oy + 4, r * 2 - 2, 2.5);
                    }
                    ctx.fillStyle = '#2f2224'; ctx.fillRect(x + 100, 338, 42, 34);
                    ctx.fillStyle = '#463234'; ctx.fillRect(x + 103, 341, 36, 4);
                    ctx.fillStyle = '#251a1c'; ctx.fillRect(x + 118, 338, 4, 34);
                }
            }
            Sonido.ambiente(0);
        } else {
            const g = ctx.createLinearGradient(0, 0, 0, H);
            g.addColorStop(0, '#7cc4ef'); g.addColorStop(0.65, '#bfe3f4'); g.addColorStop(1, '#eaf6e9');
            ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
            const ahoraBg = performance.now();
            // nubes con parallax suave
            const nube = (x, y, s) => {
                ctx.fillStyle = 'rgba(255,255,255,0.92)';
                ctx.beginPath();
                ctx.ellipse(x, y, 32 * s, 12 * s, 0, 0, Math.PI * 2);
                ctx.ellipse(x - 20 * s, y + 3 * s, 20 * s, 10 * s, 0, 0, Math.PI * 2);
                ctx.ellipse(x + 18 * s, y + 3 * s, 22 * s, 11 * s, 0, 0, Math.PI * 2);
                ctx.ellipse(x - 2 * s, y - 8 * s, 18 * s, 13 * s, 0, 0, Math.PI * 2);
                ctx.ellipse(x + 14 * s, y - 5 * s, 14 * s, 11 * s, 0, 0, Math.PI * 2);
                ctx.fill();
                ctx.fillStyle = 'rgba(185,218,238,0.55)';
                ctx.beginPath(); ctx.ellipse(x, y + 7 * s, 30 * s, 4 * s, 0, 0, Math.PI * 2); ctx.fill();
            };
            for (const [nx, ny, ns, par] of [[120, 70, 1.1, 1], [430, 48, 0.8, 1.4], [660, 100, 0.9, 0.8], [300, 118, 0.55, 2.2], [560, 158, 0.5, 1.8]]) {
                const px = ((nx - cam.x * 0.06 * par) % (W + 180) + (W + 180)) % (W + 180) - 80;
                nube(px, ny + Math.sin(ahoraBg / 2200 + nx) * 3, ns);
            }
            // sol dorado con rayos suaves
            ctx.save();
            ctx.translate(700, 74);
            ctx.fillStyle = 'rgba(255,236,150,0.35)';
            ctx.beginPath(); ctx.arc(0, 0, 52, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#ffe27a';
            ctx.beginPath(); ctx.arc(0, 0, 34, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = '#ffd257'; ctx.lineWidth = 3;
            for (let k = 0; k < 8; k++) {
                const a = k * Math.PI / 4 + Math.sin(ahoraBg / 1800) * 0.12;
                ctx.beginPath(); ctx.moveTo(Math.cos(a) * 40, Math.sin(a) * 40); ctx.lineTo(Math.cos(a) * 48, Math.sin(a) * 48); ctx.stroke();
            }
            ctx.restore();
            capa(0.15, esColinas ? [[220, 420, 380, 190, '#a8d6a4'], [620, 430, 330, 150, '#93c79a']] : [[220, 420, 380, 190, '#9fd2ba'], [620, 430, 330, 150, '#8ec9b2']]);
            // castillo a lo lejos, crece con el avance del nivel
            const progCastillo = nivel.castillo ? Math.max(0, Math.min(1, p.x / META.x)) : 0;
            if (nivel.castillo && progCastillo > 0.22) {
                const cs = 0.34 + 0.86 * Math.min(1, (progCastillo - 0.22) / 0.72);
                dibujarCastilloFondo(ctx, 640, 326, cs, ahoraBg);
            }
            // la cueva grande (donde vive la Madre Lanzarrocas) crece al fondo conforme avanzas
            if (esColinas) {
                const progCueva = Math.max(0, Math.min(1, p.x / META.x));
                if (progCueva > 0.1) {
                    const cs = 0.3 + 0.95 * Math.min(1, (progCueva - 0.1) / 0.78);
                    dibujarCuevaGrandeFondo(ctx, 632, 330, cs, ahoraBg);
                }
            }
            capa(0.35, esColinas ? [[80, 440, 300, 130, '#86c98c'], [520, 450, 360, 120, '#79bd82'], [300, 460, 420, 100, '#69b077']] : [[80, 440, 300, 130, '#7cc79c'], [520, 450, 360, 120, '#74bf94'], [300, 460, 420, 100, '#62b184']]);
            // arbolitos decorativos sobre las colinas cercanas
            const arbol = (x, y, s) => {
                ctx.fillStyle = '#6d4a2f'; ctx.fillRect(x - 2 * s, y - 10 * s, 4 * s, 12 * s);
                ctx.fillStyle = '#357a45'; ctx.beginPath(); ctx.arc(x, y - 16 * s, 10 * s, 0, Math.PI * 2); ctx.fill();
                ctx.fillStyle = '#469356'; ctx.beginPath(); ctx.arc(x - 7 * s, y - 11 * s, 7 * s, 0, Math.PI * 2); ctx.arc(x + 7 * s, y - 11 * s, 7 * s, 0, Math.PI * 2); ctx.fill();
                ctx.fillStyle = '#5aa868'; ctx.beginPath(); ctx.arc(x - 2 * s, y - 19 * s, 5 * s, 0, Math.PI * 2); ctx.fill();
            };
            const offA = -((cam.x * 0.35) % W);
            const arboles = esColinas
                ? [[40, 362, 1], [88, 356, 0.8], [152, 364, 0.9], [235, 358, 0.7], [410, 362, 0.85], [520, 354, 0.9], [562, 360, 0.75], [640, 360, 0.8], [735, 356, 0.95], [784, 364, 0.8], [110, 366, 0.65], [470, 366, 0.7]]
                : [[40, 362, 1], [88, 356, 0.8], [152, 364, 0.9], [520, 354, 0.9], [562, 360, 0.75], [735, 356, 0.95], [784, 364, 0.8]];
            for (const sft of [offA, offA + W]) for (const [ax, ay, as] of arboles) arbol(ax + sft, ay, as);
            // la cueva aparece como fondo del tramo final (salvo en el nivel del castillo)
            let alfaCueva = 0;
            if (!nivel.sinCueva) alfaCueva = Math.max(0, Math.min(1, (cam.x - (MAP_W - W - 400)) / 400));
            Sonido.ambiente(alfaCueva);
            if (alfaCueva > 0) {
                ctx.save(); ctx.globalAlpha = alfaCueva; ctx.drawImage(cuevaImg, 0, 0); ctx.restore();
            }
            // la cuevita de cristales (tramo 4 de Colinas): oscurece el fondo y cambia el ambiente
            if (esColinas && nivel.cuevita) {
                const centro = cam.x + W / 2;
                const dentro = Math.max(0, Math.min(1, (centro - nivel.cuevita.x0 + 60) / 150)) * Math.max(0, Math.min(1, (nivel.cuevita.x1 + 60 - centro) / 150));
                if (dentro > 0) {
                    const cg = ctx.createLinearGradient(0, 0, 0, H);
                    cg.addColorStop(0, `rgba(14, 10, 32, ${(0.62 * dentro).toFixed(3)})`);
                    cg.addColorStop(1, `rgba(24, 14, 40, ${(0.42 * dentro).toFixed(3)})`);
                    ctx.fillStyle = cg; ctx.fillRect(0, 0, W, H);
                }
                Sonido.ambiente(dentro);
            }
        }

        // mundo: desplazado por la cámara y la sacudida
        ctx.save();
        ctx.translate(-Math.round(cam.x) + ox, oy);
        const ahora = performance.now();
        // ---- huecos (vacío o pinchos en el fondo) y río animado ----
        for (const [hx, hw, conPinchos] of (nivel.huecos || [])) {
            const pg = ctx.createLinearGradient(0, 390, 0, H);
            pg.addColorStop(0, 'rgba(24,20,34,0.88)'); pg.addColorStop(1, '#0d0a14');
            ctx.fillStyle = pg; ctx.fillRect(hx, 390, hw, H - 390);
            if (conPinchos) {
                for (let sx2 = hx + 5; sx2 < hx + hw - 7; sx2 += 8) {
                    const altoP = 10 + ((sx2 * 7) % 6);
                    ctx.fillStyle = '#b9c2cf';
                    ctx.beginPath(); ctx.moveTo(sx2, 445); ctx.lineTo(sx2 + 4, 445 - altoP); ctx.lineTo(sx2 + 7, 445); ctx.closePath(); ctx.fill();
                    ctx.fillStyle = '#7f8b9c';
                    ctx.beginPath(); ctx.moveTo(sx2 + 4, 445 - altoP); ctx.lineTo(sx2 + 7, 445); ctx.lineTo(sx2 + 4, 445); ctx.closePath(); ctx.fill();
                }
                ctx.fillStyle = '#4b4458'; ctx.fillRect(hx, 444, hw, 6);
            }
        }
        for (const [ax, ay, aw, ah] of (nivel.agua || [])) {
            ctx.fillStyle = '#1b3148'; ctx.fillRect(ax, 390, aw, ay - 390);
            const wg = ctx.createLinearGradient(0, ay, 0, ay + ah);
            wg.addColorStop(0, '#4b9be0'); wg.addColorStop(1, '#1f5fa8');
            ctx.fillStyle = wg; ctx.fillRect(ax, ay, aw, ah);
            ctx.fillStyle = '#7cc0f0';
            ctx.beginPath(); ctx.moveTo(ax, H);
            for (let x = ax; x <= ax + aw; x += 6) ctx.lineTo(x, ay + Math.sin(x / 16 + ahora / 180) * 2.2);
            ctx.lineTo(ax + aw, H); ctx.closePath(); ctx.fill();
            ctx.fillStyle = 'rgba(255,255,255,0.55)';
            for (let k = 0; k < 6; k++) {
                const bx2 = ax + 24 + ((k * 47 + ahora / 24) % (aw - 40));
                ctx.fillRect(bx2, ay + 8 + (k % 3) * 9, 12 + (k % 2) * 6, 2);
            }
            ctx.fillStyle = '#6fc3ff';
            for (let x = ax; x < ax + aw; x += 18) {
                ctx.beginPath(); ctx.ellipse(x + 8, H - 4, 12, 4, 0, 0, Math.PI * 2); ctx.fill();
            }
        }
        dibujarLagos(ahora);
        if (esColinas) dibujarCuevitaCristales(ahora);
        // tablas frágiles del puente (se crujen y caen 0.5 s después de pisarlas)
        dibujarTablas(ahora);
        for (const [sx, sy, sw, sh, tipoBloque] of SOLIDOS) {
            if (!sh) continue;
            if (tipoBloque === 'madera') {
                // postes del puente de madera
                ctx.fillStyle = '#5a3a20';
                ctx.fillRect(sx + 8, sy + sh, 6, 440 - (sy + sh));
                ctx.fillRect(sx + sw - 14, sy + sh, 6, 440 - (sy + sh));
                ctx.fillStyle = '#3f2916';
                ctx.fillRect(sx + 12, sy + sh, 2, 440 - (sy + sh));
                ctx.fillRect(sx + sw - 10, sy + sh, 2, 440 - (sy + sh));
            }
            if (bloquesImg.complete && bloquesImg.naturalWidth) {
                ctx.save();
                ctx.beginPath(); ctx.rect(sx, sy, sw, sh); ctx.clip();
                const esPilar = sw <= 32 && sh > 40;
                for (let ty = sy; ty < sy + sh; ty += 32) {
                    for (let tx = sx; tx < sx + sw; tx += 32) {
                        const esTapa = ty === sy;
                        // interior de la fortaleza y torres: suelo y estantes de tablones de madera sobre piedra
                        const idx = tipoBloque === 'madera' ? 3 : (tema === 'fortaleza' || tema === 'tejado') ? (esTapa ? 3 : 2) : tema === 'cueva' ? 2 : esPilar ? 2 : esTapa ? 0 : 1;
                        ctx.drawImage(bloquesImg, idx * 32, 0, 32, 32, tx, ty, 32, 32);
                    }
                }
                ctx.restore();
            } else {
                ctx.fillStyle = tipoBloque === 'madera' ? '#8a5a34' : '#5b4636'; ctx.fillRect(sx, sy, sw, sh);
                ctx.fillStyle = '#6fbf5a'; ctx.fillRect(sx, sy, sw, 5);
                ctx.fillStyle = '#8ed673'; ctx.fillRect(sx, sy, sw, 2);
            }
        }
        // bancos decorativos, plataformas que se hunden y marea ácida (por encima de los sólidos sumergidos)
        dibujarBancos(ahora);
        dibujarHundibles(ahora);
        dibujarMareas(ahora);
        if (balsas.length) dibujarBalsas(ahora);
        if (lago) dibujarLagoAcido(ahora);
        if (corrientes.length) dibujarCorrientes(ahora);
        // peñasco decorativo de la cascada secreta
        const cascadaX = (nivel.estrellasGrandes && nivel.estrellasGrandes.length && !['colinas', 'bosque', 'marea', 'lago', 'amanecer', 'fortaleza', 'tejado'].includes(nivel.tema)) ? nivel.estrellasGrandes[0][0] : null;
        if (cascadaX !== null) dibujarCascada(ctx, cascadaX, ahora, false);
        // puerta del castillo al final del nivel del castillo
        const aperturaPortal = ganado ? Math.max(0, Math.min(1, ganadoT / 0.75)) : 0;
        if (nivel.castillo) dibujarPuertaCastillo(ctx, META.x, META.y + 13, ahora, aperturaPortal);
        // boca de la cueva grande (meta de Colinas de la Pradera)
        if (nivel.bocaCueva) dibujarBocaCueva(ctx, META.x, META.y + 13, ahora);
        if (nivel.bocaTorre) dibujarPuertaTorre(ctx, META.x, META.y + 13, ahora);
        if (nivel.bocaAcido) dibujarBocaAcido(ctx, META.x, META.y + 13, ahora, Math.max(0, Math.min(1, p.x / META.x)));
        if (nivel.bocaCompuerta) dibujarCompuertaAcido(ctx, META.x, META.y + 13, ahora, Math.max(0, Math.min(1, p.x / META.x)));
        if (nivel.bocaGuardian) dibujarIslaGuardian(ctx, META.x, META.y + 13, ahora, Math.max(0, Math.min(1, p.x / META.x)));
        if (nivel.bocaFortaleza) dibujarPuertaFortaleza(ctx, META.x, META.y + 13, ahora);
        if (nivel.bocaTorres) dibujarPuertaTorres(ctx, META.x, META.y + 13, ahora);
        if (nivel.bocaCapitan) dibujarBocaCapitan(ctx, META.x, META.y + 13, ahora);
        if (!nivel.castillo) dibujarPortalMeta(ahora);
        // letreros de madera y banderitas de punto de control
        for (const l of (nivel.letreros || [])) dibujarLetrero(ctx, l[0], l[1], l[2]);
        if (rafagas.length) dibujarRafagas(ahora);
        for (let i = 0; i < (nivel.banderas || []).length; i++) {
            const b = nivel.banderas[i];
            dibujarBandera(ctx, b.x, b.y, banderasActivas[i], ahora);
        }
        // estrellas coleccionables
        for (const s of estrellas) {
            if (s.recogida) continue;
            const bob = Math.sin(ahora / 280 + s.fase * 1.3) * 2.5;
            const f = Math.floor(ahora / 110 + s.fase) % 6;
            if (estrellaImg.complete && estrellaImg.naturalWidth) {
                ctx.drawImage(estrellaImg, f * 32, 0, 32, 32, Math.round(s.x) - 16, Math.round(s.y - 16 + bob), 32, 32);
            } else {
                ctx.fillStyle = '#ffd23e'; ctx.beginPath();
                for (let k = 0; k < 10; k++) {
                    const rad = k % 2 === 0 ? 12 : 5, a = -Math.PI / 2 + k * Math.PI / 5;
                    ctx.lineTo(s.x + Math.cos(a) * rad, s.y + bob + Math.sin(a) * rad);
                }
                ctx.closePath(); ctx.fill();
            }
        }
        // estrella grande secreta (detrás de la cascada)
        for (const sg of estrellasGrandes) {
            if (sg.recogida) continue;
            const bob = Math.sin(ahora / 320 + 1) * 3;
            const f = Math.floor(ahora / 160) % 4;
            if (estrellaGrandeImg.complete && estrellaGrandeImg.naturalWidth) {
                ctx.drawImage(estrellaGrandeImg, f * 48, 0, 48, 48, Math.round(sg.x) - 24, Math.round(sg.y - 24 + bob), 48, 48);
            }
        }
        if (cascadaX !== null) dibujarCascada(ctx, cascadaX, ahora, true);
        // sombra de las trampas que están por caer sobre su punto de impacto
        for (const tr of trampas) {
            if (tr.state !== 'shake' && tr.state !== 'fall') continue;
            let sueloY = Math.ceil(tr.y);
            while (sueloY < H && !solidAt(tr.x, sueloY)) sueloY++;
            const prog = tr.state === 'fall' ? Math.max(0, Math.min(1, (tr.y - tr.homeY) / Math.max(1, sueloY - tr.homeY))) : 0;
            ctx.fillStyle = `rgba(20,30,40,${0.12 + 0.2 * prog})`;
            ctx.beginPath();
            ctx.ellipse(tr.x, sueloY - 1, 6 + 6 * prog, 2.5 + 2.5 * prog, 0, 0, Math.PI * 2);
            ctx.fill();
        }
        // trampas del techo: frame y temblor según su tipo y estado
        for (const tr of trampas) {
            if (tr.state === 'broken') continue;
            let f, dxT = 0, dyT = 0;
            const base = tr.tipo === 'piedra' ? 6 : 0;
            if (tr.state === 'idle') f = base + (Math.floor(ahora / 420 + tr.x / 31) & 1);
            else if (tr.state === 'shake') { f = base + 2 + (Math.floor(ahora / 55) & 1); dxT = Math.round(Math.sin(ahora / 24) * 2); }
            else if (tr.state === 'fall') f = base + 4;
            else { f = base + 5; dyT = -10; }
            if (trampasImg.complete && trampasImg.naturalWidth) {
                ctx.drawImage(trampasImg, f * 48, 0, 48, 48, Math.round(tr.x) - 24 + dxT, Math.round(tr.y) - 34 + dyT, 48, 48);
            }
        }
        // pinchos del suelo, rodillos serrados y charcos ácidos
        for (const pi of pinchosSuelo) {
            let f, dxP = 0;
            if (pi.state === 'oculto') f = 0;
            else if (pi.state === 'aviso') { f = 1; dxP = Math.round(Math.sin(ahora / 24)); }
            else if (pi.state === 'activo') f = 2 + (Math.floor(ahora / 110) & 1);
            else f = 4;
            if (pinchosImg.complete && pinchosImg.naturalWidth) {
                ctx.drawImage(pinchosImg, f * 48, 0, 48, 48, Math.round(pi.x) - 24 + dxP, Math.round(pi.y) - 46, 48, 48);
            }
        }
        for (const ro of rodillos) {
            const f = Math.floor(ro.giro / 6) % 8;
            if (rodilloImg.complete && rodilloImg.naturalWidth) {
                ctx.drawImage(rodilloImg, f * 48, 0, 48, 48, Math.round(ro.x) - 24, Math.round(ro.y) - 42, 48, 48);
            }
        }
        for (const ch of charcos) {
            const ancho = ch.ancho || 40;
            const n = Math.max(1, Math.round(ancho / 44));
            for (let k = 0; k < n; k++) {
                const cx = ch.x - ancho / 2 + (k + 0.5) * (ancho / n);
                const f = Math.floor(ahora / 170 + cx / 37) % 4;
                if (acidoImg.complete && acidoImg.naturalWidth) {
                    ctx.drawImage(acidoImg, f * 48, 0, 48, 48, Math.round(cx) - 24, Math.round(ch.y) - 44, 48, 48);
                } else {
                    ctx.fillStyle = '#7b3fb0'; ctx.fillRect(cx - ancho / (2 * n), ch.y - 14, ancho / n, 10);
                }
            }
            // burbujas que suben del charco
            const nb = 3 + Math.floor(ancho / 60);
            for (let k = 0; k < nb; k++) {
                const ciclo = (ahora / 900 + k * 0.37 + ch.x * 0.01) % 1;
                const bx = ch.x - ancho / 2 + 10 + ((k * 29 + ch.x * 0.1) % Math.max(1, ancho - 20)) + Math.sin(ahora / 260 + k * 2) * 2;
                const by = ch.y - 17 - ciclo * 15;
                ctx.fillStyle = `rgba(206,170,240,${(1 - ciclo) * 0.75})`;
                ctx.beginPath(); ctx.arc(bx, by, 1.5 + (k % 2) * 0.7, 0, Math.PI * 2); ctx.fill();
            }
        }
        // Mundo 2 · El Bosque Sombrío: hongos con esporas, lianas columpio y jaula de Brisa
        if (hongos.length) dibujarHongos(ahora);
        if (lianas.length) dibujarLianasMundo(ahora);
        if (jaula) dibujarJaulaBrisa(ahora);
        if (redes.length) dibujarRedesMundo(ahora);
        if (tulaRescate) dibujarTulaRescate(ahora);
        if (valvulas.length) dibujarValvulas(ahora);
        if (lago && nivel.ruperto) dibujarRuperto(ahora);
        // enemigos: frame según su estado
        for (const en of enemies) {
            if (!en.alive) continue;
            const ex = Math.round(en.x), ey = Math.round(en.y);
            let f, voltear = false;
            if (en.type === 'spear') {
                if (en.state === 'warn') f = 2;
                else if (en.state === 'charge' || en.state === 'fall') f = 3 + (Math.floor(ahora / 70) & 1);
                else if (en.state === 'recover') f = 5;
                else f = Math.floor(ahora / 260 + en.x / 17) & 1;
                voltear = en.dir < 0;
            } else if (en.type === 'spikes') {
                f = ENEMIGO_BASE.spikes + (Math.floor(ahora / 300 + en.x / 17) & 1);
                voltear = en.dir < 0;
            } else if (en.type === 'thrower') {
                f = en.state === 'aim' ? 9 : en.state === 'reload' ? 10 : 8;
            } else if (en.type === 'dart') {
                if (en.state === 'aim') f = ENEMIGO_BASE.dart + 2;
                else if (en.state === 'shoot') f = ENEMIGO_BASE.dart + 3;
                else if (en.state === 'reload') f = ENEMIGO_BASE.dart + 4;
                else f = ENEMIGO_BASE.dart + (Math.floor(ahora / 420 + en.x / 23) & 1);
                voltear = en.dir < 0;
            } else {
                f = en.state === 'air' ? 13 : ENEMIGO_BASE.jumper + (Math.floor(ahora / 480) & 1);
            }
            if (enemigosImg.complete && enemigosImg.naturalWidth) {
                ctx.save();
                ctx.translate(ex, ey);
                if (voltear) ctx.scale(-1, 1);
                ctx.drawImage(enemigosImg, f * 48, 0, 48, 48, -24, -46, 48, 48);
                ctx.restore();
            }
        }
        // sombra de cada roca en el suelo donde va a caer
        for (const en of enemies) {
            for (const r of en.rocks) {
                if (r.settled) continue;
                const prog = Math.max(0, Math.min(1, r.flight / r.T));
                ctx.fillStyle = `rgba(20,30,40,${0.15 + 0.25 * prog})`;
                ctx.beginPath();
                ctx.ellipse(r.targetX, r.targetY, 6 + 6 * prog, 2.5 + 2.5 * prog, 0, 0, Math.PI * 2);
                ctx.fill();
            }
        }
        // rocas: en vuelo (pequeñas) o asentadas como plataforma temporal (duran 8 s)
        for (const en of enemies) {
            for (const r of en.rocks) {
                if (r.settled) {
                    ctx.save();
                    if (r.timer < 1.5 && Math.floor(r.timer * 10) % 2 === 0) ctx.globalAlpha = 0.45;
                    ctx.fillStyle = '#6c7a7d';
                    ctx.beginPath(); ctx.ellipse(r.x, r.targetY + 5, 13, 10, 0, 0, Math.PI * 2); ctx.fill();
                    ctx.fillStyle = '#8f9c9e';
                    ctx.beginPath(); ctx.ellipse(r.x - 3, r.targetY + 1, 6, 4, 0, 0, Math.PI * 2); ctx.fill();
                    ctx.fillStyle = '#aab7b8';
                    ctx.fillRect(Math.round(r.x) - 4, Math.round(r.targetY) - 1, 3, 2);
                    ctx.restore();
                } else {
                    ctx.fillStyle = '#7f8c8d';
                    ctx.beginPath(); ctx.arc(r.x, r.y, 5, 0, Math.PI * 2); ctx.fill();
                    ctx.fillStyle = '#aab7b8';
                    ctx.fillRect(Math.round(r.x) - 2, Math.round(r.y) - 3, 2, 2);
                }
            }
        }
        // dardos: en vuelo o clavados como escalones temporales (duran 6 s)
        for (const en of enemies) {
            for (const d of en.darts) {
                ctx.save();
                ctx.translate(Math.round(d.x), Math.round(d.y));
                const dir = d.stuck ? (d.dir || 1) : (d.vx < 0 ? -1 : 1);
                if (dir < 0) ctx.scale(-1, 1);
                if (d.stuck) {
                    if (d.timer < 1.2 && Math.floor(d.timer * 10) % 2 === 0) ctx.globalAlpha = 0.45;
                } else {
                    ctx.fillStyle = 'rgba(255,255,255,0.35)';
                    ctx.fillRect(-34, -1, 12, 2);
                }
                if (enemigosImg.complete && enemigosImg.naturalWidth) {
                    ctx.drawImage(enemigosImg, 19 * 48, 0, 48, 48, -24, -24, 48, 48);
                }
                ctx.restore();
            }
        }
        // vigías con catapulta y sus barriles rodantes
        for (const v of vigias) {
            if (v.estado === 'derrotado') continue;
            const ex = Math.round(v.x), ey = Math.round(v.y);
            let f;
            if (v.estado === 'apunta') f = 2 + (Math.floor(ahora / 90) & 1);
            else if (v.estado === 'recarga' && v.t < 0.35) f = 4 + (Math.floor(ahora / 70) & 1);
            else f = Math.floor(ahora / 420 + v.x / 19) & 1;
            ctx.save();
            ctx.translate(ex, ey);
            if (v.dir < 0) ctx.scale(-1, 1);
            if (vigiaImg.complete && vigiaImg.naturalWidth) {
                ctx.drawImage(vigiaImg, f * 48, 0, 48, 48, -24, -44, 48, 48);
            } else {
                ctx.fillStyle = '#96683e'; ctx.fillRect(-14, -8, 28, 8);
                ctx.fillStyle = '#50baa6'; ctx.beginPath(); ctx.arc(-6, -14, 7, 0, Math.PI * 2); ctx.fill();
            }
            ctx.restore();
            if (v.estado === 'apunta') {
                const pul = 0.5 + 0.5 * Math.sin(ahora / 70);
                ctx.fillStyle = `rgba(255, 216, 100, ${(0.55 + 0.4 * pul).toFixed(3)})`;
                ctx.beginPath(); ctx.arc(ex, ey - 54 - pul * 2, 3.2 + pul, 0, Math.PI * 2); ctx.fill();
                ctx.fillStyle = '#fff3c0'; ctx.fillRect(ex - 1, ey - 62 - pul * 2, 2, 6);
            }
        }
        for (const b of barriles) {
            const bx = Math.round(b.x), by = Math.round(b.y - 10);
            // sombra en el suelo
            ctx.fillStyle = 'rgba(20, 12, 14, 0.35)';
            ctx.beginPath(); ctx.ellipse(bx, Math.round(b.y), 12, 3.5, 0, 0, Math.PI * 2); ctx.fill();
            const f = Math.floor(b.giro / 5) % 8;
            if (barrilImg.complete && barrilImg.naturalWidth) {
                ctx.drawImage(barrilImg, f * 32, 0, 32, 32, bx - 16, by - 16, 32, 32);
            } else {
                ctx.fillStyle = '#96683e'; ctx.beginPath(); ctx.arc(bx, by, 11, 0, Math.PI * 2); ctx.fill();
                ctx.strokeStyle = '#3a2418'; ctx.lineWidth = 2; ctx.stroke();
                ctx.fillStyle = '#828a98'; ctx.fillRect(bx - 11, by - 2, 22, 3);
            }
            // estela de polvo si viene rebotado
            if (b.rebotado) {
                ctx.fillStyle = 'rgba(255, 224, 150, 0.4)';
                ctx.fillRect(bx + (b.vx > 0 ? -22 : 14), by - 2, 8, 3);
            }
        }
        for (const t of trail) {
            ctx.fillStyle = `rgba(${t.color},${Math.max(0, t.life * 2.2)})`;
            ctx.fillRect(Math.round(t.x) - 5, Math.round(t.y) - 22, 10, 16);
        }
        if (tema === 'pradera') {
            for (const prop of PROPS) {
                if (prop.img.complete && prop.img.naturalWidth) ctx.drawImage(prop.img, prop.x, prop.y, prop.size, prop.size);
            }
        }
        for (const q of particles) { ctx.fillStyle = `rgba(${q.color || '255,214,80'},${Math.max(0, q.life * 3)})`; ctx.fillRect(q.x - 1, q.y - 1, 3, 3); }
        if (dustFx > 0) {
            ctx.fillStyle = `rgba(255,255,255,${dustFx * 2})`;
            ctx.fillRect(p.x - 10, p.y - 3, 20, 4);
        }
        // lengua de Ruperto justo debajo del sprite (la boca tapa el origen)
        dibujarLenguaRuperto();
        // personaje con squash & stretch, parpadeo de invulnerabilidad y festejo al ganar
        const faseFestejo = ganado ? Math.abs(Math.sin(performance.now() / 150)) : 0;
        const cx = Math.round(p.x), cy = Math.round(p.y - faseFestejo * 18);
        ctx.save();
        ctx.translate(cx, cy);
        // Tula no se aplasta: se mete en el caparazón (sus frames ya dibujan la concha)
        const esTula = personaje === 'tula';
        const aplastadoX = p.squashed && !esTula ? 1.38 : 1, aplastadoY = p.squashed && !esTula ? 0.48 : 1;
        ctx.scale((p.facing < 0 ? -1 : 1) * sqX * aplastadoX * (1 + faseFestejo * 0.1), sqY * aplastadoY * (1 - faseFestejo * 0.1));
        if (invuln > 0 && Math.floor(invuln * 14) % 2 === 0) ctx.globalAlpha = 0.35;
        if (esTula && tulaImg.complete && tulaImg.naturalWidth) {
            const tNow = performance.now();
            let f;
            if (ganado) f = Math.sin(tNow / 150) > 0.15 ? 12 : 6;
            else if (p.dashTime > 0) f = 10;
            else if (p.squashed) f = caparazonRebote > 0 ? 9 : (Math.abs(p.vx) > 10 ? 10 : 8);
            else if (!p.onGround) f = p.vy < 0 ? 6 : 7;
            else if (Math.abs(p.vx) > 12) f = 2 + (Math.floor(tNow / 120) % 4);
            else f = Math.floor(tNow / 480) % 2;
            ctx.drawImage(tulaImg, f * 48, 0, 48, 48, -24, -44, 48, 48);
        } else if (personaje === 'brisa' && brisaImg.complete && brisaImg.naturalWidth) {
            const tNow = performance.now();
            let f = 0;
            const planeandoAhora = !p.onGround && p.vy > 1 && p.vy <= C.GLIDE_FALL + 1;
            if (ganado) f = Math.sin(tNow / 150) > 0.15 ? 6 : 0;
            else if (p.dashTime > 0) f = 9;
            else if (!p.onGround) f = p.vy < 0 ? 6 : (planeandoAhora ? 8 : 7);
            else if (Math.abs(p.vx) > 12) f = 2 + (Math.floor(tNow / 90) % 4);
            else f = Math.floor(tNow / 480) % 2;
            ctx.drawImage(brisaImg, f * 48, 0, 48, 48, -24, -44, 48, 48);
        } else if (personaje === 'ruperto' && rupertoImg.complete && rupertoImg.naturalWidth) {
            const tNow = performance.now();
            let f = 0;
            const lenguaActiva = lenguaRuperto && (lenguaRuperto.estado === 'enganchado' || lenguaRuperto.estado === 'fallo');
            if (ganado) f = Math.sin(tNow / 150) > 0.15 ? 6 : 0;
            else if (lenguaActiva) f = 8; // boca abierta: la lengua larga se dibuja aparte hacia el agarre
            else if (p.dashTime > 0) f = 10;
            else if (!p.onGround) f = p.vy < 0 ? 6 : 7;
            else if (Math.abs(p.vx) > 12) f = 2 + (Math.floor(tNow / 120) % 4);
            else f = Math.floor(tNow / 480) % 2;
            ctx.drawImage(rupertoImg, f * 48, 0, 48, 48, -24, -44, 48, 48);
        } else if (slimeImg.complete && slimeImg.naturalWidth) {
            let f = 0;
            if (ganado) f = Math.sin(performance.now() / 150) > 0.15 ? 6 : (Math.floor(performance.now() / 480) % 2);
            else if (p.dashTime > 0) f = 8;
            else if (!p.onGround) f = p.vy < 0 ? 6 : 7;
            else if (Math.abs(p.vx) > 12) f = 2 + (Math.floor(performance.now() / 90) % 4);
            else f = Math.floor(performance.now() / 480) % 2;
            ctx.drawImage(slimeImg, f * 48, paletaIdx * 48, 48, 48, -24, -46, 48, 48);
        } else {
            ctx.fillStyle = '#2a2f45'; ctx.fillRect(-6, -16, 12, 16);
            ctx.fillStyle = '#f2c9a0'; ctx.fillRect(-4, -15, 8, 6);
            ctx.fillStyle = '#e04f4f'; ctx.fillRect(-4, -18, 4, 14);
            ctx.fillStyle = dashFx > 0 ? '#ffe66b' : '#2a2f45';
            ctx.fillRect(-6, -6, 12, 5);
        }
        ctx.restore();
        // slime dormido por las esporas: Zzz flotando
        if (sleepT > 0) {
            const zx = cx + 16 + Math.sin(ahora / 300) * 4, zy = cy - 50 - ((ahora / 380) % 12);
            ctx.fillStyle = 'rgba(226, 236, 255, 0.9)';
            ctx.font = 'bold 15px system-ui, sans-serif';
            ctx.fillText('Z', zx, zy);
            ctx.font = 'bold 11px system-ui, sans-serif';
            ctx.fillText('z', zx + 11, zy - 10);
        }
        // meta: estrella dorada al final del mapa (con resplandor en la puerta del castillo)
        const bob = Math.sin(performance.now() / 260) * 3;
        if (nivel.castillo || nivel.bocaTorre || nivel.bocaAcido || nivel.bocaCompuerta || nivel.bocaGuardian || nivel.bocaFortaleza) {
            const rg = ctx.createRadialGradient(META.x, META.y, 2, META.x, META.y, 48);
            if (nivel.bocaAcido || nivel.bocaCompuerta || nivel.bocaGuardian) { rg.addColorStop(0, 'rgba(200, 140, 255, 0.62)'); rg.addColorStop(1, 'rgba(200, 140, 255, 0)'); }
            else { rg.addColorStop(0, 'rgba(255,224,102,0.55)'); rg.addColorStop(1, 'rgba(255,224,102,0)'); }
            ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(META.x, META.y, 48, 0, Math.PI * 2); ctx.fill();
        }
        if (ganado) {
            const k = Math.max(0, Math.min(1, ganadoT / 0.6));
            if (k > 0) {
                const rg = ctx.createRadialGradient(META.x, META.y, 2, META.x, META.y, 22 + 46 * k);
                rg.addColorStop(0, `rgba(255, 246, 180, ${(0.72 * k).toFixed(3)})`);
                rg.addColorStop(1, 'rgba(255, 220, 100, 0)');
                ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(META.x, META.y, 22 + 46 * k, 0, Math.PI * 2); ctx.fill();
            }
        }
        ctx.fillStyle = ganado ? '#ffe066' : '#f2a93b';
        ctx.beginPath();
        ctx.moveTo(META.x, META.y - 13 + bob);
        ctx.lineTo(META.x + 10, META.y + bob);
        ctx.lineTo(META.x, META.y + 13 + bob);
        ctx.lineTo(META.x - 10, META.y + bob);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#fff3b0';
        ctx.fillRect(META.x - 2, META.y - 5 + bob, 4, 5);
        ctx.restore();

        dibujarConfetiNivel();

        // HUD limpio de niveles: corazones, reloj e intentos; celebración y panel compacto al ganar.
        if (!ganado) dibujarTituloNivel();
        dibujarHUDNivel();
        if (ganado) {
            dibujarEstrellaGrandeMomento();
            dibujarPanelResultado();
        } else {
            botonesResultado = { siguiente: null, repetir: null };
        }
    }

    let acc = 0, last = performance.now(), freeze = 0;

    // Arranque: ?nivel=N (1..NIVELES.length) carga ese mapa directamente (p. ej. al volver de la sala de un jefe).
    {
        const mn = location.search.match(/[?&]nivel=(\d+)/);
        if (mn) {
            const nn = Math.max(1, Math.min(NIVELES.length, parseInt(mn[1], 10)));
            if (nn !== 1) cargarNivel(nn - 1);
        }
        if (window.Progreso) window.Progreso.registrarNivel(nivelIdx + 1);
    }
    function loop(now) {
        acc += Math.min(0.1, (now - last) / 1000);
        last = now;
        while (acc >= C.DT) {
            acc -= C.DT;
            if (freeze > 0) { freeze -= 1; continue; } // hit-stop: congela la simulación
            update();
        }
        draw();
        requestAnimationFrame(loop);
    }
    requestAnimationFrame(loop);
})();
