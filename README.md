# AquaCraft 🌊

Addon experimental de simulação de água para Minecraft Bedrock.

## Protótipo 0.3 — base da superfície variável

- Motor de ondas calcula propagação em posições X/Z.
- Cada posição pode assumir cinco níveis discretos de altura.
- Adicionada a definição do bloco personalizado `aquacraft:wave_surface`.
- Adicionados cinco modelos geométricos de alturas diferentes.
- Separados Behavior Pack e Resource Pack.

## Importante: estado de implementação

Esta atualização adiciona os recursos e modelos-base da superfície variável, mas ainda NÃO faz a água vanilla subir e descer automaticamente. O script ainda precisa colocar/atualizar essas células no mundo e restaurá-las com segurança. Também é necessário validar a textura e a compatibilidade no Minecraft 1.26.60 Android antes de considerar a superfície pronta.

A água vanilla não expõe uma propriedade de altura editável pela Script API. O bloco personalizado é uma representação visual separada, não uma alteração interna do bloco de água.

## Estrutura

- `manifest.json`: Behavior Pack e dependências.
- `blocks/wave_surface.json`: bloco personalizado com cinco estados.
- `scripts/main.js`: detecção de impacto.
- `scripts/wave-engine.js`: simulação da propagação.
- `resource_pack/`: manifesto, mapeamento visual e geometrias da superfície.

## Próximas etapas

1. Testar se BP e RP carregam juntos no Bedrock Android.
2. Ligar as células calculadas ao bloco de superfície sem substituir blocos importantes.
3. Restaurar as posições quando a onda dissipar.
4. Testar água rasa, profunda, correnteza, barcos e jogadores.
5. Otimizar atualizações para evitar lag.
