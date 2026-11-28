import os, subprocess, time, json, sys, urllib.request
from pathlib import Path
try:
 from playwright.sync_api import sync_playwright
except ImportError:
 sys.exit(77)
root=Path(__file__).resolve().parents[1]
server=subprocess.Popen(['node',str(root/'src/cli.mjs'),'play'],stdout=subprocess.PIPE,stderr=subprocess.PIPE)
try:
 for _ in range(50):
  if server.poll() is not None: raise RuntimeError('server exited')
  try:
   urllib.request.urlopen('http://127.0.0.1:4173',timeout=.2);break
  except OSError: time.sleep(.1)
 with sync_playwright() as p:
  browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/usr/bin/chromium'),args=['--no-sandbox'])
  page=browser.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  page.goto('http://127.0.0.1:4173');page.wait_for_function('window.studioSnapshot && studioSnapshot().state.tick > 3')
  before=page.evaluate('studioSnapshot().state.p.x');page.keyboard.down('d');page.wait_for_timeout(250);page.keyboard.up('d');assert page.evaluate('studioSnapshot().state.p.x')>before
  page.keyboard.press('Space');page.wait_for_function("studioSnapshot().state.events.some(e=>e.type==='attack_start')")
  page.locator('[data-a=attack]').click();page.wait_for_timeout(100);assert page.evaluate('studioSnapshot().inputs.some(i=>i.attack)')
  assert page.evaluate("async()=>{const {replay}=await import('./runtime.mjs');const {state,inputs}=studioSnapshot();return JSON.stringify(state)===JSON.stringify(replay(state.seed,inputs,state.c))}")
  assert not errors,errors
  page.screenshot(path=str(root/'evidence/browser.png'));print(json.dumps({'browser':browser.version,'keyboard':True,'pointer_click':True,'replay':True,'page_errors':errors}));browser.close()
except Exception as e:
 if 'ERR_BLOCKED_BY_ADMINISTRATOR' in str(e):
  print(str(e));sys.exit(77)
 raise
finally:
 server.terminate();server.wait(timeout=5)
