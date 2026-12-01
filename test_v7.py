import os, subprocess, tempfile, shutil, time, pathlib, urllib.request, json, http.cookiejar, sys
src=pathlib.Path(__file__).resolve().parent
with tempfile.TemporaryDirectory() as tmp:
 p=pathlib.Path(tmp); shutil.copytree(src,p/'web',dirs_exist_ok=True,ignore=shutil.ignore_patterns('data-v7.json','database.json','__pycache__')); root=p/'web'; port=int(os.environ.get('GT_TEST_PORT','8097')); base=f'http://127.0.0.1:{port}'
 log=open(p/'log','w+'); proc=subprocess.Popen([sys.executable,'server.py'],cwd=root,env={**os.environ,'PORT':str(port)},stdout=log,stderr=log)
 try:
  for i in range(60):
   try: urllib.request.urlopen(base+'/api/health',timeout=1);break
   except Exception:time.sleep(.15)
  def client():return urllib.request.build_opener(urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar()))
  m,a=client(),client()
  def call(c,action=None,**kw):
   req=urllib.request.Request(base+('/api/action' if action else '/api/state'),data=json.dumps(dict(action=action,**kw)).encode() if action else None,headers={'Content-Type':'application/json'} if action else {})
   try:return json.load(c.open(req,timeout=5))
   except urllib.error.HTTPError as e:return json.load(e)
  assert call(m,'login',username='uservip',password='DemoMember123!')['ok']; assert call(a,'login',username='admin',password='DemoAdmin123!')['ok']
  assert 'users' not in call(m); assert not call(m,'notice',title='x',body='x')['ok']; assert not call(m,'adjust',id=call(m)['me']['id'],amount=50,note='x')['ok']; print('PASS authentication and access control')
  tid=call(m,'demo_task')['id']; assert call(a,'task_status',id=tid,status='approved')['ok']; assert not call(a,'task_status',id=tid,status='approved')['ok']; assert call(m)['me']['balance']==15350
  assert call(m,'demo_task')['ok'];assert not call(m,'demo_task')['ok']; print('PASS quota, review, no duplicate credits')
  assert call(m,'withdraw',amount=10000,bank='Demo',account='000000',holder='DEMO')['ok']; w=call(m)['withdrawals'][0]; assert call(a,'withdraw_status',id=w['id'],status='rejected')['ok']; assert not call(a,'withdraw_status',id=w['id'],status='rejected')['ok'];assert call(m)['me']['balance']==15350;print('PASS withdrawal/refund')
  assert call(a,'notice',title='Test',body='Demo message')['ok']; assert call(m)['notifications'][0]['title']=='Test'
  assert call(m,'password',old='DemoMember123!',new='DemoMember456!')['ok']; assert not call(client(),'login',username='uservip',password='DemoMember123!')['ok'];print('PASS notice and password')
  assert call(a,'maintenance',enabled=True,message='Test maintenance')['ok'];assert call(m)['settings']['maintenanceMode'];assert not call(m,'demo_task')['ok'];assert call(a,'maintenance',enabled=False,message='Test done')['ok'];print('PASS maintenance')
  assert call(a,'adjust',id=call(m)['me']['id'],amount=500,note='Test adjustment')['ok']; assert call(m)['me']['balance']==15850; assert call(m)['ledger'][0]['amount']==500
  assert call(a,'adjust',id=call(m)['me']['id'],amount=-500,note='Test debit')['ok']; assert call(m)['me']['balance']==15350; print('PASS wallet ledger')
  try:urllib.request.urlopen(base+'/data-v7.json');raise AssertionError('database exposed')
  except urllib.error.HTTPError as e:assert e.code==404
 finally:
  proc.terminate();proc.wait(timeout=5);log.close()
import server, copy
day=server.day(server.now()); D=server.DAY; uid='test'; db={'settings':copy.deepcopy(server.SETTINGS),'tasks':[]}
for n,r in [(300,400),(500,500),(800,600)]:
 db['tasks']=[dict(moneyStatus='approved',linkVisited=True,userId=uid,completedAt=day-i*D+1000) for i in (1,2,3) for _ in range(n)]
 assert server.rate(db,uid)['current']==r
 print('PASS rate',n,r)
db['tasks']=[dict(moneyStatus='approved',linkVisited=True,userId=uid,completedAt=day-i*D+1000) for i in (1,3,4) for _ in range(800)]
assert server.rate(db,uid)['current']==350
print('PASS nonconsecutive days')

