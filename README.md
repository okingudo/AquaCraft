# AquaCraft 🌊

Addon experimental de simulação de água para Minecraft Bedrock.

## Estado atual — protótipo 0.1

- Detecta a entrada de jogadores na água.
- Usa a velocidade vertical observada antes da entrada para estimar a intensidade do impacto.
- Mantém uma simulação leve de ondas em uma grade de posições X/Z.
- Inclui uma trava temporária para evitar contar o mesmo mergulho várias vezes.
- Não envia mensagens de depuração ao chat.

## Limitações desta versão

A Script API não oferece uma função para mudar diretamente a altura da água vanilla. A grade de ondas ainda é apenas a simulação interna; ela não deforma a superfície visual nesta versão. O próximo passo é testar uma representação visual por blocos/estados personalizados, sem alterar ou substituir a água normal do mundo.

Os impulsos em jogadores e barcos também precisam ser testados no jogo e ajustados com cuidado; entidades e versões diferentes podem responder de formas diferentes.

## Estrutura

- `manifest.json`: identificação do Behavior Pack e dependência da Script API.
- `scripts/main.js`: detecção de impacto, grade de ondas e atualização local.

## Instalação para teste

1. Baixe o repositório como ZIP ou empacote o conteúdo como Behavior Pack.
2. Importe no Minecraft Bedrock.
3. Ative o Behavior Pack no mundo.
4. Se o jogo solicitar, habilite os recursos experimentais necessários para scripts.
5. Teste em um mundo de cópia antes de usar em um mundo importante.

## Próximas etapas

1. Confirmar que o pack carrega na versão Bedrock usada.
2. Ajustar a detecção e a trava de impacto.
3. Testar impulsos leves em jogadores e barcos.
4. Projetar uma superfície de onda visível com blocos personalizados e medir o custo de desempenho.

> Projeto experimental. Ainda não é um shader nem um sistema de física completo.
