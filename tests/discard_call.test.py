from playwright.sync_api import sync_playwright
P=F=0
def ok(m,c,x=''):
  global P,F
  if c:P+=1;print('PASS',m)
  else:F+=1;print('FAIL',m,x)
with sync_playwright() as p:
  b=p.chromium.launch();pg=b.new_page(viewport={'width':240,'height':420})
  errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
  pg.goto('file:///tmp/t2.html');pg.evaluate("localStorage.clear()");pg.reload();pg.wait_for_timeout(300)
  A=lambda:pg.evaluate("window.__t.act()")
  # a Site job worked for a while, then an accidental call
  pg.click('#home [data-start=task]');pg.fill('#lName','Jane Doe');pg.select_option('#lTask','Site');pg.wait_for_timeout(3300)
  jid=A()['id'];pg.click('#callBtn');pg.wait_for_timeout(300)
  ok('during the call the button says Discard call',pg.text_content('#discardBtn').strip()=='Discard call')
  pg.click('#discardBtn');ok('first tap asks about the call',"discard the call" in pg.text_content('#discardBtn'))
  pg.click('#discardBtn');a=A()
  ok('job is kept, same job',a is not None and a['id']==jid and a['task']=='Site' and a['name']=='Jane Doe')
  ok('the call is gone, no call running',a and len(a['calls'])==0)
  ok('work time kept',pg.evaluate("window.__t.workMs(window.__t.act())")>=3000)
  ok('back to the normal job screen with Done',pg.is_visible('#doneBtn') and pg.text_content('#discardBtn').strip()=='Discard')
  # same after the call ended, at Got through?
  pg.click('#callBtn');pg.wait_for_timeout(200);pg.click('#endBtn')
  ok('at Got through? it still says Discard call',pg.text_content('#discardBtn').strip()=='Discard call')
  pg.click('#discardBtn');pg.click('#discardBtn');a=A()
  ok('call removed, job kept',a and a['id']==jid and len(a['calls'])==0)
  # a job that started with the call: Discard removes the whole thing
  pg.click('#doneBtn');
  if pg.is_visible('#nxBack'):pg.click('#nxBack')
  pg.click('#home [data-start=in]');pg.wait_for_timeout(200)
  ok('new call-only job: button says Discard',pg.text_content('#discardBtn').strip()=='Discard')
  n=len(pg.evaluate("window.__t.S.rows"));pg.click('#discardBtn');pg.click('#discardBtn')
  ok('new call-only job is removed completely',len(pg.evaluate("window.__t.S.rows"))==n-1)
  ok('no errors',not errs,errs)
  b.close()
print(P,'pass',F,'fail')
