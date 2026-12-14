import re
s=open('dist-art/index.html').read(); i=s.index('<script type="module"'); h=s[:i]
h=re.sub(r'\s*<link rel="(apple-touch-icon|icon|manifest)"[^>]*>','',h)
h=h.replace('<title>Spese</title>','<title>Spese</title>\n<meta name="claude:search" content="App per tenere le spese: si aggiungono con importo, categoria e data, e si vedono in home, calendario e grafici. Stile a vetro con schede 3D in parallasse e monete in profondità. Un expense tracker con budget, ricorrenti ed entrate.">')
s,n=re.subn(r'url\([^()]*cdn\.21st\.dev[^()]*\)[^,;{}]*,','',h+s[i:]); assert n==1
open('spese-artefatto.html','w').write(s)
