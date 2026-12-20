"""Independent verification of an offline rank-selection report, not a release validator."""
import hashlib, json, sys
from collections import Counter
from fractions import Fraction
from itertools import combinations
from pathlib import Path
def check(ok, msg):
    if not ok: raise ValueError(msg)
def verify_hash(raw):
    p=raw['payload']
    check(hashlib.sha256(json.dumps(p,ensure_ascii=False,separators=(',',':')).encode()).hexdigest()==raw['sha256'],'hash')
    return p
source=json.loads(Path(sys.argv[1]).read_text())
report=json.loads(Path(sys.argv[2]).read_text())
s,p=verify_hash(source),verify_hash(report)
check(p['sourceHash']==source['sha256'] and p['seed']==s['seed'],'source reference')
check(p['status']=='experimental-not-for-release' and p['schemaVersion']==1,'status')
items={i['id']:i for i in s['items'] if i['mcq']}
def ranks(item):
    key=Fraction(item['answer'])
    return {sum(Fraction(x['value'])<key for x in trio) for trio in combinations(item['alternatives'],3) if len({key,*[Fraction(x['value']) for x in trio]})==4}
capacity=[sum(rank in ranks(i) for i in items.values()) for rank in range(4)]
check(capacity==p['rankCapacity'],'capacity')
seen=set();rank=Counter();letter=Counter()
for row in p['selection']:
    id=row['id'];check(id in items and id not in seen,'ID');seen.add(id)
    original=items[id];key=Fraction(original['answer']);opts=row['options']
    check(len(opts)==4 and len({Fraction(o['value']) for o in opts})==4,'options')
    correct=[j for j,o in enumerate(opts) if o['reason']=='correct']
    check(correct==[row['correctIndex']] and Fraction(opts[correct[0]]['value'])==key,'correct')
    check(all(o in original['alternatives'] for o in opts if o['reason']!='correct'),'fabricated distractor')
    r=sum(Fraction(o['value'])<key for o in opts)
    check(r==row['rank'],'rank');rank[r]+=1;letter[correct[0]]+=1
for row in p['notSelected']:
    id=row['id'];check(id in items and id not in seen,'excluded ID');seen.add(id)
    check(row['possibleRanks']==sorted(ranks(items[id])) and row['reason']=='not-selected-in-balanced-subset','exclusion')
check(seen==set(items),'coverage')
quota=min(min(capacity),len(items)//4)
check(p['quota']==quota and [rank[x] for x in range(4)]==[quota]*4 and [letter[x] for x in range(4)]==[quota]*4,'balance or theoretical optimum')
check(p['counts']==dict(eligible=len(items),selected=4*quota,notSelected=len(items)-4*quota,rank=[quota]*4,letters=[quota]*4),'counts')
print(json.dumps({'verified':p['counts'],'sha256':report['sha256']}))
