# Create Bedrock Edition ⚙️

Projeto experimental de addon de engenharia para Minecraft Bedrock. A proposta é criar máquinas e mecanismos inspirados no estilo de mods de automação, adaptados ao que a Bedrock Script API realmente permite.

## Estado atual

- Repositório renomeado e estrutura inicial identificada.
- A antiga implementação AquaCraft (ondas) ainda está sendo substituída.
- Nenhuma máquina ou sistema de estruturas móveis está pronto nesta versão.

## Plano de desenvolvimento

1. Criar a primeira mecânica: cola para conectar blocos.
2. Desenvolver um protótipo controlado de estruturas móveis, respeitando as limitações da Bedrock.
3. Adicionar componentes mecânicos e fontes de rotação.
4. Testar no Minecraft Bedrock Android, começando pela versão 1.26.60.

## Limitações técnicas

A Bedrock não oferece automaticamente a mesma simulação de contraptions do Create para Java. Cada mecânica será implementada e testada separadamente; recursos que a API não suportar não serão anunciados como funcionais.

## Estrutura

- `manifest.json`: manifesto do Behavior Pack.
- `scripts/`: lógica do addon.
- `resource_pack/`: modelos, texturas e manifesto visual.
- `.github/workflows/build-addon.yml`: empacotamento automático em `.mcaddon`.

## Como obter o addon

Quando uma versão testável for publicada, o arquivo `.mcaddon` ficará disponível nas Releases deste repositório.
