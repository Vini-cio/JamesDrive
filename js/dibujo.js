/* Todo lo que aparece en la carretera se dibuja con código: no hay imágenes. */
const Dibujo = (function () {
	'use strict';

	/* Colores de los coches: base, sombra y brillo. */
	const COLORES = [
		{ b: '#e63946', o: '#9d1f2a', l: '#ff8a93' },
		{ b: '#3a86ff', o: '#1f4fa8', l: '#9cc3ff' },
		{ b: '#2ec4b6', o: '#18766d', l: '#9cf0e8' },
		{ b: '#8338ec', o: '#4f1c99', l: '#c39cff' },
		{ b: '#f1f1f1', o: '#a9adb8', l: '#ffffff' },
		{ b: '#fb5607', o: '#a53300', l: '#ffab80' },
		{ b: '#4a4e69', o: '#25273a', l: '#8d91b0' }
	];
	const JAMES = { b: '#ffbe0b', o: '#c27c00', l: '#fff0a8' };

	function rr(ctx, x, y, w, h, r) {
		r = Math.min(r, w / 2, h / 2);
		ctx.beginPath();
		ctx.moveTo(x + r, y);
		ctx.arcTo(x + w, y, x + w, y + h, r);
		ctx.arcTo(x + w, y + h, x, y + h, r);
		ctx.arcTo(x, y + h, x, y, r);
		ctx.arcTo(x, y, x + w, y, r);
		ctx.closePath();
	}

	function sombra(ctx, x, y, w, h, r) {
		ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
		rr(ctx, x + 3, y + 5, w, h, r);
		ctx.fill();
	}

	/* Coche visto desde arriba, mirando hacia arriba y centrado en (0, 0). */
	function coche(ctx, x, y, w, h, color, o) {
		o = o || {};
		const c = color || COLORES[0];
		ctx.save();
		ctx.translate(x, y);
		if (o.rot) ctx.rotate(o.rot);
		const x0 = -w / 2, y0 = -h / 2;
		sombra(ctx, x0, y0, w, h, 9);

		// ruedas
		ctx.fillStyle = '#111';
		[[x0 - 2, y0 + 8], [w / 2 - 3, y0 + 8], [x0 - 2, h / 2 - 20], [w / 2 - 3, h / 2 - 20]].forEach(([rx, ry]) => {
			rr(ctx, rx, ry, 5, 12, 2);
			ctx.fill();
		});

		// carrocería con volumen
		const g = ctx.createLinearGradient(x0, 0, -x0, 0);
		g.addColorStop(0, c.o);
		g.addColorStop(0.3, c.b);
		g.addColorStop(0.55, c.l);
		g.addColorStop(0.75, c.b);
		g.addColorStop(1, c.o);
		ctx.fillStyle = g;
		rr(ctx, x0, y0, w, h, 9);
		ctx.fill();

		// parabrisas, techo y luna trasera
		ctx.fillStyle = '#1b2433';
		ctx.beginPath();
		ctx.moveTo(x0 + 5, y0 + h * 0.3);
		ctx.lineTo(x0 + 8, y0 + h * 0.18);
		ctx.lineTo(-x0 - 8, y0 + h * 0.18);
		ctx.lineTo(-x0 - 5, y0 + h * 0.3);
		ctx.closePath();
		ctx.fill();
		ctx.beginPath();
		ctx.moveTo(x0 + 5, y0 + h * 0.72);
		ctx.lineTo(x0 + 8, y0 + h * 0.82);
		ctx.lineTo(-x0 - 8, y0 + h * 0.82);
		ctx.lineTo(-x0 - 5, y0 + h * 0.72);
		ctx.closePath();
		ctx.fill();
		ctx.fillStyle = c.o;
		rr(ctx, x0 + 5, y0 + h * 0.31, w - 10, h * 0.4, 4);
		ctx.fill();
		ctx.fillStyle = 'rgba(255, 255, 255, 0.18)';
		rr(ctx, x0 + 7, y0 + h * 0.33, (w - 14) / 2, h * 0.36, 3);
		ctx.fill();

		// retrovisores
		ctx.fillStyle = c.o;
		ctx.fillRect(x0 - 3, y0 + h * 0.27, 3, 5);
		ctx.fillRect(-x0, y0 + h * 0.27, 3, 5);

		// faros y pilotos
		ctx.fillStyle = o.luces ? '#fffbe0' : '#fff3b0';
		rr(ctx, x0 + 3, y0 + 1, 7, 4, 2); ctx.fill();
		rr(ctx, -x0 - 10, y0 + 1, 7, 4, 2); ctx.fill();
		ctx.fillStyle = o.frenos ? '#ff2a2a' : '#a01818';
		rr(ctx, x0 + 3, h / 2 - 4, 7, 3, 1); ctx.fill();
		rr(ctx, -x0 - 10, h / 2 - 4, 7, 3, 1); ctx.fill();

		// intermitente
		if (o.intermitente && o.parpadeo) {
			ctx.fillStyle = '#ffa200';
			const lx = o.intermitente < 0 ? x0 - 1 : -x0 - 4;
			ctx.fillRect(lx, y0 + 2, 5, 5);
			ctx.fillRect(lx, h / 2 - 7, 5, 5);
		}
		ctx.restore();
	}

	/* Camión: cabina delante y remolque largo. */
	function camion(ctx, x, y, w, h, color, o) {
		o = o || {};
		const c = color || COLORES[1];
		ctx.save();
		ctx.translate(x, y);
		if (o.rot) ctx.rotate(o.rot);
		const x0 = -w / 2, y0 = -h / 2;
		const cab = 26;
		sombra(ctx, x0, y0, w, h, 5);
		ctx.fillStyle = '#111';
		[y0 + 6, y0 + cab + 14, h / 2 - 36, h / 2 - 20].forEach(ry => {
			ctx.fillRect(x0 - 2, ry, 4, 12);
			ctx.fillRect(-x0 - 2, ry, 4, 12);
		});
		// cabina
		ctx.fillStyle = c.b;
		rr(ctx, x0 + 2, y0, w - 4, cab, 6);
		ctx.fill();
		ctx.fillStyle = '#1b2433';
		ctx.fillRect(x0 + 5, y0 + 5, w - 10, 7);
		ctx.fillStyle = c.o;
		ctx.fillRect(x0 + 5, y0 + 14, w - 10, cab - 17);
		ctx.fillStyle = '#fff3b0';
		ctx.fillRect(x0 + 4, y0, 6, 3);
		ctx.fillRect(-x0 - 10, y0, 6, 3);
		// remolque
		const g = ctx.createLinearGradient(x0, 0, -x0, 0);
		g.addColorStop(0, '#9aa0ad');
		g.addColorStop(0.5, '#e4e7ee');
		g.addColorStop(1, '#9aa0ad');
		ctx.fillStyle = g;
		rr(ctx, x0, y0 + cab + 3, w, h - cab - 3, 3);
		ctx.fill();
		ctx.strokeStyle = 'rgba(60, 66, 80, 0.35)';
		ctx.lineWidth = 1;
		for (let ry = y0 + cab + 12; ry < h / 2 - 4; ry += 9) {
			ctx.beginPath();
			ctx.moveTo(x0 + 2, ry);
			ctx.lineTo(-x0 - 2, ry);
			ctx.stroke();
		}
		ctx.fillStyle = o.frenos ? '#ff2a2a' : '#a01818';
		ctx.fillRect(x0 + 2, h / 2 - 3, 6, 3);
		ctx.fillRect(-x0 - 8, h / 2 - 3, 6, 3);
		ctx.restore();
	}

	/* Moto con su conductor. */
	function moto(ctx, x, y, color, o) {
		o = o || {};
		const c = color || COLORES[3];
		ctx.save();
		ctx.translate(x, y);
		if (o.rot) ctx.rotate(o.rot);
		ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
		ctx.beginPath();
		ctx.ellipse(3, 5, 8, 17, 0, 0, Math.PI * 2);
		ctx.fill();
		ctx.fillStyle = '#111';
		rr(ctx, -3, -17, 6, 10, 3); ctx.fill();
		rr(ctx, -3, 7, 6, 10, 3); ctx.fill();
		ctx.fillStyle = c.b;
		rr(ctx, -5, -10, 10, 20, 4); ctx.fill();
		ctx.fillStyle = '#333';
		ctx.fillRect(-9, -11, 18, 2);
		ctx.fillStyle = '#2b2d42';
		ctx.beginPath();
		ctx.ellipse(0, 2, 7, 6, 0, 0, Math.PI * 2);
		ctx.fill();
		ctx.fillStyle = c.l;
		ctx.beginPath();
		ctx.arc(0, -2, 4.5, 0, Math.PI * 2);
		ctx.fill();
		ctx.fillStyle = '#fff3b0';
		ctx.fillRect(-1.5, -18, 3, 2);
		ctx.restore();
	}

	function cono(ctx, x, y) {
		ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
		ctx.fillRect(x - 6, y - 4, 14, 14);
		ctx.fillStyle = '#c94a00';
		ctx.fillRect(x - 7, y - 7, 14, 14);
		ctx.fillStyle = '#ff7b00';
		ctx.beginPath();
		ctx.arc(x, y, 6, 0, Math.PI * 2);
		ctx.fill();
		ctx.strokeStyle = '#fff';
		ctx.lineWidth = 2;
		ctx.beginPath();
		ctx.arc(x, y, 3.6, 0, Math.PI * 2);
		ctx.stroke();
		ctx.fillStyle = '#ffb37a';
		ctx.beginPath();
		ctx.arc(x, y, 1.4, 0, Math.PI * 2);
		ctx.fill();
	}

	/* Obras: valla de rayas con conos delante. */
	function obras(ctx, x, y, w, h, o) {
		o = o || {};
		ctx.save();
		ctx.translate(x, y);
		if (o.rot) ctx.rotate(o.rot);
		sombra(ctx, -w / 2, -h / 2 + 2, w, h - 6, 2);
		ctx.save();
		rr(ctx, -w / 2, -h / 2 + 2, w, h - 6, 2);
		ctx.clip();
		ctx.fillStyle = '#fff';
		ctx.fillRect(-w / 2, -h / 2, w, h);
		ctx.fillStyle = '#e63946';
		for (let i = -w; i < w; i += 14) {
			ctx.beginPath();
			ctx.moveTo(i, h / 2);
			ctx.lineTo(i + 7, h / 2);
			ctx.lineTo(i + 7 + h, -h / 2);
			ctx.lineTo(i + h, -h / 2);
			ctx.closePath();
			ctx.fill();
		}
		ctx.restore();
		ctx.fillStyle = o.parpadeo ? '#ffd23f' : '#8a6d00';
		ctx.beginPath();
		ctx.arc(-w / 2 + 5, -h / 2 + 1, 3, 0, Math.PI * 2);
		ctx.arc(w / 2 - 5, -h / 2 + 1, 3, 0, Math.PI * 2);
		ctx.fill();
		cono(ctx, -w / 2 + 8, h / 2 + 8);
		cono(ctx, 0, h / 2 + 12);
		cono(ctx, w / 2 - 8, h / 2 + 8);
		ctx.restore();
	}

	/* Mancha de aceite: varias elipses oscuras con un reflejo tornasolado. */
	function aceite(ctx, x, y, r, semilla) {
		ctx.save();
		ctx.translate(x, y);
		ctx.fillStyle = 'rgba(8, 8, 12, 0.88)';
		for (let i = 0; i < 5; i++) {
			const a = semilla + i * 1.7;
			ctx.beginPath();
			ctx.ellipse(Math.cos(a) * r * 0.4, Math.sin(a) * r * 0.3, r * (0.55 + (i % 3) * 0.12), r * (0.4 + (i % 2) * 0.12), a, 0, Math.PI * 2);
			ctx.fill();
		}
		const g = ctx.createLinearGradient(-r, -r, r, r);
		g.addColorStop(0, 'rgba(120, 60, 255, 0)');
		g.addColorStop(0.4, 'rgba(120, 60, 255, 0.35)');
		g.addColorStop(0.55, 'rgba(0, 220, 200, 0.35)');
		g.addColorStop(0.7, 'rgba(255, 200, 0, 0.25)');
		g.addColorStop(1, 'rgba(255, 200, 0, 0)');
		ctx.fillStyle = g;
		ctx.beginPath();
		ctx.ellipse(-r * 0.15, -r * 0.1, r * 0.45, r * 0.18, -0.5, 0, Math.PI * 2);
		ctx.fill();
		ctx.restore();
	}

	/* Bidón de gasolina con un halo que late. */
	function bidon(ctx, x, y, t) {
		ctx.save();
		ctx.translate(x, y);
		const pulso = 0.5 + Math.sin(t * 6) * 0.5;
		ctx.fillStyle = `rgba(255, 210, 63, ${0.15 + pulso * 0.2})`;
		ctx.beginPath();
		ctx.arc(0, 0, 18 + pulso * 3, 0, Math.PI * 2);
		ctx.fill();
		ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
		rr(ctx, -8, -10, 20, 25, 4); ctx.fill();
		ctx.fillStyle = '#d62828';
		rr(ctx, -10, -13, 20, 26, 4); ctx.fill();
		ctx.fillStyle = '#9b1c1c';
		rr(ctx, -6, -9, 8, 6, 2); ctx.fill();
		ctx.fillStyle = '#ffd23f';
		rr(ctx, 4, -16, 5, 6, 1); ctx.fill();
		ctx.strokeStyle = '#ff6b6b';
		ctx.lineWidth = 1.5;
		ctx.beginPath();
		ctx.moveTo(-6, 2); ctx.lineTo(6, 10);
		ctx.moveTo(6, 2); ctx.lineTo(-6, 10);
		ctx.stroke();
		ctx.restore();
	}

	function arbol(ctx, x, y, r, tono) {
		ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
		ctx.beginPath();
		ctx.arc(x + r * 0.35, y + r * 0.45, r, 0, Math.PI * 2);
		ctx.fill();
		const verdes = tono ? ['#1f6b35', '#2d8a45', '#49a85c'] : ['#2f6b1f', '#3f8a2d', '#62a849'];
		ctx.fillStyle = verdes[0];
		ctx.beginPath();
		ctx.arc(x, y, r, 0, Math.PI * 2);
		ctx.fill();
		ctx.fillStyle = verdes[1];
		ctx.beginPath();
		ctx.arc(x - r * 0.2, y - r * 0.2, r * 0.7, 0, Math.PI * 2);
		ctx.fill();
		ctx.fillStyle = verdes[2];
		ctx.beginPath();
		ctx.arc(x - r * 0.35, y - r * 0.35, r * 0.35, 0, Math.PI * 2);
		ctx.fill();
	}

	function arbusto(ctx, x, y, r) {
		ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
		ctx.beginPath();
		ctx.ellipse(x + 3, y + 4, r * 1.3, r * 0.8, 0, 0, Math.PI * 2);
		ctx.fill();
		ctx.fillStyle = '#4c8f2f';
		[[-r * 0.6, 0], [r * 0.5, 0.5], [0, -r * 0.4]].forEach(([dx, dy]) => {
			ctx.beginPath();
			ctx.arc(x + dx, y + dy, r * 0.7, 0, Math.PI * 2);
			ctx.fill();
		});
		ctx.fillStyle = '#f4d35e';
		ctx.fillRect(x - 2, y - 2, 2, 2);
		ctx.fillRect(x + 3, y + 2, 2, 2);
	}

	function roca(ctx, x, y, r) {
		ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
		ctx.beginPath();
		ctx.ellipse(x + 2, y + 3, r, r * 0.7, 0, 0, Math.PI * 2);
		ctx.fill();
		ctx.fillStyle = '#8d8f99';
		ctx.beginPath();
		ctx.ellipse(x, y, r, r * 0.7, 0.3, 0, Math.PI * 2);
		ctx.fill();
		ctx.fillStyle = '#b4b6c0';
		ctx.beginPath();
		ctx.ellipse(x - r * 0.3, y - r * 0.2, r * 0.45, r * 0.3, 0.3, 0, Math.PI * 2);
		ctx.fill();
	}

	/* Cartel verde de carretera con los kilómetros que faltan. */
	function cartel(ctx, x, y, km) {
		ctx.fillStyle = '#6b6f7a';
		ctx.fillRect(x - 1.5, y, 3, 20);
		ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
		rr(ctx, x - 22, y - 14, 48, 32, 4); ctx.fill();
		ctx.fillStyle = '#0b7a3e';
		rr(ctx, x - 24, y - 18, 48, 32, 4); ctx.fill();
		ctx.strokeStyle = '#fff';
		ctx.lineWidth = 1.2;
		rr(ctx, x - 22, y - 16, 44, 28, 3); ctx.stroke();
		ctx.fillStyle = '#fff';
		ctx.textAlign = 'center';
		ctx.textBaseline = 'middle';
		ctx.font = 'bold 8px system-ui, sans-serif';
		ctx.fillText('CASA', x, y - 8);
		ctx.font = 'bold 11px system-ui, sans-serif';
		ctx.fillText(km + ' km', x, y + 4);
	}

	/* La casa de James, con las ventanas encendidas. */
	function casa(ctx, x, y, t) {
		ctx.save();
		ctx.translate(x, y);
		ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
		ctx.fillRect(-24, -12, 54, 50);
		ctx.fillStyle = '#f2e3c6';
		ctx.fillRect(-26, -6, 52, 42);
		ctx.fillStyle = '#c1121f';
		ctx.beginPath();
		ctx.moveTo(-32, -4);
		ctx.lineTo(0, -32);
		ctx.lineTo(32, -4);
		ctx.closePath();
		ctx.fill();
		ctx.fillStyle = '#7a0c14';
		ctx.fillRect(12, -30, 7, 14);
		const luz = 0.75 + Math.sin(t * 3) * 0.08;
		ctx.fillStyle = `rgba(255, 214, 102, ${luz})`;
		ctx.fillRect(-20, 2, 12, 11);
		ctx.fillRect(8, 2, 12, 11);
		ctx.strokeStyle = '#7a5c3a';
		ctx.lineWidth = 1.5;
		ctx.strokeRect(-20, 2, 12, 11);
		ctx.strokeRect(8, 2, 12, 11);
		ctx.fillStyle = '#7a5c3a';
		ctx.fillRect(-5, 18, 10, 18);
		ctx.fillStyle = '#ffd166';
		ctx.fillRect(2, 27, 2, 2);
		ctx.restore();
	}

	function corazon(ctx, x, y, s, lleno) {
		ctx.save();
		ctx.translate(x, y);
		ctx.scale(s / 16, s / 16);
		ctx.beginPath();
		ctx.moveTo(0, 5);
		ctx.bezierCurveTo(-8, -1, -8, -8, -4, -8);
		ctx.bezierCurveTo(-1.5, -8, 0, -6, 0, -4.5);
		ctx.bezierCurveTo(0, -6, 1.5, -8, 4, -8);
		ctx.bezierCurveTo(8, -8, 8, -1, 0, 5);
		ctx.closePath();
		if (lleno) {
			ctx.fillStyle = '#ff4d6d';
			ctx.fill();
		} else {
			ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
			ctx.lineWidth = 1.5;
			ctx.stroke();
		}
		ctx.restore();
	}

	function iconoCasa(ctx, x, y, s, color) {
		ctx.save();
		ctx.translate(x, y);
		ctx.fillStyle = color;
		ctx.beginPath();
		ctx.moveTo(0, -s / 2);
		ctx.lineTo(s / 2, 0);
		ctx.lineTo(s / 2 - 2, 0);
		ctx.lineTo(s / 2 - 2, s / 2);
		ctx.lineTo(-s / 2 + 2, s / 2);
		ctx.lineTo(-s / 2 + 2, 0);
		ctx.lineTo(-s / 2, 0);
		ctx.closePath();
		ctx.fill();
		ctx.restore();
	}

	return { COLORES, JAMES, rr, coche, camion, moto, cono, obras, aceite, bidon, arbol, arbusto, roca, cartel, casa, corazon, iconoCasa };
})();
