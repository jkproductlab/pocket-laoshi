"""Independent Fraction oracle for experimental evaluator; no JS generator/formatter imports."""
from fractions import Fraction
from pathlib import Path
import json,subprocess
def canonical(q):
    for k in range(13):
        v=q*10**k
        if v.denominator==1:
            sign='-' if v<0 else '';s=str(abs(v.numerator))
            if k==0:return sign+s
            s=s.zfill(k+1)
            return sign+s[:-k]+'.'+s[-k:]
    raise ValueError('outside terminating test set')
cases=[]
for numerator in range(-40,41):
    for denominator in [1,2,4,5,8,10,16,20,25,32,40,125,1000,4096]:
        q=Fraction(numerator,denominator);key=canonical(q)
        for mode in ['decimal-only','decimal-or-fraction']:
            equivalents=[key, key+'0' if '.' in key and len(key.split('.')[1])<12 else key+'.0' if '.' not in key else key]
            for s in equivalents:cases.append([key,s,mode,'correct'])
            for n,d in [(numerator,denominator),(numerator*7,denominator*7),(numerator+1,denominator)]:
                result=('correct' if Fraction(n,d)==q else 'incorrect') if mode=='decimal-or-fraction' else 'invalid'
                cases.append([key,f'{n}/{d}',mode,result])
for text in ['1/0','1/-1','0.5 kg','1e-1','2,5','1\n','1\t','1\u202e','1/2/3','１','0.0000000000001','9'*19,'9'*65,'+1','.5','01','1.',' 1 / 2 ',None,1,{},[]]:
    cases.append(['0.5',text,'decimal-or-fraction','invalid'])
js="""import fs from 'node:fs';import {evaluateExactAnswer} from './exact-answer.mjs';
const data=JSON.parse(fs.readFileSync(0,'utf8'));let bad=[];for(const [key,input,mode,result] of data){let got=evaluateExactAnswer(key,input,mode);if(got!==result)bad.push({key,input,mode,result,got});}console.log(JSON.stringify({count:data.length,bad}));"""
r=subprocess.run(['node','--input-type=module','-e',js],cwd=Path(__file__).resolve().parent,input=json.dumps(cases),text=True,capture_output=True,check=True)
out=json.loads(r.stdout)
if out['bad']:raise ValueError(out['bad'][:10])
print(json.dumps(dict(oracle='Fraction exact learner-input equivalence',passed=out['count'],failed=0)))
