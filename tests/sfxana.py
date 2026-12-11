# measures the rendered turbo cues: length (above -30 dB of own peak), level, spectral centroid, share of energy per band
import sys,wave,numpy as np
def load(f):
    w=wave.open(f);d=np.frombuffer(w.readframes(w.getnframes()),dtype='<i2').astype(float)/32767;return d,w.getframerate()
d,sr=load(sys.argv[1]);kinds=['d1','d2','d3','land','start','item']
print('kind   peak   rms(dB)  len(s)  centroid(Hz)  <400  400-1500  1500-5000  >5000')
for i,k in enumerate(kinds):
    s=d[int((.1+i*2)*sr):int((.1+i*2+1.95)*sr)];pk=abs(s).max()
    env=np.sqrt(np.convolve(s*s,np.ones(441)/441,'same'));on=np.where(env>env.max()*10**(-30/20))[0];ln=(on[-1]-on[0])/sr if len(on) else 0
    seg=s[on[0]:on[-1]+1] if len(on) else s;rms=20*np.log10(np.sqrt((seg**2).mean())+1e-9)
    F=abs(np.fft.rfft(seg*np.hanning(len(seg))))**2;fr=np.fft.rfftfreq(len(seg),1/sr);cen=(F*fr).sum()/F.sum();tot=F.sum()
    b=[F[(fr>=a)&(fr<z)].sum()/tot*100 for a,z in[(0,400),(400,1500),(1500,5000),(5000,22050)]]
    print(f'{k:6s} {pk:5.2f}  {rms:7.1f}  {ln:5.2f}   {cen:8.0f}     {b[0]:4.0f}  {b[1]:6.0f}  {b[2]:8.0f}  {b[3]:6.0f}')
if len(sys.argv)>2:
    c,sr=load(sys.argv[2]);print('coast: rms per second (dB):',' '.join(f'{20*np.log10(np.sqrt((c[i*sr:(i+1)*sr]**2).mean())+1e-9):.0f}' for i in range(len(c)//sr)))
