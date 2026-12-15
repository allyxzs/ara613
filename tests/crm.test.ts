import assert from "node:assert/strict";
import test from "node:test";
import {
  buscar, diasEntre, duplicados, exportarCSV, formatarReais, importarCSV,
  mascararEmail, mascararSegredo, mascararTelefone, validarContatos,
} from "../src/crm.ts";
import { CONTATOS_DEMO, HOJE_DEMO, relatorioDemo, resumoDemo } from "../src/demo.ts";
import { gerarGrafico } from "../src/grafico.ts";

test("demo: valores fixos do rolodex", () => {
  const r = resumoDemo();
  assert.equal(r.hoje, "2026-12-15");
  assert.equal(r.total, 8);
  assert.equal(r.conversas, 9);
  assert.deepEqual(
    r.funil.map((l) => [l.estagio, l.contatos, l.valor]),
    [
      ["novo", 2, 1800],
      ["conversa", 2, 10700],
      ["proposta", 2, 20600],
      ["cliente", 1, 24000],
      ["perdido", 1, 3000],
    ],
  );
  assert.equal(r.valorEmAberto, 33100);
  assert.equal(r.valorClientes, 24000);
  assert.equal(r.vencidos, 3);
  assert.equal(r.paraHoje, 1);
  assert.deepEqual(r.problemas, []);
});

test("demo: follow-ups ordenados por prioridade, perdido fora", () => {
  const r = resumoDemo();
  assert.deepEqual(
    r.followUps.map((f) => [f.nome, f.situacao, f.prioridade]),
    [
      ["Lia Prado", "vencido", 78],
      ["Marina Duarte", "vencido", 62],
      ["Caio Melo", "proximo", 35],
      ["Rafa Nunes", "vencido", 26],
      ["Paulo Serra", "hoje", 14],
      ["Bia Lemos", "proximo", 6],
    ],
  );
  assert.ok(!r.followUps.some((f) => f.nome === "Theo Ramos"));
});

test("duplicado por e-mail ignorando caixa", () => {
  assert.deepEqual(resumoDemo().duplicados, [["Marina Duarte", "Marina D."]]);
  assert.deepEqual(duplicados([
    { nome: "Ana", estagio: "novo", telefone: "(11) 98765-4321" },
    { nome: "Ana Maria", estagio: "novo", telefone: "11987654321" },
    { nome: "Beto", estagio: "novo", telefone: "(11) 90000-0000" },
  ]), [["Ana", "Ana Maria"]]);
});

test("busca sem acento em nome, empresa, tag e conversa", () => {
  assert.deepEqual(buscar(CONTATOS_DEMO, "padaria").map((c) => c.nome), ["Marina Duarte", "Marina D."]);
  assert.deepEqual(buscar(CONTATOS_DEMO, "indicacao").map((c) => c.nome), ["Bia Lemos"]);
  assert.deepEqual(buscar(CONTATOS_DEMO, "comandAS").map((c) => c.nome), ["Rafa Nunes"]);
  assert.deepEqual(buscar(CONTATOS_DEMO, "   "), []);
  assert.deepEqual(buscar(CONTATOS_DEMO, "inexistente"), []);
});

test("validação aponta estágio, e-mail, valor e datas", () => {
  const problemas = validarContatos([
    { nome: "", estagio: "novo" },
    // @ts-expect-error estágio fora da lista de propósito
    { nome: "Ana", estagio: "quase", email: "ana@@x", valor: -5, proximoFollowUp: "15/12/2026" },
  ]);
  assert.equal(problemas.length, 5);
  assert.ok(problemas.some((p) => p.includes("estágio desconhecido")));
});

test("CSV exporta e importa de volta (aspas e vírgula)", () => {
  const csv = exportarCSV([
    { nome: 'Ana "Aninha" Souza', empresa: "Souza, Filhos & Cia", email: "ana@exemplo.com",
      estagio: "proposta", valor: 1500.5, proximoFollowUp: "2026-12-20", tags: ["varejo", "indicação"] },
    { nome: "Beto", estagio: "novo" },
  ]);
  const volta = importarCSV(csv);
  assert.equal(volta.length, 2);
  assert.equal(volta[0].nome, 'Ana "Aninha" Souza');
  assert.equal(volta[0].empresa, "Souza, Filhos & Cia");
  assert.equal(volta[0].valor, 1500.5);
  assert.deepEqual(volta[0].tags, ["varejo", "indicação"]);
  assert.equal(volta[1].estagio, "novo");
  // Ida e volta da demo preserva o funil.
  const demoVolta = importarCSV(exportarCSV(CONTATOS_DEMO));
  assert.equal(demoVolta.length, 8);
  assert.equal(demoVolta.filter((c) => c.estagio === "proposta").length, 2);
});

test("máscaras e formatação", () => {
  assert.equal(mascararEmail("marina@exemplo.com"), "ma•••@exemplo.com");
  assert.equal(mascararTelefone("(11) 98765-4321"), "••••4321");
  assert.equal(mascararSegredo("token-secreto-9876"), "••••9876");
  assert.equal(mascararSegredo("abc"), "••••");
  assert.equal(formatarReais(33100), "R$ 33.100,00");
  assert.equal(formatarReais(1800), "R$ 1.800,00");
  assert.equal(diasEntre("2026-12-10", "2026-12-15"), 5);
  assert.equal(diasEntre("2026-12-15", "2026-12-10"), -5);
});

test("relatório da demo mascara e traz os placares", () => {
  const texto = relatorioDemo();
  assert.ok(texto.includes("R$ 33.100,00"));
  assert.ok(texto.includes("ma•••@exemplo.com"));
  assert.ok(!texto.includes("marina@exemplo.com"));
  assert.ok(texto.includes("simulação local"));
});

test("gráfico determinístico com o valor em aberto", () => {
  assert.equal(gerarGrafico(), gerarGrafico());
  assert.ok(gerarGrafico().includes("R$ 33.100,00 em aberto"));
});
