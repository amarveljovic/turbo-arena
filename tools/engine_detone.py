# Takes the droning pure tones out of the engine loops without breaking the loop seam.
# Works on the whole file in the frequency domain (the file is one loop period, so the result still loops cleanly):
# every narrow peak that sticks out of the local spectrum by more than `ratio` is pulled down to that level,
# then a gentle dip around the boom region and a soft high cut are applied.
import sys,wave,numpy as np
def run(src,dst,ratio=1.6,boom=(150,300,-4.5),hicut=5200):
    w=wave.open(src);sr=w.getframerate();x=np.frombuffer(w.readframes(w.getnframes()),dtype=np.int16).astype(float)/32768;w.close()
    X=np.fft.rfft(x);f=np.fft.rfftfreq(len(x),1/sr);mag=np.abs(X)
    k=max(9,int(len(mag)*0.012))|1;pad=np.pad(mag,k//2,mode='edge')
    med=np.array([np.median(pad[i:i+k]) for i in range(len(mag))])
    lim=np.maximum(med*ratio,1e-9);g=np.minimum(1,lim/np.maximum(mag,1e-12))
    g=np.convolve(g,np.ones(3)/3,mode='same')
    lo,hi,db=boom;c=(lo*hi)**.5;bw=np.log2(hi/lo)
    eq=10**((db*np.exp(-(np.log2(np.maximum(f,1)/c)/(bw/2))**2))/20)
    hc=1/np.sqrt(1+(f/hicut)**6)
    y=np.fft.irfft(X*g*eq*hc,len(x));y*=0.16/np.sqrt((y**2).mean());y=np.clip(y,-.98,.98)
    o=wave.open(dst,'w');o.setnchannels(1);o.setsampwidth(2);o.setframerate(sr);o.writeframes((y*32767).astype(np.int16).tobytes());o.close()
    Y=np.abs(np.fft.rfft(y));print(dst,'strongest bin / median before %.0f after %.0f'%(mag.max()/np.median(mag[(f>80)&(f<4000)]),Y.max()/np.median(Y[(f>80)&(f<4000)])))
for n in ['idle','mid','high']:run(f'assets/sfx/engine_{n}.wav',f'assets/sfx/engine_{n}2.wav')
