/* Sonidos sintetizados con Web Audio: no hace falta ningún archivo de audio. */
class Sonido {
	constructor() {
		this.ctx = null;
		this.maestro = null;
		this.motor = null;
		this.silencio = false;
		try { this.silencio = localStorage.getItem('jamesdrive.silencio') === '1'; } catch (e) { /* sin almacenamiento */ }
	}

	/* El navegador solo deja crear el audio tras un gesto del usuario. */
	iniciar() {
		if (!this.ctx) {
			const AC = window.AudioContext || window.webkitAudioContext;
			if (!AC) return;
			this.ctx = new AC();
			this.maestro = this.ctx.createGain();
			this.maestro.gain.value = this.silencio ? 0 : 0.5;
			this.maestro.connect(this.ctx.destination);
		}
		if (this.ctx.state === 'suspended') this.ctx.resume();
	}

	alternar() {
		this.silencio = !this.silencio;
		try { localStorage.setItem('jamesdrive.silencio', this.silencio ? '1' : '0'); } catch (e) { /* nada */ }
		if (this.maestro) this.maestro.gain.setTargetAtTime(this.silencio ? 0 : 0.5, this.ctx.currentTime, 0.02);
		return !this.silencio;
	}

	tono(frec, dur, { tipo = 'square', vol = 0.18, frec2 = null, retraso = 0 } = {}) {
		if (!this.ctx) return;
		const t = this.ctx.currentTime + retraso;
		const osc = this.ctx.createOscillator();
		const g = this.ctx.createGain();
		osc.type = tipo;
		osc.frequency.setValueAtTime(frec, t);
		if (frec2) osc.frequency.exponentialRampToValueAtTime(frec2, t + dur);
		g.gain.setValueAtTime(vol, t);
		g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
		osc.connect(g).connect(this.maestro);
		osc.start(t);
		osc.stop(t + dur + 0.02);
	}

	ruido(dur, { vol = 0.3, frec = 1200, frec2 = null, retraso = 0 } = {}) {
		if (!this.ctx) return;
		const t = this.ctx.currentTime + retraso;
		const muestras = Math.floor(this.ctx.sampleRate * dur);
		const buffer = this.ctx.createBuffer(1, muestras, this.ctx.sampleRate);
		const datos = buffer.getChannelData(0);
		for (let i = 0; i < muestras; i++) datos[i] = Math.random() * 2 - 1;
		const fuente = this.ctx.createBufferSource();
		fuente.buffer = buffer;
		const filtro = this.ctx.createBiquadFilter();
		filtro.type = 'lowpass';
		filtro.frequency.setValueAtTime(frec, t);
		if (frec2) filtro.frequency.exponentialRampToValueAtTime(frec2, t + dur);
		const g = this.ctx.createGain();
		g.gain.setValueAtTime(vol, t);
		g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
		fuente.connect(filtro).connect(g).connect(this.maestro);
		fuente.start(t);
	}

	/* Motor continuo: dos osciladores filtrados cuyo tono sigue a la velocidad. */
	motorEncender() {
		if (!this.ctx || this.motor) return;
		const t = this.ctx.currentTime;
		const a = this.ctx.createOscillator();
		const b = this.ctx.createOscillator();
		const filtro = this.ctx.createBiquadFilter();
		const g = this.ctx.createGain();
		a.type = 'sawtooth';
		b.type = 'square';
		a.frequency.value = 70;
		b.frequency.value = 35;
		filtro.type = 'lowpass';
		filtro.frequency.value = 500;
		g.gain.setValueAtTime(0, t);
		g.gain.linearRampToValueAtTime(0.07, t + 0.3);
		a.connect(filtro);
		b.connect(filtro);
		filtro.connect(g).connect(this.maestro);
		a.start(t);
		b.start(t);
		this.motor = { a, b, filtro, g };
	}

	motorVelocidad(kmh) {
		if (!this.motor) return;
		const t = this.ctx.currentTime;
		const f = 38 + kmh * 0.62;
		this.motor.a.frequency.setTargetAtTime(f, t, 0.08);
		this.motor.b.frequency.setTargetAtTime(f / 2, t, 0.08);
		this.motor.filtro.frequency.setTargetAtTime(280 + kmh * 7, t, 0.1);
	}

	motorApagar() {
		if (!this.motor) return;
		const { a, b, g } = this.motor;
		const t = this.ctx.currentTime;
		g.gain.cancelScheduledValues(t);
		g.gain.setTargetAtTime(0, t, 0.08);
		a.stop(t + 0.5);
		b.stop(t + 0.5);
		this.motor = null;
	}

	arranque() {
		this.tono(90, 0.25, { tipo: 'sawtooth', vol: 0.12, frec2: 180 });
		this.tono(180, 0.3, { tipo: 'sawtooth', vol: 0.1, frec2: 120, retraso: 0.22 });
	}

	choque() {
		this.ruido(0.6, { vol: 0.6, frec: 2200, frec2: 150 });
		this.tono(110, 0.4, { tipo: 'sawtooth', vol: 0.25, frec2: 40 });
	}

	recoger() {
		this.tono(660, 0.09, { tipo: 'triangle', vol: 0.22 });
		this.tono(990, 0.16, { tipo: 'triangle', vol: 0.22, retraso: 0.08 });
	}

	porPoco() {
		this.ruido(0.3, { vol: 0.28, frec: 700, frec2: 3500 });
	}

	derrape() {
		this.ruido(0.5, { vol: 0.22, frec: 3200, frec2: 1400 });
		this.tono(520, 0.45, { tipo: 'triangle', vol: 0.06, frec2: 760 });
	}

	alerta() {
		this.tono(880, 0.09, { tipo: 'square', vol: 0.1 });
	}

	pausa() {
		this.tono(520, 0.08, { tipo: 'square', vol: 0.1 });
		this.tono(390, 0.1, { tipo: 'square', vol: 0.1, retraso: 0.09 });
	}

	meta() {
		[523, 659, 784, 1047, 784, 1047].forEach((f, i) =>
			this.tono(f, i === 5 ? 0.5 : 0.16, { tipo: 'square', vol: 0.14, retraso: i * 0.13 }));
	}

	fin() {
		[392, 330, 262, 196].forEach((f, i) =>
			this.tono(f, 0.28, { tipo: 'triangle', vol: 0.2, retraso: i * 0.22 }));
	}
}
