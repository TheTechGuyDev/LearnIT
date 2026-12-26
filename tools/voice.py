# usage: gen.py N   Records video N (0 = welcome) from say.json into lesson-N.mp3, with phrase times in tN.json.
import re,sherpa_onnx as so,numpy as np,json,sys,subprocess,soundfile as sf
K='models/kokoro-multi-lang-v1_0/'
tts=so.OfflineTts(so.OfflineTtsConfig(model=so.OfflineTtsModelConfig(kokoro=so.OfflineTtsKokoroModelConfig(model=K+'model.onnx',voices=K+'voices.bin',tokens=K+'tokens.txt',data_dir=K+'espeak-ng-data',dict_dir=K+'dict',lexicon='lex.txt'),num_threads=1)))
SUB=[('SQL','S Q L'),('CSV','C S V'),('PDF','P D F'),('.xlsx','x l s x'),('office.com','office dot com'),('AA, AB','ei ei, ei b'),('COUNTA','count ei'),('365','three sixty five'),('A to Z','ei to Z'),('Z to A','Z to ei')]
SR=24000;O=sys.argv[2] if len(sys.argv)>2 else '/home/user/learnit/audio/'
i=int(sys.argv[1]);t=.5;buf=[np.zeros(int(.5*SR),'f4')];T=[]
for tx,wait in json.load(open('say.json'))[i]:
    for a,b in SUB: tx=tx.replace(a,b)
    x=np.array(tts.generate(tx,sid=16,speed=.92).samples,'f4')
    e=np.convolve(np.abs(x),np.ones(240)/240,'same');k=np.where(e>.012)[0];x=x[max(0,k[0]-240):k[-1]+960]
    x[:240]*=np.linspace(0,1,240);x[-240:]*=np.linspace(1,0,240);x*=.11/np.sqrt((x**2).mean())
    d=len(x)/SR;T.append([round(t,3),round(t+d,3)]);g=np.zeros(int((.85+wait)*SR),'f4');buf+=[x,g];t+=(len(x)+len(g))/SR
sf.write(f'l{i}.wav',np.concatenate(buf),SR)
subprocess.run(['ffmpeg','-y','-v','error','-i',f'l{i}.wav','-af','loudnorm=I=-16:TP=-1.5','-ar','44100','-ac','1','-b:a','56k',O+f'lesson-{i}.mp3'],check=True)
json.dump([T,round(t,2)],open(f't{i}.json','w'));print(i,round(t,1),flush=True)
