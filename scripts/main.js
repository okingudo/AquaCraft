import { world } from "@minecraft/server";

const GLUE_ITEM = "create_bedrock:mechanical_glue";
const MAX_LINK_DISTANCE = 16;
const selectedAnchors = new Map();
const links = new Map();

function distance(a, b) {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  const dz = a.z - b.z;
  return Math.sqrt(dx * dx + dy * dy + dz * dz);
}

world.afterEvents.playerInteractWithBlock.subscribe((event) => {
  const player = event.player;
  const item = event.beforeItemStack ?? event.itemStack;
  const block = event.block;

  if (!player || !item || item.typeId !== GLUE_ITEM || !block) return;
  if (event.isFirstEvent === false) return;

  const point = {
    x: block.location.x,
    y: block.location.y,
    z: block.location.z,
    dimensionId: player.dimension.id
  };
  const previous = selectedAnchors.get(player.id);

  if (!previous) {
    selectedAnchors.set(player.id, point);
    player.sendMessage("§6[Create] §ePrimeiro bloco selecionado! Agora toque em outro bloco a até 16 blocos.");
    return;
  }

  if (previous.dimensionId !== point.dimensionId) {
    selectedAnchors.delete(player.id);
    player.sendMessage("§c[Create] A conexão precisa estar na mesma dimensão. Toque em um bloco para começar de novo.");
    return;
  }

  const distanceBetween = distance(previous, point);

  if (distanceBetween === 0) {
    selectedAnchors.delete(player.id);
    player.sendMessage("§e[Create] Seleção cancelada.");
    return;
  }

  if (distanceBetween > MAX_LINK_DISTANCE) {
    selectedAnchors.set(player.id, point);
    player.sendMessage("§c[Create] Muito longe! Este bloco virou o novo primeiro ponto.");
    return;
  }

  const id = player.id + ":" + String(world.getAbsoluteTime());
  links.set(id, { a: previous, b: point, owner: player.id });
  selectedAnchors.delete(player.id);
  player.sendMessage("§6[Create] §aConexão de cola registrada entre os dois blocos!");
  player.sendMessage("§7Aviso: por enquanto é só um registro visual/lógico; ainda não movimenta estruturas.");
});

world.afterEvents.playerLeave.subscribe((event) => {
  selectedAnchors.delete(event.playerId);
});

world.afterEvents.playerSpawn.subscribe((event) => {
  if (event.initialSpawn) {
    event.player.sendMessage("§6[Create] §eCola Mecânica: segure a cola e toque em dois blocos para registrar uma conexão (máx. 16 blocos).");
  }
});
