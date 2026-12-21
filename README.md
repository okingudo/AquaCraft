# AquaCraft 🌊

Addon experimental de simulação de água para Minecraft Bedrock.

## Protótipo 0.2

- Detecta a entrada de jogadores na água.
- Estima a intensidade pelo movimento vertical anterior ao impacto.
- Evita contar o mesmo mergulho repetidamente com um cooldown.
- Calcula uma onda que se propaga radialmente por uma grade de posições X/Z.
- Cada célula recebe uma altura discreta de 0 a 4; o nível 2 é neutro.
- Não usa partículas nem envia mensagens de depuração ao chat.
- Aplica um impulso pequeno e experimental a jogadores/barcos próximos.

## Limitação visual atual

A grade calcula a altura de cada posição, mas ainda não modifica a superfície visível. A água vanilla não expõe uma propriedade de altura individual que a Script API possa alterar. O próximo passo é conectar `heightStep` a um bloco visual personalizado, posicionado como uma camada de superfície. Isso precisa ser testado para garantir que não atrapalhe a natação nem o fluxo normal da água.

## Estrutura

- `manifest.json`: manifesto do Behavior Pack.
- `scripts/main.js`: detecção de impacto e interação com entidades.
- `scripts/wave-engine.js`: propagação e cálculo das alturas por posição.

## Teste

1. Ative o Behavior Pack em uma cópia do mundo.
2. Entre na água com um salto baixo e depois com um salto mais alto.
3. Confirme que não aparecem mensagens no chat.
4. Teste com um barco e outro jogador por perto.

## Próximas etapas

1. Confirmar carregamento da versão da Script API no Bedrock do dispositivo.
2. Criar o bloco visual de superfície com estados de altura.
3. Aplicar e restaurar as células sem substituir a água original.
4. Medir desempenho em áreas maiores.
