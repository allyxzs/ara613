# Changelog

## 1.0.0 — 2026-12-15

- Lançamento do ARA 613 — CRM Leve (TypeScript no Node 22+, zero
  dependências), família 6xx Automação & Integrações.
- Rolodex local de clientes: estágios do funil (novo, conversa,
  proposta, cliente, perdido) com contagem e valor por estágio, valor
  em aberto e em clientes, conversas registradas por cartão.
- Follow-ups vencidos/hoje/próximos com prioridade determinística
  (atraso, estágio e valor), busca sem acento em nome/empresa/tags/
  conversas e detecção de duplicados por e-mail ou telefone.
- Exportação/importação CSV com parser próprio (aspas e vírgulas).
- Integração externa só no comando `sincronizar`, com `--url` indicada
  pelo usuário (https, ou http em localhost) e credencial opcional em
  `ARA613_TOKEN`, sempre mascarada na saída. Demo/testes/CI offline,
  com "hoje" fixo da demo em 2026-12-15.
- Rolodex giratório em `127.0.0.1:6130`: tambor de cartões com
  manivela, busca, funil e prancheta de follow-ups; API JSON com
  health, demo, buscar e analisar. Contatos mascarados no resumo.
- CLI `demo`, `analisar`, `buscar`, `exportar`, `importar`,
  `sincronizar`, `serve`, `grafico`, `versao` e `help`; gráfico SVG
  gerado pelo próprio código.
