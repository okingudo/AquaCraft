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

world.afterEvents.itemUseOn.subscribe((event) => {
  const player = event.source;
  const item = event.itemStack;
  const block = event.block;
  if (!player || !item || item.typeId !== GLUE_ITEM || !block) return;

  const point = {
    x: block.location.x,
    y: block.location.y,
    z: block.location.z,
    dimensionId: player.dimension.id
  };
  const previous = selectedAnchors.get(player.id);

  if (!previous) {
    selectedAnchors.set(player.id, point);
    player.sendMessage("§6[Create] §ePrimeiro bloco selecionado. Use a cola em outro bloco para conectar.");
    return;
  }

  if (previous.dimensionId !== point.dimensionId) {
    selectedAnchors.delete(player.id);
    player.sendMessage("§c[Create] A conexão precisa estar na mesma dimensão. Selecione novamente.");
    return;
  }

  const distanceBetween = distance(previous, point);
  if (distanceBetween > MAX_LINK_DISTANCE) {
    selectedAnchors.set(player.id, point);
    player.sendMessage("§c[Create] Muito longe! Primeiro ponto atualizado para este bloco.");
    return;
  }

  if (distanceBetween === 0) {
    selectedAnchors.delete(player.id);
    player.sendMessage("§e[Create] Seleção cancelada.");
    return;
  }

  const id = player.id + ":" + String(world.getAbsoluteTime());
  links.set(id, { a: previous, b: point, owner: player.id });
  selectedAnchors.delete(player.id);
  player.sendMessage("§6[Create] §aDois blocos conectados com cola mecânica!");
  player.sendMessage("§7Protótipo: conexão registrada apenas durante esta sessão. Estruturas móveis ainda estão em desenvolvimento.");
});

world.afterEvents.playerLeave.subscribe((event) => {
  selectedAnchors.delete(event.playerId);
});
