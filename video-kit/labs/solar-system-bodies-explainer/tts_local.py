"""클라우드용 음성 생성(Supertonic 3 여성 음성) + 음성 인식 점검.
사용: python3 tts_local.py scenes.json audio <sid> <speed> [key...]
Edge TTS(SunHi)가 막힌 클라우드에서만 쓴다. 선생님 PC에서는 tts.js(SunHi)로 다시 만들면 된다."""
import sys, json, os, subprocess, re, difflib, glob, soundfile as sf
sys.path.insert(0,'/home/user/jkscience/video-kit'); os.environ.setdefault('MODELS','/home/user/vk-models')
import tts, sherpa_onnx
src,out,sid,speed=sys.argv[1],sys.argv[2],int(sys.argv[3]),float(sys.argv[4]); only=set(sys.argv[5:])
d=os.environ['MODELS']+'/sherpa-onnx-zipformer-korean-2024-06-24/'
f=lambda p,i: [x for x in glob.glob(d+p+'*.onnx') if ('int8' in x)==i][0]
R=sherpa_onnx.OfflineRecognizer.from_transducer(encoder=f('encoder',True),decoder=f('decoder',False),joiner=f('joiner',True),tokens=d+'tokens.txt',num_threads=2)
norm=lambda s: re.sub(r'[^가-힣0-9]','',s)
os.makedirs(out,exist_ok=True); T=tts.make(); tot=0; scores=[]
for sc in json.load(open(src))['scenes']:
    if only and sc['key'] not in only: continue
    w=f'{out}/{sc["key"]}.wav'; tts.say(T,sc['say'],w,sid=sid,speed=speed,steps=16)
    m=f'{out}/{sc["key"]}.mp3'
    subprocess.run(['ffmpeg','-y','-loglevel','error','-i',w,'-af','silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse,highpass=f=70,acompressor=threshold=-20dB:ratio=2.5:attack=8:release=120,loudnorm=I=-17:TP=-2:LRA=9','-ar','24000','-ac','1','-b:a','96k',m],check=True)
    a,sr=sf.read(m,dtype='float32'); dur=len(a)/sr; tot+=dur
    s=R.create_stream(); s.accept_waveform(sr,a); R.decode_stream(s)
    ratio=difflib.SequenceMatcher(None,norm(sc['say']),norm(s.result.text)).ratio()*100; scores.append(ratio)
    print(f"{sc['key']:9s} {dur:5.1f}s {ratio:5.1f}%{' ⚠️' if ratio<85 else ''}  {s.result.text}",flush=True)
print('total',round(tot,1),'avg ASR',round(sum(scores)/len(scores),1))
