# junta tudo em previa.html (versao de um celular so, para o artifact)
import base64,glob,json,re,os
os.chdir(os.path.dirname(os.path.abspath(__file__)))
uri=lambda p,m:'data:%s;base64,%s'%(m,base64.b64encode(open(p,'rb').read()).decode())
arq={p:uri(p,'image/webp') for p in sorted(glob.glob('img/*.webp'))+['tabuleiro.webp']}
t=open('tela.js').read()
for a,b in [("`img/${n}.webp`","ARQ[`img/${n}.webp`]"),('src="tabuleiro.webp"','src="${ARQ[\'tabuleiro.webp\']}"'),("src: 'tabuleiro.webp'","src: ARQ['tabuleiro.webp']"),("fetch('tabuleiro.json').then(r => r.json())","Promise.resolve(ARQ_TAB)")]:
    assert t.count(a)==1,(a,t.count(a)); t=t.replace(a,b)
css=re.sub(r'url\((fontes/[^)]+)\)',lambda m:'url(%s)'%uri(m[1],'font/woff2'),open('tela.css').read())
h=open('index.html').read().replace('?v=2','')
h=re.sub(r'<link rel="(apple-touch-icon|manifest|preload|icon)"[^>]*>\n?','',h)
h=h.replace('<link rel="stylesheet" href="anim.css"><link rel="stylesheet" href="tela.css">','<style>'+open('anim.css').read()+css+'</style>')
J={n:(t if n=='tela' else open(n+'.js').read()) for n in ['motor','som','anim','rede','tela']}
J['anim']=re.sub(r"Anim\.pasta \+ ([^;?:]+?'\.webp')",r"(ARQ['img/' + \1] || '')",J['anim'])
h=re.sub(r'<script src="(\w+)\.js"></script>',lambda m:'<script>'+J[m[1]].replace('</script','<\\/script')+'</script>',h)
h=h.replace('<script>','<script>window.QP_SO_SOLO=1;window.ARQ='+json.dumps(arq)+';window.ARQ_TAB='+open('tabuleiro.json').read()+'</script><script>',1)
open('previa.html','w').write(h);print(len(h)//1024,'KB')
