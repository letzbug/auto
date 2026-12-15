#!/usr/bin/env python3
"""Eau de Pétrole • read-only display receiver. Python 3.9+ standard library."""
import argparse
import base64
import hashlib
import json
import os
from pathlib import Path
import re
import shutil
import signal
import subprocess
import sys
import tempfile
import time
from urllib import request, error

LIMIT = 48_000_000
HOME = Path.home()
SHELL = Path(__file__).with_name("screen-shell.html")
DEFAULT = HOME / ".local/share/edp/display.html"
CONFIG = HOME / ".config/edp/screen.json"

def check(ok):
    if not ok:
        raise ValueError("Invalid EDP display data")

def image(value, qr=False):
    check(isinstance(value, str))
    prefix, data = value.split(",", 1)
    if qr:
        check(prefix == "data:image/gif;base64" and len(data) < 400000)
    else:
        check(prefix in {"data:image/jpeg;base64", "data:image/png;base64", "data:image/webp;base64"})
    raw = base64.b64decode(data, validate=True)
    check(len(raw) >= 16)
    check({"data:image/jpeg;base64":raw.startswith(b"\xff\xd8\xff"),
           "data:image/png;base64":raw.startswith(b"\x89PNG\r\n\x1a\n"),
           "data:image/webp;base64":raw.startswith(b"RIFF") and raw[8:12]==b"WEBP",
           "data:image/gif;base64":raw.startswith((b"GIF87a",b"GIF89a"))}[prefix])

def validate(pack):
    check(isinstance(pack,dict) and set(pack)=={"format","cars","seconds","label"} and pack["format"]=="EDP-1")
    check(type(pack["seconds"]) is int and 4<=pack["seconds"]<=90)
    check(isinstance(pack["label"],str) and len(pack["label"])<=100)
    check(isinstance(pack["cars"],list) and 1<=len(pack["cars"])<=500)
    strings={"name","subtitle","year","km","price","power","engine","gearbox","fuel"}
    for car in pack["cars"]:
        check(isinstance(car,dict) and set(car)==strings|{"qr","images","cutouts"})
        for key in strings:
            check(isinstance(car[key],str) and len(car[key])<=600)
        check(isinstance(car["images"],list) and 1<=len(car["images"])<=3)
        check(isinstance(car["cutouts"],list) and len(car["cutouts"])==len(car["images"]))
        check(all(type(b) is bool for b in car["cutouts"]))
        check(car["name"].strip())
        for data in car["images"]:
            image(data)
        if car["qr"]!="":
            image(car["qr"],True)

def atomic(path, content):
    path.parent.mkdir(parents=True,exist_ok=True,mode=0o700)
    f=tempfile.NamedTemporaryFile(dir=path.parent,delete=False)
    try:
        with f:
            f.write(content)
            f.flush()
            os.fsync(f.fileno())
        os.replace(f.name,path)
        d=os.open(path.parent,os.O_DIRECTORY)
        try:
            os.fsync(d)
        finally:
            os.close(d)
    finally:
        Path(f.name).unlink(missing_ok=True)

def install(raw,out,expected=None):
    check(len(raw)<=LIMIT)
    checksum=hashlib.sha256(raw).hexdigest()
    if expected is not None:
        check(checksum==expected)
    pack=json.loads(raw)
    validate(pack)
    # Never execute remotely supplied HTML/JS. Only replace inert JSON in the local shell.
    template=SHELL.read_text(encoding="utf-8")
    check(template.count("__EDP_DATA__")==1)
    block=json.dumps(pack,ensure_ascii=True,allow_nan=False,separators=(",",":")).replace("<","\\u003c")
    html=template.replace("__EDP_DATA__",block).encode()
    atomic(out,html)
    atomic(out.with_suffix(".sha256"),checksum.encode())
    print("New offline selection saved.",flush=True)

class LocalOnlyRedirect(request.HTTPRedirectHandler):
    def redirect_request(self,*args,**kwargs):
        raise ValueError("Redirect blocked")

class Receiver:
    def __init__(self, path):
        check(path.is_file() and not path.is_symlink() and path.stat().st_mode & 0o077==0)
        self.cfg=json.loads(path.read_text())
        check(re.fullmatch("https://[a-z0-9-]+[.]supabase[.]co",self.cfg["url"]))
        check(self.cfg["publishableKey"].startswith("sb_publishable_"))
        self.token=None
        self.refresh=None
        self.until=0
        self.http=request.build_opener(LocalOnlyRedirect())

    def call(self,path,body=None,maximum=64000):
        headers={"apikey":self.cfg["publishableKey"],"Content-Type":"application/json","Cache-Control":"no-cache"}
        if self.token and body is None:
            headers["Authorization"]="Bearer "+self.token
        req=request.Request(self.cfg["url"]+path, json.dumps(body).encode() if body else None, headers)
        with self.http.open(req,timeout=22) as r:
            check(r.status==200)
            result=r.read(maximum+1)
            check(len(result)<=maximum)
            return result

    def authenticate(self):
        if self.token and self.until>time.monotonic():
            return
        grant="refresh_token" if self.refresh else "password"
        body={"refresh_token":self.refresh} if self.refresh else {"email":self.cfg["email"],"password":self.cfg["password"]}
        try:
            data=json.loads(self.call("/auth/v1/token?grant_type="+grant,body))
        except error.HTTPError as ex:
            if ex.code in (400,401,403):
                self.refresh=None
            raise
        self.token=data["access_token"]
        self.refresh=data["refresh_token"]
        self.until=time.monotonic()+max(30,int(data["expires_in"])-120)

    def poll(self,out):
        self.authenticate()
        try:
            rows=json.loads(self.call("/rest/v1/edp_screen?id=eq.main&select=filename,sha256"))
            if not rows:
                return False
            name,checksum=rows[0]["filename"],rows[0]["sha256"]
            check(re.fullmatch("[a-f0-9-]{36}[.]json",name) and re.fullmatch("[a-f0-9]{64}",checksum))
            old=out.with_suffix(".sha256")
            if out.is_file() and old.is_file() and old.read_text()==checksum:
                return False
            raw=self.call("/storage/v1/object/authenticated/edp-display/"+name,maximum=LIMIT)
            install(raw,out,checksum)
            return True
        except error.HTTPError as ex:
            if ex.code==401:
                self.token=None
            raise

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--file",type=Path,help="Local EDP-1 JSON, for testing only")
    parser.add_argument("--output",type=Path,default=DEFAULT)
    parser.add_argument("--config",type=Path,default=CONFIG)
    parser.add_argument("--kiosk",action="store_true",help="Start Chromium on a logged-in graphical desktop")
    parser.add_argument("--once",action="store_true",help="Poll once and exit")
    arg=parser.parse_args()
    out=arg.output.expanduser().resolve()
    if arg.file:
        with arg.file.open("rb") as f:
            install(f.read(LIMIT+1),out)
        return
    if arg.once:
        Receiver(arg.config).poll(out)
        return
    chromium=shutil.which("chromium") or shutil.which("chromium-browser")
    if arg.kiosk and not chromium:
        parser.error("Chromium missing")
    proc,receiver=None,None
    def close():
        if proc and proc.poll() is None:
            proc.terminate()
            try:
                proc.wait(timeout=8)
            except subprocess.TimeoutExpired:
                proc.kill()
                proc.wait()
    signal.signal(signal.SIGTERM,lambda *_:sys.exit(0))
    next_poll=0
    try:
        while True:
            # Launch cached display before any network request, including after a power cycle.
            if arg.kiosk and out.exists() and (not proc or proc.poll() is not None):
                proc=subprocess.Popen([chromium,"--kiosk","--no-first-run","--disable-session-crashed-bubble",
                    "--user-data-dir="+str(out.parent/"chromium-kiosk"),out.as_uri()],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
            if time.monotonic()>=next_poll:
                try:
                    if receiver is None:
                        receiver=Receiver(arg.config)
                    if receiver.poll(out):
                        close()
                except Exception as exc:
                    print("Keeping last selection. Check network and configuration.",type(exc).__name__,getattr(exc,"code",""),flush=True)
                next_poll=time.monotonic()+90
                if arg.kiosk and out.exists() and (not proc or proc.poll() is not None):
                    continue
            time.sleep(3)
    finally:
        close()

if __name__=="__main__":
    main()
