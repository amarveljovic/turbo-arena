# spectrogram of the six turbo cues + band levels above 400 Hz (what a phone speaker plays)
import sys,wave,numpy as np,matplotlib;matplotlib.use('Agg');import matplotlib.pyplot as plt
w=wave.open(sys.argv[1]);sr=w.getframerate();d=np.frombuffer(w.readframes(w.getnframes()),dtype='<i2').astype(float)/32767
kinds=[('d1','Drift-Turbo 1 (blau)'),('d2','Drift-Turbo 2 (gelb)'),('d3','Drift-Turbo 3 (rot)'),('land','Landeschub (Trick)'),('start','Raketenstart'),('item','Turbo-Kapsel')]
fig,ax=plt.subplots(2,3,figsize=(13,6.4),dpi=110);fig.patch.set_facecolor('#14161c')
for i,(k,name) in enumerate(kinds):
    s=d[int((.05+i*2)*sr):int((.05+i*2+1.6)*sr)];a=ax[i//3][i%3]
    a.specgram(s,NFFT=1024,Fs=sr,noverlap=896,cmap='magma',vmin=-110,vmax=-40);a.set_ylim(0,4000);a.set_title(name,color='w',fontsize=11);a.tick_params(colors='#aab');a.set_xlabel('s',color='#aab');a.set_ylabel('Hz',color='#aab')
    F=np.fft.rfft(s);fr=np.fft.rfftfreq(len(s),1/sr);F[(fr<400)|(fr>5000)]=0;m=np.fft.irfft(F);env=np.sqrt(np.convolve(m*m,np.ones(441)/441,'same'))
    print(f'{k:6s} mid-band peak {20*np.log10(env.max()+1e-9):6.1f} dB   mid-band energy {10*np.log10((m*m).sum()/sr+1e-12):6.1f} dB')
plt.tight_layout();plt.savefig(sys.argv[2],facecolor=fig.get_facecolor());print('ok',sys.argv[2])
