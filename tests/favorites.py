import asyncio, uuid
from pathlib import Path
from playwright.async_api import async_playwright, expect
from lovable_playwright_defaults import signed_in_context

async def main():
 async with async_playwright() as p:
  browser = await p.chromium.launch(headless=True)
  context = await signed_in_context(browser, viewport={'width':1280,'height':1800})
  page = await context.new_page()
  page.on('pageerror', lambda e: print('PAGEERROR', e))
  page.on('console', lambda m: m.type == 'error' and print('CONSOLE', m.text))
  suffix = str(uuid.uuid4())[:8]
  text = 'Je voudrais boire. Test favoris ' + suffix
  ask = 'Merci pour votre aide. Test favoris ' + suffix
  saved = []
  headers = None
  base = None
  async def response(r):
   nonlocal headers, base
   if '/rest/v1/user_favorites' in r.url and r.request.method == 'GET' and r.status == 200:
    headers = await r.request.all_headers()
    base = r.url.split('?')[0]
   if '/rest/v1/user_favorites' in r.url and r.request.method == 'POST' and r.status == 201:
    for row in await r.json():
     if row['id'] not in saved: saved.append(row['id'])
  page.on('response', response)
  await context.route('**/api/voices', lambda r: r.fulfill(json={'voice_id':'test','name':'Voix test'}))
  await context.route('**/api/expand', lambda r: r.fulfill(json={'text':text}))
  await context.route('**/api/chat', lambda r: r.fulfill(json={'text':ask}))
  await context.route('**/api/tts', lambda r: r.fulfill(body=b'\x01\x00'*24000, headers={'content-type':'audio/pcm','x-audio-sample-rate':'24000'}))
  try:
   await page.goto('http://localhost:8080/dire')
   await expect(page.get_by_role('button',name='Améliorer',exact=True)).to_be_visible()
   await page.get_by_role('button',name='Améliorer',exact=True).click()
   await page.get_by_role('textbox').fill('je boire')
   await page.get_by_role('button',name='Générer',exact=True).click()
   star = page.get_by_role('button',name='Ajouter aux favoris',exact=True)
   await expect(star).to_be_enabled()
   await star.click()
   await expect(page.get_by_role('button',name='Retirer des favoris',exact=True)).to_be_enabled()
   print('Ajout depuis Je veux te dire OK')
   await page.get_by_role('link',name='Favoris',exact=True).click()
   card = page.get_by_role('listitem').filter(has_text=text)
   await expect(card).to_be_visible()
   await page.reload()
   await expect(card).to_be_visible()
   print('Favori conservé après rechargement OK')
   await card.get_by_role('button',name='Plein écran',exact=True).click()
   await expect(page.get_by_role('button',name='Fermer',exact=True)).to_be_visible()
   await page.get_by_role('button',name='Fermer',exact=True).click()
   await card.get_by_role('button',name='Lire',exact=True).click()
   await expect(card.get_by_role('button',name='■ Stop',exact=True)).to_be_visible()
   await card.get_by_role('button',name='■ Stop',exact=True).click()
   await expect(card.get_by_role('button',name='Lire',exact=True)).to_be_visible()
   print('Affichage plein écran et lecture OK')
   await page.get_by_role('link',name='Demandez-moi',exact=True).click()
   await page.get_by_role('textbox').fill('Comment vas-tu ?')
   await page.get_by_role('button',name='Envoyer',exact=True).click()
   await expect(page.get_by_text(ask,exact=True)).to_be_visible()
   await page.get_by_role('button',name='Ajouter aux favoris',exact=True).click()
   await expect(page.get_by_role('button',name='Retirer des favoris',exact=True)).to_be_enabled()
   await page.get_by_role('link',name='Favoris',exact=True).click()
   await expect(page.get_by_role('listitem').filter(has_text=ask)).to_be_visible()
   print('Ajout depuis Demandez-moi OK')
   await page.screenshot(path='/tmp/browser/favorites/desktop.png')
   await page.set_viewport_size({'width':390,'height':844})
   await expect(page.get_by_role('link',name='Favoris',exact=True)).to_be_visible()
   assert await page.evaluate('document.documentElement.scrollWidth <= window.innerWidth')
   await page.screenshot(path='/tmp/browser/favorites/mobile.png')
   print('Onglets et favoris sans débordement sur téléphone OK')
   assert headers and base and len(saved)==2, 'Les identifiants créés doivent être capturés'
   # Same signed-in caller cannot insert or read rows under another owner.
   other = str(uuid.uuid4())
   result = await context.request.get(base+'?user_id=eq.'+other,headers=headers)
   assert result.status == 200 and await result.json() == []
   result = await context.request.post(base,headers=headers,data={'sentence':text,'mode':'dire','user_id':other})
   assert result.status == 403, result.status
   result = await context.request.post(base,headers=headers,data={'sentence':text,'mode':'dire'})
   assert result.status == 409, result.status
   print('Isolation entre comptes et absence de doublons OK')
   for phrase in [text,ask]:
    target = page.get_by_role('listitem').filter(has_text=phrase)
    await target.get_by_role('button',name='Retirer des favoris',exact=True).click()
    await expect(target).to_have_count(0)
   await page.reload()
   await expect(page.get_by_role('listitem').filter(has_text=text)).to_have_count(0)
   await expect(page.get_by_role('listitem').filter(has_text=ask)).to_have_count(0)
   print('Retrait par étoile et persistance du retrait OK')
   await page.get_by_role('link',name='Je veux te dire',exact=True).click()
   await page.get_by_role('textbox').fill(text)
   await page.get_by_role('button',name='Générer',exact=True).click()
   async def refuse_save(route):
    if route.request.method == 'POST':
     await route.fulfill(status=500,json={'message':'Test de sauvegarde refusée'})
    else: await route.continue_()
   await page.route('**/rest/v1/user_favorites*',refuse_save)
   await expect(page.get_by_role('button',name='Ajouter aux favoris',exact=True)).to_be_enabled()
   await page.get_by_role('button',name='Ajouter aux favoris',exact=True).click()
   await expect(page.get_by_role('alert')).to_contain_text('Les favoris n’ont pas pu être enregistrés ou chargés.')
   await expect(page.get_by_role('button',name='Retirer des favoris',exact=True)).to_have_count(0)
   await page.get_by_role('button',name='Réessayer',exact=True).click()
   await expect(page.get_by_role('button',name='Ajouter aux favoris',exact=True)).to_be_enabled()
   print('Échec de sauvegarde signalé sans faux succès, réessai disponible OK')
  except Exception:
   print(await page.locator('body').aria_snapshot())
   await page.screenshot(path='/tmp/browser/favorites/failure.png')
   raise
  finally:
   if headers and base:
    for id in saved:
     await context.request.delete(base+'?id=eq.'+id,headers=headers)
   await browser.close()

asyncio.run(main())
