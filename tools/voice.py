# Records the narration. usage, from the folder that holds models/ and say.json (made by: node tools/build.js --say FOLDER):
#   python3 voice.py lexicon        writes lex.txt, with a pronunciation for every word in the scripts
#   python3 voice.py N [N ...]      records lessons N into ../learnit/audio and their phrase times into t/N.json
#   python3 voice.py times          gathers t/*.json into ../learnit/media/times.json
import re,json,sys,os,subprocess
W=os.path.join(os.path.dirname(os.path.realpath(__file__)),'..');K='models/kokoro-multi-lang-v1_0/'
SAY={'SQL':'S Q L','CSV':'C S V','PDF':'P D F','KPI':'K P I','DAX':'dax','VBA':'V B A','AI':'ei I','IDs':'I dees','ID':'I D','A/B':'ei B','CTE':'C T E','CTEs':'C T ease','URL':'U R L','API':'ei P I','CV':'C V','.xlsx':'x l s x','.csv':'dot C S V','office.com':'office dot com','AA, AB':'ei ei, ei b','365':'three sixty five','A to Z':'ei to Z','Z to A':'Z to ei',
 'COUNTA':'count ei','COUNTBLANK':'count blank','SUMIFS':'sum ifs','SUMIF':'sum if','COUNTIFS':'count ifs','COUNTIF':'count if','AVERAGEIFS':'average ifs','AVERAGEIF':'average if','IFERROR':'if error','IFNA':'if N ei','VLOOKUP':'V lookup','HLOOKUP':'H lookup','XLOOKUP':'X lookup','TEXTJOIN':'text join','TEXTSPLIT':'text split','TEXTBEFORE':'text before','TEXTAFTER':'text after','EOMONTH':'E O month','EDATE':'E date','DATEDIF':'date diff','NETWORKDAYS':'network days','SORTBY':'sort by','CONCAT':'con cat','COALESCE':'coalesce','ROW_NUMBER':'row number','DENSE_RANK':'dense rank','STDEV.S':'standard deviation S','STDEV':'standard deviation','CORREL':'correl','FORECAST.LINEAR':'forecast linear','ISO':'I S O','MIN':'min','MAX':'max','AVG':'A V G','LEN':'len','LEFT JOIN':'left join','STRFTIME':'S T R F time','PIN':'pin','ETL':'E T L','IT':'I T','UK':'U K','PC':'P C','HR':'H R','GDPR':'G D P R','XML':'X M L','JSON':'jason','IQR':'I Q R','PivotTables':'pivot tables','PivotTable':'pivot table','PivotCharts':'pivot charts','PivotChart':'pivot chart','PMT':'P M T','LearnIT':'learnit','NULLs':'nulls','NULLIF':'null if','GitHub':'git hub','LinkedIn':'linked in','pandas':'pandas','Power BI':'power B I','xlsm':'x l s m','R squared':'R squared'}
ONES='zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split();TENS='x x twenty thirty forty fifty sixty seventy eighty ninety'.split()
def num(n):
    n=int(n)
    if n<20:return ONES[n]
    if n<100:return TENS[n//10]+('' if n%10==0 else ' '+ONES[n%10])
    if n<1000:return ONES[n//100]+' hundred'+('' if n%100==0 else ' and '+num(n%100))
    if n>=10**6:return num(n//10**6)+' million'+('' if n%10**6==0 else ' '+num(n%10**6))
    return num(n//1000)+' thousand'+('' if n%1000==0 else ' '+num(n%1000))
def ordinal(n):
    w=num(n).split(' ');e={'one':'first','two':'second','three':'third','five':'fifth','eight':'eighth','nine':'ninth','twelve':'twelfth'};l=w[-1];w[-1]=e.get(l,l[:-1]+'ieth' if l.endswith('y') else l+'th');return ' '.join(w)
KEYS=re.compile(r'(?<![A-Za-z0-9_])('+'|'.join(map(re.escape,sorted(SAY,key=len,reverse=True)))+r')(?![A-Za-z0-9_])')
def spoken(t):
    t=t.replace('é','e')
    t=re.sub(r'\bF(\d+)\b',lambda m:'F '+num(m[1]),t);t=KEYS.sub(lambda m:SAY[m[1]],t)
    t=re.sub(r'\b([A-L])(\d{1,3})\b',lambda m:('ei' if m[1]=='A' else m[1])+' '+num(m[2]),t)
    t=re.sub(r'\b(column|columns|group|version|grade|plan|and|or|option|test|cell|letter|table|by|to|is|Group|Column) A\b(?! [a-z])',r'\1 ei',t)
    t=re.sub(r'\$([\d.,]+ (?:million|thousand))',r'\1 dollars',t);t=re.sub(r'\$([\d,]+(?:\.\d+)?)',r'\1 dollars',t).replace('%',' percent')
    t=re.sub(r'(?<=\d),(?=\d{3})','c',t) # a number written with commas is an amount, not a year
    def one(m):
        w=m[0];amount='c' in w;w=w.replace('c','')
        if '.' in w:a,b=w.split('.');return num(a)+' point '+' '.join(ONES[int(d)] for d in b)
        n=int(w)
        if not amount and 1900<=n<2100 and n%100>9:return num(n//100)+' '+num(n%100)
        return num(n)
    t=re.sub(r'\b(\d+)(st|nd|rd|th)\b',lambda m:ordinal(int(m[1])),t)
    return re.sub(r'\d[\dc]*(?:\.\d+)?',one,t).replace('-',' ')
if __name__=='__main__' and sys.argv[1]=='lexicon':
    from lexicon import CUSTOM
    import espeakng_loader
    from phonemizer.backend.espeak.wrapper import EspeakWrapper
    EspeakWrapper.set_library(espeakng_loader.get_library_path());EspeakWrapper.set_data_path(espeakng_loader.get_data_path())
    from misaki.espeak import EspeakFallback
    E=EspeakFallback(british=False);src=[s for s in open(K+'lexicon-us-en.txt',encoding='utf8')];have={s.split(' ',1)[0] for s in src}
    words=set(w for v in json.load(open('say.json')).values() for s,_ in v for w in re.findall(r"[a-z']+",spoken(s).lower()));class_=type('T',(),{})
    new={}
    for w in sorted(words):
        w=w.strip("'")
        if w and w not in CUSTOM and w not in have:
            t=class_();t.text=w;p=E(t)[0]
            if p:new[w]=' '.join(c for c in p if c not in '\u200d')
    out=[f'{k} {v}\n' for k,v in {**new,**CUSTOM}.items()]+[s for s in src if s.split(' ',1)[0] not in CUSTOM]
    open('lex.txt','w',encoding='utf8').writelines(out);print(len(new),'words added:',' '.join(f'{k}[{v.replace(" ","")}]' for k,v in new.items()))
elif __name__=='__main__' and sys.argv[1]=='times':
    f=os.path.join(W,'media/times.json');d=json.load(open(f))
    for n in os.listdir('t'):d[n[:-5]]=json.load(open('t/'+n))
    json.dump(d,open(f,'w'),separators=(',',':'));print(len(d),'recordings')
elif __name__=='__main__':
    import sherpa_onnx as so,numpy as np,soundfile as sf
    tts=so.OfflineTts(so.OfflineTtsConfig(model=so.OfflineTtsModelConfig(kokoro=so.OfflineTtsKokoroModelConfig(model=K+'model.onnx',voices=K+'voices.bin',tokens=K+'tokens.txt',data_dir=K+'espeak-ng-data',dict_dir=K+'dict',lexicon='lex.txt'),num_threads=1)))
    SR=24000;A=json.load(open('say.json'));os.makedirs('t',exist_ok=True);os.makedirs('w',exist_ok=True)
    def h(s): # must match hash() in build.js
        v=0
        for c in json.dumps(s,separators=(',',':'),ensure_ascii=False):v=(v*31+ord(c))&0xffffffff
        return v-(1<<32) if v>>31 else v
    for i in sys.argv[1:]:
        t=.5;buf=[np.zeros(int(.5*SR),'f4')];T=[]
        words=sum(len(s.split()) for s,_ in A[i]);gap=.85+max(0,(500-words)*.33/len(A[i])) # short scripts get slightly longer pauses
        for tx,wait in A[i]:
            x=np.array(tts.generate(spoken(tx),sid=16,speed=.92).samples,'f4')
            e=np.convolve(np.abs(x),np.ones(240)/240,'same');k=np.where(e>.012)[0];x=x[max(0,k[0]-240):k[-1]+960]
            x[:240]*=np.linspace(0,1,240);x[-240:]*=np.linspace(1,0,240);x*=.11/np.sqrt((x**2).mean())
            d=len(x)/SR;T.append([round(t,2),round(t+d,2)]);g=np.zeros(int((gap+wait)*SR),'f4');buf+=[x,g];t+=(len(x)+len(g))/SR
        sf.write(f'w/{i}.wav',np.concatenate(buf),SR)
        subprocess.run(['ffmpeg','-y','-v','error','-i',f'w/{i}.wav','-af','loudnorm=I=-16:TP=-1.5','-ar','24000','-ac','1','-b:a','40k',os.path.join(W,f'audio/lesson-{i}.mp3')],check=True)
        json.dump([T,round(t,2),h(A[i])],open(f't/{i}.json','w'));print(i,round(t,1),flush=True)
