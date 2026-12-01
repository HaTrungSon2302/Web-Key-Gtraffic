"""Exercise the cloud HTTP adapter with a transactional in-memory test store.
Does not contact Vercel or Neon; use the deployment checks in README for that.
"""
import os, json, threading, copy, unittest
from contextlib import contextmanager
from urllib.request import Request, urlopen
from urllib.error import HTTPError
from unittest.mock import patch
import cloud, server

class AdapterTests(unittest.TestCase):
    def test_requests(self):
        with patch.dict(os.environ, {'GT_ADMIN_PASSWORD':'TestOnlyCloud123!'}):
            db=cloud.initial_state()
        lock=threading.Lock()
        @contextmanager
        def memory_store():
            with lock:
                d=copy.deepcopy(db)
                yield d
                db.clear();db.update(d)
        class LocalAdapter(cloud.CloudHandler):
            def dispatch(self,method):
                self.endpoint=self.path.split('/')[-1]
                super().dispatch(method)
            def log_message(self,*args): pass
        with patch.object(cloud,'database',memory_store):
            with server.Server(('127.0.0.1',0),LocalAdapter) as httpd:
                thread=threading.Thread(target=httpd.serve_forever,daemon=True); thread.start()
                host='127.0.0.1:'+str(httpd.server_port);base='http://'+host
                def call(endpoint='state',cookie='',origin=None,**data):
                    headers={'x-vercel-forwarded-for':'192.0.2.1'}
                    if cookie: headers['Cookie']=cookie
                    if data: headers['Content-Type']='application/json';headers['Origin']=origin or 'https://'+host
                    try: res=urlopen(Request(base+'/api/'+endpoint,data=json.dumps(data).encode() if data else None,headers=headers),timeout=5)
                    except HTTPError as e:res=e
                    with res:return res.status,json.load(res),res.headers.get('Set-Cookie','')
                try:
                    self.assertEqual(call('health')[0],200)
                    self.assertIsNone(call()[1]['me'])
                    self.assertEqual(call('action',action='login',username='admin',password='TestOnlyCloud123!',origin='https://wrong.example')[0],400)
                    status,body,cookie=call('action',action='login',username='admin',password='TestOnlyCloud123!')
                    self.assertEqual(status,200);self.assertIn('Secure',cookie);self.assertIn('HttpOnly',cookie)
                    token=cookie.split(';')[0];self.assertEqual(call(cookie=token)[1]['me']['role'],'admin')
                    self.assertNotIn('passwordHash',call(cookie=token)[1]['me'])
                    self.assertEqual(call('action',cookie=token,action='create_user',username='testmember',password='SamplePassword123!',balance=10000)[0],200)
                    status,body,cookie=call('action',action='login',username='testmember',password='SamplePassword123!');member=cookie.split(';')[0]
                    self.assertEqual(status,200);self.assertEqual(call(cookie=member)[1]['me']['balance'],10000)
                    self.assertNotIn('users',call(cookie=member)[1]);self.assertEqual(call('action',cookie=member,action='adjust',id='none',amount=100,note='unauthorized')[0],400)
                    self.assertEqual(call('action',cookie=member,action='logout')[0],200);self.assertIsNone(call(cookie=member)[1]['me'])
                finally: httpd.shutdown();thread.join(timeout=2)
    def test_missing_env(self):
        with patch.dict(os.environ,{},clear=True):
            with self.assertRaises(cloud.ConfigurationError):
                with cloud.database(): pass
            with self.assertRaises(cloud.ConfigurationError): cloud.initial_state()
if __name__=='__main__': unittest.main(verbosity=2)
