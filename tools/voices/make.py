# Step 1: perform every character's calls, 8 takes each, into raw/. See README.md here.
import os,glob,numpy as np,mlx.core as mx,soundfile as sf
from mlx_audio.tts.utils import load_model
# (file name, what is said). Two versions of each call.
LINES=[('pung1','碰！'),('pung2','我碰！'),('chow1','吃！'),('chow2','这张我吃！'),('kong1','杠！'),('kong2','开杠！'),('win1','胡了！'),('win2','哈哈我胡了！'),('zimo1','自摸！'),('zimo2','自摸胡了！')]
def segs(x,sr,gap=.16):
    n=int(sr*.01); e=np.sqrt(np.convolve(x**2,np.ones(n)/n,'same'))[::n]; on=e>max(e.max()*.035,.004)
    out=[];s=None;last=0
    for i,o in enumerate(on):
        if o:
            if s is None: s=i
            last=i
        elif s is not None and i-last>gap*100: out.append((s,last)); s=None
    if s is not None: out.append((s,last))
    return [(a*.01,b*.01) for a,b in out if b-a>=8]
H,F='H','F'
V=dict(
 lily=('二十岁出头的年轻女生，声音清脆甜美，活泼俏皮。',H,(230,380)), tao=('八九岁的小男孩，童声清亮，调皮机灵。',H,(270,430)),
 kai=('二十多岁的年轻男生，男中音，阳光爽朗。',H,(140,250)), bao=('五十岁左右的大叔，男低音，声音浑厚，豪爽热情。',H,(115,220)),
 wen=('七十多岁的老爷爷，声音低沉苍老沙哑，慈祥幽默。',H,(115,230)), ho=('四十岁左右的男人，男中低音，精明自信。',F,(120,230)),
 chan=('六十岁的男性麻将高手，男低音，音调很低，声音浑厚有磁性。',F,(105,210)), yip=('三十岁的女人，声音干练利落，冷艳自信。',F,(200,330)),
 ng=('七十岁的老头，声音低沉粗哑，倔强。',F,(110,220)), mei=('五十多岁的阿姨，声音温暖响亮，爽朗热情。',H,(200,330)),
 fong=('五十多岁的阿姨，声音响亮，泼辣好胜。',F,(210,350)), lan=('六十岁的阿姨，女低音，老练强势。',F,(170,290)),
 xiongdi=('二十多岁的男生，声音低沉有磁性，大大咧咧，像好哥们。',F,(130,245)),
 girl=('二十多岁的年轻女性，声音自然亲切。',H,(210,350)), boy=('二十多岁的年轻男性，男中音，声音自然亲切。',H,(135,245)))
MOOD={H:('开心地笑着报牌，','打牌时开心又期待，带着笑意，语调起伏自然，口语化，音量正常。'),F:('自信得意地报牌，','打牌时得意洋洋地逗对手，好胜，语调起伏自然，口语化，音量正常。')}
if __name__=='__main__':
    m=load_model('mlx-community/Qwen3-TTS-12Hz-1.7B-VoiceDesign-bf16'); os.makedirs('raw',exist_ok=True)
    for who,(d,md,_) in V.items():
        for k in range(8):
            ex=k%2==0; mx.random.seed(300+k)
            t='\n\n'.join(t if ex else t.replace('！','。') for _,t in LINES)
            r=list(m.generate_voice_design(text=t,instruct=d+('' if ex else MOOD[md][1]),language='chinese',max_tokens=300))
            sf.write(f'raw/{who}-{k}.wav',np.concatenate([np.array(a.audio,dtype=np.float32).reshape(-1) for a in r]),24000)
        print(who,flush=True)
