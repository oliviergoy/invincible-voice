import asyncio, sys
from playwright.async_api import async_playwright, expect
from lovable_playwright_defaults import signed_in_context
expect.set_options(timeout=15000)
# Mimics what Chrome's page translation does: every text node is replaced by <font><font>text</font></font>.
TRANSLATE = """() => { const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT); const nodes=[]; while(w.nextNode()) nodes.push(w.currentNode);
 let n=0; for(const t of nodes){ const p=t.parentElement; if(!p||!t.nodeValue.trim()||p.closest('script,style,textarea,[translate=no],.notranslate')) continue;
 const o=document.createElement('font'); const i=document.createElement('font'); i.textContent=t.nodeValue; o.appendChild(i); p.replaceChild(o,t); n++; } return n; }"""
async def main():
 async with async_playwright() as p:
  browser = await p.chromium.launch(headless=True)
  context = await signed_in_context(browser,viewport={'width':1280,'height':1800})
  page = await context.new_page()
  page.on('pageerror',lambda e: print('PAGEERROR',str(e)[:200]))
  page.on('console',lambda m: m.type=='error' and print('CONSOLE',m.text[:200]))
  hist=[{'id':'11111111-1111-1111-1111-111111111111','position':1,'mode':'dire','sentence':'Bonjour, comment vas-tu ?','prompt':'bonjour','edited':False,'created_at':'2026-12-29T10:00:00Z'}]
  async def rest(r):
   if r.request.method=='GET' and 'user_phrase_history' in r.request.url: await r.fulfill(json=hist)
   elif r.request.method!='GET': await r.abort()
   else: await r.continue_()
  await context.route('**/rest/v1/**',rest)
  await context.route('**/api/voices',lambda r:r.fulfill(json={'voice_id':'test','name':'Voix test'}))
  await context.route('**/api/tts**',lambda r:r.fulfill(status=500,json={'error':'no_voice'}))
  try:
   await page.goto('http://localhost:8080/dire')
   lire=page.get_by_role('button',name='Lire',exact=True)
   await expect(lire).to_be_visible()
   # The page declares French and opts out of browser translation, which Chrome honours.
   await expect(page.locator('html')).to_have_attribute('lang','fr')
   await expect(page.locator('html')).to_have_attribute('translate','no')
   await expect(page.locator('meta[name="google"]')).to_have_attribute('content','notranslate')
   await page.evaluate(TRANSLATE)
   await lire.click()
   await expect(page.get_by_text('La voix n\'a pas pu être générée')).to_be_visible()
   await expect(page.get_by_text("Cette page n’a pas pu être chargée")).to_have_count(0)
   print('OK: Lire survives a translated page')
  except Exception:
   print((await page.locator('body').aria_snapshot())[:1200])
   raise
  finally:
   await browser.close()
asyncio.run(main())
