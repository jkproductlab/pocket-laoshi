"""Independent Fraction oracle for CF007 measurement conversions and wording."""
import hashlib,itertools,json,sys
from fractions import Fraction
from pathlib import Path
def check(v,msg):
    if not v: raise ValueError(msg)
def decimal(value):
    # All denominators divide 1000. Independent integer formatting.
    q=Fraction(value)*1000
    check(q.denominator==1,'scale')
    a,b=divmod(q.numerator,1000)
    return f'{a}.{b:03d}'.rstrip('0').rstrip('.')
for id,whole,remainder,unit,source,word,objective in [
 ('p6-capacity-ml-to-l',[0,1,2,5,10],[5,13,40,76,125,208,347,500,905,999],'L','ml','litre','Provisional SG P6 convert millilitres to litres'),
 ('p6-distance-m-to-km',[0,1,3,7,12],[7,19,50,103,216,378,490,625,800,967],'km','m','kilometre','Provisional SG P6 convert metres to kilometres')]:
    raw=json.loads((Path(sys.argv[1])/(id+'.json')).read_text());p=raw['payload']
    check(hashlib.sha256(json.dumps(p,sort_keys=True,separators=(',',':'),ensure_ascii=False).encode()).hexdigest()==raw['sha256'],'digest')
    domain=set(itertools.product(whole,remainder));items={tuple(i['parameters']):i for i in p['items']}
    check(items.keys()==domain and len(p['items'])==len(items) and p['exclusions']==[],'domain')
    check(p['family']==dict(id=id,revision=1,objective=objective,status='experimental-not-for-release'),'family')
    check(p['counts']==dict(domain=50,accepted=50,excluded=0),'counts')
    for k,i in items.items():
        n=1000*k[0]+k[1];answer=decimal(Fraction(n,1000))
        if unit=='L':
            stems=[f'Convert {n} ml to litres.',f'A measuring container holds {n} ml of water. Express this amount in litres.',f'A water sample has a volume of {n} ml. What is its volume in litres?']
        else:
            stems=[f'Convert {n} m to kilometres.',f'A walking route is {n} m long. Express its length in kilometres.',f'A marked route segment measures {n} m. Express its length in kilometres.']
        expected=dict(id='cf-sg-'+id+'-v1-'+'-'.join(map(str,k)),parameters=list(k),status=p['status'],format='numeric',unit=unit,stem=stems[int(hashlib.sha256((id+':'+':'.join(map(str,k))).encode()).hexdigest()[:8],16)%3],answer=answer,hint=f'There are 1000 {source} in one {word}. Divide by 1000.',solution=f'{n} ÷ 1000 = {answer} {unit}.')
        check(i==expected and Fraction(answer)==Fraction(n,1000),f'item {k}')
    check(len({i['stem'] for i in items.values()})==50 and len({i['answer'] for i in items.values()})==50,'uniqueness')
    print(json.dumps(dict(id=id,counts=p['counts'],threeDP=sum(len(i['answer'].split('.')[1])==3 for i in items.values()),distinct=50,hash=raw['sha256'])))
