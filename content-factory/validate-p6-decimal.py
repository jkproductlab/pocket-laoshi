"""Independent exhaustive oracle for CF006, using Fraction and exact text comparisons."""
import hashlib,json,sys
from pathlib import Path
from fractions import Fraction
from itertools import product
def check(v,msg):
    if not v: raise ValueError(msg)
def dec(v):
    sign='-' if v<0 else ''
    n,d=abs(v.numerator),v.denominator
    for k in range(13):
        if n*10**k%d==0:
            q=n*10**k//d
            if k==0:return sign+str(q)
            s=str(q).zfill(k+1)
            return sign+s[:-k]+'.'+s[-k:]
    return None
for id,domain in [
 ('p6-mean-unsorted',product([12,19,25,31],[7,14,20,29],[9,16,23,32],[3,4])),
 ('p6-mean-missing',product([18,23,27,35],[17,21,26,30],[25,35,44,51],[0,1]))]:
    f=json.loads((Path(sys.argv[1])/(id+'.json')).read_text());p=f['payload']
    check(hashlib.sha256(json.dumps(p,sort_keys=True,separators=(',',':'),ensure_ascii=False).encode()).hexdigest()==f['sha256'],'digest')
    items={tuple(i['parameters']):i for i in p['items']}; excl={tuple(e['parameters']):e for e in p['exclusions']}; domain=set(domain)
    check(len(items)==len(p['items']) and len(excl)==len(p['exclusions']) and not items.keys()&excl.keys() and items.keys()|excl.keys()==domain,'domain')
    check(p['counts']==dict(domain=len(domain),accepted=len(items),excluded=len(excl)),'counts')
    for k in domain:
        a,b,c,v=k
        if id=='p6-mean-unsorted':
            vals=[a,b,c]+([11] if v==4 else []); total=sum(vals); ans=dec(Fraction(total,len(vals)))
            reason='nonterminating-decimal' if ans is None else None
            stem='Recorded lengths in centimetres are '+', '.join(map(str,vals))+'. Find the mean length in centimetres.'
            hint=f'Add all {v} lengths and divide by {v}.'
            sol=' + '.join(map(str,vals))+f' = {total}; {total} ÷ {v} = {ans} cm.'
        else:
            b+=2*v; mean=Fraction(c,2); total=3*mean; missing=total-a-b; ans=dec(missing)
            reason='nonpositive-missing-length' if missing<=0 else None
            stem=(f'Three ribbons have a mean length of {dec(mean)} cm. Two are {a} cm and {b} cm. Find the third length in centimetres.' if v==0 else f'The mean of three measured lengths is {dec(mean)} cm. The first is {a} cm and the last is {b} cm. What is the middle length in centimetres?')
            hint='Multiply the mean by three, then subtract the two known lengths.'
            sol=f'{dec(mean)} × 3 = {dec(total)}; {dec(total)} − {a} − {b} = {ans} cm.'
        if reason:check(excl.get(k)==dict(parameters=list(k),reason=reason),'exclusion')
        else:
            expected=dict(id='cf-sg-'+id+'-v1-'+'-'.join(map(str,k)),parameters=list(k),status='experimental-not-for-release',format='numeric',unit='cm',stem=stem,answer=ans,hint=hint,solution=sol)
            check(items.get(k)==expected,f'item {k}')
    check(len({i['id'] for i in items.values()})==len(items) and len({i['stem'] for i in items.values()})==len(items),'unique')
    print(json.dumps(dict(id=id,counts=p['counts'],fractional=sum('.' in i['answer'] for i in items.values()),distinct=len({i['answer'] for i in items.values()}),hash=f['sha256'])))
