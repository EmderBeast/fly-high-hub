import json,subprocess,sys
T=json.load(open('build/timing.json')); silent,tag,out=sys.argv[1:4]
acc=0.4; ins=[]; f=[]
for i,s in enumerate(T):
    ins+=['-i',f'build/{s["id"]}_{tag}.wav']; f.append(f'[{i+1}]adelay={int(acc*1000)}:all=1[a{i}]'); acc+=s['dur']+0.6
fc=';'.join(f)+';'+''.join(f'[a{i}]' for i in range(len(T)))+f'amix=inputs={len(T)}:normalize=0,loudnorm=I=-16:TP=-1.5[out]'
subprocess.run(['ffmpeg','-loglevel','error','-y','-i',silent,*ins,'-filter_complex',fc,'-map','0:v','-map','[out]','-c:v','libx264','-crf','24','-preset','slow','-pix_fmt','yuv420p','-c:a','aac','-b:a','160k','-ar','48000','-shortest','-movflags','+faststart',out],check=True)
