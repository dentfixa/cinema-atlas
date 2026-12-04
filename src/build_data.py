import json,glob,sys
sys.path.insert(0,'src')
import directions as DR
DIMKO={'Camera Move':'카메라 무빙','Shot Size':'샷 사이즈','Lens':'렌즈·초점','Lighting':'조명','Color':'색감','Composition':'구도','Texture':'질감','Pacing':'페이싱','Transition':'트랜지션·편집','Sound':'사운드','Genre':'장르','Style':'스타일','AI Workflow':'AI 워크플로','Screenwriting':'시나리오','Directing':'연출'}
G={'V':'Video','I':'Image','P':'Directing'}
out=[]
n=0
for f in ['src/tech_a.txt','src/tech_b.txt','src/tech_c.txt']:
  for line in open(f,encoding='utf8'):
    line=line.rstrip('\n')
    if not line.strip(): continue
    g,dim,lvl,en,ko,d,use,tip,prompt,anim,tags=line.split('|')
    n+=1
    out.append(dict(n=n,g=G[g],dim=dim,dimKo=DIMKO[dim],lv=int(lvl),en=en,ko=ko,d=d,use=use,tip=tip,p=prompt,a=anim,tags=tags,src='24f' if n<=166 else 'add'))
    dk,de,darr,dpsy,dopts=DR.get(anim)
    out[-1].update(dk=dk,de=de,darr=darr,dpsy=dpsy,dopts=[list(o) for o in dopts if o[0]])
assert len(DIMKO)==15
open('js/data-techniques.js','w',encoding='utf8').write('window.TECHNIQUES='+json.dumps(out,ensure_ascii=False,separators=(',',':'))+';\nwindow.DIMS='+json.dumps(DIMKO,ensure_ascii=False)+';\n')
from collections import Counter
print(n, Counter(o['g'] for o in out), Counter(o['dim'] for o in out))
