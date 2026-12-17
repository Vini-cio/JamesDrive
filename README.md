# James Drive

Juego de conducción hecho con HTML, CSS y JavaScript. **James** se fue a la universidad, a 187 km de casa, pero olvidó algo muy importante: llévalo de vuelta esquivando el tráfico, las obras y las manchas de aceite sin quedarte sin gasolina.

**[▶ Jugar en el navegador](https://vini-cio.github.io/JamesDrive/)**

![Partida en marcha](docs/juego.png)

| Atardecer | Noche | Llegada |
| :---: | :---: | :---: |
| ![Atardecer](docs/atardecer.png) | ![Noche con faros](docs/noche.png) | ![Pantalla de llegada](docs/llegada.png) |

## Cómo se juega

| Tecla | Acción |
| --- | --- |
| <kbd>←</kbd> <kbd>→</kbd> o <kbd>A</kbd> <kbd>D</kbd> | Girar |
| <kbd>↑</kbd> o <kbd>W</kbd> | Acelerar (hasta 180 km/h) |
| <kbd>↓</kbd> o <kbd>S</kbd> | Frenar |
| <kbd>Enter</kbd> | Empezar o reintentar |
| <kbd>P</kbd> o <kbd>Esc</kbd> | Pausa |
| <kbd>M</kbd> | Activar o silenciar el sonido |

En el móvil aparecen botones táctiles para girar, frenar y acelerar.

## Qué hay en la carretera

- **Tráfico:** coches que cambian de carril (avisan con el intermitente), camiones y motos que zigzaguean. Cada choque cuesta una de las 3 vidas.
- **Obras:** vallas con conos que bloquean un carril.
- **Manchas de aceite:** el coche derrapa y cuesta controlarlo durante un momento.
- **Bidones de gasolina:** +30 de gasolina. Si se acaba, el coche se para y la partida termina.
- **Salirse al arcén** frena el coche hasta 70 km/h.

## Puntuación

- Cada kilómetro suma puntos, y más cuanto más rápido vas (aunque también gastas más gasolina).
- Adelantar rozando a otro vehículo da **+50**; cada bidón, **+25**.
- Al llegar a casa se suma un bono de 500 puntos por vida y 5 por cada unidad de gasolina que quede.
- El récord se guarda en el navegador.

## Detalles

- El viaje pasa del día al atardecer y a la noche según el kilómetro; de noche solo se ve lo que alumbran los faros.
- Carteles en el arcén cada 10 km y una barra de progreso con los kilómetros que faltan.
- No usa imágenes: el coche, el tráfico y el paisaje se dibujan con la API de canvas.
- Los sonidos (motor que sube de tono con la velocidad, choques, derrapes) se sintetizan con Web Audio.
- Se adapta a la pantalla, pausa sola al cambiar de pestaña y respeta `prefers-reduced-motion` (sin temblor de pantalla).

## Ejecutarlo en local

No necesita instalación ni servidor: abre `index.html` en el navegador.

```
JamesDrive/
├── index.html
├── estilos.css
└── js/
    ├── sonido.js   # efectos y motor con Web Audio
    ├── dibujo.js   # coche, tráfico, obstáculos y paisaje
    └── juego.js    # estados, física, colisiones y marcador
```

## Licencia

[MIT](LICENSE)
