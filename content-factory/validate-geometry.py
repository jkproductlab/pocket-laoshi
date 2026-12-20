"""Independent exact-area oracle; checks bounded domain and polygon metadata, not rendering."""
import hashlib,itertools,json,sys
from pathlib import Path
def check(ok,msg):
    if not ok: raise ValueError(msg)
raw=json.loads(Path(sys.argv[1]).read_text()); p=raw['payload']
check(hashlib.sha256(json.dumps(p,ensure_ascii=False,separators=(',',':')).encode()).hexdigest()==raw['sha256'],'hash')
f=p['family'];check(p['schemaVersion']==1 and p['status']=='experimental-not-for-release' and f['id']=='rectangular-corner-cutout-area' and f['revision']==1 and f['country']=='SG' and f['grade']==6 and f['subject']=='mathematics' and f['marks'] is None and f['objective']=='PL-001 P5/P6 L-shaped composite area','identity')
outer=list(zip(range(24,57,4),range(18,35,2))); xs=[*range(6,25,2),56];ys=[*range(4,13),18,34]
check(f['sourceIds']==[f'sg-p6-geo-{i:03d}' for i in range(28,37)] and f['locale']=='en-SG' and f['curriculum']=='2021-primary-cohort' and f['difficulty']=='uncalibrated','provenance fields')
check(f['domain']==dict(outer=[list(v) for v in outer],cutWidths=xs,cutHeights=ys,unit='cm',answerUnit='cm²',corner='top-right'),'domain declaration')
items={tuple(i['parameters']):i for i in p['items']}; excluded={tuple(e['parameters']):e for e in p['exclusions']}
check(len(items)==len(p['items']) and len(excluded)==len(p['exclusions']) and not items.keys() & excluded.keys(),'duplicates')
seen=set()
for (w,h),x,y in itertools.product(outer,xs,ys):
    k=(w,h,x,y);seen.add(k)
    if x>=w or y>=h:
        check(k in excluded and excluded[k]['reason']=='cutout-not-strictly-contained',f'exclusion {k}');continue
    check(k in items,f'missing {k}');i=items[k]
    # Two disjoint rectangles, independent of subtract-area generator.
    area=(w-x)*y+w*(h-y)
    check(i['id']=='cf-sg-p6-cutout-area-v1-'+'-'.join(map(str,k)) and i['status']==p['status'] and i['format']=='numeric' and i['unit']=='cm²' and i['answer']==str(area),'identity/key/unit')
    check(i['stem']==f'A rectangular sheet is {w} cm wide and {h} cm high. A rectangle {x} cm wide and {y} cm high is removed from its top-right corner. Find the remaining area in cm².','stem')
    check(i['hint']=='Find the area of the whole sheet, then subtract the area removed.','hint')
    check(i['solution']==dict(whole=w*h,removed=x*y,remaining=area,steps=[f'{w} × {h} = {w*h} cm²',f'{x} × {y} = {x*y} cm²',f'{w*h} − {x*y} = {area} cm²']),'solution')
    d=i['diagram'];v=d['vertices']
    check(d==dict(kind='lShape',width=w,height=h,cutWidth=x,cutHeight=y,unit='cm',origin='top-left',vertices=[[0,0],[w-x,0],[w-x,y],[w,y],[w,h],[0,h]],alt=f'Rectangle {w} cm wide by {h} cm high with a {x} cm wide by {y} cm high top-right corner removed.'),'diagram')
    twice=abs(sum(a[0]*b[1]-a[1]*b[0] for a,b in zip(v,v[1:]+v[:1])))
    check(twice==2*area and area>0,'polygon oracle')
check(seen==items.keys()|excluded.keys(),'ledger')
check(p['counts']==dict(domain=len(seen),accepted=len(items),excluded=len(excluded)),'counts')
print(json.dumps({'verified':p['counts'],'sha256':raw['sha256']}))
