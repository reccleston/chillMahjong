# Step 3: choose each person's best take, cut it into calls, and write audio/calls and js/callclips.js.
import re,sys,json,subprocess,numpy as np,soundfile as sf,os
from make import LINES,segs,V
OUT=os.path.abspath(os.path.join(os.path.dirname(__file__),'..','..'))
def f0(x,sr,N=1536):
    w=np.hanning(N); wa=np.fft.irfft(abs(np.fft.rfft(w,2*N))**2)[:N]; wa/=wa[0]; out=[]
    for i in range(0,len(x)-N,360):
        s=x[i:i+N]
        if np.sqrt((s**2).mean())<.03: continue
        s=(s-s.mean())*w; a=np.fft.irfft(abs(np.fft.rfft(s,2*N))**2)[:N]; a=a/a[0]/wa
        lo,hi=int(sr/700),int(sr/70); seg=a[lo:hi]; m=seg.max()
        if m<.55: continue
        pk=[j for j in range(1,len(seg)-1) if seg[j]>=seg[j-1] and seg[j]>=seg[j+1] and seg[j]>.88*m]
        if pk: out.append(sr/(lo+pk[0]))
    return np.array(out)
NORM={'碰':'砰','杠':'更钢港刚槓','胡':'糊呼湖和壶虎','了':'啦勒咯喽','自':'字紫四子姿滋','摸':'母幕波末莫墨默某','吃':'痴持池'}
M={c:k for k,v in NORM.items() for c in v}
asr={l.split()[0]:re.findall(r'(\S+?)@([\d.]+)-([\d.]+)',l) for l in open('asr.txt')}
# Clips that came out wrong: (person, take, line).
SKIP={('chan',7,'kong2'),('lan',2,'kong2')}
def align(who,k):
    x,sr=sf.read(f'raw/{who}-{k}.wav',dtype='float32'); S=segs(x,sr,.12)
    lab=[['',0] for _ in S]
    for t,a,b in asr[f'{who}-{k}.wav']:
        for ch in t:
            if not '一'<=ch<='鿿': continue
            b_=float(b)-.08
            i=min(range(len(S)),key=lambda i:max(S[i][0]-b_,b_-S[i][1],0))
            c=M.get(ch,ch); lab[i][0]+=c; lab[i][1]+=c!=ch
    res={};i=0
    for n,txt in LINES:
        want=re.sub(r'[！，]','',txt); got=None
        for a in range(i,min(i+3,len(S))):
            acc='';h=0
            for b in range(a,min(a+3,len(S))):
                acc+=lab[b][0];h+=lab[b][1]
                if acc==want and lab[a][0] and lab[b][0]: got=(a,b,h);break
            if got: break
        if got:
            a,b,h=got; s,e=S[a][0],S[b][1]
            if .12<e-s<2.2 and (who,k,n) not in SKIP: res[n]=(s,e,h)
            i=b+1
    return x,sr,res
table={}
for who in V:
    best=None
    for k in range(int(sys.argv[1])):
        if not os.path.exists(f'raw/{who}-{k}.wav'): continue
        x,sr,r=align(who,k)
        calls={n[:-1] for n in r}; f=f0(x,sr); rng=12*np.log2(np.percentile(f,90)/np.percentile(f,10)) if len(f) else 0
        if not len(f): continue
        med=np.median(f); lo,hi=V[who][2]; off=max(0,12*np.log2(lo/med),12*np.log2(med/hi))
        score=len(calls)*10+len(r)*2-sum(v[2] for v in r.values())*2+min(rng,20)*.5-off*2.5
        if best is None or score>best[0]: best=(score,k,x,sr,r,np.median(f),rng)
    s,k,x,sr,r,med,rng=best
    print(f'{who:8} take {k} score {s:.1f} lines {len(r)}/10 homophones {sum(v[2] for v in r.values())} pitch {med:.0f}Hz range {rng:.1f}st missing',[n for n,_ in LINES if n not in r])
    parts=[np.zeros(int(sr*.1),'float32')];pos=.1;T={}
    for n,_ in LINES:
        if n not in r: continue
        a,b,_h=r[n]; c=x[int(max(0,a-.03)*sr):int((b+.09)*sr)].copy()
        loud=np.sqrt(np.mean(np.sort(c**2)[-len(c)//2:])); c*=min(.2/loud,3); c=np.tanh(c*1.15)/np.tanh(1.15) if abs(c).max()>.9 else c
        fi=int(sr*.008);fo=int(sr*.05); c[:fi]*=np.linspace(0,1,fi); c[-fo:]*=np.linspace(1,0,fo)
        T.setdefault(n[:-1],[]).append([round(pos-.02,3),round(len(c)/sr+.06,3)])
        parts+=[c,np.zeros(int(sr*.25),'float32')]; pos+=len(c)/sr+int(sr*.25)/sr
    y=np.clip(np.concatenate(parts),-.98,.98); sf.write(f'out-{who}.wav',y,sr)
    subprocess.run(['afconvert','-f','m4af','-d','aac','-b','56000','-q','127',f'out-{who}.wav',f'{OUT}/audio/calls/{who}.m4a'],check=True)
    table[who]=T
with open(OUT+'/js/callclips.js','w') as o:
    o.write('// Where each call sits in a person\'s sound file: [start, length] in seconds. Written by tools/voices/pick.py.\n\nexport const CLIPS = {\n')
    for w,T in table.items(): o.write(f'  {w}: {{ '+', '.join(f'{c}: {json.dumps(v)}' for c,v in T.items())+' },\n')
    o.write('};\n')
