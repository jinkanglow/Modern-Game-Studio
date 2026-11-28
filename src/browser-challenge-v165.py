import json, pathlib, threading, http.server, functools, os
from playwright.sync_api import sync_playwright
root=pathlib.Path(__file__).resolve().parents[1]/'templates/qualification/challenge'
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(http.server.SimpleHTTPRequestHandler,directory=str(root)))
threading.Thread(target=server.serve_forever,daemon=True).start()
rows=[]
try:
 with sync_playwright() as p:
  browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM','/usr/bin/chromium'),headless=True,args=['--no-sandbox'])
  for fault in ['duplicate-hit','duplicate-reward','wall-bypass','none']:
   page=browser.new_page(); errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
   html=(root/'index.html').read_text().replace("import {game} from './game.mjs';",(root/'game.mjs').read_text().replace('export function','function')).replace("new URLSearchParams(location.search).get('fault')||'none'",json.dumps(fault));page.set_content(html);page.wait_for_function('document.querySelector("output").textContent.length>0')
   for _ in range(2):page.click('#attack');page.click('#reward')
   for _ in range(5):page.keyboard.press('ArrowRight')
   state=json.loads(page.locator('#state').inner_text());expected={'hp':6 if fault=='duplicate-hit' else 8,'gold':10 if fault=='duplicate-reward' else 5,'x':5 if fault=='wall-bypass' else 3,'ticks':5}
   assert state==expected and not errors,(state,expected,errors)
   rows.append({'fault':fault,'state':state,'errors':errors});page.close()
  print(json.dumps({'browser':browser.version,'rows':rows,'status':'PASS'},indent=2));browser.close()
finally:server.shutdown();server.server_close()
