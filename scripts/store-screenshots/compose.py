"""Ham ekran görüntülerini (capture.cjs) başlıklı mağaza görsellerine çevirir, Play tanıtım görselini üretir.

Kullanım: python scripts/store-screenshots/compose.py <ham klasör>
Çıktı:
  store/screenshots/{ios,play}/{tr,en}/N.jpg
    ios : 1290×2796 (App Store 6,7"/6,9")
    play: 1080×1920 (Google Play telefon)
  store/feature-graphic-{tr,en}.png (1024×500, Play tanıtım görseli)
Zemin, simgedeki altın güneş ışınları. Başlıklar Nunito (piksel fontta ₺ yok).
"""
import math
import os
import sys

from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
FONTS = os.path.join(ROOT, 'node_modules/@expo-google-fonts')
BLACK = os.path.join(FONTS, 'nunito/900Black/Nunito_900Black.ttf')
BOLD = os.path.join(FONTS, 'nunito/700Bold/Nunito_700Bold.ttf')
PIXEL = os.path.join(FONTS, 'pixelify-sans/700Bold/PixelifySans_700Bold.ttf')

INK = (43, 29, 22)
GOLD = (246, 215, 122)
RAY = (239, 194, 79)

CAPTIONS = {
    'tr': {
        '1-morning': ('Sabah mal topla', 'Satıcı malın değerini bilmez'),
        '2-haggle': ('Hazineyi bul', '45₺\'lik saate 2.845₺ teklif!'),
        '3-auction': ('Depo müzayedesi', 'İçini görmeden al, şansını dene'),
        '4-regular': ('Pazarlık et', 'Teyzeler, öğrenciler, fenomenler'),
        '5-progress': ('Tezgahtan dükkana', 'Büyü, kendi mağazanı aç'),
        '6-shop': ('Antika mağazası', 'Koleksiyoncular kapında'),
    },
    'en': {
        '1-morning': ('Source goods at dawn', "Sellers don't know what it's worth"),
        '2-haggle': ('Find the treasure', 'Bought for 45₺, offered 2,845₺!'),
        '3-auction': ('Storage auctions', 'Bid blind, test your luck'),
        '4-regular': ('Haggle hard', 'Aunties, students, influencers'),
        '5-progress': ('From stall to shop', 'Grow into an antique store'),
        '6-shop': ('Run an antique store', 'Collectors at your door'),
    },
}
TITLES = {'tr': ('Eskici: Hurdadan Hazineye', 'Çöpten hazine çıkar!'), 'en': ('Junk to Treasure', 'Turn junk into treasure!')}
SIZES = {'ios': (1290, 2796), 'play': (1080, 1920)}


def sunburst(w, h, cell):
    """Simgedeki piksel güneş ışınları: kaba ızgarada açıya göre iki ton."""
    img = Image.new('RGB', (w, h), GOLD)
    d = ImageDraw.Draw(img)
    cx, cy = w / 2, h * 0.42
    for gy in range(0, h, cell):
        for gx in range(0, w, cell):
            a = math.atan2(gy + cell / 2 - cy, gx + cell / 2 - cx)
            if int((a + math.pi) / (2 * math.pi) * 24) % 2 == 0:
                d.rectangle((gx, gy, gx + cell - 1, gy + cell - 1), fill=RAY)
    return img


def framed(img, border):
    """Koyu konturlu, alttan kalın gölgeli kutu (oyundaki kart dili)."""
    w, h = img.size
    out = Image.new('RGB', (w + border * 2, h + border * 4), INK)
    out.paste(img, (border, border))
    return out


def centered(d, text, font, y, w, fill):
    tw = d.textlength(text, font=font)
    d.text(((w - tw) / 2, y), text, font=font, fill=fill)


def compose(raw, title, sub, size):
    W, H = size
    k = W / 1290
    canvas = sunburst(W, H, max(24, int(48 * k)))
    d = ImageDraw.Draw(canvas)
    f1 = ImageFont.truetype(BLACK, int(104 * k))
    f2 = ImageFont.truetype(BOLD, int(54 * k))
    centered(d, title, f1, int(120 * k), W, INK)
    centered(d, sub, f2, int(260 * k), W, INK)
    shot = Image.open(raw).convert('RGB')
    top = int(400 * k)
    avail_h = H - top - int(60 * k)
    scale = min((W * 0.84) / shot.width, avail_h / shot.height)
    shot = shot.resize((int(shot.width * scale), int(shot.height * scale)), Image.LANCZOS)
    box = framed(shot, max(4, int(8 * k)))
    canvas.paste(box, ((W - box.width) // 2, top))
    return canvas


def feature(scene, lang):
    W, H = 1024, 500
    canvas = sunburst(W, H, 20)
    d = ImageDraw.Draw(canvas)
    title, sub = TITLES[lang]
    img = Image.open(scene).convert('RGB')
    s = 360 / img.height
    img = img.resize((int(img.width * s), 360), Image.LANCZOS)
    box = framed(img, 6)
    canvas.paste(box, (W - box.width - 32, (H - box.height) // 2))
    left = W - box.width - 32
    # "Eskici: Hurdadan Hazineye" iki nokta üst üsteden bölünür; yoksa son kelime alt satıra
    if ':' in title:
        head, tail = title.split(':', 1)
        lines = [head + ':', tail.strip()]
    else:
        words = title.split(' ')
        lines = [' '.join(words[:-1]), words[-1]] if len(words) > 1 else [title]
    # başlık sol alana sığana kadar küçült
    size = 72
    while size > 30 and max(d.textlength(l, font=ImageFont.truetype(PIXEL, size)) for l in lines) > left - 48:
        size -= 2
    fp = ImageFont.truetype(PIXEL, size)
    fs = ImageFont.truetype(BLACK, max(22, int(size * 0.42)))
    while d.textlength(sub, font=fs) > left - 36:
        fs = ImageFont.truetype(BLACK, fs.size - 1)
    y = H // 2 - size - 30
    for line in lines:
        centered_x = (left - d.textlength(line, font=fp)) / 2
        d.text((centered_x, y), line, font=fp, fill=INK)
        y += int(size * 1.1)
    d.text(((left - d.textlength(sub, font=fs)) / 2, y + 16), sub, font=fs, fill=INK)
    return canvas


def main():
    raw = sys.argv[1]
    for lang, caps in CAPTIONS.items():
        for i, (scene, (title, sub)) in enumerate(caps.items(), 1):
            for kind, size in SIZES.items():
                out = os.path.join(ROOT, 'store', 'screenshots', kind, lang)
                os.makedirs(out, exist_ok=True)
                compose(os.path.join(raw, f'{lang}-{scene}.png'), title, sub, size).save(
                    os.path.join(out, f'{i}.jpg'), quality=92
                )
        scene = os.path.join(raw, 'scene-shop.png')
        if os.path.exists(scene):
            feature(scene, lang).save(os.path.join(ROOT, 'store', f'feature-graphic-{lang}.png'))
    print('tamam')


if __name__ == '__main__':
    main()
