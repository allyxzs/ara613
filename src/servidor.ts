// servidor.ts — servidor local do ARA 613 (só 127.0.0.1).
// Rotas: GET / (rolodex), GET /api/health, GET /api/demo,
// GET /api/buscar?termo=, POST /api/analisar {contatos, hoje}.
import { createServer, type Server } from "node:http";
import { buscar, resumir, type Contato } from "./crm.ts";
import { CONTATOS_DEMO, HOJE_DEMO, resumoDemo } from "./demo.ts";
import { paginaHTML } from "./pagina.ts";

export const PORTA_PADRAO = 6130;
export const VERSAO = "1.0.0";

function json(res: import("node:http").ServerResponse, status: number, valor: unknown): void {
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
  });
  res.end(JSON.stringify(valor) + "\n");
}

export function criarServidor(): Server {
  return createServer((req, res) => {
    const url = new URL(req.url ?? "/", "http://127.0.0.1");
    if (url.pathname === "/" && req.method === "GET") {
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" });
      res.end(paginaHTML());
      return;
    }
    if (url.pathname === "/api/health" && req.method === "GET") {
      json(res, 200, { ok: true, agente: "ara613", nome: "CRM Leve", versao: VERSAO });
      return;
    }
    if (url.pathname === "/api/demo" && req.method === "GET") {
      json(res, 200, resumoDemo());
      return;
    }
    if (url.pathname === "/api/buscar" && req.method === "GET") {
      const termo = url.searchParams.get("termo") ?? "";
      json(res, 200, { termo, encontrados: buscar(CONTATOS_DEMO, termo).map((c) => c.nome) });
      return;
    }
    if (url.pathname === "/api/analisar") {
      if (req.method !== "POST") {
        json(res, 405, { ok: false, erro: "método não permitido" });
        return;
      }
      let corpo = "";
      req.on("data", (parte) => {
        corpo += parte;
        if (corpo.length > 1_000_000) req.destroy();
      });
      req.on("end", () => {
        try {
          const entrada = JSON.parse(corpo) as { contatos: Contato[]; hoje?: string };
          if (!Array.isArray(entrada.contatos)) throw new Error("campo contatos deve ser uma lista");
          json(res, 200, resumir(entrada.contatos, entrada.hoje ?? HOJE_DEMO));
        } catch (e) {
          json(res, 400, { ok: false, erro: e instanceof Error ? e.message : String(e) });
        }
      });
      return;
    }
    json(res, 404, { ok: false, erro: "rota não encontrada" });
  });
}

export function servir(porta: number = PORTA_PADRAO): Server {
  const servidor = criarServidor();
  servidor.listen(porta, "127.0.0.1", () => {
    console.log(`ARA 613 — CRM Leve em http://127.0.0.1:${porta} (só local, Ctrl+C para parar)`);
  });
  return servidor;
}
