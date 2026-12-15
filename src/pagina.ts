// pagina.ts — o rolodex giratório do ARA 613.
// Objeto: tambor de rolodex de mesa com cartões presos por argolas,
// manivela lateral para girar, cartão da frente em destaque e a
// prancheta de follow-ups ao lado. Sem CDN, sem fonte externa.
import { CONTATOS_DEMO, HOJE_DEMO } from "./demo.ts";

export function paginaHTML(): string {
  return MODELO
    .replace("__CONTATOS__", JSON.stringify(CONTATOS_DEMO))
    .replace("__HOJE__", HOJE_DEMO);
}

const MODELO = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>ARA 613 — CRM Leve</title>
<style>
  * { box-sizing: border-box; }
  body { margin:0; font-family: Georgia, "Times New Roman", serif; color:#33302a;
    background: repeating-linear-gradient(0deg,#4a4238 0 70px,#443c33 70px 140px);
    min-height:100vh; padding:26px 18px 40px; }
  .escrivaninha { max-width:1060px; margin:0 auto; }
  .placa { text-align:center; color:#f4ecd9; margin-bottom:18px; }
  .placa h1 { margin:0; font-size:34px; font-variant:small-caps; letter-spacing:.5px; }
  .placa p { margin:4px 0 0; font-style:italic; opacity:.92; }
  .mesa { display:grid; grid-template-columns: 1.25fr 1fr; gap:26px; align-items:start; }
  @media (max-width:840px){ .mesa{grid-template-columns:1fr;} }
  /* rolodex */
  .rolodex { background:linear-gradient(180deg,#5d5648,#4c463c); border-radius:16px;
    padding:20px 20px 16px; box-shadow:0 16px 32px rgba(0,0,0,.5), inset 0 0 0 3px #37322a;
    position:relative; }
  .tambor { position:relative; height:250px; perspective:900px; }
  .eixo { position:absolute; left:6%; right:6%; top:50%; height:10px; margin-top:-5px;
    background:linear-gradient(#cfcfcf,#8c8c8c); border-radius:5px; }
  .cartao { position:absolute; left:50%; top:50%; width:330px; max-width:86%; height:196px;
    margin:-98px 0 0 -165px; background:#fffdf2; border-radius:6px; padding:34px 20px 14px;
    box-shadow:0 8px 18px rgba(0,0,0,.35); transition:transform .55s ease, opacity .55s ease;
    background-image:repeating-linear-gradient(#fffdf2 0 25px,#e9e2cb 25px 26px); }
  .cartao::before, .cartao::after { content:""; position:absolute; top:-14px; width:22px; height:34px;
    border:4px solid #9a9a9a; border-radius:12px; background:transparent; }
  .cartao::before { left:52px; } .cartao::after { right:52px; }
  .cartao .nome { font-size:24px; font-weight:bold; }
  .cartao .empresa { font-style:italic; color:#6b6250; margin-bottom:8px; }
  .cartao .linha { font-size:14.5px; margin:3px 0; }
  .selo { display:inline-block; padding:1px 12px; border:2px solid currentColor; border-radius:4px;
    font-variant:small-caps; letter-spacing:1px; transform:rotate(-3deg); font-size:14px; }
  .manivela { display:flex; align-items:center; justify-content:center; gap:18px; margin-top:8px; }
  .manivela button { width:58px; height:58px; border-radius:50%; cursor:pointer; font-size:24px;
    font-family:inherit; color:#33302a; background:radial-gradient(circle at 35% 32%,#f7f1de,#cbbfa0);
    border:3px solid #37322a; box-shadow:0 5px 10px rgba(0,0,0,.4); }
  .manivela button:active { transform:translateY(2px); }
  .posicao { color:#f4ecd9; font-variant:small-caps; letter-spacing:1px; min-width:120px; text-align:center; }
  .busca { display:flex; gap:8px; margin-top:14px; }
  .busca input { flex:1; padding:10px 12px; font-family:inherit; font-size:15px;
    border:1px dashed #b8a67e; border-radius:6px; background:#fffdf2; }
  .busca button { padding:10px 18px; font-family:inherit; font-size:15px; cursor:pointer;
    font-variant:small-caps; letter-spacing:1px; color:#fff8ea;
    background:linear-gradient(#31556e,#27455a); border:3px double #d7e5ee; border-radius:8px; }
  /* prancheta de follow-ups */
  .prancheta { background:#f4ecd9; border-radius:6px; padding:20px 22px;
    box-shadow:0 14px 28px rgba(0,0,0,.45); border-top:16px solid #8a6a44; }
  .prancheta h2 { margin:0 0 4px; font-variant:small-caps; letter-spacing:1px; font-size:21px; }
  .prancheta .sub { font-style:italic; color:#6b6250; font-size:13.5px; margin-bottom:12px; }
  .funil { margin-bottom:16px; }
  .funil .linha-funil { display:grid; grid-template-columns:92px 1fr 96px; gap:8px;
    align-items:center; font-size:14px; margin:5px 0; }
  .funil .trilho { background:#e4d9bd; height:16px; border-radius:3px; overflow:hidden; }
  .funil .barra { height:100%; }
  .follow { border-left:6px solid #c9a227; background:#fffdf2; padding:7px 11px;
    margin:8px 0; font-size:14.5px; box-shadow:0 2px 5px rgba(0,0,0,.15); }
  .follow.vencido { border-left-color:#b3543f; }
  .follow.hoje { border-left-color:#2e7d5b; }
  .follow small { display:block; color:#6b6250; font-style:italic; }
  .nota { text-align:center; color:#e6dcc2; font-size:13px; font-style:italic; margin-top:18px; }
</style>
</head>
<body>
<div class="escrivaninha">
  <div class="placa">
    <h1>Rolodex · CRM Leve</h1>
    <p>ARA 613 — clientes, conversas e follow-ups girando na sua mesa.</p>
  </div>
  <div class="mesa">
    <section class="rolodex" aria-label="Rolodex de clientes">
      <div class="tambor" id="tambor"><div class="eixo"></div></div>
      <div class="manivela">
        <button id="anterior" aria-label="Girar para o cartão anterior">‹</button>
        <span class="posicao" id="posicao"></span>
        <button id="proximo" aria-label="Girar para o próximo cartão">›</button>
      </div>
      <div class="busca">
        <input id="termo" type="search" placeholder="Buscar no rolodex (nome, empresa, conversa…)">
        <button id="buscar">Buscar</button>
      </div>
    </section>
    <section class="prancheta" aria-label="Funil e follow-ups">
      <h2>Funil e follow-ups</h2>
      <div class="sub" id="resumo-sub">simulação local com cartões fictícios · nada sai da máquina</div>
      <div class="funil" id="funil"></div>
      <div id="followups"></div>
    </section>
  </div>
  <p class="nota">E-mails e telefones aparecem mascarados no resumo. Sincronizar com um serviço
  real só pelo comando <code>sincronizar</code>, com a URL e a credencial que você indicar.</p>
</div>
<script>
const CONTATOS = __CONTATOS__;
const HOJE = "__HOJE__";
const CORES = { novo:"#c9a227", conversa:"#7a9e7e", proposta:"#2e7d5b", cliente:"#31556e", perdido:"#b3543f" };
let atual = 0;
const tambor = document.getElementById('tambor');
const cartoes = CONTATOS.map(c => {
  const el = document.createElement('article');
  el.className = 'cartao';
  const reais = v => 'R$ ' + v.toFixed(2).replace('.', ',').replace(/\\B(?=(\\d{3})+(?!\\d))/g, '.');
  el.innerHTML = '<div class="nome">' + c.nome + '</div>' +
    '<div class="empresa">' + (c.empresa || 'sem empresa') + '</div>' +
    '<div class="linha"><span class="selo" style="color:' + CORES[c.estagio] + '">' + c.estagio + '</span>' +
    (c.valor ? ' · ' + reais(c.valor) : '') + '</div>' +
    '<div class="linha">' + (c.email ? c.email.replace(/^(.{2})[^@]*/, '$1•••') : 'sem e-mail') + '</div>' +
    '<div class="linha">' + (c.proximoFollowUp ? 'follow-up: ' + c.proximoFollowUp : 'sem follow-up marcado') +
    ' · ' + ((c.conversas || []).length) + ' conversa(s)</div>';
  tambor.appendChild(el);
  return el;
});
function girar() {
  cartoes.forEach((el, i) => {
    let delta = i - atual;
    if (delta > CONTATOS.length / 2) delta -= CONTATOS.length;
    if (delta < -CONTATOS.length / 2) delta += CONTATOS.length;
    const angulo = delta * 38;
    el.style.transform = 'rotateX(' + angulo + 'deg) translateZ(' + (delta === 0 ? 60 : -Math.abs(delta) * 46) + 'px) scale(' + (delta === 0 ? 1 : 0.92) + ')';
    el.style.opacity = Math.abs(delta) > 2 ? 0 : (delta === 0 ? 1 : 0.55);
    el.style.zIndex = 10 - Math.abs(delta);
    el.style.pointerEvents = delta === 0 ? 'auto' : 'none';
  });
  document.getElementById('posicao').textContent =
    'cartão ' + (atual + 1) + ' de ' + CONTATOS.length;
}
document.getElementById('proximo').addEventListener('click', () => { atual = (atual + 1) % CONTATOS.length; girar(); });
document.getElementById('anterior').addEventListener('click', () => { atual = (atual - 1 + CONTATOS.length) % CONTATOS.length; girar(); });
document.getElementById('buscar').addEventListener('click', async () => {
  const termo = document.getElementById('termo').value;
  const r = await fetch('/api/buscar?termo=' + encodeURIComponent(termo));
  const dados = await r.json();
  if (dados.encontrados && dados.encontrados.length) {
    atual = CONTATOS.findIndex(c => c.nome === dados.encontrados[0]);
    girar();
    document.getElementById('posicao').textContent =
      dados.encontrados.length + ' encontrado(s): ' + dados.encontrados.join(', ');
  } else {
    document.getElementById('posicao').textContent = 'nada no rolodex para "' + termo + '"';
  }
});
async function carregarResumo() {
  const r = await fetch('/api/demo');
  const d = await r.json();
  const reais = v => 'R$ ' + v.toFixed(2).replace('.', ',').replace(/\\B(?=(\\d{3})+(?!\\d))/g, '.');
  const maximo = Math.max(1, ...d.funil.map(l => l.valor));
  document.getElementById('funil').innerHTML = d.funil.map(l =>
    '<div class="linha-funil"><span>' + l.estagio + ' (' + l.contatos + ')</span>' +
    '<span class="trilho"><span class="barra" style="display:block;width:' + (l.valor / maximo * 100) +
    '%;background:' + CORES[l.estagio] + '"></span></span><span>' + reais(l.valor) + '</span></div>').join('') +
    '<div style="margin-top:8px;font-size:14.5px">Em aberto: <b>' + reais(d.valorEmAberto) +
    '</b> · clientes: <b>' + reais(d.valorClientes) + '</b></div>';
  document.getElementById('followups').innerHTML = d.followUps.map(f =>
    '<div class="follow ' + f.situacao + '"><b>' + f.nome + '</b> — ' + f.estagio +
    '<small>' + f.data + ' · ' + (f.situacao === 'vencido' ? (-f.dias) + ' dia(s) de atraso'
      : f.situacao === 'hoje' ? 'é hoje' : 'faltam ' + f.dias + ' dia(s)') +
    ' · prioridade ' + f.prioridade + '</small></div>').join('');
  document.getElementById('resumo-sub').textContent =
    'rolodex em ' + d.hoje + ' · ' + d.total + ' cartões · ' + d.vencidos +
    ' follow-ups vencidos · ' + d.paraHoje + ' para hoje · simulação local';
}
girar();
carregarResumo();
</script>
</body>
</html>
`;
