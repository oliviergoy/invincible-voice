import asyncio
from playwright.async_api import async_playwright, expect
from lovable_playwright_defaults import signed_in_context

async def main():
 async with async_playwright() as p:
  browser = await p.chromium.launch(headless=True)
  context = await signed_in_context(browser,viewport={'width':1280,'height':1800})
  page = await context.new_page()
  page.on('pageerror',lambda e: print('PAGEERROR',e))
  page.on('console',lambda m: m.type=='error' and print('CONSOLE',m.text))
  await context.route('**/api/voices',lambda r:r.fulfill(json={'voice_id':'test','name':'Voix test'}))
  try:
   async with page.expect_response(lambda r:'/rest/v1/user_phrase_history' in r.url and r.request.method=='GET') as read:
    await page.goto('http://localhost:8080/dire')
   result = await read.value
   assert result.status==200
   rows=await result.json()
   region=page.get_by_role('region',name='Historique',exact=True)
   await expect(region).to_have_attribute('aria-busy','false')
   await expect(region.get_by_role('heading')).to_have_text(f'Historique · {len(rows)} / 50')
   await region.get_by_role('button',name='Voir l’historique',exact=True).click()
   await expect(region.get_by_role('button',name='Masquer l’historique',exact=True)).to_have_attribute('aria-expanded','true')
   dire=[r for r in rows if r['mode']=='dire']
   if dire:
    choices=region.get_by_role('list',name='Voir l’historique',exact=True).get_by_role('button')
    await expect(choices).to_have_count(len(dire))
    choice=choices.first
    sentence=await choice.inner_text()
    await choice.click()
    await expect(region.get_by_role('button',name='Voir l’historique',exact=True)).to_have_attribute('aria-expanded','false')
    await page.get_by_role('button',name='Éditer',exact=True).click()
    await expect(page.get_by_role('textbox',name='Éditer',exact=True)).to_have_value(sentence)
    await page.get_by_role('button',name='Annuler',exact=True).click()
   print('Lecture privée réelle et sélection depuis le bouton Historique OK')
   await page.reload()
   await region.get_by_role('button',name='Voir l’historique',exact=True).click()
   ask=[r for r in rows if r['mode']=='ask']
   if ask:
    await region.get_by_role('link',name=f'Voir aussi les phrases de Demandez-moi ({len(ask)})',exact=True).click()
   else:
    await page.get_by_role('link',name='Demandez-moi',exact=True).click()
   await region.get_by_role('button',name='Voir l’historique',exact=True).click()
   if ask:
    choices=region.get_by_role('list',name='Voir l’historique',exact=True).get_by_role('button')
    await expect(choices).to_have_count(len(ask))
    await choices.first.click()
    await expect(region.get_by_role('button',name='Voir l’historique',exact=True)).to_have_attribute('aria-expanded','false')
   print('Accès à l’historique de Demandez-moi et passage entre les onglets OK')
   await page.set_viewport_size({'width':390,'height':844})
   await region.get_by_role('button',name='Voir l’historique',exact=True).click()
   await expect(region.get_by_role('button',name='Masquer l’historique',exact=True)).to_be_visible()
   assert await page.evaluate('document.documentElement.scrollWidth <= window.innerWidth')
   await region.screenshot(path='/tmp/browser/history-access/mobile.png')
   print('Boutons visibles et affichage sans débordement sur téléphone OK')
  except Exception:
   print(await page.locator('body').aria_snapshot())
   await page.screenshot(path='/tmp/browser/history-access/failure.png')
   raise
  finally:
   await browser.close()
asyncio.run(main())
