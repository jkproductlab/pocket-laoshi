// Static identity and marking mode; no answer-bearing imports.
export const portabilityRegistry=Object.freeze(Object.fromEntries([
 ['p6-capacity-l-to-ml',40,'Provisional SG P6 reverse capacity conversion','ml','integer-only','87b1b1b8a357884ce42f85843156c21565798f3965bae248dcca77e99026054d','cf-sg-p6-capacity-l-to-ml-v1-'],
 ['p6-compound-distance',80,'Provisional SG P6 add distances in mixed units','km','decimal-or-fraction','7f274949a8ac10bb1c7cf4c823e5fa205ef4e86d0bac42cf7d15381006008f7b','cf-sg-p6-compound-distance-v1-'],
 ['th-p3-multiply-subtract',200,'Provisional TH P3 two-step multiply then subtract (draft anchor arithmetic only)','number','integer-only','200ad9d29aa122d452621c4f77cfcf7ed0b2f1a04229b8d0d31ca59301518e9a','cf-th-p3-multiply-subtract-v1-']
].map(([id,count,objective,unit,answerMode,sourceHash,idPrefix])=>[id,Object.freeze({revision:1,objective,seed:'cf008',count,sourceHash,idPrefix,unit,kind:'portability-ledger',answerMode})])));
