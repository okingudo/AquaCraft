import { BlockPermutation, system, world } from "@minecraft/server";
import { WaveEngine } from "./wave-engine.js";

const previousStates = new Map();
const impactCooldowns = new Map();
const placedOverlays = new Map();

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

function getBlock(dimension, x, y, z) {
  try {
    return dimension.getBlock({
      x: Math.floor(x),
      y: Math.floor(y),
      z: Math.floor(z)
    });
  } catch {
    return undefined;
  }
}

function isWaterBlock(block) {
  return !!block && (
    block.typeId === "minecraft:water" ||
    block.typeId.includes("water")
  );
}

function findWaterSurface(dimension, x, y, z) {
  const baseY = Math.floor(y);
  for (let offset = 2; offset >= -3; offset--) {
    const waterY = baseY + offset;
    const water = getBlock(dimension, x, waterY, z);
    const above = getBlock(dimension, x, waterY + 1, z);
    if (isWaterBlock(water) && above && (
      above.typeId === "minecraft:air" ||
      above.typeId === "aquacraft:wave_surface"
    )) {
      return waterY;
    }
  }
  return undefined;
}

function entityTouchesWater(entity) {
  const p = entity.location;
  return !!findWaterSurface(entity.dimension, p.x, p.y, p.z);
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

    const force = (0.015 + strength * 0.055) * (1 - distance / radius);
    try {
      entity.applyImpulse({
        x: (dx / distance) * force,
        y: isBoat ? 0.004 + strength * 0.012 : 0,
        z: (dz / distance) * force
      });
    } catch {
      // Entidade pode não aceitar impulso neste estado.
    }
  }
}

function findCrossedWaterSurface(dimension, x, fromY, toY, z) {
  const high = Math.floor(Math.max(fromY, toY)) + 1;
  const low = Math.floor(Math.min(fromY, toY)) - 1;

  for (let waterY = high; waterY >= low; waterY--) {
    const water = getBlock(dimension, x, waterY, z);
    const above = getBlock(dimension, x, waterY + 1, z);

    if (
      isWaterBlock(water) &&
      above &&
      (above.typeId === "minecraft:air" || above.typeId === "aquacraft:wave_surface") &&
      fromY > waterY + 0.05 &&
      toY <= waterY + 1.15
    ) {
      return waterY;
    }
  }

  return undefined;
}

function detectImpacts() {
  for (const player of world.getAllPlayers()) {
    let velocity;
    try {
      velocity = player.getVelocity();
    } catch {
      continue;
    }

    const position = player.location;
    const old = previousStates.get(player.id);
    const cooldownUntil = impactCooldowns.get(player.id) ?? 0;

    if (
      old &&
      system.currentTick >= cooldownUntil &&
      old.y > position.y &&
      old.velocityY <= -MIN_IMPACT_SPEED
    ) {
      const surfaceY = findCrossedWaterSurface(
        player.dimension,
        position.x,
        old.y,
        position.y,
        position.z
      );

      if (surfaceY !== undefined) {
        const impactSpeed = Math.abs(old.velocityY);
        const strength = clamp(
          (impactSpeed - MIN_IMPACT_SPEED) /
            (MAX_IMPACT_SPEED - MIN_IMPACT_SPEED),
          0,
          1
        );

        waveEngine.addImpact(
          player.dimension.id,
          position.x,
          surfaceY,
          position.z,
          strength,
          system.currentTick
        );
        applyGentlePush(
          player.dimension,
          { x: position.x, y: surfaceY + 1, z: position.z },
          strength,
          player
        );
        impactCooldowns.set(player.id, system.currentTick + COOLDOWN_TICKS);
      }
    }

    previousStates.set(player.id, {
      y: position.y,
      velocityY: velocity.y
    });
  }
}

function applyWaveCells(cells) {
  const current = new Map();

  for (const cell of cells.values()) {
    let dimension;
    try {
      dimension = world.getDimension(cell.dimensionId);
    } catch {
      continue;
    }

    const waterY = findWaterSurface(dimension, cell.x + 0.5, cell.y, cell.z + 0.5);
    if (waterY === undefined) continue;

    const overlayY = waterY + 1;
    const block = getBlock(dimension, cell.x, overlayY, cell.z);
    if (!block || (
      block.typeId !== "minecraft:air" &&
      block.typeId !== "aquacraft:wave_surface"
    )) continue;

    const key = cell.dimensionId + ":" + cell.x + ":" + overlayY + ":" + cell.z;
    current.set(key, {
      dimension,
      x: cell.x,
      y: overlayY,
      z: cell.z,
      heightStep: cell.heightStep
    });

    const previous = placedOverlays.get(key);
    if (previous && previous.heightStep === cell.heightStep &&
        block.typeId === "aquacraft:wave_surface") {
      continue;
    }

    try {
      const permutation = BlockPermutation.resolve("aquacraft:wave_surface", {
        "aquacraft:height": cell.heightStep
      });
      block.setPermutation(permutation);
    } catch {
      // Se o bloco customizado não estiver ativo, não altera o mundo.
    }
  }

  for (const [key, old] of placedOverlays) {
    if (current.has(key)) continue;
    const block = getBlock(old.dimension, old.x, old.y, old.z);
    if (block && block.typeId === "aquacraft:wave_surface") {
      try {
        block.setType("minecraft:air");
      } catch {
        // Bloco pode ter sido descarregado ou substituído.
      }
    }
  }

  placedOverlays.clear();
  for (const [key, value] of current) placedOverlays.set(key, value);
}

system.runInterval(() => {
  detectImpacts();
  const cells = waveEngine.update(system.currentTick);
  applyWaveCells(cells);
}, UPDATE_EVERY_TICKS);
