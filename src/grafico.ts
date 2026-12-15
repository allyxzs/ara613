// grafico.ts — grafico.svg determinístico gerado pelo próprio código:
// valor do funil da demo por estágio.
import { formatarReais } from "./crm.ts";
import { resumoDemo } from "./demo.ts";

const CORES: Record<string, string> = {
  novo: "#c9a227", conversa: "#7a9e7e", proposta: "#2e7d5b",
  cliente: "#31556e", perdido: "#b3543f",
};

export function gerarGrafico(): string {
  const resumo = resumoDemo();
  const maximo = Math.max(1, ...resumo.funil.map((l) => l.valor));
  const partes: string[] = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="820" height="420" viewBox="0 0 820 420">`,
    `<rect width="820" height="420" fill="#f4ecd9"/>`,
    `<text x="40" y="48" font-family="Georgia,serif" font-size="26" fill="#33302a">ARA 613 — valor do funil da demo por estágio</text>`,
    `<text x="40" y="76" font-family="Georgia,serif" font-size="15" fill="#6b6250">rolodex em ${resumo.hoje} · ${resumo.total} cartões · ${formatarReais(resumo.valorEmAberto)} em aberto</text>`,
  ];
  resumo.funil.forEach((l, i) => {
    const y = 104 + i * 56;
    const largura = (l.valor / maximo) * 420;
    partes.push(
      `<text x="40" y="${y + 22}" font-family="Georgia,serif" font-size="17" fill="#33302a">${l.estagio} (${l.contatos})</text>`,
      `<rect x="200" y="${y}" width="${largura.toFixed(1)}" height="32" rx="4" fill="${CORES[l.estagio]}"/>`,
      `<text x="${(212 + largura).toFixed(1)}" y="${y + 22}" font-family="Georgia,serif" font-size="16" fill="#33302a">${formatarReais(l.valor)}</text>`,
    );
  });
  partes.push(
    `<text x="40" y="400" font-family="Georgia,serif" font-size="13" fill="#6b6250">Gerado pelo comando grafico do próprio agente — determinístico, offline.</text>`,
    `</svg>`,
  );
  return partes.join("\n") + "\n";
}
