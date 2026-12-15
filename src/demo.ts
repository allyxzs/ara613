// demo.ts — demonstração determinística e offline do ARA 613.
// Oito cartões fictícios no rolodex, "hoje" fixo em 2026-12-15.
// Simulação local rotulada: nenhum serviço externo é consultado.
import { formatarReais, mascararEmail, resumir, type Contato, type Resumo } from "./crm.ts";

export const HOJE_DEMO = "2026-12-15";

export const CONTATOS_DEMO: Contato[] = [
  {
    nome: "Marina Duarte", empresa: "Padaria Trigo Real", email: "marina@exemplo.com",
    telefone: "(11) 98765-4321", estagio: "proposta", valor: 12000,
    ultimoContato: "2026-12-09", proximoFollowUp: "2026-12-12", tags: ["varejo"],
    conversas: [
      { data: "2026-12-05", canal: "telefone", texto: "Pediu proposta do cardápio digital." },
      { data: "2026-12-09", canal: "e-mail", texto: "Proposta enviada; aguardando retorno." },
    ],
  },
  {
    nome: "Paulo Serra", empresa: "Oficina Serra", email: "paulo@exemplo.com",
    telefone: "(11) 97654-3210", estagio: "conversa", valor: 4500,
    ultimoContato: "2026-12-11", proximoFollowUp: "2026-12-15", tags: ["serviços"],
    conversas: [{ data: "2026-12-11", canal: "whatsapp", texto: "Quer agendamento online na oficina." }],
  },
  {
    nome: "Bia Lemos", empresa: "Floricultura Bia", email: "bia@exemplo.com",
    estagio: "novo", valor: 1800, ultimoContato: "2026-12-14",
    proximoFollowUp: "2026-12-18", tags: ["varejo", "indicação"],
    conversas: [{ data: "2026-12-14", canal: "presencial", texto: "Indicação da Marina; primeira conversa marcada." }],
  },
  {
    nome: "Caio Melo", empresa: "Melo Contábil", email: "caio@exemplo.com",
    telefone: "(21) 96543-2109", estagio: "cliente", valor: 24000,
    ultimoContato: "2026-12-08", proximoFollowUp: "2026-12-20", tags: ["contrato anual"],
    conversas: [
      { data: "2026-11-20", canal: "reunião", texto: "Contrato anual assinado." },
      { data: "2026-12-08", canal: "e-mail", texto: "Pediu relatório de dezembro." },
    ],
  },
  {
    nome: "Lia Prado", empresa: "Studio Lia", email: "lia@exemplo.com",
    estagio: "proposta", valor: 8600, ultimoContato: "2026-12-03",
    proximoFollowUp: "2026-12-10", tags: ["design"],
    conversas: [{ data: "2026-12-03", canal: "videochamada", texto: "Apresentei a proposta do portfólio." }],
  },
  {
    nome: "Theo Ramos", empresa: "Ramos Bike", email: "theo@exemplo.com",
    estagio: "perdido", valor: 3000, ultimoContato: "2026-11-28", tags: ["varejo"],
    conversas: [{ data: "2026-11-28", canal: "telefone", texto: "Fechou com outro fornecedor." }],
  },
  {
    nome: "Rafa Nunes", empresa: "Café Rafa", email: "rafa@exemplo.com",
    telefone: "(31) 95432-1098", estagio: "conversa", valor: 6200,
    ultimoContato: "2026-12-10", proximoFollowUp: "2026-12-14", tags: ["alimentação"],
    conversas: [{ data: "2026-12-10", canal: "presencial", texto: "Provou o sistema de comandas." }],
  },
  {
    nome: "Marina D.", empresa: "Padaria Trigo Real", email: "MARINA@exemplo.com",
    estagio: "novo", tags: ["importado"],
    conversas: [],
  },
];

export function resumoDemo(): Resumo {
  return resumir(CONTATOS_DEMO, HOJE_DEMO);
}

const ROTULO_SITUACAO = { vencido: "VENCIDO", hoje: "HOJE", proximo: "próximo" } as const;

export function relatorio(resumo: Resumo): string {
  const linhas: string[] = [];
  linhas.push(`Rolodex em ${resumo.hoje}: ${resumo.total} cartões · ${resumo.conversas} conversas registradas`);
  linhas.push("");
  linhas.push("Funil:");
  for (const l of resumo.funil) {
    linhas.push(`  ${l.estagio.padEnd(9)} ${String(l.contatos).padStart(2)} contato(s) · ${formatarReais(l.valor)}`);
  }
  linhas.push(`Valor em aberto (novo+conversa+proposta): ${formatarReais(resumo.valorEmAberto)}`);
  linhas.push(`Valor em clientes: ${formatarReais(resumo.valorClientes)}`);
  linhas.push("");
  linhas.push(`Follow-ups (${resumo.vencidos} vencidos · ${resumo.paraHoje} para hoje), por prioridade:`);
  for (const f of resumo.followUps) {
    const quando = f.situacao === "vencido" ? `${-f.dias} dia(s) de atraso`
      : f.situacao === "hoje" ? "é hoje" : `faltam ${f.dias} dia(s)`;
    linhas.push(`  [${ROTULO_SITUACAO[f.situacao]}] ${f.nome} (${f.empresa || "sem empresa"}) — ${f.estagio}, ${f.data}, ${quando}, prioridade ${f.prioridade}`);
  }
  if (resumo.duplicados.length) {
    linhas.push("");
    for (const grupo of resumo.duplicados) {
      linhas.push(`Possível duplicado no rolodex: ${grupo.join(" = ")} (mesmo e-mail/telefone)`);
    }
  }
  if (resumo.problemas.length) {
    linhas.push("");
    for (const p of resumo.problemas) linhas.push(`Problema: ${p}`);
  }
  return linhas.join("\n") + "\n";
}

export function relatorioDemo(): string {
  const cabecalho =
    "ARA 613 — CRM Leve · demo offline (cartões fictícios, simulação local)\n\n";
  const rodape =
    `\nCartão da frente do rolodex: Marina Duarte, ${mascararEmail("marina@exemplo.com")} (mascarado no resumo).\n` +
    "Nada saiu desta máquina. Para sincronizar com um serviço real, use\n" +
    "\"sincronizar\" com a URL e a credencial que você indicar.\n";
  return cabecalho + relatorio(resumoDemo()) + rodape;
}
