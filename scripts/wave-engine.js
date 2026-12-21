// AquaCraft Wave Engine
// Simula uma onda como uma grade de posições X/Z.
// heightStep: 0..4; 2 representa a superfície neutra.
// Esta grade ainda não altera blocos do mundo: ela será conectada ao bloco
// visual personalizado em uma etapa posterior.

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

export class WaveEngine {
  constructor(options = {}) {
    this.cellSize = options.cellSize ?? 1;
    this.speed = options.speed ?? 0.34; // blocos por tick
    this.maxRadius = options.maxRadius ?? 7;
    this.maxAge = options.maxAge ?? 34;
    this.waves = [];
    this.cells = new Map();
  }

  addImpact(dimensionId, x, z, strength, tick) {
    this.waves.push({
      dimensionId,
      x: Math.floor(x),
      z: Math.floor(z),
      strength: clamp(strength, 0, 1),
      startTick: tick
    });
  }

  update(tick) {
    this.cells.clear();
    const active = [];

    for (const wave of this.waves) {
      const age = tick - wave.startTick;
      if (age > this.maxAge) continue;
      active.push(wave);

      const radiusNow = Math.min(this.maxRadius, age * this.speed);

      for (let dx = -this.maxRadius; dx <= this.maxRadius; dx++) {
        for (let dz = -this.maxRadius; dz <= this.maxRadius; dz++) {
          const distance = Math.sqrt(dx * dx + dz * dz);
          if (distance > this.maxRadius || distance > radiusNow + 1.25) continue;

          // A fase viaja para fora. Cada posição recebe a onda em um tick diferente.
          const phase = age - distance / this.speed;
          if (phase < 0 || phase > 10) continue;

          const envelope = Math.exp(-phase * 0.16) * Math.exp(-distance * 0.055);
          const oscillation = Math.sin(phase * 0.82);
          const displacement = wave.strength * envelope * oscillation;

          // Cinco alturas discretas: 0..4. 2 é a altura neutra.
          const heightStep = clamp(Math.round(2 + displacement * 2), 0, 4);
          if (heightStep === 2) continue;

          const x = wave.x + dx;
          const z = wave.z + dz;
          const key = wave.dimensionId + ":" + x + ":" + z;
          const existing = this.cells.get(key);

          // Se ondas se cruzarem, mantém a maior variação naquela posição.
          if (!existing || Math.abs(heightStep - 2) > Math.abs(existing.heightStep - 2)) {
            this.cells.set(key, {
              dimensionId: wave.dimensionId,
              x,
              z,
              heightStep,
              displacement,
              strength: wave.strength
            });
          }
        }
      }
    }

    this.waves = active;
    return this.cells;
  }
}
