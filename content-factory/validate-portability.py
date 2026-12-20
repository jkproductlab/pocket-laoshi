"""Independent bounded-domain oracle, draft arithmetic anchors, not curriculum validation."""
import hashlib,itertools,json,sys
from fractions import Fraction
from pathlib import Path
def check(v,msg):
    if not v: raise ValueError(msg)
def dec(q):
    q=Fraction(q)
    for k in range(4):
        x=q*10**k
        if x.denominator==1:
            if k==0:return str(x.numerator)
            s=str(x.numerator).zfill(k+1)
            return s[:-k]+'.'+s[-k:]
    raise ValueError('decimal')
for id,domain,unit,objective in [
 ('p6-capacity-l-to-ml',itertools.product([0,1,3,6,12],[7,16,45,109,236,423,680,975]),'ml','Provisional SG P6 reverse capacity conversion'),
 ('p6-compound-distance',itertools.product([1,2,4,8],[125,250,375,600,875],[45,180,320,650]),'km','Provisional SG P6 add distances in mixed units'),
 ('th-p3-multiply-subtract',itertools.product(range(8,18),range(4,8),range(3,8)),'number','Provisional TH P3 two-step multiply then subtract (draft anchor arithmetic only)')]:
    f=json.loads((Path(sys.argv[1])/(id+'.json')).read_text());p=f['payload'];domain=set(domain)
    check(hashlib.sha256(json.dumps(p,sort_keys=True,separators=(',',':'),ensure_ascii=False).encode()).hexdigest()==f['sha256'],'digest')
    items={tuple(i['parameters']):i for i in p['items']}
    check(items.keys()==domain and len(items)==len(p['items']) and not p['exclusions'],'domain')
    check(p['counts']==dict(domain=len(domain),accepted=len(domain),excluded=0),'counts')
    check(p['family']==dict(id=id,revision=1,objective=objective,status='experimental-not-for-release'),'family')
    for k,i in items.items():
        a,b,*c=k
        if id=='p6-capacity-l-to-ml':
            n=1000*a+b;l=dec(Fraction(n,1000));answer=str(n)
            stem=f'Convert {l} L to millilitres. Give a whole-number answer.'
            hint='Multiply the number of litres by 1000.';sol=f'{l} × 1000 = {n} ml.'
        elif id=='p6-compound-distance':
            n=1000*a+b;km=dec(Fraction(n,1000));m=c[0];tot=n+m;answer=dec(Fraction(tot,1000))
            stem=f'A route has one section of {km} km and another of {m} m. Find the total length in kilometres. Give a decimal or fraction.'
            hint='Convert both distances to metres, add them, then divide by 1000.'
            sol=f'{km} × 1000 = {n} m; {n} + {m} = {tot} m; {tot} ÷ 1000 = {answer} km.'
        else:
            words=['notebooks','pencils','oranges','books','balls'];word=words[int(hashlib.sha256(':'.join(map(str,k)).encode()).hexdigest()[:8],16)%5];given=c[0];tot=a*b;answer=str(tot-given)
            stem=f'There are {a} boxes of {word}, with {b} in each box. {given} are given away. How many remain? Give a whole-number answer.'
            hint='Multiply to find the total first, then subtract the number given away.'
            sol=f'{a} × {b} = {tot}; {tot} − {given} = {answer}.'
        prefix='cf-'+('sg-'+id if id.startswith('p6') else id)+'-v1-'
        check(i==dict(id=prefix+'-'.join(map(str,k)),parameters=list(k),status=p['status'],format='numeric',unit=unit,stem=stem,answer=answer,hint=hint,solution=sol),f'item {k}')
    anchors=0
    if id.startswith('th'):
        bank=json.loads((Path(__file__).resolve().parent.parent/'th/drafts/numbers-operations.json').read_text())
        ids={f'th-p3-num-{n:03d}' for n in range(61,71)};rows=[q for q in bank if q['id'] in ids]
        check(len(rows)==10 and {q['id'] for q in rows}==ids,'anchor identity')
        for q in rows:
            check(q['edition']=='th' and q['grade']==3 and q['subskill']=='two-step multiply then subtract' and q['calculation']['op']=='multiplySubtract','anchor objective')
            check(items[tuple(q['calculation']['operands'])]['answer']==str(q['answer']),'anchor answer')
        anchors=len(rows)
    check(len({i['id'] for i in items.values()})==len(items) and len({i['stem'] for i in items.values()})==len(items),'unique IDs/stems')
    print(json.dumps(dict(id=id,counts=p['counts'],distinct=len({i['answer'] for i in items.values()}),anchors=anchors,hash=f['sha256'])))
