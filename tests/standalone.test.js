const { _electron } = require('playwright');
(async () => {
  let P = 0, F = 0; const ok = (m, c, x) => { if (c) { P++; console.log('PASS', m) } else { F++; console.log('FAIL', m, x || '') } };
  const app = await _electron.launch({ executablePath: require('electron'), args: [require('path').join(__dirname, '..'), '--no-sandbox'], env: { ...process.env, HOME: '/tmp/ehome' } });
  const pg = await app.firstWindow(); const errs = []; pg.on('pageerror', e => errs.push(String(e)));
  await pg.waitForTimeout(1500);
  const info = await app.evaluate(({ BrowserWindow }) => { const w = BrowserWindow.getAllWindows()[0]; return { title: w.getTitle(), top: w.isAlwaysOnTop(), b: w.getBounds() } });
  ok('window opens always on top, titled B&F Logger', info.top && info.title === 'B&F Logger', JSON.stringify(info));
  ok('page sees the standalone desktop layer', await pg.evaluate(() => !!(window.claude && window.claude.standalone)));
  ok('asks for agent code before sending', (await pg.textContent('#sync')).includes('sheet link'));
  // settings: link to the fake sheet, secret, agent code
  await pg.click('#gearBtn'); await pg.fill('#sUrl', 'http://127.0.0.1:8766/exec'); await pg.fill('#sSecret', 'x');
  await pg.fill('#sAgent', 'AB123'); await pg.fill('#sSheet', 'AB123'); await pg.click('#saveSet'); await pg.waitForTimeout(800);
  await pg.click('#home [data-start=task]'); await pg.fill('#lName', 'Test Person'); await pg.selectOption('#lTask', 'Site');
  await pg.click('#doneBtn'); if (await pg.isVisible('#nxBack')) await pg.click('#nxBack');
  await pg.waitForTimeout(4000);
  const got = require('fs').readFileSync('/tmp/srv_got.jsonl', 'utf8').trim().split('\n').map(JSON.parse);
  const row = got.find(b => b.row && b.row.FILE_NAME === 'Test Person');
  ok('entry reached the sheet through curl', !!row, got.length);
  ok('row carries the agent code AB123', row && row.row.AGNT_CODE === 'AB123'); ok('sent to the agent tab AB123', row && row.sheet === 'AB123');
  ok('sync shows Sent', (await pg.textContent('#sync')).includes('Sent'), await pg.textContent('#sync'));
  ok('backup written to Documents/B&F Logger/log.json', require('fs').existsSync('/tmp/ehome/Documents/B&F Logger/log.json'));
  await pg.evaluate(() => document.getElementById('pinBtn').click()); await pg.waitForTimeout(300);
  ok('pin button turns keep-on-top off', !(await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].isAlwaysOnTop())));
  await pg.screenshot({ path: '/tmp/electron.png' });
  ok('no page errors', !errs.length, errs.join(' | '));
  await app.close(); console.log(P, 'pass', F, 'fail');
})().catch(e => { console.log('ERR', e.message); process.exit(1) });
