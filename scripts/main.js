import { system, world } from "@minecraft/server";

// AquaCraft 0.1
// A grade abaixo representa a onda na memória. Ainda não altera a água
// vanilla: a Script API não expõe controle direto da altura desse bloco.

const lastState = new Map();
const impactCooldown = new Map();
const waveCells = new Map();

const MIN_IMPACT_SPEED = 0.18;
const MAX_IMPACT_SPEED = 1.35;
const WAVE_RADIUS = 5;
const COOLDOWN_TICKS = 16;
const CELL_LIFETIME = 28;
const UPDATE_EVERY_TICKS = 2;

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function blockIsWater(dimension, x, y, z) {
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
  return blockIsWater(entity.dimension, p.x, p.y, p.z) ||
    blockIsWater(entity.dimension, p.x, p.y + 0.6, p.z);
}

function addWave(dimension, position, impactSpeed) {
  const strength = clamp(
    (impactSpeed - MIN_IMPACT_SPEED) / (MAX_IMPACT_SPEED - MIN_IMPACT_SPEED),
    0,
    1
  );
  const originX = Math.floor(position.x);
  const originZ = Math.floor(position.z);
  const dimensionId = dimension.id;
  const createdAt = system.currentTick;

  for (let dx = -WAVE_RADIUS; dx <= WAVE_RADIUS; dx++) {
    for (let dz = -WAVE_RADIUS; dz <= WAVE_RADIUS; dz++) {
      const distance = Math.sqrt(dx * dx + dz * dz);
      if (distance > WAVE_RADIUS) continue;

      const amplitude = strength * (1 - distance / (WAVE_RADIUS + 0.5));
      const key = dimensionId + ":" + (originX + dx) + ":" + (originZ + dz);
      waveCells.set(key, {
        dimensionId,
        x: originX + dx,
        z: originZ + dz,
        amplitude,
        createdAt,
        originX,
        originZ
      });
    }
  }

  return strength;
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
      // Ignora entidades que não aceitem impulso naquele tick.
    }
  }
}

function tickPlayers() {
  for (const player of world.getAllPlayers()) {
    let inWater = false;
    let velocity;

    try {
      inWater = entityTouchesWater(player);
      velocity = player.getVelocity();
    } catch {
      continue;
    }

    const old = lastState.get(player.id);
    const cooldownUntil = impactCooldown.get(player.id) ?? 0;

    if (old && !old.inWater && inWater && system.currentTick >= cooldownUntil) {
      const impactSpeed = Math.abs(old.velocityY);

      if (impactSpeed >= MIN_IMPACT_SPEED) {
        const strength = addWave(player.dimension, player.location, impactSpeed);
        applyGentlePush(player.dimension, player.location, strength, player);
        impactCooldown.set(player.id, system.currentTick + COOLDOWN_TICKS);
      }
    }

    lastState.set(player.id, {
      inWater,
      velocityY: velocity.y
    });
  }
}

function ageWaveCells() {
  for (const [key, cell] of waveCells) {
    const age = system.currentTick - cell.createdAt;
    if (age > CELL_LIFETIME) {
      waveCells.delete(key);
      continue;
    }

    // Dissipação gradual da intensidade armazenada.
    cell.amplitude *= 0.94;
    if (cell.amplitude < 0.015) waveCells.delete(key);
  }
}

system.runInterval(() => {
  tickPlayers();
  ageWaveCells();
}, UPDATE_EVERY_TICKS);
