"""Local-only task dashboard demo. No external traffic or payment requests."""
import http.server, json, os, time, threading, tempfile, secrets, hashlib, hmac, sys, re
from pathlib import Path
from urllib.parse import urlsplit
from http.cookies import SimpleCookie
from contextvars import ContextVar
REQUEST_DB=ContextVar("request_db",default=None)
BASE=Path(__file__).resolve().parent
DB=BASE/'data-v7.json'; LOCK=threading.RLock(); DAY=86400000
STATIC=BASE/'public'
SETTINGS=dict(rewardPerKey=350,minWithdraw=10000,rateRules=[dict(minLinksPerDay=n,maintainDays=3,rewardRate=r) for n,r in [(300,400),(500,500),(800,600)]],topBonuses=[200000,100000,50000],leaderboardEnabled=True,maintenanceMode=False,maintenanceMessage='Hệ thống đang bảo trì. Vui lòng quay lại sau.')
def now(): return int(time.time()*1000)
def day(t): return (int(t)+25200000)//DAY*DAY-25200000
def uid(): return secrets.token_hex(12)
def hashpw(p):
    s=secrets.token_hex(16); return s+':'+hashlib.pbkdf2_hmac('sha256',p.encode(),bytes.fromhex(s),240000).hex()
def verify(p,h):
    try:
        s,v=h.split(':'); return hmac.compare_digest(v,hashlib.pbkdf2_hmac('sha256',p.encode(),bytes.fromhex(s),240000).hex())
    except (ValueError,AttributeError): return False
def make_user(name,p,role='member',balance=0): return dict(id=uid(),username=name,passwordHash=hashpw(p),role=role,status='approved',balance=balance,totalEarned=balance,createdAt=now())
def save(d):
    if REQUEST_DB.get() is not None: return
    fd,p=tempfile.mkstemp(dir=BASE,prefix='.v7-');
    try:
        with os.fdopen(fd,'w',encoding='utf-8') as f: json.dump(d,f,ensure_ascii=False)
        os.replace(p,DB)
    finally:
        if os.path.exists(p): os.unlink(p)
def load():
    if REQUEST_DB.get() is not None: return REQUEST_DB.get()
    if not DB.exists():
        a=make_user('admin',os.environ.get('GT_ADMIN_PASSWORD','DemoAdmin123!'),'admin'); u=make_user('uservip','DemoMember123!',balance=15000)
        d=dict(users=[a,u],tasks=[],withdrawals=[],settings=SETTINGS.copy(),ledger=[],notifications=[],topAwards=[])
        d['ledger'].append(dict(id=uid(),userId=u['id'],amount=15000,balance=15000,kind='opening',note='Số dư mẫu ban đầu',createdAt=now()))
        save(d)
    return json.loads(DB.read_text(encoding='utf-8'))
def public(u): return {k:v for k,v in u.items() if k!='passwordHash'}
def require(ok,msg='Không được phép.'): 
    if not ok: raise ValueError(msg)
def integer(x,lo=0,hi=1000000000):
    require(type(x) is int and lo<=x<=hi,'Giá trị số không hợp lệ.'); return x
def text(x,n=200):
    require(isinstance(x,str) and 0<len(x.strip())<=n,'Nội dung không hợp lệ.'); return x.strip()
def find(rows,i):
    x=next((x for x in rows if x['id']==i),None); require(x is not None,'Không tìm thấy dữ liệu.'); return x
def approved(d,u=None): return [t for t in d['tasks'] if t['moneyStatus']=='approved' and t.get('linkVisited') and (u is None or t['userId']==u)]
def rate(d,u):
    counts={}
    for t in approved(d,u):
        k=day(t['completedAt']); counts[k]=counts.get(k,0)+1
    s=d['settings']; levels=[]; current=s['rewardPerKey']
    for r in s['rateRules']:
        ds=sorted(k for k,v in counts.items() if v>=r['minLinksPerDay']); streak=best=0; prev=None
        for k in ds:
            streak=streak+1 if prev==k-DAY else 1; best=max(best,streak); prev=k
        active=0; k=day(now()); k=k if counts.get(k,0)>=r['minLinksPerDay'] else k-DAY
        while counts.get(k,0)>=r['minLinksPerDay']: active+=1; k-=DAY
        qualified=best>=3
        if qualified: current=max(current,r['rewardRate'])
        levels.append(dict(r,qualified=qualified,activeStreak=min(3,active)))
    return dict(current=current,levels=levels,today=counts.get(day(now()),0))
def ranks(d,offset=0,days=1):
    end=day(now())+DAY-offset*DAY; start=end-days*DAY; m={u['id']:dict(id=u['id'],username=u['username'],count=0,reward=0) for u in d['users'] if u['role']=='member' and u['status']=='approved'}
    for t in approved(d):
        if start<=t['completedAt']<end and t['userId'] in m: m[t['userId']]['count']+=1; m[t['userId']]['reward']+=t['rewardAmount']
    return sorted((r for r in m.values() if r['count']),key=lambda r:(-r['count'],-r['reward'],r['username']))
def quota(d,ip):
    ts=now(); times=sorted(t['createdAt'] for t in d['tasks'] if t.get('ip')==ip and t['createdAt']>ts-DAY )
    return dict(used=len(times),limit=2,resetAt=times[0]+DAY if times else None,ip=ip,serverTime=ts)
def credit(d,u,delta,kind,note,ref=None):
    require(u['balance']+delta>=0,'Số dư không đủ.'); u['balance']+=delta
    if kind in ('task','top','adjust') and delta>0: u['totalEarned']+=delta
    d['ledger'].insert(0,dict(id=uid(),userId=u['id'],amount=delta,balance=u['balance'],kind=kind,note=note,ref=ref,createdAt=now()))
class Server(http.server.ThreadingHTTPServer):
    daemon_threads=True; allow_reuse_address=True
    def handle_error(self,*a):
        if isinstance(sys.exc_info()[1],(ConnectionAbortedError,ConnectionResetError,BrokenPipeError)): return
        super().handle_error(*a)
class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self,*a,**kw): super().__init__(*a,directory=str(STATIC),**kw)
    def end_headers(self):
        self.send_header('Cache-Control','no-store'); self.send_header('X-Content-Type-Options','nosniff'); self.send_header('Referrer-Policy','no-referrer'); self.send_header('Content-Security-Policy',"default-src 'self'; style-src 'self'; script-src 'self'; img-src 'self' data:; frame-ancestors 'none'; base-uri 'none'"); super().end_headers()
    def send_json(self,o,status=200,cookie=None):
        b=json.dumps(o,ensure_ascii=False).encode(); self.send_response(status); self.send_header('Content-Type','application/json; charset=utf-8'); self.send_header('Content-Length',str(len(b)))
        if cookie: self.send_header('Set-Cookie',cookie)
        self.end_headers(); self.wfile.write(b)
    def token(self):
        try:
            c=SimpleCookie(self.headers.get('Cookie','')); return c['gt_session'].value if 'gt_session' in c else ''
        except Exception:return ''
    def user(self,d):
        s=d.get('sessions',{}).get(self.token()); return next((u for u in d['users'] if s and s[1]>time.time() and u['id']==s[0] and u['status']!='banned'),None)
    def do_GET(self):
        p=urlsplit(self.path).path
        if p=='/api/health': return self.send_json(dict(ok=True,time=now()))
        if p=='/api/state':
            with LOCK:
                d=load(); u=self.user(d); s=d['settings']; out=dict(ok=True,settings=s,me=public(u) if u else None,serverTime=now())
                if u:
                    admin=u['role']=='admin'; i=u['id']; out.update(tasks=[t for t in d['tasks'] if admin or t['userId']==i],withdrawals=[w for w in d['withdrawals'] if admin or w['userId']==i],ledger=[l for l in d['ledger'] if admin or l['userId']==i],notifications=d['notifications'],topAwards=[a for a in d['topAwards'] if admin or a['userId']==i],rankings={k:ranks(d,*v) if s['leaderboardEnabled'] or admin else [] for k,v in [('today',(0,1)),('yesterday',(1,1)),('week',(0,7))]},quota=quota(d,self.client_address[0]),rate=rate(d,i))
                    if admin: out['users']=[public(v) for v in d['users'] if v['role']=='member']
                return self.send_json(out)
        aliases={'/':'/index.html','/admin':'/admin-dashboard.html','/get-key':'/index.html','/key':'/key.html'}
        allowed={'/'+x.name for x in STATIC.glob('*.html')}|{'/style.css','/app.js'}
        p=aliases.get(p,p if p.endswith(('.html','.js','.css')) else p+'.html')
        if p not in allowed: return self.send_error(404)
        self.path=p; super().do_GET()
    def do_POST(self):
        try:
            require(urlsplit(self.path).path=='/api/action','API không hợp lệ.')
            # Reject cross-origin browser requests; local-only cookie session.
            origin=self.headers.get('Origin'); require(not origin or origin==getattr(self,'scheme','http')+'://'+self.headers.get('Host',''),'Nguồn yêu cầu không hợp lệ.')
            require(self.headers.get('Content-Type','').split(';')[0]=='application/json','Yêu cầu JSON.')
            n=int(self.headers.get('Content-Length','0')); require(0<n<=32768,'Yêu cầu quá lớn.'); b=json.loads(self.rfile.read(n)); require(isinstance(b,dict))
            with LOCK:
                d=load(); sessions=d.setdefault('sessions',{}); a=b.get('action'); u=self.user(d)
                if a=='login':
                    name=text(b.get('username'),64).lower(); p=text(b.get('password'),128); u=next((x for x in d['users'] if x['username'].lower()==name),None)
                    require(u and verify(p,u['passwordHash']),'Sai tài khoản hoặc mật khẩu.'); require(u['status']!='banned','Tài khoản đã khóa.')
                    token=uid()+uid(); sessions.pop(self.token(),None); sessions[token]=(u['id'],time.time()+43200); save(d); return self.send_json({'ok':True,'role':u['role']},cookie=f'gt_session={token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=43200')
                if a=='logout': sessions.pop(self.token(),None); save(d); return self.send_json({'ok':True},cookie='gt_session=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0')
                require(u is not None,'Vui lòng đăng nhập.'); admin=u['role']=='admin'; s=d['settings']; result={}
                if a=='password':
                    require(verify(text(b.get('old'),128),u['passwordHash']),'Mật khẩu cũ không đúng.'); p=text(b.get('new'),128); require(len(p)>=8,'Mật khẩu ít nhất 8 ký tự.'); u['passwordHash']=hashpw(p)
                    for k,v in list(sessions.items()):
                        if v[0]==u['id'] and k!=self.token(): sessions.pop(k,None)
                elif a=='demo_task':
                    require(not admin and u['status']=='approved' and not s['maintenanceMode'],'Nhiệm vụ đang không khả dụng.'); q=quota(d,self.client_address[0]); require(q['used']<2,'Đã hết hạn mức 24 giờ.'); t=dict(id=uid(),userId=u['id'],username=u['username'],createdAt=now(),completedAt=now(),ip=self.client_address[0],moneyStatus='pending',linkVisited=True,rewardAmount=rate(d,u['id'])['current'],demo=True); d['tasks'].insert(0,t); result['id']=t['id']
                elif a=='withdraw':
                    require(not admin and u['status']=='approved','Tài khoản chưa kích hoạt.'); amount=integer(b.get('amount'),s['minWithdraw']); bank=text(b.get('bank'),80); acc=text(b.get('account'),40); holder=text(b.get('holder'),80); require(acc.isdigit(),'Số tài khoản chỉ gồm chữ số.'); w=dict(id=uid(),userId=u['id'],username=u['username'],amount=amount,bankName=bank,accountNumber=acc,accountHolder=holder,status='pending',createdAt=now(),demo=True); credit(d,u,-amount,'withdraw','Yêu cầu rút tiền mẫu',w['id']); d['withdrawals'].insert(0,w)
                else:
                    require(admin,'Chỉ Admin được thao tác.')
                    if a=='create_user':
                        name=text(b.get('username'),64).lower(); p=text(b.get('password'),128); require(re.fullmatch(r'[a-z0-9_.-]{3,64}',name) and len(p)>=8,'Tên hợp lệ, mật khẩu tối thiểu 8 ký tự.'); require(not any(x['username'].lower()==name for x in d['users']),'Tài khoản đã tồn tại.'); v=make_user(name,p); d['users'].append(v); amount=integer(b.get('balance',0));
                        if amount: credit(d,v,amount,'opening','Số dư ban đầu'); v['totalEarned']=amount
                    elif a=='adjust':
                        v=find(d['users'],b.get('id')); require(v['role']=='member'); delta=integer(b.get('amount'),-1000000000); require(delta!=0,'Số tiền khác 0.'); credit(d,v,delta,'adjust',text(b.get('note'),200))
                    elif a=='user_status':
                        v=find(d['users'],b.get('id')); require(v['role']=='member'); require(b.get('status') in ('approved','banned','pending')); v['status']=b['status']
                    elif a=='reset_password':
                        v=find(d['users'],b.get('id')); require(v['role']=='member'); p=text(b.get('password'),128); require(len(p)>=8,'Mật khẩu ít nhất 8 ký tự.'); v['passwordHash']=hashpw(p)
                        for k,val in list(sessions.items()):
                            if val[0]==v['id']: sessions.pop(k,None)
                    elif a=='task_status':
                        t=find(d['tasks'],b.get('id')); require(t['moneyStatus']=='pending' and t.get('linkVisited'),'Nhiệm vụ đã xử lý hoặc chưa hoàn tất.'); status=b.get('status'); require(status in ('approved','rejected')); t['moneyStatus']=status
                        if status=='approved': credit(d,find(d['users'],t['userId']),t['rewardAmount'],'task','Duyệt nhiệm vụ mẫu',t['id'])
                    elif a=='withdraw_status':
                        w=find(d['withdrawals'],b.get('id')); require(w['status']=='pending','Lệnh đã xử lý.'); status=b.get('status'); require(status in ('approved','rejected')); w['status']=status; w['updatedAt']=now()
                        if status=='rejected': credit(d,find(d['users'],w['userId']),w['amount'],'refund','Hoàn tiền rút mẫu',w['id'])
                    elif a=='notice': d['notifications'].insert(0,dict(id=uid(),title=text(b.get('title'),100),body=text(b.get('body'),2000),createdAt=now()))
                    elif a=='delete_notice': d['notifications'].remove(find(d['notifications'],b.get('id')))
                    elif a=='maintenance': s['maintenanceMode']=bool(b.get('enabled')); s['maintenanceMessage']=text(b.get('message'),500)
                    elif a=='settings':
                        base=integer(b.get('base'),0); minimum=integer(b.get('min'),1000); rules=b.get('rules'); bonuses=b.get('bonuses'); require(isinstance(rules,list) and len(rules)==3 and isinstance(bonuses,list) and len(bonuses)==3); rr=[]; lastn=0; lastr=base
                        for r in rules:
                            n=integer(r.get('minLinksPerDay'),lastn+1,100000); v=integer(r.get('rewardRate'),lastr+1,1000000); rr.append(dict(minLinksPerDay=n,rewardRate=v,maintainDays=3)); lastn=n; lastr=v
                        s.update(rewardPerKey=base,minWithdraw=minimum,rateRules=rr,topBonuses=[integer(v) for v in bonuses],leaderboardEnabled=bool(b.get('leaderboardEnabled')))
                    elif a=='award_top':
                        rank=integer(b.get('rank'),1,3); rows=ranks(d,1); require(len(rows)>=rank,'Không có người đạt hạng.'); date=day(now())-DAY; require(not any(x['day']==date and x['rank']==rank for x in d['topAwards']),'Hạng này đã được thưởng.'); r=rows[rank-1]; require(not any(x['day']==date and x['userId']==r['id'] for x in d['topAwards']),'Thành viên đã được thưởng ngày này.'); amount=s['topBonuses'][rank-1]; v=find(d['users'],r['id']); award=dict(id=uid(),userId=v['id'],username=v['username'],day=date,rank=rank,amount=amount,createdAt=now()); d['topAwards'].insert(0,award); credit(d,v,amount,'top','Thưởng top mẫu',award['id'])
                    else: raise ValueError('Thao tác không tồn tại.')
                save(d); return self.send_json(dict(ok=True,**result))
        except (ValueError,TypeError,KeyError,AttributeError) as e: self.send_json(dict(ok=False,message=str(e)),400)
        except Exception: self.send_json(dict(ok=False,message='Server gặp lỗi.'),500); raise
if __name__=='__main__':
    with LOCK: load()
    port=int(os.environ.get('PORT','8080'))
    with Server(('127.0.0.1',port),Handler) as server:
        print(f'Gtraffic V7 demo: http://127.0.0.1:{port}',flush=True)
        try: server.serve_forever()
        except KeyboardInterrupt: print('Đã dừng server.')
