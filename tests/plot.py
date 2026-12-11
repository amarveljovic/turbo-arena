import json,sys,math
import matplotlib;matplotlib.use('Agg');import matplotlib.pyplot as plt
def panel(ax,d,title,names,cols):
    tr=d['__track'];pts=tr['pts'];W=tr['W']
    def edge(o):return [p[0]+p[2]*o for p in pts],[p[1]+p[3]*o for p in pts]
    xo,zo=edge(W+2.2);xi,zi=edge(-(W+2.2))
    ax.fill(xo+xi[::-1],zo+zi[::-1],color='#3b3d44')
    for o,c,lw in [(W,'#ffffff',1.2),(-W,'#ffffff',1.2),(0,'#8a8c93',.5)]:
        x,z=edge(o);ax.plot(x,z,color=c,lw=lw,ls='--' if o==0 else '-')
    for o in (pts[0][4],-pts[0][4]):
        x,z=edge(o);ax.plot(x,z,color='#b0483a',lw=1.5)
    i0=tr['i0']-20
    for bi,bo in tr.get('boxes',[]):
        p=pts[(bi-i0)//4];ax.plot(p[0]+p[2]*bo,p[1]+p[3]*bo,marker='s',ms=6,color='#7ff6ff',mec='k',zorder=5)
    for n,c in zip(names,cols):
        r=d[n]['rec'];lv=d[n]['levels']
        ax.plot([x[3] for x in r],[x[4] for x in r],color=c,lw=2.2,label=n.replace('_',' '))
        t0=next(x[0] for x in r if x[7]!=0)
        for L,mk in (('1','o'),('2','D'),('3','*')):
            if L in lv:
                q=min(r,key=lambda x:abs(x[0]-lv[L]));ax.plot(q[3],q[4],marker=mk,ms=9,color=['#3fa9ff','#ffc21f','#ff2e3e'][int(L)-1],mec='k',zorder=6)
    ax.set_aspect('equal');ax.invert_xaxis();ax.set_title(title,fontsize=11);ax.axis('off');ax.legend(fontsize=8,loc='lower center',ncol=3,frameon=False)
R=json.load(open('R.json'));L=json.load(open('L.json'))
fig,axs=plt.subplots(2,2,figsize=(14,12),facecolor='#f4f1ea')
c3=['#ff5a4d','#ffd23a','#39d98a']
panel(axs[0][0],R,'Rechtskurve: drei Linien im selben Drift (innen / Mitte / außen)',['innen','mitte','aussen'],c3)
panel(axs[0][1],L,'Spiegelverkehrt (Linkskurve)',['innen','mitte','aussen'],c3)
panel(axs[1][0],R,'Rechts: eng → sofort weit zur äußeren Box → wieder zu',['eng_weit_eng','abnahme_box_aussen','daumen_gegen_halten'],['#c77dff','#4cc9f0','#f4a261'])
panel(axs[1][1],L,'Spiegelverkehrt',['eng_weit_eng','abnahme_box_aussen','daumen_gegen_halten'],['#c77dff','#4cc9f0','#f4a261'])
rows=[]
for n in ['innen','mitte','aussen','eng_weit_eng','abnahme_box_aussen','daumen_gegen_halten','neutral_halten']:
    r=R[n]['rec'];t0=next(x[0] for x in r if x[7]!=0);lv=R[n]['levels'];lvL=L[n]['levels']
    rows.append(f"{n.replace('_',' '):22s} blau {lv.get('1',0)-t0:4.2f}s  gelb {lv.get('2',0)-t0 if '2' in lv else float('nan'):4.2f}s  rot {lv.get('3',0)-t0 if '3' in lv else float('nan'):4.2f}s   Bandenkontakte R/L: {R[n]['hits']}/{L[n]['hits']}")
fig.text(.5,.005,'Ladezeit ab Driftbeginn (Kreis = blau, Raute = gelb, Stern = rot):\n'+'\n'.join(rows),ha='center',va='bottom',family='monospace',fontsize=9)
plt.tight_layout(rect=[0,.13,1,1]);plt.savefig(sys.argv[1],dpi=110);print('\n'.join(rows))
