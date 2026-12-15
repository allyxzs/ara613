import assert from "node:assert/strict";
import { createServer } from "node:http";
import test from "node:test";
import { criarServidor } from "../src/servidor.ts";
import { executar, sincronizar } from "../src/main.ts";
import { CONTATOS_DEMO } from "../src/demo.ts";

async function comServidor(fn: (base: string) => Promise<void>): Promise<void> {
  const servidor = criarServidor();
  await new Promise<void>((resolve) => servidor.listen(0, "127.0.0.1", resolve));
  const endereco = servidor.address();
  assert.ok(endereco && typeof endereco === "object");
  try {
    await fn(`http://127.0.0.1:${endereco.port}`);
  } finally {
    servidor.close();
  }
}

test("rotas do rolodex: página, health, demo, buscar, analisar", async () => {
  await comServidor(async (base) => {
    const pagina = await (await fetch(base + "/")).text();
    assert.ok(pagina.includes("rolodex") && pagina.includes("tambor"));

    const health = await (await fetch(base + "/api/health")).json() as any;
    assert.equal(health.ok, true);
    assert.equal(health.agente, "ara613");

    const demo = await (await fetch(base + "/api/demo")).json() as any;
    assert.equal(demo.total, 8);
    assert.equal(demo.valorEmAberto, 33100);
    assert.equal(demo.vencidos, 3);

    const busca = await (await fetch(base + "/api/buscar?termo=padaria")).json() as any;
    assert.deepEqual(busca.encontrados, ["Marina Duarte", "Marina D."]);

    const analise = await (await fetch(base + "/api/analisar", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        hoje: "2026-12-15",
        contatos: [{ nome: "Ana", estagio: "proposta", valor: 1000, proximoFollowUp: "2026-12-14" }],
      }),
    })).json() as any;
    assert.equal(analise.valorEmAberto, 1000);
    assert.equal(analise.vencidos, 1);

    const quebrado = await fetch(base + "/api/analisar", { method: "POST", body: "{quebrado" });
    assert.equal(quebrado.status, 400);

    const naoExiste = await fetch(base + "/nada");
    assert.equal(naoExiste.status, 404);
  });
});

test("sincronizar só para o destino indicado (servidor local de teste)", async () => {
  let recebido = "";
  let autorizacao = "";
  const destino = createServer((req, res) => {
    autorizacao = req.headers.authorization ?? "";
    req.on("data", (p) => { recebido += p; });
    req.on("end", () => { res.writeHead(201); res.end("{}"); });
  });
  await new Promise<void>((resolve) => destino.listen(0, "127.0.0.1", resolve));
  const endereco = destino.address();
  assert.ok(endereco && typeof endereco === "object");
  try {
    const status = await sincronizar(
      `http://127.0.0.1:${endereco.port}/hook`, "token-de-teste-1234", CONTATOS_DEMO);
    assert.equal(status, 201);
    assert.equal(autorizacao, "Bearer token-de-teste-1234");
    assert.ok(recebido.includes("Marina Duarte"));
  } finally {
    destino.close();
  }
});

test("CLI: sincronizar sem --url recusa; comando desconhecido falha", async () => {
  assert.equal(await executar(["sincronizar", "exemplo/contatos.json"]), 1);
  assert.equal(await executar(["comando-que-nao-existe"]), 2);
  assert.equal(await executar(["versao"]), 0);
});
