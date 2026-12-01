"""Vercel API adapter for the internal, simulated-task dashboard.
Postgres transaction serializes updates across serverless instances.
"""
import copy, os, ipaddress, time, logging
from contextlib import contextmanager
import server as core

class ConfigurationError(Exception): pass

def initial_state():
    pw=os.environ.get('GT_ADMIN_PASSWORD','')
    if len(pw)<12 or pw in ('DemoAdmin123!','DemoMember123!'):
        raise ConfigurationError('Thiếu GT_ADMIN_PASSWORD (mật khẩu mới tối thiểu 12 ký tự).')
    return dict(users=[core.make_user('admin',pw,'admin')],tasks=[],withdrawals=[],settings=copy.deepcopy(core.SETTINGS),ledger=[],notifications=[],topAwards=[],sessions={})

@contextmanager
def database():
    url=os.environ.get('DATABASE_URL') or os.environ.get('POSTGRES_URL')
    if not url: raise ConfigurationError('Thiếu DATABASE_URL. Hãy kết nối Neon trong Vercel Storage.')
    import psycopg
    from psycopg.types.json import Jsonb
    with psycopg.connect(url,connect_timeout=5) as conn:
        with conn.cursor() as cur:
            cur.execute('SET LOCAL lock_timeout = \'5s\'')
            # Serialize schema initialization too, including concurrent cold starts.
            cur.execute('SELECT pg_advisory_xact_lock(7120712)')
            cur.execute('CREATE TABLE IF NOT EXISTS gt_demo_state (id integer PRIMARY KEY CHECK(id=1), payload jsonb NOT NULL)')
            cur.execute('SELECT payload FROM gt_demo_state WHERE id=1 FOR UPDATE')
            row=cur.fetchone()
            if row is None:
                d=initial_state(); cur.execute('INSERT INTO gt_demo_state (id,payload) VALUES (1,%s)',(Jsonb(d),))
            else: d=row[0]
            before=copy.deepcopy(d)
            yield d
            if before!=d: cur.execute('UPDATE gt_demo_state SET payload=%s WHERE id=1',(Jsonb(d),))
        # psycopg connection context commits before the HTTP response is sent.

class CloudHandler(core.Handler):
    endpoint=''
    scheme='https'
    def send_json(self,o,status=200,cookie=None):
        self.response=(o,status,cookie)
    def emit(self,o,status=200,cookie=None):
        if cookie: cookie+='; Secure'
        core.Handler.send_json(self,o,status,cookie)
    def dispatch(self,method):
        self.response=None
        try:
            if (self.endpoint=='action') != (method=='POST'):
                return self.emit(dict(ok=False,message='Phương thức không hợp lệ.'),405)
            if self.endpoint not in ('state','action','health'):
                return self.emit(dict(ok=False,message='API không tồn tại.'),404)
            self.path='/api/'+self.endpoint
            # Header provided by Vercel, never a browser form field.
            raw=self.headers.get('x-vercel-forwarded-for','').strip()
            try: ip=str(ipaddress.ip_address(raw))
            except ValueError: ip='unknown'
            self.client_address=(ip,0)
            with database() as d:
                old=copy.deepcopy(d)
                sessions=d.setdefault('sessions',{})
                for k,v in list(sessions.items()):
                    if v[1]<=time.time(): sessions.pop(k,None)
                tok=core.REQUEST_DB.set(d)
                try:
                    if method=='GET': core.Handler.do_GET(self)
                    else: core.Handler.do_POST(self)
                finally: core.REQUEST_DB.reset(tok)
                if self.response is None: raise RuntimeError('No API response')
                if self.response[1]>=400: d.clear(); d.update(old)
            return self.emit(*self.response)
        except ConfigurationError as e:
            return self.emit(dict(ok=False,message=str(e)),503)
        except (BrokenPipeError,ConnectionAbortedError,ConnectionResetError): return
        except Exception:
            logging.exception('Vercel API request failed')
            return self.emit(dict(ok=False,message='Không kết nối được database. Kiểm tra cấu hình và Runtime Logs trên Vercel.'),503)
    def do_GET(self): self.dispatch('GET')
    def do_POST(self): self.dispatch('POST')
