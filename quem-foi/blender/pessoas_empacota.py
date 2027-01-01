"""Fecha os arquivos do jogo: python3 pessoas_empacota.py retrato|passos|objeto|mini|envelope|verso|icone|carta k png [saida]  (reduz, realca de leve e comprime dentro do peso combinado)"""
import sys, os; from PIL import Image, ImageFilter
RAIZ = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'img')
def salva(im, f, kb, q0=92):
    for q in range(q0, 30, -3):
        im.save(f, quality=q, method=6, alpha_quality=88)
        if os.path.getsize(f) <= kb * 1024: break
    print(os.path.basename(f), im.size, im.mode, os.path.getsize(f) // 1024, 'KB q', q)
def carta(png, f, kb=45): salva(Image.open(png).convert('RGB').resize((480, 640), Image.LANCZOS).filter(ImageFilter.UnsharpMask(1.1, 45, 2)), f, kb)
def passos(k, pasta, f):
    T = Image.new('RGBA', (1280, 800))
    for l in range(4):
        for q in range(8):
            a = Image.open(f'{pasta}/p{k}_{l}{q}.png').convert('RGBA'); a = a.convert('RGBa').resize((160, 200), Image.LANCZOS).convert('RGBA'); r, g, b, al = a.split(); n = Image.merge('RGB', (r, g, b)).filter(ImageFilter.UnsharpMask(.9, 60, 2)); a = n.convert('RGBA'); a.putalpha(al)
            s = al.filter(ImageFilter.GaussianBlur(1.3)).point(lambda v: min(255, int(v * 1.5 * .5))); h = Image.new('RGBA', a.size, (14, 20, 26, 0)); h.putalpha(s); T.paste(Image.alpha_composite(h, a), (q * 160, l * 200))           # contorno escuro leve: destaca do chao
    salva(T, f, 128, 88)
def nitido(a, r=.9, f=60):
    al = a.getchannel('A'); n = a.convert('RGB').filter(ImageFilter.UnsharpMask(r, f, 2)).convert('RGBA'); n.putalpha(al); return n
def mini(png, f):
    a = nitido(Image.open(png).convert('RGBa').resize((128, 128), Image.LANCZOS).convert('RGBA')); al = a.getchannel('A'); s = al.filter(ImageFilter.GaussianBlur(1.6)).point(lambda v: min(255, int(v * 1.5 * .55))); h = Image.new('RGBA', a.size, (14, 20, 26, 0)); h.putalpha(s); salva(Image.alpha_composite(h, a), f, 12)           # contorno escuro leve
def envelope(png, f): salva(nitido(Image.open(png).convert('RGBa').resize((720, 520), Image.LANCZOS).convert('RGBA'), 1, 40), f, 60)
if __name__ == '__main__':
    m, k, png = sys.argv[1:4]
    if m == 'retrato': carta(png, f'{RAIZ}/pessoas/p{k}.webp')
    elif m == 'passos': passos(k, png, f'{RAIZ}/passos/p{k}.webp')
    elif m == 'objeto': carta(png, f'{RAIZ}/objetos/o{k}.webp')
    elif m == 'mini': mini(png, f'{RAIZ}/objetos/o{k}-p.webp')
    elif m == 'envelope': envelope(png, f'{RAIZ}/{k}.webp')             # k = envelope ou envelope-aberto
    elif m == 'verso': carta(png, f'{RAIZ}/verso.webp')
    elif m == 'icone': Image.open(png).convert('RGB').resize((512, 512), Image.LANCZOS).save(f'{RAIZ}/../icone.png', optimize=True)
    else: carta(png, sys.argv[4])
