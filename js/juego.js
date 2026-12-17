/* James Drive: lleva a James los 187 km que hay de la universidad a casa. */
(function () {
	'use strict';

	const W = 360, H = 640;
	const CARRETERA = { x: 60, w: 240 };
	const CARRILES = [100, 180, 260];
	const META_KM = 187;
	const PX_POR_KMH = 4;        // píxeles por segundo que avanza la carretera por cada km/h
	const KM_POR_KMH_S = 1 / 130; // kilómetros de juego por cada km/h durante un segundo
	const VEL = { min: 50, crucero: 100, max: 180 };
	const OLVIDOS = [
		'el cargador del portátil',
		'las llaves de su cuarto',
		'el regalo de cumpleaños de su madre',
		'su peluche de la infancia',
		'la memoria USB con el trabajo final',
		'dar de comer al pez'
	];

	const lienzo = document.getElementById('juego');
	const ctx = lienzo.getContext('2d');
	const luz = document.createElement('canvas');
	const lctx = luz.getContext('2d');
	const sonido = new Sonido();
	const menosMovimiento = window.matchMedia('(prefers-reduced-motion: reduce)');
	const anuncio = document.getElementById('anuncio');
	const btnPausa = document.getElementById('btn-pausa');
	const btnSonido = document.getElementById('btn-sonido');

	let dpr = 1;
	let estado = 'inicio'; // inicio, jugando, pausa, meta, fin, llegada
	let j = null;
	let record = leer('jamesdrive.record', { puntos: 0, km: 0 });

	/* ---------- utilidades ---------- */
	function leer(clave, defecto) {
		try {
			const v = localStorage.getItem(clave);
			return v === null ? defecto : JSON.parse(v);
		} catch (e) { return defecto; }
	}
	function guardar(clave, valor) {
		try { localStorage.setItem(clave, JSON.stringify(valor)); } catch (e) { /* nada */ }
	}
	const azar = (a, b) => a + Math.random() * (b - a);
	const elegir = lista => lista[Math.floor(Math.random() * lista.length)];
	const limitar = (v, a, b) => Math.max(a, Math.min(b, v));
	const mezclar = (a, b, t) => a + (b - a) * t;
	const acercar = (v, objetivo, paso) => v < objetivo ? Math.min(objetivo, v + paso) : Math.max(objetivo, v - paso);
	const suave = (a, b, v) => { const t = limitar((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
	function anunciar(texto) { anuncio.textContent = texto; }
	function formatoTiempo(s) {
		const m = Math.floor(s / 60);
		return m + ':' + String(Math.floor(s % 60)).padStart(2, '0');
	}

	function ajustar() {
		dpr = Math.min(window.devicePixelRatio || 1, 2);
		lienzo.width = luz.width = Math.round(W * dpr);
		lienzo.height = luz.height = Math.round(H * dpr);
	}

	/* ---------- partida ---------- */
	function nuevaPartida() {
		return {
			km: 0, puntos: 0, vidas: 3, gasolina: 100, vel: VEL.crucero, tiempo: 0,
			jugador: { x: CARRILES[1], y: H - 120, w: 32, h: 58, vx: 0, inv: 0, derrape: 0, giro: 0 },
			ents: [], deco: [], parts: [], textos: [],
			scroll: 0, sigTrafico: 300, sigDeco: 0, sigBidon: 6, sigCartel: 10,
			temblor: 0, avisoGas: 0, porPocos: 0, bidones: 0,
			motivo: '', metaT: 0, casaY: null, bono: 0, nuevoRecord: false, olvido: ''
		};
	}

	function empezar() {
		sonido.iniciar();
		j = nuevaPartida();
		for (let y = 0; y < H; y += 70) generarDeco(y); // que el paisaje no arranque vacío
		estado = 'jugando';
		sonido.arranque();
		sonido.motorEncender();
		anunciar('En marcha. Quedan 187 kilómetros hasta casa.');
		actualizarBotones();
	}

	function pausar(forzar) {
		if (estado === 'jugando' || estado === 'meta') {
			j.estadoPrevio = estado;
			estado = 'pausa';
			sonido.motorApagar();
			sonido.pausa();
			teclas.clear();
			anunciar('Pausa');
		} else if (estado === 'pausa' && !forzar) {
			estado = j.estadoPrevio || 'jugando';
			sonido.iniciar();
			sonido.motorEncender();
			anunciar('Seguimos');
		}
		actualizarBotones();
	}

	function terminar(motivo) {
		estado = 'fin';
		j.motivo = motivo;
		sonido.motorApagar();
		sonido.fin();
		guardarRecord();
		anunciar((motivo === 'gasolina' ? 'Sin gasolina' : 'Accidente') + ' en el kilómetro ' + Math.floor(j.km) + '. Puntos: ' + Math.floor(j.puntos));
		actualizarBotones();
	}

	function llegar() {
		estado = 'llegada';
		j.bono = j.vidas * 500 + Math.round(j.gasolina) * 5;
		j.puntos += j.bono;
		j.olvido = elegir(OLVIDOS);
		guardarRecord();
		for (let i = 0; i < 90; i++) confeti();
		anunciar('James llegó a casa. Puntos: ' + Math.floor(j.puntos));
		actualizarBotones();
	}

	function guardarRecord() {
		const puntos = Math.floor(j.puntos);
		const km = Math.floor(j.km);
		j.nuevoRecord = puntos > record.puntos;
		record = { puntos: Math.max(puntos, record.puntos), km: Math.max(km, record.km) };
		guardar('jamesdrive.record', record);
		pintarRecord();
	}

	function accionPrincipal() {
		if (estado === 'inicio' || estado === 'fin' || estado === 'llegada') empezar();
		else if (estado === 'pausa') pausar();
	}

	/* ---------- entrada ---------- */
	const teclas = new Set();
	const tactil = { izq: false, der: false, acel: false, freno: false };
	const MAPA = {
		ArrowLeft: 'izq', KeyA: 'izq', ArrowRight: 'der', KeyD: 'der',
		ArrowUp: 'acel', KeyW: 'acel', ArrowDown: 'freno', KeyS: 'freno'
	};
	const pulsado = a => teclas.has(a) || tactil[a];

	document.addEventListener('keydown', e => {
		if (e.target.closest && e.target.closest('button') && (e.code === 'Space' || e.code === 'Enter')) return;
		if (MAPA[e.code]) {
			e.preventDefault();
			teclas.add(MAPA[e.code]);
		} else if (e.code === 'Enter' || e.code === 'Space') {
			e.preventDefault();
			if (!e.repeat) accionPrincipal();
		} else if (e.code === 'KeyP' || e.code === 'Escape') {
			if (!e.repeat) pausar();
		} else if (e.code === 'KeyM') {
			if (!e.repeat) alternarSonido();
		}
	});
	document.addEventListener('keyup', e => { if (MAPA[e.code]) teclas.delete(MAPA[e.code]); });
	window.addEventListener('blur', () => { teclas.clear(); pausar(true); });
	document.addEventListener('visibilitychange', () => { if (document.hidden) pausar(true); });

	lienzo.addEventListener('pointerdown', e => {
		e.preventDefault();
		if (estado !== 'jugando' && estado !== 'meta') accionPrincipal();
	});

	document.querySelectorAll('.tactil [data-accion]').forEach(boton => {
		const accion = boton.dataset.accion;
		const soltar = () => { tactil[accion] = false; boton.classList.remove('activo'); };
		boton.addEventListener('pointerdown', e => {
			e.preventDefault();
			sonido.iniciar();
			if (estado !== 'jugando' && estado !== 'meta') { accionPrincipal(); return; }
			tactil[accion] = true;
			boton.classList.add('activo');
			boton.setPointerCapture(e.pointerId);
		});
		['pointerup', 'pointercancel', 'lostpointercapture'].forEach(ev => boton.addEventListener(ev, soltar));
		boton.addEventListener('contextmenu', e => e.preventDefault());
	});

	btnPausa.addEventListener('click', () => {
		if (estado === 'jugando' || estado === 'meta' || estado === 'pausa') pausar();
		else accionPrincipal();
	});
	btnSonido.addEventListener('click', alternarSonido);

	function alternarSonido() {
		sonido.iniciar();
		sonido.alternar();
		actualizarBotones();
	}

	function actualizarBotones() {
		const activo = estado === 'jugando' || estado === 'meta';
		btnPausa.textContent = estado === 'pausa' ? 'Continuar' : activo ? 'Pausa' : 'Jugar';
		btnSonido.textContent = sonido.silencio ? 'Sonido: no' : 'Sonido: sí';
		btnSonido.setAttribute('aria-pressed', String(!sonido.silencio));
	}

	function pintarRecord() {
		const dd = document.querySelectorAll('#record dd');
		if (dd.length < 2) return;
		dd[0].textContent = record.puntos.toLocaleString('es');
		dd[1].textContent = record.km >= META_KM ? '¡Llegaste a casa!' : record.km + ' km';
	}

	/* ---------- generación ---------- */
	function carrilDe(x) {
		let mejor = 0;
		CARRILES.forEach((c, i) => { if (Math.abs(c - x) < Math.abs(CARRILES[mejor] - x)) mejor = i; });
		return mejor;
	}

	function carrilLibre(i, desde, hasta, ignorar) {
		return !j.ents.some(e => e !== ignorar && e.solido && !e.chocado &&
			(carrilDe(e.x) === i || (e.destinoX != null && carrilDe(e.destinoX) === i)) &&
			e.y + e.h / 2 > desde && e.y - e.h / 2 < hasta);
	}

	function generarTrafico() {
		const prog = j.km / META_KM;
		const libres = [0, 1, 2].filter(i => carrilLibre(i, -260, 120));
		// siempre queda al menos un carril abierto en la parte alta
		if (libres.length < 2) return;
		const carril = elegir(libres);
		const x = CARRILES[carril];
		const tipos = [['coche', 6]];
		if (j.km > 15) tipos.push(['camion', 2]);
		if (j.km > 25) tipos.push(['aceite', 1.1]);
		if (j.km > 35) tipos.push(['obras', 1.2]);
		if (j.km > 70) tipos.push(['moto', 1.4]);
		let total = tipos.reduce((s, t) => s + t[1], 0);
		let r = Math.random() * total;
		const tipo = tipos.find(t => (r -= t[1]) < 0)[0];

		let e;
		if (tipo === 'coche') {
			e = { tipo, w: 32, h: 56, v: azar(22, 52), color: elegir(Dibujo.COLORES), solido: true,
				cambia: j.km > 8 && Math.random() < mezclar(0.15, 0.5, prog) };
		} else if (tipo === 'camion') {
			e = { tipo, w: 40, h: 108, v: azar(18, 32), color: elegir(Dibujo.COLORES), solido: true };
		} else if (tipo === 'moto') {
			e = { tipo, w: 16, h: 34, v: azar(35, 55), color: elegir(Dibujo.COLORES), solido: true,
				base: x, fase: Math.random() * 6 };
		} else if (tipo === 'obras') {
			e = { tipo, w: 64, h: 40, v: 0, solido: true };
		} else {
			e = { tipo, w: 40, h: 30, v: 0, solido: false, semilla: Math.random() * 6 };
		}
		e.x = x;
		e.y = -e.h / 2 - 10;
		e.alfa = 1;
		j.ents.push(e);
	}

	function generarBidon() {
		const libres = [0, 1, 2].filter(i => carrilLibre(i, -200, 60));
		if (!libres.length) return false;
		j.ents.push({ tipo: 'bidon', x: CARRILES[elegir(libres)] + azar(-14, 14), y: -30, w: 22, h: 28, v: 0, solido: false, alfa: 1 });
		return true;
	}

	function generarDeco(y) {
		const izq = Math.random() < 0.5;
		const x = izq ? azar(20, 48) : azar(314, 352);
		const r = Math.random();
		const tipo = r < 0.55 ? 'arbol' : r < 0.85 ? 'arbusto' : 'roca';
		j.deco.push({ tipo, x, y, r: tipo === 'arbol' ? azar(12, 19) : azar(6, 10), tono: Math.random() < 0.5 });
	}

	/* ---------- efectos ---------- */
	function particulas(x, y, n, colores, fuerza, vida) {
		for (let i = 0; i < n; i++) {
			const a = Math.random() * Math.PI * 2;
			const v = azar(fuerza * 0.3, fuerza);
			j.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vida, max: vida, color: elegir(colores), tam: azar(2, 4.5) });
		}
	}

	function confeti() {
		j.parts.push({
			x: azar(0, W), y: azar(-200, -10), vx: azar(-30, 30), vy: azar(60, 140), vida: azar(3, 5), max: 5,
			color: elegir(['#ffbe0b', '#fb5607', '#ff006e', '#8338ec', '#3a86ff', '#2ec4b6']), tam: azar(3, 6), confeti: true, giro: Math.random() * 6
		});
	}

	function texto(x, y, txt, color) {
		j.textos.push({ x, y, txt, color, vida: 1.2 });
	}

	/* ---------- actualización ---------- */
	function actualizarFondo(dt) {
		const avance = VEL.crucero * PX_POR_KMH * dt * 0.6;
		j.scroll += avance;
		moverDeco(avance);
	}

	function moverDeco(avance) {
		j.sigDeco -= avance;
		if (j.sigDeco <= 0) {
			generarDeco(-30);
			j.sigDeco = azar(40, 110);
		}
		j.deco.forEach(d => { d.y += avance; });
		j.deco = j.deco.filter(d => d.y < H + 60);
	}

	function actualizar(dt) {
		const p = j.jugador;
		const enMeta = estado === 'meta';
		const controla = !enMeta && j.gasolina > 0;
		j.tiempo += dt;

		// velocidad
		const fuera = p.x < CARRETERA.x + 4 || p.x > CARRETERA.x + CARRETERA.w - 4;
		let objetivo = VEL.crucero;
		if (controla && pulsado('acel')) objetivo = VEL.max;
		else if (controla && pulsado('freno')) objetivo = VEL.min;
		if (fuera) objetivo = Math.min(objetivo, 70);
		if (!controla) objetivo = 0;
		const ritmo = objetivo > j.vel ? 42 : (pulsado('freno') || fuera ? 140 : 60);
		j.vel = acercar(j.vel, objetivo, ritmo * dt);
		sonido.motorVelocidad(j.vel);

		// dirección
		let dir = 0;
		if (controla) {
			if (pulsado('izq')) dir -= 1;
			if (pulsado('der')) dir += 1;
		}
		const VX = 240;
		if (p.derrape > 0) {
			p.derrape -= dt;
			p.vx = acercar(p.vx, dir * VX * 0.35, 260 * dt) + Math.sin(j.tiempo * 13) * 520 * dt;
		} else {
			p.vx = acercar(p.vx, dir * VX, 1500 * dt);
		}
		if (enMeta) p.vx = (CARRILES[2] - p.x) * 1.5;
		p.x += p.vx * dt;
		if (p.x < 22 || p.x > W - 22) { p.x = limitar(p.x, 22, W - 22); p.vx = 0; }
		p.giro = p.vx / VX * 0.16 + (p.derrape > 0 ? Math.sin(j.tiempo * 9) * 0.4 : 0);
		if (p.inv > 0) p.inv -= dt;

		// recorrido, puntos y gasolina
		const avance = j.vel * PX_POR_KMH * dt;
		j.scroll += avance;
		const antes = j.km;
		j.km = Math.min(META_KM, j.km + j.vel * dt * KM_POR_KMH_S);
		const dkm = j.km - antes;
		if (!enMeta) {
			j.puntos += dkm * 10 * (j.vel / VEL.crucero);
			j.gasolina = Math.max(0, j.gasolina - dkm * 1.55 * (0.75 + 0.25 * j.vel / VEL.crucero));
		}
		if (j.gasolina > 0 && j.gasolina < 20 && !enMeta) {
			j.avisoGas -= dt;
			if (j.avisoGas <= 0) { sonido.alerta(); j.avisoGas = 1.2; }
		}

		// generación de tráfico, bidones, carteles y paisaje
		if (!enMeta && j.km < META_KM - 3) {
			j.sigTrafico -= avance;
			if (j.sigTrafico <= 0) {
				generarTrafico();
				j.sigTrafico = mezclar(520, 210, j.km / META_KM) * azar(0.7, 1.3);
			}
			if (j.gasolina < 25) j.sigBidon = Math.min(j.sigBidon, j.km + 3);
			if (j.km >= j.sigBidon && generarBidon()) j.sigBidon = j.km + azar(9, 14);
		}
		if (j.km >= j.sigCartel && j.sigCartel < META_KM) {
			j.deco.push({ tipo: 'cartel', x: 333, y: -40, km: META_KM - j.sigCartel });
			j.sigCartel += 10;
		}
		moverDeco(avance);
		if (j.casaY !== null) j.casaY += avance;

		// entidades
		j.ents.forEach(e => {
			e.y += avance - e.v * PX_POR_KMH * dt;
			if (e.chocado) {
				e.x += e.vxc * dt;
				e.rot = (e.rot || 0) + e.vr * dt;
				e.vxc *= 0.96;
				e.alfa -= dt * 0.7;
				return;
			}
			if (e.tipo === 'moto') e.x = e.base + Math.sin(e.fase + j.tiempo * 2.2) * 26;
			if (e.tipo === 'coche') cambioDeCarril(e, dt);
			e.frenos = false;
		});
		// los coches del mismo carril no se atraviesan: el de detrás frena
		j.ents.forEach(a => {
			if (!a.solido || a.v === 0 || a.chocado) return;
			j.ents.forEach(b => {
				if (a === b || !b.solido || b.chocado || Math.abs(a.x - b.x) > 30) return;
				if (b.y < a.y && a.y - a.h / 2 - (b.y + b.h / 2) < 16 && a.v > b.v) {
					a.v = b.v;
					a.frenos = true;
				}
			});
		});

		colisiones(p);
		j.ents = j.ents.filter(e => e.y < H + 150 && e.y > -500 && e.alfa > 0);

		// humo del tubo de escape y polvo fuera de la carretera
		if (Math.random() < j.vel / 400) {
			j.parts.push({ x: p.x + 8, y: p.y + p.h / 2, vx: azar(-10, 10), vy: azar(40, 80), vida: 0.5, max: 0.5, color: 'rgba(200,200,210,0.5)', tam: azar(2, 4) });
		}
		if (fuera && j.vel > 20) {
			particulas(p.x, p.y + p.h / 2, 2, ['#a5835a', '#c9a878'], 60, 0.5);
			j.temblor = Math.max(j.temblor, 0.06);
		}

		// fin por gasolina o llegada
		if (j.gasolina <= 0 && j.vel < 3 && estado === 'jugando') terminar('gasolina');
		if (j.km >= META_KM && estado === 'jugando') {
			estado = 'meta';
			j.metaT = 0;
			j.casaY = -120;
			sonido.meta();
			anunciar('¡Ya se ve la casa!');
		}
		if (enMeta) {
			j.metaT += dt;
			if (j.metaT > 3) { sonido.motorApagar(); llegar(); }
		}
	}

	function cambioDeCarril(e, dt) {
		if (e.cambia && !e.intermitente && e.y > 30 && e.y < 280 && Math.random() < 0.9 * dt) {
			const c = carrilDe(e.x);
			const opciones = [c - 1, c + 1].filter(i => i >= 0 && i < 3 && carrilLibre(i, e.y - 140, e.y + 140, e));
			if (opciones.length) {
				const destino = elegir(opciones);
				e.intermitente = destino < c ? -1 : 1;
				e.espera = 0.8;
				e.destinoX = CARRILES[destino];
			}
			e.cambia = false;
		}
		if (e.intermitente) {
			if (e.espera > 0) e.espera -= dt;
			else {
				e.x = acercar(e.x, e.destinoX, 75 * dt);
				e.rot = e.intermitente * 0.12 * (Math.abs(e.destinoX - e.x) > 2 ? 1 : 0);
				if (e.x === e.destinoX) { e.intermitente = 0; e.rot = 0; }
			}
		}
	}

	function solapan(a, b, margen) {
		return Math.abs(a.x - b.x) < (a.w + b.w) / 2 - margen && Math.abs(a.y - b.y) < (a.h + b.h) / 2 - margen;
	}

	function colisiones(p) {
		j.ents.forEach(e => {
			if (e.chocado) return;
			if (e.tipo === 'bidon' && solapan(p, e, 0)) {
				e.alfa = 0;
				j.gasolina = Math.min(100, j.gasolina + 30);
				j.puntos += 25;
				j.bidones++;
				sonido.recoger();
				texto(e.x, e.y, '+30 gasolina', '#ffd23f');
				particulas(e.x, e.y, 14, ['#ffd23f', '#fff3b0'], 120, 0.5);
				return;
			}
			if (e.tipo === 'aceite') {
				if (!e.usado && solapan(p, e, 8)) {
					e.usado = true;
					if (p.derrape <= 0) {
						p.derrape = 1.1;
						sonido.derrape();
						texto(p.x, p.y - 40, '¡Aceite!', '#c39cff');
					}
				}
				return;
			}
			if (!e.solido) return;
			if (p.inv <= 0 && solapan(p, e, 5)) {
				chocar(e, p);
				return;
			}
			// adelantamiento rozando
			if (!e.pasado && e.y - e.h / 2 > p.y + p.h / 2) {
				e.pasado = true;
				const hueco = Math.abs(e.x - p.x) - (e.w + p.w) / 2;
				if (hueco < 14 && p.inv <= 0 && e.v > 0) {
					j.puntos += 50;
					j.porPocos++;
					sonido.porPoco();
					texto(p.x, p.y - 44, '¡Por poco! +50', '#2ec4b6');
				}
			}
		});
	}

	function chocar(e, p) {
		e.chocado = true;
		e.vxc = (e.x >= p.x ? 1 : -1) * azar(120, 200);
		e.vr = (e.x >= p.x ? 1 : -1) * azar(2, 4);
		e.v = Math.max(0, e.v - 20);
		j.vidas--;
		j.vel *= 0.45;
		p.inv = 2;
		p.vx = (p.x > e.x ? 1 : -1) * 160;
		j.temblor = 0.45;
		sonido.choque();
		particulas((p.x + e.x) / 2, (p.y + e.y) / 2, 28, ['#ffbe0b', '#fb5607', '#ffffff', '#6b6f7a'], 220, 0.7);
		if (j.vidas <= 0) terminar('choque');
		else anunciar('¡Choque! Te quedan ' + j.vidas + (j.vidas === 1 ? ' vida' : ' vidas'));
	}

	function actualizarEfectos(dt) {
		j.parts.forEach(q => {
			q.x += q.vx * dt;
			q.y += q.vy * dt;
			q.vida -= dt;
			if (q.confeti) { q.giro += dt * 6; q.vx += Math.sin(q.giro) * 20 * dt; }
			else { q.vx *= 0.94; q.vy *= 0.94; }
		});
		j.parts = j.parts.filter(q => q.vida > 0 && q.y < H + 20);
		j.textos.forEach(t => { t.y -= 34 * dt; t.vida -= dt; });
		j.textos = j.textos.filter(t => t.vida > 0);
		if (j.temblor > 0) j.temblor -= dt;
		if (estado === 'llegada' && j.parts.length < 60 && Math.random() < 0.5) confeti();
	}

	/* ---------- dibujo ---------- */
	function fase() { return j ? j.km / META_KM : 0; }

	function dibujarEscenario() {
		const f = fase();
		// césped que se oscurece hacia el atardecer
		const verde = mezclarColor([86, 160, 62], [70, 120, 60], suave(0.35, 0.6, f));
		ctx.fillStyle = `rgb(${verde})`;
		ctx.fillRect(0, 0, W, H);
		ctx.fillStyle = 'rgba(0, 0, 0, 0.06)';
		const franja = j.scroll % 120;
		for (let y = -120 + franja; y < H; y += 120) ctx.fillRect(0, y, W, 60);

		// arcén y asfalto
		const cx = CARRETERA.x, cw = CARRETERA.w;
		ctx.fillStyle = '#8a8478';
		ctx.fillRect(cx - 12, 0, cw + 24, H);
		ctx.fillStyle = '#34373f';
		ctx.fillRect(cx, 0, cw, H);

		// bandas rugosas rojas y blancas
		const paso = j.scroll % 40;
		for (let y = -40 + paso; y < H; y += 40) {
			ctx.fillStyle = '#e63946';
			ctx.fillRect(cx - 8, y, 8, 20);
			ctx.fillRect(cx + cw, y, 8, 20);
			ctx.fillStyle = '#f1f1f1';
			ctx.fillRect(cx - 8, y + 20, 8, 20);
			ctx.fillRect(cx + cw, y + 20, 8, 20);
		}
		// líneas de borde y de carril
		ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
		ctx.fillRect(cx + 6, 0, 3, H);
		ctx.fillRect(cx + cw - 9, 0, 3, H);
		const raya = j.scroll % 64;
		for (let y = -64 + raya; y < H; y += 64) {
			ctx.fillRect(cx + 79, y, 3, 34);
			ctx.fillRect(cx + 159, y, 3, 34);
		}
	}

	function mezclarColor(a, b, t) {
		return a.map((v, i) => Math.round(mezclar(v, b[i], t))).join(',');
	}

	function dibujarDeco(d) {
		if (d.tipo === 'arbol') Dibujo.arbol(ctx, d.x, d.y, d.r, d.tono);
		else if (d.tipo === 'arbusto') Dibujo.arbusto(ctx, d.x, d.y, d.r);
		else if (d.tipo === 'roca') Dibujo.roca(ctx, d.x, d.y, d.r);
		else if (d.tipo === 'cartel') Dibujo.cartel(ctx, d.x, d.y, d.km);
	}

	function dibujarEntidad(e) {
		ctx.globalAlpha = Math.max(0, e.alfa);
		const parpadeo = Math.floor(j.tiempo * 4) % 2 === 0;
		const o = { rot: e.rot, frenos: e.frenos || e.chocado, intermitente: e.intermitente, parpadeo };
		if (e.tipo === 'coche') Dibujo.coche(ctx, e.x, e.y, e.w, e.h, e.color, o);
		else if (e.tipo === 'camion') Dibujo.camion(ctx, e.x, e.y, e.w, e.h, e.color, o);
		else if (e.tipo === 'moto') Dibujo.moto(ctx, e.x, e.y, e.color, o);
		else if (e.tipo === 'obras') Dibujo.obras(ctx, e.x, e.y - 6, e.w, 24, o);
		else if (e.tipo === 'aceite') Dibujo.aceite(ctx, e.x, e.y, 20, e.semilla);
		else if (e.tipo === 'bidon') Dibujo.bidon(ctx, e.x, e.y, j.tiempo);
		ctx.globalAlpha = 1;
	}

	function dibujarJugador() {
		const p = j.jugador;
		if (p.inv > 0 && Math.floor(p.inv * 10) % 2 === 0) return;
		Dibujo.coche(ctx, p.x, p.y, p.w, p.h, Dibujo.JAMES, { rot: p.giro, luces: fase() > 0.45, frenos: pulsado('freno') && estado === 'jugando' });
	}

	function dibujarParticulas() {
		j.parts.forEach(q => {
			ctx.globalAlpha = limitar(q.vida / q.max, 0, 1);
			ctx.fillStyle = q.color;
			if (q.confeti) {
				ctx.save();
				ctx.translate(q.x, q.y);
				ctx.rotate(q.giro);
				ctx.fillRect(-q.tam / 2, -q.tam / 4, q.tam, q.tam / 2);
				ctx.restore();
			} else {
				ctx.fillRect(q.x - q.tam / 2, q.y - q.tam / 2, q.tam, q.tam);
			}
		});
		ctx.globalAlpha = 1;
	}

	/* Día, atardecer y noche según el kilómetro; de noche solo se ve lo que alumbran los faros. */
	function dibujarIluminacion(dx, dy) {
		const f = fase();
		const tarde = Math.exp(-Math.pow((f - 0.5) / 0.12, 2)) * 0.26;
		if (tarde > 0.01) {
			ctx.fillStyle = `rgba(255, 110, 40, ${tarde})`;
			ctx.fillRect(0, 0, W, H);
		}
		const noche = suave(0.45, 0.72, f) * 0.8;
		if (noche < 0.02) return;
		const p = j.jugador;
		lctx.setTransform(dpr, 0, 0, dpr, 0, 0);
		lctx.globalCompositeOperation = 'source-over';
		lctx.clearRect(0, 0, W, H);
		lctx.fillStyle = `rgba(6, 8, 28, ${noche})`;
		lctx.fillRect(0, 0, W, H);
		lctx.globalCompositeOperation = 'destination-out';
		lctx.translate(dx, dy);
		// cono de los faros
		lctx.save();
		lctx.translate(p.x, p.y - p.h / 2);
		lctx.rotate(p.giro);
		const g = lctx.createLinearGradient(0, 0, 0, -300);
		g.addColorStop(0, 'rgba(0,0,0,0.95)');
		g.addColorStop(0.6, 'rgba(0,0,0,0.55)');
		g.addColorStop(1, 'rgba(0,0,0,0)');
		lctx.fillStyle = g;
		lctx.beginPath();
		lctx.moveTo(-14, 0);
		lctx.lineTo(-95, -300);
		lctx.lineTo(95, -300);
		lctx.lineTo(14, 0);
		lctx.closePath();
		lctx.fill();
		lctx.restore();
		const halo = (x, y, r, a) => {
			const rg = lctx.createRadialGradient(x, y, 0, x, y, r);
			rg.addColorStop(0, `rgba(0,0,0,${a})`);
			rg.addColorStop(1, 'rgba(0,0,0,0)');
			lctx.fillStyle = rg;
			lctx.beginPath();
			lctx.arc(x, y, r, 0, Math.PI * 2);
			lctx.fill();
		};
		halo(p.x, p.y, 75, 1);
		j.ents.forEach(e => {
			if (e.tipo === 'bidon') halo(e.x, e.y, 30, 0.9);
			else if (e.solido) halo(e.x, e.y + e.h / 2, 26, 0.6);
		});
		if (j.casaY !== null) halo(330, j.casaY, 70, 0.9);
		lctx.setTransform(1, 0, 0, 1, 0, 0);
		ctx.save();
		ctx.setTransform(1, 0, 0, 1, 0, 0);
		ctx.drawImage(luz, 0, 0);
		ctx.restore();

		// brillo de pilotos traseros y faros
		ctx.save();
		ctx.translate(dx, dy);
		ctx.globalCompositeOperation = 'lighter';
		j.ents.forEach(e => {
			if (!e.solido || e.tipo === 'obras' || e.alfa <= 0) return;
			const rg = ctx.createRadialGradient(e.x, e.y + e.h / 2, 0, e.x, e.y + e.h / 2, 18);
			rg.addColorStop(0, `rgba(255, 40, 40, ${0.55 * noche})`);
			rg.addColorStop(1, 'rgba(255, 40, 40, 0)');
			ctx.fillStyle = rg;
			ctx.fillRect(e.x - 20, e.y + e.h / 2 - 20, 40, 40);
		});
		ctx.translate(p.x, p.y - p.h / 2);
		ctx.rotate(p.giro);
		const gf = ctx.createLinearGradient(0, 0, 0, -260);
		gf.addColorStop(0, `rgba(255, 240, 180, ${0.22 * noche})`);
		gf.addColorStop(1, 'rgba(255, 240, 180, 0)');
		ctx.fillStyle = gf;
		ctx.beginPath();
		ctx.moveTo(-14, 0);
		ctx.lineTo(-90, -260);
		ctx.lineTo(90, -260);
		ctx.lineTo(14, 0);
		ctx.closePath();
		ctx.fill();
		ctx.restore();
	}

	function dibujarHUD() {
		// barra superior
		ctx.fillStyle = 'rgba(10, 12, 28, 0.72)';
		ctx.fillRect(0, 0, W, 40);
		for (let i = 0; i < 3; i++) Dibujo.corazon(ctx, 18 + i * 22, 21, 18, i < j.vidas);
		ctx.textBaseline = 'middle';
		ctx.textAlign = 'center';
		ctx.fillStyle = '#fff';
		ctx.font = 'bold 20px ui-monospace, Menlo, Consolas, monospace';
		ctx.fillText(String(Math.floor(j.puntos)).padStart(6, '0'), W / 2, 21);
		ctx.textAlign = 'right';
		ctx.font = 'bold 14px system-ui, sans-serif';
		const resta = Math.ceil(META_KM - j.km);
		ctx.fillText(resta + ' km', W - 10, 21);
		Dibujo.iconoCasa(ctx, W - 14 - ctx.measureText(resta + ' km').width - 10, 21, 14, '#ffbe0b');

		// progreso del viaje en el borde izquierdo
		const top = 62, bottom = H - 70;
		ctx.fillStyle = 'rgba(10, 12, 28, 0.45)';
		Dibujo.rr(ctx, 6, top, 8, bottom - top, 4);
		ctx.fill();
		const yAvance = bottom - (bottom - top) * (j.km / META_KM);
		ctx.fillStyle = '#ffbe0b';
		Dibujo.rr(ctx, 6, yAvance, 8, bottom - yAvance, 4);
		ctx.fill();
		Dibujo.iconoCasa(ctx, 10, top - 10, 12, '#fff');
		ctx.fillStyle = '#fff';
		ctx.beginPath();
		ctx.arc(10, yAvance, 6, 0, Math.PI * 2);
		ctx.fill();
		ctx.fillStyle = '#ffbe0b';
		ctx.beginPath();
		ctx.arc(10, yAvance, 3.5, 0, Math.PI * 2);
		ctx.fill();

		// velocímetro
		ctx.fillStyle = 'rgba(10, 12, 28, 0.72)';
		Dibujo.rr(ctx, 22, H - 52, 104, 40, 10);
		ctx.fill();
		ctx.textAlign = 'right';
		ctx.fillStyle = j.vel > 150 ? '#ff8a5b' : '#fff';
		ctx.font = 'bold 24px ui-monospace, Menlo, Consolas, monospace';
		ctx.fillText(Math.round(j.vel), 82, H - 31);
		ctx.textAlign = 'left';
		ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
		ctx.font = '11px system-ui, sans-serif';
		ctx.fillText('km/h', 87, H - 30);

		// gasolina
		const bajo = j.gasolina < 20;
		const visible = !bajo || Math.floor(j.tiempo * 3) % 2 === 0;
		ctx.fillStyle = 'rgba(10, 12, 28, 0.72)';
		Dibujo.rr(ctx, W - 136, H - 52, 124, 40, 10);
		ctx.fill();
		ctx.fillStyle = visible ? (bajo ? '#ff4d6d' : '#fff') : 'rgba(255,255,255,0.3)';
		ctx.font = 'bold 11px system-ui, sans-serif';
		ctx.fillText('GASOLINA', W - 126, H - 40);
		ctx.fillStyle = 'rgba(255, 255, 255, 0.15)';
		Dibujo.rr(ctx, W - 126, H - 30, 104, 9, 4);
		ctx.fill();
		const g = j.gasolina / 100;
		ctx.fillStyle = g > 0.5 ? '#2ec4b6' : g > 0.2 ? '#ffbe0b' : '#ff4d6d';
		if (g > 0) {
			Dibujo.rr(ctx, W - 126, H - 30, Math.max(8, 104 * g), 9, 4);
			ctx.fill();
		}

		// textos flotantes
		ctx.textAlign = 'center';
		ctx.font = 'bold 15px system-ui, sans-serif';
		j.textos.forEach(t => {
			ctx.globalAlpha = limitar(t.vida / 0.4, 0, 1);
			ctx.lineWidth = 4;
			ctx.strokeStyle = 'rgba(0, 0, 0, 0.6)';
			ctx.strokeText(t.txt, t.x, t.y);
			ctx.fillStyle = t.color;
			ctx.fillText(t.txt, t.x, t.y);
		});
		ctx.globalAlpha = 1;
	}

	function panel(y, h) {
		ctx.fillStyle = 'rgba(6, 8, 24, 0.55)';
		ctx.fillRect(0, 0, W, H);
		ctx.fillStyle = 'rgba(18, 20, 43, 0.92)';
		Dibujo.rr(ctx, 28, y, W - 56, h, 18);
		ctx.fill();
		ctx.strokeStyle = 'rgba(255, 190, 11, 0.5)';
		ctx.lineWidth = 2;
		ctx.stroke();
	}

	function linea(txt, y, tam, color, peso) {
		ctx.font = (peso || 'bold') + ' ' + tam + 'px system-ui, sans-serif';
		ctx.fillStyle = color || '#fff';
		ctx.fillText(txt, W / 2, y);
	}

	function invitacion(y, txt) {
		const a = 0.55 + Math.sin(performance.now() / 300) * 0.45;
		ctx.globalAlpha = a;
		linea(txt, y, 14, '#ffbe0b');
		ctx.globalAlpha = 1;
	}

	function dibujarPantallas() {
		ctx.textAlign = 'center';
		ctx.textBaseline = 'middle';
		const tactilActivo = window.matchMedia('(hover: none) and (pointer: coarse)').matches;
		const pulsa = tactilActivo ? 'Toca la pantalla' : 'Pulsa Enter';

		if (estado === 'inicio') {
			panel(150, 330);
			ctx.save();
			ctx.translate(W / 2, 205);
			ctx.rotate(-0.04);
			ctx.translate(-W / 2, 0);
			linea('JAMES', -18, 44, '#ffbe0b', '900 italic');
			linea('DRIVE', 26, 44, '#fff', '900 italic');
			ctx.restore();
			linea('187 km de vuelta a casa', 275, 15, 'rgba(255,255,255,0.8)', '600');
			Dibujo.coche(ctx, W / 2, 335, 32, 58, Dibujo.JAMES, {});
			linea('Esquiva el tráfico, recoge gasolina', 395, 13, 'rgba(255,255,255,0.7)', '500');
			linea('y no te salgas de la carretera', 413, 13, 'rgba(255,255,255,0.7)', '500');
			invitacion(450, pulsa + ' para arrancar');
		} else if (estado === 'pausa') {
			panel(240, 150);
			linea('Pausa', 285, 30);
			linea('Te quedan ' + Math.ceil(META_KM - j.km) + ' km', 322, 14, 'rgba(255,255,255,0.75)', '500');
			invitacion(355, tactilActivo ? 'Toca para seguir' : 'P o Enter para seguir');
		} else if (estado === 'fin') {
			panel(170, 300);
			linea(j.motivo === 'gasolina' ? 'Sin gasolina' : '¡Accidente!', 215, 30, '#ff4d6d');
			linea('James se quedó en el km ' + Math.floor(j.km) + ' de ' + META_KM, 255, 14, 'rgba(255,255,255,0.8)', '500');
			linea(Math.floor(j.puntos).toLocaleString('es'), 305, 40, '#fff', '900');
			linea('puntos', 335, 12, 'rgba(255,255,255,0.6)', '500');
			linea(j.nuevoRecord ? '¡Nuevo récord!' : 'Récord: ' + record.puntos.toLocaleString('es'), 375, 15, j.nuevoRecord ? '#2ec4b6' : 'rgba(255,255,255,0.75)');
			invitacion(430, pulsa + ' para reintentar');
		} else if (estado === 'llegada') {
			panel(120, 400);
			linea('¡James llegó', 165, 28, '#ffbe0b', '900');
			linea('a casa!', 198, 28, '#ffbe0b', '900');
			linea('Lo que había olvidado:', 238, 12, 'rgba(255,255,255,0.6)', '500');
			linea(j.olvido, 258, 14, '#fff', '600');
			const filas = [
				['Tiempo', formatoTiempo(j.tiempo)],
				['Adelantamientos por poco', String(j.porPocos)],
				['Bidones', String(j.bidones)],
				['Bono (vidas y gasolina)', '+' + j.bono]
			];
			ctx.font = '500 13px system-ui, sans-serif';
			filas.forEach(([k, v], i) => {
				const y = 295 + i * 22;
				ctx.textAlign = 'left';
				ctx.fillStyle = 'rgba(255,255,255,0.7)';
				ctx.fillText(k, 52, y);
				ctx.textAlign = 'right';
				ctx.fillStyle = '#fff';
				ctx.fillText(v, W - 52, y);
			});
			ctx.textAlign = 'center';
			linea(Math.floor(j.puntos).toLocaleString('es'), 410, 38, '#fff', '900');
			linea(j.nuevoRecord ? '¡Nuevo récord!' : 'Récord: ' + record.puntos.toLocaleString('es'), 444, 14, j.nuevoRecord ? '#2ec4b6' : 'rgba(255,255,255,0.75)');
			invitacion(485, pulsa + ' para otro viaje');
		}
	}

	function dibujar() {
		ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
		let dx = 0, dy = 0;
		if (j.temblor > 0 && !menosMovimiento.matches) {
			dx = azar(-5, 5) * Math.min(1, j.temblor * 3);
			dy = azar(-5, 5) * Math.min(1, j.temblor * 3);
		}
		ctx.save();
		ctx.translate(dx, dy);
		dibujarEscenario();
		j.ents.filter(e => e.tipo === 'aceite').forEach(dibujarEntidad);
		j.deco.forEach(dibujarDeco);
		if (j.casaY !== null) Dibujo.casa(ctx, 330, j.casaY, j.tiempo);
		j.ents.filter(e => e.tipo !== 'aceite').forEach(dibujarEntidad);
		if (estado !== 'inicio') dibujarJugador();
		dibujarParticulas();
		ctx.restore();
		if (estado !== 'inicio') {
			dibujarIluminacion(dx, dy);
			dibujarHUD();
		}
		dibujarPantallas();
	}

	/* ---------- bucle ---------- */
	let ultimo = 0;
	function bucle(t) {
		const dt = ultimo ? Math.min(0.05, (t - ultimo) / 1000) : 0;
		ultimo = t;
		if (estado === 'jugando' || estado === 'meta') actualizar(dt);
		else if (estado === 'inicio') actualizarFondo(dt);
		if (estado !== 'pausa') actualizarEfectos(dt);
		dibujar();
		requestAnimationFrame(bucle);
	}

	/* Iconos de la leyenda dibujados con las mismas funciones del juego. */
	function pintarIconos() {
		document.querySelectorAll('canvas[data-icono]').forEach(c => {
			const r = Math.min(window.devicePixelRatio || 1, 2);
			c.width = 36 * r;
			c.height = 36 * r;
			const k = c.getContext('2d');
			k.setTransform(r, 0, 0, r, 0, 0);
			const tipo = c.dataset.icono;
			if (tipo === 'bidon') Dibujo.bidon(k, 18, 19, 0.3);
			else if (tipo === 'aceite') Dibujo.aceite(k, 18, 18, 13, 1.2);
			else if (tipo === 'obras') { k.translate(18, 16); k.scale(0.45, 0.45); Dibujo.obras(k, 0, 0, 64, 24); }
			else if (tipo === 'coche') { k.translate(18, 18); k.rotate(Math.PI / 2); Dibujo.coche(k, 0, 0, 18, 32, Dibujo.COLORES[1], {}); }
			else if (tipo === 'james') { k.translate(18, 18); k.rotate(Math.PI / 2); Dibujo.coche(k, 0, 0, 18, 32, Dibujo.JAMES, {}); }
		});
	}

	ajustar();
	window.addEventListener('resize', ajustar);
	j = nuevaPartida();
	for (let y = 0; y < H; y += 60) generarDeco(y);
	pintarRecord();
	pintarIconos();
	actualizarBotones();
	requestAnimationFrame(bucle);

	// acceso de solo lectura para depurar desde la consola
	window.jamesDrive = {
		get estado() { return estado; },
		get partida() { return j; }
	};
})();
