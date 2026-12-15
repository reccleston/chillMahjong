# Step 6: add each opponent's two liveliest good takes of 再来一轮 to the end of their sound file.
import re,os,json,subprocess,numpy as np,soundfile as sf
from make import V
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
OUT=os.path.abspath(os.path.join(os.path.dirname(__file__),'..','..'))
heard={l.split()[0]:re.sub(r'[^一-鿿]','',l.split(' ',1)[1]) for l in open('again.txt')}
clips=open(OUT+'/js/callclips.js').read()
def st(a,b): return 12*np.log2(a/b)
for who in V:
    if who in ('girl','boy'): continue
    base,sr=sf.read(f'out-{who}.wav',dtype='float32'); mid=np.median(f0(base,sr)); good=[]
    for k in range(40):
        n=f'{who}-{k}.wav'
        if heard.get(n)!='再来一轮': continue
        x,_=sf.read('again/'+n,dtype='float32'); e=np.array([np.sqrt(np.mean(x[i:i+240]**2)) for i in range(0,len(x)-240,240)])
        on=np.where(e>.04*e.max())[0]; x=x[max(0,on[0]*240-720):(on[-1]+1)*240+1900]; f=f0(x,sr); d=len(x)/sr
        if len(f)<5 or not .55<d<1.6: continue
        p=st(np.median(f),mid); rng=st(*np.percentile(f,[90,10]))
        if rng>20: continue  # a crack in the voice
        # Lively means a little above their usual pitch, with a real rise and fall, but not a shriek.
        good.append((min(rng,14)*.6-abs(p-2)*1.2,k,x,p,rng))
    good.sort(key=lambda g:-g[0]); T=[]; pos=len(base)/sr; parts=[base]
    for s,k,x,p,rng in good[:2]:
        c=x*min(.2/np.sqrt(np.mean(np.sort(x**2)[-len(x)//2:])),3); c=np.tanh(c*1.15)/np.tanh(1.15) if abs(c).max()>.9 else c
        fi=int(sr*.008); fo=int(sr*.05); c[:fi]*=np.linspace(0,1,fi); c[-fo:]*=np.linspace(1,0,fo)
        T.append([round(pos-.02,3),round(len(c)/sr+.06,3)]); gap=np.zeros(int(sr*.25),'float32'); parts+=[c,gap]; pos+=(len(c)+len(gap))/sr
    print(f'{who:8} good {len(good):2} used',[(k,f'{p:+.1f}st',f'range {r:.0f}st') for _,k,_,p,r in good[:2]])
    assert T, who
    sf.write(f'full-{who}.wav',np.clip(np.concatenate(parts),-.98,.98),sr)
    subprocess.run(['afconvert','-f','m4af','-d','aac','-b','56000','-q','127',f'full-{who}.wav',f'{OUT}/audio/calls/{who}.m4a'],check=True)
    clips=re.sub(rf'^(  {who}: \{{ .*?)(, again: .*)? \}},$',lambda m:f'{m[1]}, again: {json.dumps(T)} }},',clips,flags=re.M)
open(OUT+'/js/callclips.js','w').write(clips)
