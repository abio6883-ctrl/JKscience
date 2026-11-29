"""클라우드용 음성 생성(Supertonic sid 9 남성). 사용: python3 tts_local.py scenes.json audio 1.04 [key...]"""
import sys, json, os, subprocess
sys.path.insert(0,'/home/user/jkscience/video-kit'); os.environ.setdefault('MODELS','/home/user/vk-models')
import tts
src,out,speed=sys.argv[1],sys.argv[2],float(sys.argv[3]); only=set(sys.argv[4:])
os.makedirs(out,exist_ok=True); T=tts.make(); tot=0
for sc in json.load(open(src))['scenes']:
    if only and sc['key'] not in only: continue
    w=f'{out}/{sc["key"]}.wav'; d=tts.say(T,sc.get('say',sc['text']),w,sid=9,speed=speed); tot+=d
    subprocess.run(['ffmpeg','-y','-loglevel','error','-i',w,'-af','silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse','-ar','24000','-ac','1','-b:a','96k',f'{out}/{sc["key"]}.mp3'],check=True)
    print(sc['key'],round(d,2))
print('total',round(tot,1))
