"""Independent exact Fraction oracle and explicit signed override pin check."""
from fractions import Fraction
from pathlib import Path
import hashlib,json,sys
def check(v,msg):
    if not v: raise ValueError(msg)
def dec(q):
    for k in range(13):
        n=q*10**k
        if n.denominator==1:
            if k==0:return str(n.numerator)
            s=str(n.numerator).zfill(k+1);return s[:-k]+'.'+s[-k:]
    raise ValueError('not terminating')
id='p6-mixed-division-form'
f=json.loads((Path(sys.argv[1])/(id+'.json')).read_text());p=f['payload']
check(hashlib.sha256(json.dumps(p,sort_keys=True,separators=(',',':'),ensure_ascii=False).encode()).hexdigest()==f['sha256'],'digest')
domain={(0,q,[2,3,4,6,8][int(hashlib.sha256(str(q).encode()).hexdigest()[:8],16)%5]) for q in range(3,43)}|{(1,n,d) for n in [7,11,14,19,23,28,35,42] for d in [2,4,5,8,10]}
items={tuple(i['parameters']):i for i in p['items']}
check(items.keys()==domain and len(items)==len(p['items'])==80 and not p['exclusions'],'domain')
check(p['counts']==dict(domain=80,accepted=80,excluded=0),'counts')
check(p['family']==dict(id=id,revision=1,objective='Provisional SG P6 division with mixed answer formats',status='experimental-not-for-release'),'family')
for k,i in items.items():
    kind,v,d=k;n=v*d if kind==0 else v;answer=dec(Fraction(n,d))
    stem=f'Calculate {n} ÷ {d}. '+('Give a whole-number answer.' if kind==0 else 'Give a decimal or fraction.')
    hint=f'Find the whole number that multiplied by {d} gives {n}.' if kind==0 else f'Divide {n} by {d}; an equivalent fraction is also allowed.'
    check(i==dict(id='cf-sg-'+id+'-v1-'+'-'.join(map(str,k)),parameters=list(k),status=p['status'],format='numeric',unit='number',stem=stem,hint=hint,solution=f'{n} ÷ {d} = {answer}.',answer=answer),f'item {k}')
check(len({i['stem'] for i in items.values()})==80,'unique stem')
print(json.dumps(dict(id=id,count=len(items),integerOnly=40,decimalOrFraction=40,noninteger=sum('.' in i['answer'] for i in items.values()),distinct=len({i['answer'] for i in items.values()}),hash=f['sha256'])))
