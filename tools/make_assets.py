#!/usr/bin/env python3
"""Gera assets/print.png e assets/demo.gif (820x460) do ARA 613.

Cena: rolodex de mesa à esquerda (tambor com o cartão da frente) e
prancheta de follow-ups à direita. No GIF o tambor gira e cada um dos
8 cartões fictícios da demo passa pela frente.
Dados reais da demo: funil 2/2/2/1/1, R$ 33.100,00 em aberto,
3 follow-ups vencidos e 1 para hoje (2026-12-15).
"""
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

RAIZ = Path(__file__).resolve().parent.parent
L, A = 820, 460

CARTOES = [  # (nome, empresa, estágio, valor) — demo real
    ("Marina Duarte", "Padaria Trigo Real", "proposta", "R$ 12.000,00"),
    ("Paulo Serra", "Oficina Serra", "conversa", "R$ 4.500,00"),
    ("Bia Lemos", "Floricultura Bia", "novo", "R$ 1.800,00"),
    ("Caio Melo", "Melo Contábil", "cliente", "R$ 24.000,00"),
    ("Lia Prado", "Studio Lia", "proposta", "R$ 8.600,00"),
    ("Theo Ramos", "Ramos Bike", "perdido", "R$ 3.000,00"),
    ("Rafa Nunes", "Café Rafa", "conversa", "R$ 6.200,00"),
    ("Marina D.", "Padaria Trigo Real", "novo", "—"),
]
CORES = {"novo": (201, 162, 39), "conversa": (122, 158, 126),
         "proposta": (46, 125, 91), "cliente": (49, 85, 110), "perdido": (179, 84, 63)}
FUNIL = [("novo", 2, "R$ 1.800,00", 1800), ("conversa", 2, "R$ 10.700,00", 10700),
         ("proposta", 2, "R$ 20.600,00", 20600), ("cliente", 1, "R$ 24.000,00", 24000),
         ("perdido", 1, "R$ 3.000,00", 3000)]
FOLLOW = [("Lia Prado — vencido há 5d", (179, 84, 63)),
          ("Marina Duarte — vencido há 3d", (179, 84, 63)),
          ("Rafa Nunes — vencido há 1d", (179, 84, 63)),
          ("Paulo Serra — é hoje", (46, 125, 91))]


def fonte(tamanho, negrito=False):
    nomes = [
        "/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf" if negrito
        else "/usr/share/fonts/truetype/dejavu/DejaVuSerif.ttf",
        "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf" if negrito
        else "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
    ]
    for nome in nomes:
        try:
            return ImageFont.truetype(nome, tamanho)
        except OSError:
            continue
    return ImageFont.load_default()


def cartao(img, centro_x, centro_y, largura, altura, dados, angulo=0):
    nome, empresa, estagio, valor = dados
    camada = Image.new("RGBA", (largura + 40, altura + 40), (0, 0, 0, 0))
    d = ImageDraw.Draw(camada)
    x0, y0 = 20, 20
    d.rounded_rectangle([x0, y0, x0 + largura, y0 + altura], 6,
                        fill=(255, 253, 242, 255), outline=(203, 191, 160, 255), width=2)
    for y in range(y0 + 62, y0 + altura - 8, 24):
        d.line([(x0 + 10, y), (x0 + largura - 10, y)], fill=(233, 226, 203, 255), width=1)
    for cx in (x0 + 52, x0 + largura - 52):
        d.ellipse([cx - 11, y0 - 14, cx + 11, y0 + 8], outline=(154, 154, 154, 255), width=4)
    d.text((x0 + 18, y0 + 16), nome, font=fonte(21, True), fill=(51, 48, 42, 255))
    d.text((x0 + 18, y0 + 42), empresa, font=fonte(14), fill=(107, 98, 80, 255))
    cor = CORES[estagio] + (255,)
    d.rounded_rectangle([x0 + 18, y0 + 70, x0 + 18 + d.textlength(estagio, font=fonte(15)) + 22, y0 + 96],
                        4, outline=cor, width=2)
    d.text((x0 + 29, y0 + 83), estagio, font=fonte(15), fill=cor, anchor="lm")
    d.text((x0 + largura - 18, y0 + 83), valor, font=fonte(15, True),
           fill=(51, 48, 42, 255), anchor="rm")
    if angulo:
        camada = camada.rotate(angulo, expand=True, resample=Image.BICUBIC)
    img.paste(camada, (centro_x - camada.width // 2, centro_y - camada.height // 2), camada)


def cena(frente, giro=0):
    img = Image.new("RGB", (L, A), (74, 66, 56))
    d = ImageDraw.Draw(img)
    for y in range(0, A, 70):
        d.line([(0, y), (L, y)], fill=(68, 60, 51), width=3)
    d.text((L // 2, 26), "Rolodex · CRM Leve", font=fonte(27, True),
           fill=(244, 236, 217), anchor="mm")
    d.text((L // 2, 54), "ARA 613 — clientes, conversas e follow-ups na sua mesa",
           font=fonte(15), fill=(230, 220, 194), anchor="mm")

    # Base do rolodex + tambor
    d.rounded_rectangle([36, 84, 452, 428], 16, fill=(93, 86, 72), outline=(55, 50, 42), width=4)
    d.line([(62, 250), (426, 250)], fill=(160, 160, 160), width=8)
    anterior = CARTOES[(frente - 1) % len(CARTOES)]
    proximo = CARTOES[(frente + 1) % len(CARTOES)]
    cartao(img, 244, 196, 300, 150, anterior, angulo=7)
    cartao(img, 244, 310, 300, 150, proximo, angulo=-7)
    cartao(img, 244, 250 - giro, 330, 172, CARTOES[frente], angulo=giro / 6)
    d = ImageDraw.Draw(img)
    for cx, simbolo in ((150, "‹"), (338, "›")):
        d.ellipse([cx - 26, 368, cx + 26, 420], fill=(247, 241, 222), outline=(55, 50, 42), width=3)
        d.text((cx, 394), simbolo, font=fonte(30, True), fill=(51, 48, 42), anchor="mm")
    d.text((244, 394), f"cartão {frente + 1} de 8", font=fonte(15),
           fill=(244, 236, 217), anchor="mm")

    # Prancheta de funil + follow-ups
    d.rounded_rectangle([478, 84, 784, 428], 6, fill=(244, 236, 217))
    d.rectangle([478, 84, 784, 100], fill=(138, 106, 68))
    d.text((498, 122), "Funil e follow-ups", font=fonte(19, True), fill=(51, 48, 42))
    d.text((498, 146), "rolodex em 2026-12-15 · simulação local", font=fonte(12),
           fill=(107, 98, 80))
    for i, (estagio, n, rotulo, valor) in enumerate(FUNIL):
        y = 168 + i * 30
        d.text((498, y + 8), f"{estagio} ({n})", font=fonte(13), fill=(51, 48, 42), anchor="lm")
        d.rounded_rectangle([592, y, 692, y + 16], 3, fill=(228, 217, 189))
        d.rounded_rectangle([592, y, 592 + max(12, valor / 24000 * 100), y + 16], 3, fill=CORES[estagio])
        d.text((700, y + 8), rotulo, font=fonte(12), fill=(51, 48, 42), anchor="lm")
    d.text((498, 330), "Em aberto: R$ 33.100,00", font=fonte(15, True), fill=(46, 125, 91))
    for i, (texto, cor) in enumerate(FOLLOW):
        y = 352 + i * 19
        d.rectangle([498, y, 504, y + 15], fill=cor)
        d.text((512, y + 7), texto, font=fonte(13), fill=(51, 48, 42), anchor="lm")
    return img


def main():
    assets = RAIZ / "assets"
    assets.mkdir(exist_ok=True)
    cena(0).save(assets / "print.png")
    # Cada cartão na frente, com um quadro de giro entre um e outro.
    quadros = []
    duracoes = []
    for i in range(len(CARTOES)):
        quadros.append(cena(i)); duracoes.append(650)
        if i < 4:  # quadro de giro nas primeiras trocas
            quadros.append(cena(i, giro=36)); duracoes.append(300)
    quadros.append(cena(0)); duracoes.append(1200)
    quadros[0].save(assets / "demo.gif", save_all=True, append_images=quadros[1:],
                    duration=duracoes, loop=0)
    print(f"print.png e demo.gif ({len(quadros)} quadros) em {assets}")


if __name__ == "__main__":
    main()
