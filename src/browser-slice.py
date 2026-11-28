import json, pathlib, os, re
from playwright.sync_api import sync_playwright
root=pathlib.Path(__file__).resolve().parents[1]/'templates/web'
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM','/usr/bin/chromium'),args=['--no-sandbox'])
 page=b.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 # Bundle unchanged module bodies into data URLs, preserving module identity.
 from base64 import b64encode
 from functools import lru_cache
 @lru_cache(None)
 def module(name):
  source=(root/name).read_text()
  source=re.sub(r"(['\"])\./([\w-]+\.mjs)\1",lambda m:json.dumps(module(m.group(2))),source)
  return 'data:text/javascript;base64,'+b64encode(source.encode()).decode()
 page.add_init_script("Object.defineProperty(window,'localStorage',{value:{data:{},setItem(k,v){this.data[k]=v},getItem(k){return this.data[k]??null}}})")
 page.goto('about:blank');page.set_content((root/'campaign.html').read_text().replace('src="campaign-ui.mjs"','src="'+module('campaign-ui.mjs')+'"'));page.wait_for_function('document.querySelector("#stats").textContent.includes("Dungeon 1")');page.click('#pause');page.click('#save');before=page.evaluate('JSON.parse(localStorage.getItem("ember-campaign"))');page.wait_for_timeout(200);page.click('#save');after=page.evaluate('JSON.parse(localStorage.getItem("ember-campaign"))');assert before==after
 page.click('#pause');page.locator('body').click(position={'x':5,'y':5});page.keyboard.down('ArrowRight');page.wait_for_timeout(350);page.keyboard.up('ArrowRight');page.click('#pause');page.click('#save');moved=page.evaluate('JSON.parse(localStorage.getItem("ember-campaign"))');assert moved['world']['p']['x']>before['world']['p']['x'];page.click('#restart');page.click('#pause');page.click('#load');page.click('#save');restored=page.evaluate('JSON.parse(localStorage.getItem("ember-campaign"))');assert restored==moved and not errors
 print(json.dumps({'status':'PASS','browser':b.version,'transport':'data URL modules and in-memory storage shim; not HTTP or persistent browser storage','pauseTick':before['world']['tick'],'movedTick':moved['world']['tick'],'beforeX':before['world']['p']['x'],'afterX':moved['world']['p']['x'],'restoreExact':True,'errors':errors},indent=2));b.close()
