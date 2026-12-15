<p align="center">
  <img src="assets/logo.svg" width="180" alt="Rolodex de mesa com cartões presos nas argolas">
</p>

<h1 align="center">ARA 613 — CRM Leve</h1>

<p align="center"><em>Clientes, conversas e follow-ups girando na sua mesa.</em></p>

<p align="center">
  <img src="assets/demo.gif" width="820" alt="O tambor do rolodex girando e cada um dos oito cartões fictícios passando pela frente">
</p>

<p align="center">
  <img src="assets/print.png" width="820" alt="Rolodex com o cartão da Marina Duarte na frente, ao lado da prancheta de funil e follow-ups">
</p>

O **CRM Leve** é um rolodex de clientes que mora **100% na sua
máquina**: cartões com estágio do funil, valor potencial, conversas
registradas e follow-up marcado. Ele mostra o funil com valores, lista
os follow-ups **vencidos, de hoje e próximos** por prioridade, encontra
duplicados e busca sem acento em nome, empresa, tags e conversas — sem
nuvem, sem conta, sem telemetria. TypeScript no Node 22+, zero
dependências. É o agente **613** da família ARA, família 6xx de
Automação & Integrações.

## O rolodex de demonstração

`./bin/ara613 demo` gira oito cartões **fictícios** com “hoje” fixo em
2026-12-15, sempre com os mesmos valores, offline (simulação local):

| Estágio | Cartões | Valor |
|---|---|---|
| novo | 2 | R$ 1.800,00 |
| conversa | 2 | R$ 10.700,00 |
| proposta | 2 | R$ 20.600,00 |
| cliente | 1 | R$ 24.000,00 |
| perdido | 1 | R$ 3.000,00 |

**Valor em aberto: R$ 33.100,00** · em clientes: R$ 24.000,00 · 9
conversas registradas. Follow-ups por prioridade (atraso, estágio e
valor): **Lia Prado** vencido há 5 dias (prioridade 78), **Marina
Duarte** vencido há 3 dias (62), Caio Melo em 5 dias (35), **Rafa
Nunes** vencido há 1 dia (26), **Paulo Serra é hoje** (14) e Bia Lemos
em 3 dias (6) — 3 vencidos, 1 para hoje. O rolodex ainda avisa o
duplicado: *Marina Duarte = Marina D.* (mesmo e-mail). No resumo os
contatos aparecem mascarados (`ma•••@exemplo.com`, `••••4321`).

<p align="center">
  <img src="assets/grafico.svg" width="820" alt="Gráfico de barras do valor do funil da demo por estágio, gerado pelo próprio código">
</p>

## Como rodar

Pré-requisito: Node 22.18+ (type stripping nativo, nada para instalar).

```sh
./bin/ara613 demo        # rolodex fictício, offline
./bin/ara613 serve       # rolodex web em http://127.0.0.1:6130
./bin/ara613 help        # ajuda completa
```

Também dá para usar o `Makefile` (`make test`, `make demo`,
`make check`).

## Com seus clientes de verdade

Os cartões são um JSON simples — veja `exemplo/contatos.json` (os
mesmos da demo):

```sh
./bin/ara613 analisar exemplo/contatos.json --hoje 2026-12-15
./bin/ara613 buscar padaria exemplo/contatos.json
./bin/ara613 exportar exemplo/contatos.json contatos.csv
./bin/ara613 importar contatos.csv
```

Cada cartão: `nome`, `empresa`, `email`, `telefone`, `estagio`
(`novo|conversa|proposta|cliente|perdido`), `valor`, `ultimoContato`,
`proximoFollowUp`, `tags` e `conversas` (`data`, `canal`, `texto`).
A prioridade do follow-up é determinística: dias de atraso × 10 +
peso do estágio × 5 + valor (até 20 pontos). CSV exporta/importa com
parser próprio (aspas e vírgulas dentro de campo funcionam).

## Integração externa (só quando você mandar)

Demo, `analisar`, `buscar`, `exportar` e `importar` são locais. Para
sincronizar os cartões com um serviço real, indique a URL
explicitamente; a credencial vai na variável de ambiente e **nunca é
impressa** (só mascarada, ex.: `••••1234`):

```sh
ARA613_TOKEN='seu-token' ./bin/ara613 sincronizar contatos.json \
  --url https://seu-servico.exemplo/hook
```

Sem `--url` o comando recusa. A URL precisa ser `https://` (http só em
localhost, para teste). Demo, testes e CI nunca tocam a rede.

## Interface web

`./bin/ara613 serve` sobe o rolodex em **http://127.0.0.1:6130** (só
localhost): tambor de cartões presos nas argolas, manivela para girar
(‹ ›), busca no rolodex e, ao lado, a prancheta com o funil em barras
e os follow-ups por prioridade.

## API JSON local

| Rota | O que devolve |
|---|---|
| `GET /api/health` | `{"ok":true,"agente":"ara613",…}` |
| `GET /api/demo` | resumo completo da demo (funil, follow-ups, duplicados) |
| `GET /api/buscar?termo=padaria` | nomes encontrados no rolodex da demo |
| `POST /api/analisar` | corpo `{"contatos":[…],"hoje":"AAAA-MM-DD"}` → mesmo resumo |

## Testes

```sh
make test    # node --test tests/*.test.ts
make check   # testes + grafico byte a byte + demo + exemplo
```

Os testes cobrem os valores fixos da demo, a ordem/prioridade dos
follow-ups, duplicados por e-mail/telefone, busca sem acento,
validação, ida e volta do CSV, máscaras, as rotas do servidor, a
sincronização contra um servidor local de teste e a recusa de
sincronizar sem `--url`.

## Privacidade

Local e privado por desenho: nenhum dado sai da máquina sem o comando
`sincronizar` com a sua URL; segredos só via variável de ambiente e
sempre mascarados na saída; nenhum exemplo contém credencial real.

## Licença

MIT — veja [LICENSE](LICENSE). Copyright (c) 2026 allyxzs.
