base=open('/home/user/estourou/index.html').read()
i=base.index('const monstro=i=>');j=base.index('bicho=i=>');k=base.index('\n',j)
monstro=base[i:k]
P=base[base.index("PELE=["):base.index("],",base.index("PELE=["))+1]
open('index.html','w').write(open('modelo.html').read().replace('/*MONSTRO*/','const '+P+';\n'+monstro))
