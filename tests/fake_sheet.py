import http.server,json
got=[]
class H(http.server.BaseHTTPRequestHandler):
  def do_POST(s):
    n=int(s.headers['Content-Length']);b=json.loads(s.rfile.read(n))
    open('/tmp/srv_got.jsonl','a').write(json.dumps(b)+'\n')
    r={'ok':True,'row':5}
    if b.get('ping'):r['lists']={'TASK_AT_HAND':['Site','Sale','Admin work']}
    s.send_response(200);s.send_header('Content-Type','application/json');s.end_headers();s.wfile.write(json.dumps(r).encode())
  def log_message(*a):pass
http.server.HTTPServer(('127.0.0.1',8766),H).serve_forever()
