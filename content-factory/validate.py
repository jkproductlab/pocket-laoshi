"""Independent exact-Fraction oracle for the bounded, experimental package."""
import hashlib, json, sys
from fractions import Fraction as Q
from math import gcd
from pathlib import Path

def check(condition, msg):
    if not condition:
        raise ValueError(msg)

def display(x):
    return x > 0 and x <= 10 and (x * 1000).denominator == 1

def dec(x):
    check(display(x), 'not a display value')
    units = int(x * 1000)
    return f'{units//1000}.{units%1000:03d}'.rstrip('0').rstrip('.')

raw = json.loads(Path(sys.argv[1]).read_text())
p = raw['payload']
check(hashlib.sha256(json.dumps(p,ensure_ascii=False,separators=(',',':')).encode()).hexdigest()==raw['sha256'], 'hash mismatch')
f=p['family']
check(f['id']=='proper-fraction-division-decimal' and f['revision']==1 and f['status']=='experimental-not-for-release' and f['grade']==6 and f['locale']=='en-SG' and f['marks'] is None, 'metadata')
check(f['domain']==dict(denominatorMin=2,denominatorMax=10,reduced=True,unlikeDenominators=True,maxDecimalPlaces=3,maxValue=10),'domain')
items={tuple(i['parameters']):i for i in p['items']}
excluded={tuple(map(int,e['key'].split('-'))):e['reason'] for e in p['exclusions']}
check(len(items)==len(p['items']) and len(excluded)==len(p['exclusions']) and not items.keys() & excluded.keys(),'duplicate or overlap')
seen=set()
fr=[(n,d) for d in range(2,11) for n in range(1,d) if gcd(n,d)==1]
mcq=0
for a,b in fr:
  for c,d in fr:
    key=(a,b,c,d); seen.add(key)
    left,right=Q(a,b),Q(c,d)
    answer=left/right
    if b==d or not display(answer):
        check(key in excluded and excluded[key]==('like-denominators' if b==d else 'answer-not-exact-within-display-domain'),f'exclusion {key}')
        continue
    check(key in items,f'missing {key}')
    i=items[key]
    k='-'.join(map(str,key))
    check(i['id']=='cf-sg-p6-fraction-div-v1-'+k and i['status']==f['status'],f'id/status {key}')
    check(i['stem']==f'Calculate ({a}/{b}) ÷ ({c}/{d}). Give your answer as a decimal.' and i['answer']==dec(answer) and i['numeric']=={'answer':dec(answer)},f'key/stem {key}')
    check(i['solution']==f'{a}/{b} × {d}/{c} = {a*d}/{b*c} = {dec(answer)}' and i['hint']=='Multiply by the reciprocal of the divisor, then express the result as a decimal.',f'solution {key}')
    # Independent rational operations, rather than generator's cross-products.
    candidates=[('multiply-without-inverting',left*right),('invert-dividend-instead',right/left),('invert-both-fractions',1/(left*right)),('add-instead',left+right),('subtract-instead',left-right)]
    used={answer}; good=[]; rejected=[]
    for reason,x in candidates:
        if not display(x) or x in used:
            rejected.append(dict(reason=reason,disposition='outside-display-domain' if not display(x) else 'duplicate-or-correct')); continue
        used.add(x); good.append(dict(reason=reason,value=dec(x)))
    check(i['alternatives']==good and i['rejectedOptions']==rejected,f'alternatives {key}')
    if len(good)<3:
        check(i['mcq'] is None and i['mcqExclusion']=='insufficient-distinct-exact-alternatives',f'MCQ exclusion {key}')
    else:
        mcq+=1
        opts=sorted([dict(reason='correct',value=dec(answer)),*good[:3]],key=lambda x:hashlib.sha256(json.dumps([p['seed'],k,x['reason']],ensure_ascii=False,separators=(',',':')).encode()).hexdigest())
        check(i['mcqExclusion'] is None and i['mcq']['options']==opts and i['mcq']['correctIndex']==next(j for j,x in enumerate(opts) if x['reason']=='correct'),f'MCQ {key}')
check(seen==items.keys()|excluded.keys(),'extra keys')
check(p['counts']==dict(pairs=len(seen),numeric=len(items),mcq=mcq,mcqExcluded=len(items)-mcq,excluded=len(excluded)),'counts')
print(json.dumps({'verified':p['counts'],'sha256':raw['sha256']}))
