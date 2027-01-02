import json,subprocess,sys,pathlib,os
from playwright.sync_api import sync_playwright
D=pathlib.Path(__file__).resolve().parent;os.chdir(D)
p=subprocess.Popen(['node','server.mjs'],stdout=subprocess.PIPE,stderr=sys.stderr,text=True)
try:
 port=int(p.stdout.readline().split()[1]);out=[]
 with sync_playwright() as pl:
  browser=pl.chromium.launch(executable_path=sys.argv[1],headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows'])
  for mode,seed in [('waiting',901),('peer',901),('peer',902),('waiting',902),('waiting',903),('peer',903)]:
   page=browser.new_page(viewport={'width':390,'height':844}); errors=[];urls=[];page.on('pageerror',lambda e:errors.append(str(e)));page.on('request',lambda r:urls.append(r.url));page.goto('http://127.0.0.1:%s/?mode=%s&seed=%s'%(port,mode,seed),wait_until='networkidle')
   page.locator('#join').click();page.wait_for_function('window.synced||window.failure');assert not page.evaluate('window.failure||null'),page.evaluate('window.failure');page.locator('#buy').click();page.wait_for_function('window.done||window.failure');assert not page.evaluate('window.failure||null'),page.evaluate('window.failure')
   row=page.evaluate('window.receipt');expected=json.loads((D/('expected-%s-%s.json'%(mode,seed))).read_text());assert not errors and all(u.startswith('http://127.0.0.1:%d/'%port) for u in urls)
   assert len(row['draws'])==len(expected['views'])==3;assert row['disabledOnAck'] and row['notVisibleAtAck'] and row['naiveMixed']>0 and row['naivePremature']>0
   for d,e in zip(row.pop('draws'),expected['views']):
    assert d['t']==d['hudTick']==e['t'] and d['board']==e['board'] and d['hud']==e['hud'];assert d['viewport']['w']>100 and d['viewport']['h']>100
    assert ('金幣 '+str(d['hud']['gold'])) in d['visibleHUD'];assert ('已付 '+str(d['hud']['paid'])) in d['visibleHUD'];assert ('待部署 '+str(d['hud']['pending'])) in d['visibleHUD'];assert ('指令 '+str(d['hud']['appliedId'] or '無')) in d['visibleHUD']
   row['actualSVGandHUDmatchAllViews']=[e['t'] for e in expected['views']];row['ownUnitsDrawn']=[len(e['board']['ownUnits']) for e in expected['views']]
   row['sim']=expected['sim'];row['localOnlyRequests']=len(urls);row['pageErrors']=errors;row['browser']=browser.version;out.append(row);print(mode,seed,row['marks'],flush=True);page.close()
  browser.close()
 (D/'browser-receipt.json').write_text(json.dumps(out,indent=2,ensure_ascii=False))
finally:
 p.terminate();p.wait(timeout=6)
