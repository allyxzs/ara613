// crm.ts — núcleo do ARA 613 CRM Leve.
//
// Rolodex local de clientes: contatos com estágio do funil, conversas e
// follow-ups. Tudo determinístico e offline: a "data de hoje" é um
// parâmetro (a demo usa 2026-12-15 fixo). Integração externa só no
// comando "sincronizar", com URL e credencial indicados pelo usuário;
// e-mail/telefone/segredo sempre mascarados na saída de resumo.

export type Estagio = "novo" | "conversa" | "proposta" | "cliente" | "perdido";

export interface Conversa {
  data: string; // AAAA-MM-DD
  canal: string;
  texto: string;
}

export interface Contato {
  nome: string;
  empresa?: string;
  email?: string;
  telefone?: string;
  estagio: Estagio;
  valor?: number; // valor potencial em R$
  ultimoContato?: string; // AAAA-MM-DD
  proximoFollowUp?: string; // AAAA-MM-DD
  tags?: string[];
  conversas?: Conversa[];
}

export const ESTAGIOS: Estagio[] = ["novo", "conversa", "proposta", "cliente", "perdido"];

const PESO_ESTAGIO: Record<Estagio, number> = {
  novo: 1, conversa: 2, proposta: 4, cliente: 3, perdido: 0,
};

export function diasEntre(de: string, ate: string): number {
  const a = Date.parse(de + "T00:00:00Z");
  const b = Date.parse(ate + "T00:00:00Z");
  if (Number.isNaN(a) || Number.isNaN(b)) throw new Error(`data inválida: ${de} / ${ate}`);
  return Math.round((b - a) / 86_400_000);
}

function dataValida(s: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s + "T00:00:00Z"));
}

/** Confere a lista de contatos; devolve os problemas (vazio = tudo certo). */
export function validarContatos(contatos: Contato[]): string[] {
  const problemas: string[] = [];
  contatos.forEach((c, i) => {
    const rotulo = c.nome?.trim() ? c.nome : `contato ${i + 1}`;
    if (!c.nome?.trim()) problemas.push(`contato ${i + 1}: sem nome`);
    if (!ESTAGIOS.includes(c.estagio)) problemas.push(`${rotulo}: estágio desconhecido "${c.estagio}"`);
    if (c.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c.email))
      problemas.push(`${rotulo}: e-mail inválido`);
    if (c.valor !== undefined && (typeof c.valor !== "number" || c.valor < 0))
      problemas.push(`${rotulo}: valor inválido`);
    for (const campo of ["ultimoContato", "proximoFollowUp"] as const) {
      if (c[campo] && !dataValida(c[campo]!)) problemas.push(`${rotulo}: ${campo} fora do formato AAAA-MM-DD`);
    }
    for (const conversa of c.conversas ?? []) {
      if (!dataValida(conversa.data)) problemas.push(`${rotulo}: conversa com data inválida`);
    }
  });
  return problemas;
}

export interface LinhaFunil {
  estagio: Estagio;
  contatos: number;
  valor: number;
}

export function funil(contatos: Contato[]): LinhaFunil[] {
  return ESTAGIOS.map((estagio) => {
    const doEstagio = contatos.filter((c) => c.estagio === estagio);
    return {
      estagio,
      contatos: doEstagio.length,
      valor: doEstagio.reduce((soma, c) => soma + (c.valor ?? 0), 0),
    };
  });
}

export interface FollowUp {
  nome: string;
  empresa: string;
  estagio: Estagio;
  data: string;
  situacao: "vencido" | "hoje" | "proximo";
  dias: number; // negativo = dias de atraso; 0 = hoje; positivo = faltam
  prioridade: number;
}

/**
 * Prioridade do follow-up: atraso pesa mais, depois estágio avançado e
 * valor potencial. Determinística: mesmos dados, mesma ordem.
 */
export function prioridade(c: Contato, hoje: string): number {
  if (!c.proximoFollowUp) return 0;
  const dias = diasEntre(hoje, c.proximoFollowUp);
  const atraso = Math.max(0, -dias);
  return atraso * 10 + PESO_ESTAGIO[c.estagio] * 5 + Math.min(20, Math.floor((c.valor ?? 0) / 1000));
}

export function followUps(contatos: Contato[], hoje: string): FollowUp[] {
  return contatos
    .filter((c) => c.proximoFollowUp && c.estagio !== "perdido")
    .map((c) => {
      const dias = diasEntre(hoje, c.proximoFollowUp!);
      return {
        nome: c.nome,
        empresa: c.empresa ?? "",
        estagio: c.estagio,
        data: c.proximoFollowUp!,
        situacao: (dias < 0 ? "vencido" : dias === 0 ? "hoje" : "proximo") as FollowUp["situacao"],
        dias,
        prioridade: prioridade(c, hoje),
      };
    })
    .sort((a, b) => b.prioridade - a.prioridade || a.data.localeCompare(b.data) || a.nome.localeCompare(b.nome));
}

/** Busca sem acento/caixa em nome, empresa, tags e conversas. */
export function buscar(contatos: Contato[], termo: string): Contato[] {
  const normalizar = (s: string) =>
    s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const alvo = normalizar(termo.trim());
  if (!alvo) return [];
  return contatos.filter((c) =>
    [c.nome, c.empresa ?? "", ...(c.tags ?? []), ...(c.conversas ?? []).map((v) => v.texto)]
      .some((campo) => normalizar(campo).includes(alvo)),
  );
}

/** Duplicados pelo mesmo e-mail (caixa ignorada) ou telefone (só dígitos). */
export function duplicados(contatos: Contato[]): string[][] {
  const grupos = new Map<string, string[]>();
  for (const c of contatos) {
    const chaves: string[] = [];
    if (c.email) chaves.push("email:" + c.email.toLowerCase());
    const digitos = (c.telefone ?? "").replace(/\D/g, "");
    if (digitos.length >= 8) chaves.push("tel:" + digitos);
    for (const chave of chaves) {
      grupos.set(chave, [...(grupos.get(chave) ?? []), c.nome]);
    }
  }
  return [...grupos.values()].filter((g) => g.length > 1);
}

export function mascararEmail(email: string): string {
  const [local, dominio] = email.split("@");
  if (!local || !dominio) return "•••";
  return local.slice(0, 2) + "•••@" + dominio;
}

export function mascararTelefone(telefone: string): string {
  const digitos = telefone.replace(/\D/g, "");
  if (digitos.length < 4) return "••••";
  return "••••" + digitos.slice(-4);
}

export function mascararSegredo(segredo: string): string {
  return segredo.length <= 4 ? "••••" : "••••" + segredo.slice(-4);
}

export function formatarReais(valor: number): string {
  return "R$ " + valor.toFixed(2).replace(".", ",").replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

const COLUNAS_CSV = ["nome", "empresa", "email", "telefone", "estagio", "valor", "ultimoContato", "proximoFollowUp", "tags"] as const;

function escaparCSV(valor: string): string {
  return /[",\n;]/.test(valor) ? '"' + valor.replace(/"/g, '""') + '"' : valor;
}

export function exportarCSV(contatos: Contato[]): string {
  const linhas = [COLUNAS_CSV.join(",")];
  for (const c of contatos) {
    linhas.push([
      c.nome, c.empresa ?? "", c.email ?? "", c.telefone ?? "", c.estagio,
      c.valor === undefined ? "" : String(c.valor),
      c.ultimoContato ?? "", c.proximoFollowUp ?? "", (c.tags ?? []).join(";"),
    ].map(escaparCSV).join(","));
  }
  return linhas.join("\n") + "\n";
}

/** Parser CSV próprio (aspas, vírgula dentro de aspas, "" escapado). */
export function importarCSV(texto: string): Contato[] {
  const linhas: string[][] = [];
  let campo = "", linha: string[] = [], dentroAspas = false;
  const textoNorm = texto.replace(/\r\n/g, "\n");
  for (let i = 0; i < textoNorm.length; i++) {
    const ch = textoNorm[i];
    if (dentroAspas) {
      if (ch === '"' && textoNorm[i + 1] === '"') { campo += '"'; i++; }
      else if (ch === '"') dentroAspas = false;
      else campo += ch;
    } else if (ch === '"') dentroAspas = true;
    else if (ch === ",") { linha.push(campo); campo = ""; }
    else if (ch === "\n") { linha.push(campo); linhas.push(linha); linha = []; campo = ""; }
    else campo += ch;
  }
  if (campo !== "" || linha.length) { linha.push(campo); linhas.push(linha); }
  const [cabecalho, ...dados] = linhas.filter((l) => l.some((v) => v.trim() !== ""));
  if (!cabecalho) return [];
  const indice = (nome: string) => cabecalho.indexOf(nome);
  return dados.map((valores) => {
    const pegar = (nome: string) => (valores[indice(nome)] ?? "").trim();
    const contato: Contato = {
      nome: pegar("nome"),
      estagio: (pegar("estagio") || "novo") as Estagio,
    };
    if (pegar("empresa")) contato.empresa = pegar("empresa");
    if (pegar("email")) contato.email = pegar("email");
    if (pegar("telefone")) contato.telefone = pegar("telefone");
    if (pegar("valor")) contato.valor = Number(pegar("valor").replace(",", "."));
    if (pegar("ultimoContato")) contato.ultimoContato = pegar("ultimoContato");
    if (pegar("proximoFollowUp")) contato.proximoFollowUp = pegar("proximoFollowUp");
    if (pegar("tags")) contato.tags = pegar("tags").split(";").map((t) => t.trim()).filter(Boolean);
    return contato;
  });
}

export interface Resumo {
  hoje: string;
  total: number;
  funil: LinhaFunil[];
  valorEmAberto: number; // novo+conversa+proposta
  valorClientes: number;
  conversas: number;
  followUps: FollowUp[];
  vencidos: number;
  paraHoje: number;
  duplicados: string[][];
  problemas: string[];
}

export function resumir(contatos: Contato[], hoje: string): Resumo {
  const linhas = funil(contatos);
  const fus = followUps(contatos, hoje);
  const valorDe = (e: Estagio) => linhas.find((l) => l.estagio === e)?.valor ?? 0;
  return {
    hoje,
    total: contatos.length,
    funil: linhas,
    valorEmAberto: valorDe("novo") + valorDe("conversa") + valorDe("proposta"),
    valorClientes: valorDe("cliente"),
    conversas: contatos.reduce((s, c) => s + (c.conversas?.length ?? 0), 0),
    followUps: fus,
    vencidos: fus.filter((f) => f.situacao === "vencido").length,
    paraHoje: fus.filter((f) => f.situacao === "hoje").length,
    duplicados: duplicados(contatos),
    problemas: validarContatos(contatos),
  };
}
