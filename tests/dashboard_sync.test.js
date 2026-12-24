// The real page, with a stand-in for the Windows layer: curl commands are recorded and answered here.
const {chromium}=require('playwright');(async()=>{let P=0,F=0;const ok=(m,c,x='')=>{c?P++:F++;console.log(c?'PASS':'FAIL',m,c?'':x)};
const b=await chromium.launch(),c=await b.newContext({viewport:{width:201,height:316}}),p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(String(e)));
const got=[],sheet=[];let mode='ok';
await c.exposeFunction('__curl',(cmd,input)=>{const j=JSON.parse(input);if(cmd.includes('/rpc/log_work')){got.push({cmd,j});
  if(mode==='down')return '';if(mode==='badkey')return JSON.stringify({code:'28000',message:'Logger key not accepted'});if(mode==='badrow'&&j.p_entry&&j.p_entry.task==='Site')return JSON.stringify({code:'23514',message:'check'});return '"AA1"'}
  sheet.push(j);return JSON.stringify({ok:true,sheet:'T'})});
await c.addInitScript(()=>{const g={overlay:'granted',shortcuts:'granted',notifications:'granted','full-access':'granted'};const n=async()=>{};
 window.claude={standalone:true,use:async()=>({install:{state:async()=>'installed'},permissions:{state:async()=>g,request:async()=>g,manage:n},window:{setOptions:n,place:n,show:n,hide:n},app:{dock:{setIcon:n}},fs:{readFile:async()=>{throw 1},writeFile:n,mkdir:n,exists:async()=>false},
 childProcess:{exec:async(c,o)=>({stdout:await window.__curl(c,o.input),stderr:'',code:0})},os:{platform:async()=>'win32',homedir:async()=>'C:/x'},globalShortcut:{register:n},notification:{show:n}})}});
await p.goto('file://'+require('path').join(__dirname,'../app/index.html')+'');await p.waitForTimeout(500);
const add=async(n,t)=>{await p.click('#home [data-start=task]');await p.fill('#lName',n);await p.fill('#lNote','secret note');if(await p.isVisible('#lNum'))await p.fill('#lNum','07000');await p.selectOption('#lTask',t)};
await add('Old Person','Site');await p.click('#pauseBtn');ok('nothing sent before connecting',!got.length);
const code=o=>'BNF1.'+Buffer.from(JSON.stringify(o)).toString('base64');const good={u:'https://demo.supabase.co',a:'eyJhb.pub-1_x',k:'a'.repeat(64)};
await p.click('#gearBtn');for(const bad of[{...good,u:'https://demo.supabase.co" & calc "'},{...good,a:'x" & calc'},{...good,k:'zz'}]){await p.fill('#sDash',code(bad));await p.click('#saveSet');ok('unsafe or broken code refused',/not complete/.test(await p.textContent('#setMsg')))}
await p.fill('#sDash',code(good));await p.click('#testBtn');await p.waitForTimeout(400);ok('test link names the person',/connected as AA1/.test(await p.textContent('#setMsg')),await p.textContent('#setMsg'));
await p.click('#saveSet');await p.waitForTimeout(1800);ok('tasks from before connecting are sent',got.some(g=>g.j.p_entry&&g.j.p_entry.task==='Site'&&g.j.p_entry.state==='paused'));
ok('works without a sheet',/Dashboard connected/.test(await p.textContent('#sync')));
await add('Private Name','Sale');await p.click('#callBtn');await p.waitForTimeout(1200);await p.click('#endBtn');await p.click('[data-res=reached]');await p.click('[data-next=done]');await p.click('#followSkip');await p.waitForTimeout(1800);if(await p.isVisible('#nxBack'))await p.click('#nxBack');
const sale=got.map(g=>g.j.p_entry).filter(e=>e&&e.task==='Sale').at(-1);ok('sale sent as done with its call',sale&&sale.state==='done'&&sale.sale&&sale.done_at&&sale.calls[0].res==='reached'&&sale.calls[0].sec>=1,JSON.stringify(sale));
ok('the name goes with its task',sale.name==='Private Name');ok('no note or number ever sent',!/secret note|07000/.test(JSON.stringify(got)));
ok('key is never in the command line',!got.some(g=>g.cmd.includes('a'.repeat(64))));
mode='down';await add('B','Document');await p.click('#pauseBtn');await p.waitForTimeout(1600);ok('offline: says so and keeps it',/No reply from the dashboard/.test(await p.textContent('#errBox')));
ok('offline: shows on the small window',await p.$eval('#foot',f=>f.hasAttribute('data-err')));
mode='ok';await p.click('#gearBtn');await p.click('#retryBtn');await p.waitForTimeout(500);ok('sent when back online',got.at(-1).j.p_entry.task==='Document');ok('and the warning goes',!(await p.$eval('#foot',f=>f.hasAttribute('data-err'))));await p.click('#gearBtn');
await add('C','Portal');await p.waitForTimeout(1500);await p.click('#discardBtn');await p.click('#discardBtn');await p.waitForTimeout(1700);const dr=got.at(-1).j.p_entry;ok('a discarded task is taken off',dr.state==='discarded'&&dr.name===''&&dr.task==='Portal'&&dr.version>got.map(g=>g.j.p_entry).filter(e=>e&&e.id===dr.id)[0].version);
mode='badkey';await add('D','Casualty');await p.click('#pauseBtn');await p.waitForTimeout(1600);ok('old code: tells the agent',/no longer works/.test(await p.textContent('#errBox')));
await p.click('#gearBtn');mode='badrow';await p.click('#retryBtn');await p.waitForTimeout(500);
const n=got.length;await p.waitForTimeout(3000);
if(await p.isVisible('#errBox'))console.log('note:',await p.textContent('#errBox'));ok('no endless resending',got.length-n<=1,got.length-n);
ok('no page errors',!errs.length,errs.join());console.log(P,'pass',F,'fail');await b.close();process.exit(F?1:0)})().catch(e=>{console.log('ERR',e.message);process.exit(1)})
