import json,sys
sys.path.insert(0,'src')
import directions as DR
DIMKO={'Camera Move':'카메라 무빙','Camera Angle':'카메라 앵글','Shot Size':'샷 사이즈','Lens':'렌즈·초점','Lens Type':'렌즈 종류','Lighting':'조명 기법','Color':'색감','Composition':'구도','Texture':'질감','Pacing':'페이싱','Transition':'트랜지션·편집','Sound':'사운드','Genre':'장르','Style':'스타일','AI Workflow':'AI 워크플로','Screenwriting':'시나리오','Directing':'연출'}
# 2차 보강 때 새 분류(카메라 앵글·렌즈 종류)로 옮긴 기존 기법 (영문 이름 기준)
MOVE={'Low Angle':'Camera Angle',"Worm's-eye View":'Camera Angle','Dutch Angle':'Camera Angle',"Top Shot / Bird's-eye":'Camera Angle',
      'Anamorphic':'Lens Type','Fisheye':'Lens Type','Macro Lens':'Lens Type','Telephoto Compression':'Lens Type','Wide-Angle Lens':'Lens Type','Tilt-Shift Miniature':'Lens Type'}
G={'V':'Video','I':'Image','P':'Directing'}
SRC={'src/tech_a.txt':None,'src/tech_b.txt':None,'src/tech_c.txt':None,'src/tech_d.txt':'add2'}
out=[];n=0
for f,tag in SRC.items():
  for line in open(f,encoding='utf8'):
    line=line.rstrip('\n')
    if not line.strip(): continue
    parts=line.split('|')
    g,dim,lvl,en,ko,d,use,tip,prompt,anim,tags=parts[:11]
    ref=parts[11].split() if len(parts)>11 else []
    dim=MOVE.get(en,dim) if tag is None else dim
    n+=1
    src=tag or ('24f' if n<=166 else 'add')
    o=dict(n=n,g=G[g],dim=dim,dimKo=DIMKO[dim],lv=int(lvl),en=en,ko=ko,d=d,use=use,tip=tip,p=prompt,a=anim,tags=tags,src=src)
    if ref:o['ref']=ref
    dk,de,darr,dpsy,dopts=DR.get(anim)
    o.update(dk=dk,de=de,darr=darr,dpsy=dpsy,dopts=[list(x) for x in dopts if x[0]])
    out.append(o)
assert all(o['dim'] in DIMKO for o in out)
assert sum(1 for o in out if o['dim'] in('Camera Angle','Lens Type') and o['src']!='add2')==len(MOVE), 'MOVE names mismatch'
open('js/data-techniques.js','w',encoding='utf8').write('window.TECHNIQUES='+json.dumps(out,ensure_ascii=False,separators=(',',':'))+';\nwindow.DIMS='+json.dumps(DIMKO,ensure_ascii=False)+';\n')
from collections import Counter
print(n, Counter(o['g'] for o in out), Counter(o['dim'] for o in out), Counter(o['src'] for o in out))
