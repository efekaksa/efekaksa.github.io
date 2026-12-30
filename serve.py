# Shows this folder on this Mac only (127.0.0.1). Python's own server can't send parts of a file, which Safari needs for videos.
import http.server,os,re,sys
class H(http.server.SimpleHTTPRequestHandler):
    protocol_version='HTTP/1.1'
    def __init__(s,*a): super().__init__(*a,directory=os.path.join(os.path.dirname(os.path.abspath(__file__))))
    def end_headers(s): s.send_header('Cache-Control','no-store'); super().end_headers()
    def log_message(s,*a): pass
    def do_GET(s):
        m=re.fullmatch(r'bytes=(\d+)-(\d*)',s.headers.get('Range','')); p=s.translate_path(s.path)
        if not m or not os.path.isfile(p): return super().do_GET()
        n=os.path.getsize(p); a=int(m[1]); b=min(int(m[2] or n-1),n-1)
        if a>b: s.send_error(416); return
        s.send_response(206); s.send_header('Content-Type',s.guess_type(p)); s.send_header('Content-Range',f'bytes {a}-{b}/{n}'); s.send_header('Accept-Ranges','bytes'); s.send_header('Content-Length',str(b-a+1)); s.end_headers()
        with open(p,'rb') as f:
            f.seek(a); r=b-a+1
            while r>0:
                c=f.read(min(r,1<<16)); r-=len(c)
                if not c: break
                try: s.wfile.write(c)
                except OSError: return
http.server.ThreadingHTTPServer(('127.0.0.1',8462),H).serve_forever()
