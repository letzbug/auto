"""Offline test of the Pi delivery protocol. No network or Chromium required."""
import hashlib
import json
from pathlib import Path
import sys
import tempfile
sys.dont_write_bytecode=True
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'setup/pi'))
import receiver as screen

with tempfile.TemporaryDirectory() as temp:
    root=Path(temp)
    pack=json.loads(Path(sys.argv[1]).read_bytes())
    raw=json.dumps(pack).encode()
    file=root/'display.html'
    target="3f22e000-2001-4601-8c11-000000000022.json"
    class Sim(screen.Receiver):
        def __init__(self):
            self.fetches=0
        def authenticate(self):
            pass
        def call(self,path,**kwargs):
            if path.startswith('/rest/'):
                return json.dumps([dict(filename=target,sha256=hashlib.sha256(raw).hexdigest())])
            assert path=='/storage/v1/object/authenticated/edp-display/'+target
            self.fetches+=1
            return raw
    test=Sim()
    assert test.poll(file)
    assert not test.poll(file) and test.fetches==1
    original=file.read_bytes()
    assert b'__EDP_DATA__' not in original and b'Lancia' in original
    def reject(data,expected=None):
        try:
            screen.install(data,file,expected)
        except (ValueError,TypeError):
            assert file.read_bytes()==original
            return
        raise AssertionError('Expected invalid program rejection')
    reject(raw,'0'*64)
    reject(b'{}')
    reject(raw[:-1])
    reject(json.dumps(dict(pack,clients=['private'])).encode())
    pack['cars'][0]['images']=['https://example.com/image.jpg']
    reject(json.dumps(pack).encode())
    pack=json.loads(raw)
    pack['label']='</script><script>unexpected()</script>'
    screen.install(json.dumps(pack).encode(),file)
    assert b'<script>unexpected' not in file.read_bytes()
    print('PASS • receiver, hash, unchanged playlist, corrupt updates, no remote assets, inert data')
