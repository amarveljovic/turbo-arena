import json,sys;d=json.load(open(sys.argv[1] if len(sys.argv)>1 else '/tmp/harness/drift_out.json'))
for n,v in d.items():
  if n=='__track':continue
  r=v['rec'];ss=[x[5] for x in r if x[0]>0.7]
  b=[x for x in r if abs(x[1]-420)<=1]
  print(n,'steer',min(ss),max(ss),'sat%',round(100*sum(abs(s)>=1 for s in ss)/len(ss)),'lat@420',b[0][2] if b else None,'lat range',min(x[2] for x in r if x[0]>1),max(x[2] for x in r if x[0]>1),'levels',v['levels'],'hits',v['hits'])
