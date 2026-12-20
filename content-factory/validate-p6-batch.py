"""Independent Python exhaustive oracle for CF-005; no JS generator imports."""
import itertools as it,json,hashlib,sys
from pathlib import Path
from fractions import Fraction
from statistics import mean
def check(ok,msg):
    if not ok: raise ValueError(msg)
def product(*a):return list(it.product(*a))
specs={
'p6-order-of-operations':('PL-001 P5/P6 order of operations','number','whole-algebra-rate','addProduct',product(range(1200,3826,375),range(24,46,3),range(5,13))),
'p6-percent-of-whole':('PL-001 P5/P6 percentage of whole','number','fractions-percentage-ratio','percent',product([*range(100,261,20),101,125],[10,20,25,30,40,50,60,75,80])),
'p6-equivalent-ratio':('PL-001 P5/P6 equivalent ratios','beads','fractions-percentage-ratio','ratioMissing',[(a,b,k) for a,b in [(2,5),(4,9),(4,7),(5,9),(4,11),(3,7),(4,5),(5,6),(2,7),(3,5)] for k in [8,12,16,20,24,27,30,35,39,40,55,60]]),
'p6-liquid-capacity':('PL-001 P5/P6 liquid volume and capacity','ml','measurement-geometry','water',product(range(20,56,5),range(10,25,2),range(5,13))),
'p6-arithmetic-mean':('PL-001 average of a set of data','number','statistics','mean',[*product([12,16,20,24],[18,22,23,26,30,31],[24,28,32,35,36],[26,30,33,34,38,42]),(8,14,17,21,25),(45,52,63,68,72)])
}
def oracle(id,p):
    if id=='p6-order-of-operations':
        x,y,z=p;return x+sum([y]*z),None
    if id=='p6-percent-of-whole':
        n,pct=p;v=Fraction(pct,100)*n;return (v.numerator,None) if v.denominator==1 else (None,'noninteger-percentage')
    if id=='p6-equivalent-ratio':
        a,b,k=p;v=Fraction(k,a)
        return (int(v)*b,None) if v.denominator==1 else (None,'noninteger-ratio-unit')
    if id=='p6-liquid-capacity':
        l,w,h=p;litres=Fraction(l*w*h,1000);return int(litres*1000),None
    v=Fraction(sum(p),len(p))
    return (v.numerator,None) if sorted(p)==list(p) and v.denominator==1 else (None,'nonascending-values-or-noninteger-mean')
def expected_text(id,p,ans):
    if id=='p6-order-of-operations':
        x,y,z=p;return (f'Calculate {x} + {y} × {z}.','Multiply before adding.',f'{y} × {z} = {y*z}; {x} + {y*z} = {ans}.')
    if id=='p6-percent-of-whole':
        n,pct=p;return(f'Find {pct}% of {n}.','Multiply the whole by the percentage divided by 100.',f'{n} × {pct} ÷ 100 = {ans}.')
    if id=='p6-equivalent-ratio':
        a,b,k=p;return(f'The ratio of red beads to blue beads is {a}:{b}. There are {k} red beads. How many blue beads are there?','Find how many beads one ratio unit represents.',f'{k} ÷ {a} = {k//a}; {k//a} × {b} = {ans} beads.')
    if id=='p6-liquid-capacity':
        l,w,h=p;return(f'A rectangular tank has internal base dimensions {l} cm by {w} cm. Water is {h} cm deep. How much water is in the tank in millilitres?','Find volume in cubic centimetres. One cubic centimetre is one millilitre.',f'{l} × {w} × {h} = {ans} cm³ = {ans} ml.')
    return('The recorded values are '+', '.join(map(str,p))+'. Find their arithmetic mean.','Add all values, then divide by the number of values.',' + '.join(map(str,p))+f' = {sum(p)}; {sum(p)} ÷ {len(p)} = {ans}.')
# Explicit historical anchor IDs; do not silently include future bank rows.
anchor_ids={
'p6-order-of-operations': [f'sg-p6-num-{i:03d}' for i in range(1,23,3)],
'p6-percent-of-whole': [f'sg-p6-fpr-{i:03d}' for i in range(46,55)],
'p6-equivalent-ratio': [f'sg-p6-fpr-{i:03d}' for i in range(82,92)],
'p6-liquid-capacity': [f'sg-p6-geo-{i:03d}' for i in range(54,62)],
'p6-arithmetic-mean': [f'sg-p6-stat-{i:03d}' for i in range(1,6)]
}
for id,(objective,unit,bank,op,domain) in specs.items():
    raw=json.loads((Path(sys.argv[1])/(id+'.json')).read_text());p=raw['payload']
    expected_hash=hashlib.sha256(json.dumps(p,ensure_ascii=False,sort_keys=True,separators=(',',':')).encode()).hexdigest()
    check(set(raw)=={'payload','sha256'} and expected_hash==raw['sha256'],'digest')
    check(set(p)=={'schemaVersion','status','family','seed','counts','items','exclusions'} and p['schemaVersion']==1 and p['status']=='experimental-not-for-release' and p['seed']=='cf005','payload schema')
    check(p['family']==dict(id=id,revision=1,objective=objective,status=p['status']),'family')
    items={tuple(i['parameters']):i for i in p['items']};excl={tuple(e['parameters']):e for e in p['exclusions']}
    check(len(items)==len(p['items']) and len(excl)==len(p['exclusions']) and not items.keys()&excl.keys() and set(domain)==items.keys()|excl.keys(),'domain reconciliation')
    for k in domain:
        ans,reason=oracle(id,k)
        if reason:
            check(k in excl and excl[k]==dict(parameters=list(k),reason=reason),'exclusion')
        else:
            check(k in items,'missing item');i=items[k];stem,hint,solution=expected_text(id,k,ans)
            check(i==dict(id='cf-sg-'+id+'-v1-'+'-'.join(map(str,k)),parameters=list(k),status=p['status'],format='numeric',unit=unit,stem=stem,answer=str(ans),hint=hint,solution=solution),f'item {id} {k}')
    check(len({i['id'] for i in items.values()})==len(items) and len({i['stem'] for i in items.values()})==len(items),'unique IDs/stems')
    check(p['counts']==dict(domain=len(domain),accepted=len(items),excluded=len(excl)),'counts')
    anchors=json.loads((Path(__file__).resolve().parent.parent/'sg'/'drafts'/(bank+'.json')).read_text())
    anchors=[q for q in anchors if q['id'] in anchor_ids[id]]
    check(sorted(q['id'] for q in anchors)==sorted(anchor_ids[id]) and all(q['calculation']['op']==op for q in anchors),'pinned anchors')
    for q in anchors:
        c=q['calculation'];k=tuple(c[j] for j in {'addProduct':['x','y','z'],'percent':['n','p'],'ratioMissing':['a','b','known'],'water':['l','w','h'],'mean':[]}[op]) if op!='mean' else tuple(c['values'])
        check(k in items and Fraction(items[k]['answer'])==Fraction(str(q['answer'])) and q['objectiveRef']==objective,'anchor '+q['id'])
    if id=='p6-arithmetic-mean':
        breakdown={'nonascending-only':0,'noninteger-only':0,'both':0}
        for k in excl:
            a=sorted(k)!=list(k); b=Fraction(sum(k),len(k)).denominator!=1
            breakdown['both' if a and b else 'nonascending-only' if a else 'noninteger-only']+=1
        check(sum(breakdown.values())==len(excl),'exclusion breakdown')
        print(json.dumps(dict(id=id,exclusionBreakdown=breakdown)))
    print(json.dumps(dict(id=id,counts=p['counts'],anchors=len(anchors),hash=raw['sha256'])))
