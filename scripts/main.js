import { system, world } from "@minecraft/server";
import { WaveEngine } from "./wave-engine.js";

// AquaCraft 0.2 — detecção de impacto + grade de onda propagante.
// Sem mensagens no chat e sem partículas. A altura calculada fica na grade
// até conectarmos as células ao bloco visual personalizado.

const previousStates = new Map();
const impactCooldowns = new Map();
const waveEngine = new WaveEngine({
  speed: 0.34,
  maxRadius: 7,
  maxAge: 34
});

const MIN_IMPACT_SPEED = 0.18;
const MAX_IMPACT_SPEED = 1.35;
const COOLDOWN_TICKS = 16;
const UPDATE_EVERY_TICKS = 2;

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function isWaterAt(dimension, x, y, z) {
  try {
    const block = dimension.getBlock({
      x: Math.floor(x),
      y: Math.floor(y),
      z: Math.floor(z)
    });
    return !!block && (block.typeId === "minecraft:water" ||
      block.typeId.includes("water"));
  } catch {
    return false;
  }
}

function entityTouchesWater(entity) {
  const p = entity.location;
  return isWaterAt(entity.dimension, p.x, p.y, p.z) ||
    isWaterAt(entity.dimension, p.x, p.y + 0.6, p.z);
}

function applyGentlePush(dimension, origin, strength, source) {
  const radius = 2 + strength * 2;
  let nearby;

  try {
    nearby = dimension.getEntities({ location: origin, maxDistance: radius });
  } catch {
    return;
  }

  for (const entity of nearby) {
    if (entity.id === source.id) continue;

    const isPlayer = entity.typeId === "minecraft:player";
    const isBoat = entity.typeId.includes("boat");
    if (!isPlayer && !isBoat) continue;

    const dx = entity.location.x - origin.x;
    const dz = entity.location.z - origin.z;
    const distance = Math.sqrt(dx * dx + dz * dz);
    if (distance < 0.1 || distance > radius) continue;

    const falloff = 1 - distance / radius;
    const force = (0.015 + strength * 0.055) * falloff;

    try {
      entity.applyImpulse({
        x: (dx / distance) * force,
        y: isBoat ? 0.004 + strength * 0.012 : 0,
        z: (dz / distance) * force
      });
    } catch {
      // Algumas entidades não aceitam impulso em todos os estados.
    }
  }
}

function detectImpacts() {
  for (const player of world.getAllPlayers()) {
    let inWater;
    let velocity;

    try {
      inWater = entityTouchesWater(player);
      velocity = player.getVelocity();
    } catch {
      continue;
    }

    const old = previousStates.get(player.id);
    const cooldownUntil = impactCooldowns.get(player.id) ?? 0;

    if (old && !old.inWater && inWater && system.currentTick >= cooldownUntil) {
      const impactSpeed = Math.abs(old.velocityY);

      if (impactSpeed >= MIN_IMPACT_SPEED) {
        const strength = clamp(
          (impactSpeed - MIN_IMPACT_SPEED) /
            (MAX_IMPACT_SPEED - MIN_IMPACT_SPEED),
          0,
          1
        );

        waveEngine.addImpact(
          player.dimension.id,
          player.location.x,
          player.location.z,
          strength,
          system.currentTick
        );

        applyGentlePush(player.dimension, player.location, strength, player);
        impactCooldowns.set(player.id, system.currentTick + COOLDOWN_TICKS);
      }
    }

    previousStates.set(player.id, {
      inWater,
      velocityY: velocity.y
    });
  }
}

system.runInterval(() => {
  detectImpacts();

  // Cada célula contém a altura discreta calculada para aquela posição.
  // Próxima etapa: aplicar heightStep ao bloco visual de superfície.
  waveEngine.update(system.currentTick);
}, UPDATE_EVERY_TICKS);
