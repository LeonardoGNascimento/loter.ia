@AGENTS.md

# Regras do projeto

## Changelog obrigatório

Sempre que implementar, alterar ou remover uma funcionalidade visível para o usuário,
atualize o changelog em `app/novidades/page.tsx` (array `RELEASES`) na MESMA tarefa:

- Adicione o item na release do dia (data `DD/MM/AAAA`); se não existir release com a
  data de hoje, crie uma nova no TOPO do array, com título curto e um emoji.
- Escreva os itens em português, na linguagem do usuário final (o que ele ganha),
  não em termos técnicos de código.
- Correções de bug relevantes para o usuário também entram; refactors internos,
  ajustes de infra/deploy e mudanças invisíveis não entram.
- Não edite releases antigas — apenas acrescente.
