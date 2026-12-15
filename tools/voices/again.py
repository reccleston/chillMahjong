# Step 4: one more line, 再来一轮！, in voices copied from each character's finished clips. Run where raw/ and out-*.wav are.
import os,sys,glob,re,numpy as np,mlx.core as mx,soundfile as sf
from mlx_audio.tts.utils import load_model
LINES=[('pung1','碰！'),('pung2','我碰！'),('chow1','吃！'),('chow2','这张我吃！'),('kong1','杠！'),('kong2','开杠！'),('win1','胡了！'),('win2','哈哈我胡了！'),('zimo1','自摸！'),('zimo2','自摸胡了！')]
# Lines each person's finished file doesn't have (pick.py prints these).
MISSING=dict(lily='',tao='',kai='chow2 win2',bao='win2 zimo2',wen='win2',ho='pung1 win2',chan='kong2',yip='win2',ng='',mei='win2',fong='',lan='kong2',xiongdi='win2')
WHO={w:''.join(t for n,t in LINES if n not in miss.split()) for w,miss in MISSING.items() if not sys.argv[2:] or w in sys.argv[2:]}
m=load_model(os.environ.get('MODEL','mlx-community/Qwen3-TTS-12Hz-1.7B-Base-bf16')); os.makedirs('again',exist_ok=True)
for who,ref in WHO.items():
    for k in range(int(sys.argv[1])):
        mx.random.seed(500+k)
        r=list(m.generate(text=['再来一轮！','再来一轮。'][k%2],ref_audio=f'out-{who}.wav',ref_text=ref,lang_code='chinese',max_tokens=60))
        sf.write(f'again/{who}-{k}.wav',np.concatenate([np.array(a.audio,dtype=np.float32).reshape(-1) for a in r]),24000)
    print(who,flush=True)
