// main.ts — CLI do ARA 613 CRM Leve.
//
// Integração externa só no comando "sincronizar", com --url indicada
// pelo usuário e credencial na variável ARA613_TOKEN (mascarada na
// saída). Demo, testes e CI nunca tocam a rede.
import { readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import {
  buscar, exportarCSV, formatarReais, importarCSV, mascararEmail,
  mascararSegredo, mascararTelefone, resumir, type Contato,
} from "./crm.ts";
import { HOJE_DEMO, relatorio, relatorioDemo } from "./demo.ts";
import { gerarGrafico } from "./grafico.ts";
import { servir, PORTA_PADRAO, VERSAO } from "./servidor.ts";

export { VERSAO };

const AJUDA = `ARA 613 — CRM Leve ${VERSAO}
O rolodex da escrivaninha: clientes, conversas e follow-ups
girando na sua máquina, sem nuvem.

Uso:
  ./bin/ara613 demo                  rolodex fictício (offline, hoje = ${HOJE_DEMO})
  ./bin/ara613 analisar <contatos.json> [--hoje AAAA-MM-DD]
                                     funil, follow-ups e duplicados dos seus cartões
  ./bin/ara613 buscar <termo> [contatos.json]
                                     procura sem acento em nome/empresa/tags/conversas
  ./bin/ara613 exportar [contatos.json] [saida.csv]
                                     grava os cartões em CSV (padrão: exemplo da demo)
  ./bin/ara613 importar <contatos.csv>
                                     lê um CSV e mostra o resumo do rolodex
  ./bin/ara613 sincronizar <contatos.json> --url https://seu-servico/hook
                                     envia os cartões (JSON) para a URL que VOCÊ
                                     indicar; credencial opcional em ARA613_TOKEN
                                     (nunca impressa, só mascarada)
  ./bin/ara613 serve [--porta ${PORTA_PADRAO}]   rolodex web em http://127.0.0.1:${PORTA_PADRAO}
  ./bin/ara613 grafico [arquivo]     SVG do funil da demo (padrão: imprime)
  ./bin/ara613 versao                mostra a versão
  ./bin/ara613 help                  esta ajuda

Sem --url não há sincronização: todo o resto é 100% local.
`;

function opcao(args: string[], nome: string): string | undefined {
  const i = args.indexOf(nome);
  if (i >= 0 && args[i + 1]) return args[i + 1];
  const prefixo = nome + "=";
  const achado = args.find((a) => a.startsWith(prefixo));
  return achado?.slice(prefixo.length);
}

function posicionais(args: string[]): string[] {
  const resultado: string[] = [];
  for (let i = 0; i < args.length; i++) {
    if (args[i].startsWith("--")) {
      if (!args[i].includes("=")) i++; // pula o valor da opção
    } else resultado.push(args[i]);
  }
  return resultado;
}

function lerContatos(arquivo: string): Contato[] {
  const dados = JSON.parse(readFileSync(arquivo, "utf-8")) as unknown;
  if (!Array.isArray(dados)) throw new Error(`${arquivo}: esperado uma lista JSON de contatos`);
  return dados as Contato[];
}

export async function sincronizar(url: string, token: string, contatos: Contato[]): Promise<number> {
  const resposta = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(contatos),
    signal: AbortSignal.timeout(15_000),
  });
  await resposta.text().catch(() => "");
  return resposta.status;
}

export async function executar(args: string[]): Promise<number> {
  const [comando, ...resto] = args;
  try {
    switch (comando) {
      case undefined:
      case "help":
      case "-h":
      case "--help":
      case "ajuda":
        console.log(AJUDA);
        return 0;
      case "versao":
      case "--version":
      case "-v":
        console.log(`ARA 613 CRM Leve ${VERSAO}`);
        return 0;
      case "demo":
        process.stdout.write(relatorioDemo());
        return 0;
      case "analisar": {
        const [arquivo] = posicionais(resto);
        if (!arquivo) throw new Error("uso: ara613 analisar <contatos.json> [--hoje AAAA-MM-DD]");
        const hoje = opcao(resto, "--hoje") ?? new Date().toISOString().slice(0, 10);
        process.stdout.write(relatorio(resumir(lerContatos(arquivo), hoje)));
        return 0;
      }
      case "buscar": {
        const [termo, arquivo] = posicionais(resto);
        if (!termo) throw new Error("uso: ara613 buscar <termo> [contatos.json]");
        const { CONTATOS_DEMO } = await import("./demo.ts");
        const contatos = arquivo ? lerContatos(arquivo) : CONTATOS_DEMO;
        const achados = buscar(contatos, termo);
        if (!achados.length) {
          console.log(`Nada no rolodex para "${termo}".`);
          return 0;
        }
        for (const c of achados) {
          const contato = c.email ? mascararEmail(c.email)
            : c.telefone ? mascararTelefone(c.telefone) : "sem contato";
          console.log(`${c.nome} (${c.empresa ?? "sem empresa"}) — ${c.estagio}, ${contato}` +
            (c.valor ? `, ${formatarReais(c.valor)}` : ""));
        }
        return 0;
      }
      case "exportar": {
        const [arquivo, saida] = posicionais(resto);
        const { CONTATOS_DEMO } = await import("./demo.ts");
        const contatos = arquivo ? lerContatos(arquivo) : CONTATOS_DEMO;
        const csv = exportarCSV(contatos);
        if (saida) {
          writeFileSync(saida, csv);
          console.log(`CSV gravado em ${saida} (${contatos.length} cartões).`);
        } else process.stdout.write(csv);
        return 0;
      }
      case "importar": {
        const [arquivo] = posicionais(resto);
        if (!arquivo) throw new Error("uso: ara613 importar <contatos.csv>");
        const contatos = importarCSV(readFileSync(arquivo, "utf-8"));
        const hoje = opcao(resto, "--hoje") ?? new Date().toISOString().slice(0, 10);
        process.stdout.write(relatorio(resumir(contatos, hoje)));
        return 0;
      }
      case "sincronizar": {
        const [arquivo] = posicionais(resto);
        const url = opcao(resto, "--url");
        if (!arquivo) throw new Error("uso: ara613 sincronizar <contatos.json> --url https://seu-servico/hook");
        if (!url) throw new Error("sem --url não há sincronização: indique explicitamente o destino (o resto é local)");
        if (!url.startsWith("https://") && !url.startsWith("http://127.0.0.1") && !url.startsWith("http://localhost"))
          throw new Error("a URL deve ser https:// (http só para localhost)");
        const contatos = lerContatos(arquivo);
        const token = process.env.ARA613_TOKEN ?? "";
        const credencial = token ? `credencial ${mascararSegredo(token)}` : "sem credencial";
        console.log(`sincronizando ${contatos.length} cartões para ${url} (${credencial})…`);
        const status = await sincronizar(url, token, contatos);
        console.log(`resposta do serviço: HTTP ${status}`);
        return status >= 200 && status < 300 ? 0 : 1;
      }
      case "grafico": {
        const [arquivo] = posicionais(resto);
        if (arquivo) {
          writeFileSync(arquivo, gerarGrafico());
          console.log(`gráfico gravado em ${arquivo}`);
        } else process.stdout.write(gerarGrafico());
        return 0;
      }
      case "serve":
      case "servir": {
        const portaTexto = opcao(resto, "--porta");
        const porta = portaTexto ? Number(portaTexto) : PORTA_PADRAO;
        if (!Number.isInteger(porta) || porta < 1 || porta > 65535)
          throw new Error(`porta inválida: ${portaTexto}`);
        servir(porta);
        return 0;
      }
      default:
        console.error(`erro: comando desconhecido: ${comando} (tente: ara613 help)`);
        return 2;
    }
  } catch (e) {
    console.error("erro:", e instanceof Error ? e.message : String(e));
    return 1;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  executar(process.argv.slice(2)).then((codigo) => {
    if (codigo !== 0) process.exit(codigo);
  });
}
