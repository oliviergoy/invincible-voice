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
  base = None; headers = None; ids = []; favorite_ids = []
  async def response(r):
   nonlocal base, headers
   if '/rest/v1/user_phrase_history' in r.url and r.request.method == 'POST' and r.status == 201:
    body = await r.json()
    ids.extend(row['id'] for row in body if row['id'] not in ids)
   if '/rest/v1/user_phrase_history' in r.url and r.request.method == 'GET' and r.status == 200:
    base = r.url.split('?')[0]; headers = await r.request.all_headers()
  page.on('response', response)
  await context.route('**/api/voices', lambda r: r.fulfill(json={'voice_id':'test','name':'Voix test'}))
  await context.route('**/api/chat', lambda r: r.fulfill(json={'text':'Réponse historique test'}))
  try:
   async with page.expect_response(lambda r: '/rest/v1/user_phrase_history' in r.url and r.request.method == 'GET' and r.status == 200) as initial:
    await page.goto('http://localhost:8080/dire')
   initial_response = await initial.value
   base = initial_response.url.split('?')[0]
   headers = await initial_response.request.all_headers()
   controls = page.get_by_role('region',name='Historique',exact=True)
   await expect(page.get_by_role('button',name='Générer',exact=True)).to_be_disabled()
   await expect(controls.get_by_role('heading')).to_have_text('Historique · 0 / 50')
   # Do not overwrite or prune any existing user history.
   assert base and headers
   original = await context.request.get(base,headers=headers)
   assert await original.json() == [], 'Only check an empty new history'
   for i in range(51):
    r = await context.request.post(base,headers={**headers,'prefer':'return=representation'},data={'mode':'dire','sentence':f'Phrase historique {i:02d}','prompt':f'Phrase historique {i:02d}'})
    assert r.status == 201, await r.text()
    ids.append((await r.json())[0]['id'])
   r = await context.request.get(base+'?order=position.asc',headers=headers)
   rows = await r.json()
   assert len(rows)==50 and rows[0]['sentence']=='Phrase historique 01' and rows[-1]['sentence']=='Phrase historique 50'
   print('Limite réelle à 50 et retrait de la plus ancienne OK')
   other=str(uuid.uuid4())
   r=await context.request.get(base+'?user_id=eq.'+other,headers=headers)
   assert r.status==200 and await r.json()==[]
   r=await context.request.post(base,headers=headers,data={'mode':'dire','sentence':'Interdit','user_id':other})
   assert r.status==403
   print('Isolation entre comptes OK')
   await page.reload()
   await expect(controls.get_by_role('heading')).to_have_text('Historique · 50 / 50')
   await expect(page.get_by_text('Phrase historique 50',exact=True)).to_be_visible()
   await controls.get_by_role('button',name='Voir l’historique',exact=True).click()
   await page.get_by_role('button',name='Afficher : Phrase historique 01',exact=True).click()
   await page.get_by_role('button',name='Éditer',exact=True).click()
   await page.get_by_role('textbox',name='Éditer',exact=True).fill('Phrase modifiée historique')
   await page.get_by_role('button',name='Enregistrer',exact=True).click()
   await expect(page.get_by_role('textbox',name='Éditer',exact=True)).to_have_count(0)
   await page.reload()
   await controls.get_by_role('button',name='Voir l’historique',exact=True).click()
   await page.get_by_role('button',name='Afficher : Phrase modifiée historique',exact=True).click()
   await expect(page.get_by_text('Phrase modifiée historique',exact=True)).to_be_visible()
   print('Historique et modification conservés après rechargement OK')
   await page.get_by_role('textbox',name='Quelques mots…',exact=True).fill('Nouvelle phrase historique')
   await page.get_by_role('button',name='Générer',exact=True).click()
   await expect(page.get_by_role('textbox',name='Quelques mots…',exact=True)).to_have_value('')
   await expect(page.get_by_text('Nouvelle phrase historique',exact=True)).to_be_visible()
   r=await context.request.get(base,headers=headers)
   for row in await r.json():
    if row['id'] not in ids: ids.append(row['id'])
   await expect(page.get_by_role('button',name='Ajouter aux favoris',exact=True)).to_be_enabled()
   async with page.expect_response(lambda r: '/rest/v1/user_favorites' in r.url and r.request.method=='POST') as response_info:
    await page.get_by_role('button',name='Ajouter aux favoris',exact=True).click()
   fr=await response_info.value
   favorite_ids.extend(row['id'] for row in await fr.json())
   assert fr.status == 201
   await expect(page.get_by_role('button',name='Retirer des favoris',exact=True)).to_be_enabled()
   await page.get_by_role('link',name='Demandez-moi',exact=True).click()
   await page.get_by_role('textbox',name='Posez votre question…',exact=True).fill('Question historique test')
   await page.get_by_role('button',name='Envoyer',exact=True).click()
   await expect(page.get_by_text('Réponse historique test',exact=True)).to_be_visible()
   await expect(controls).to_have_attribute('aria-busy','false')
   await expect(controls.get_by_role('heading')).to_have_text('Historique · 50 / 50')
   await page.reload()
   await expect(page.get_by_text('Réponse historique test',exact=True)).to_be_visible()
   await expect(page.get_by_text('Question historique test',exact=True)).to_be_visible()
   r=await context.request.get(base,headers=headers)
   for row in await r.json():
    if row['id'] not in ids: ids.append(row['id'])
   print('Réponse et question conservées dans Demandez-moi OK')
   await page.get_by_role('button',name='Éditer',exact=True).click()
   await page.get_by_role('textbox',name='Éditer',exact=True).fill('')
   await expect(page.get_by_role('button',name='Enregistrer',exact=True)).to_be_disabled()
   await page.get_by_role('button',name='Annuler',exact=True).click()
   await page.get_by_role('button',name='Effacer l’historique',exact=True).click()
   await page.get_by_role('button',name='Annuler',exact=True).click()
   await expect(page.get_by_text('Réponse historique test',exact=True)).to_be_visible()
   async def refuse_delete(route):
    if route.request.method=='DELETE': await route.fulfill(status=500,json={'message':'Test suppression refusée'})
    else: await route.continue_()
   await page.route('**/rest/v1/user_phrase_history*',refuse_delete)
   await page.get_by_role('button',name='Effacer l’historique',exact=True).click()
   await page.get_by_role('button',name='Confirmer l’effacement',exact=True).click()
   await expect(controls.get_by_role('alert')).to_be_visible()
   await expect(page.get_by_text('Réponse historique test',exact=True)).to_be_visible()
   await page.unroute('**/rest/v1/user_phrase_history*',refuse_delete)
   await page.get_by_role('button',name='Réessayer l’historique',exact=True).click()
   await expect(controls.get_by_role('alert')).to_have_count(0)
   await page.get_by_role('button',name='Confirmer l’effacement',exact=True).click()
   await expect(controls.get_by_role('heading')).to_have_text('Historique · 0 / 50')
   await page.reload()
   await expect(page.get_by_text('La conversation commence ici.',exact=True)).to_be_visible()
   await page.get_by_role('link',name='Je veux te dire',exact=True).click()
   await expect(page.get_by_text('Vos phrases apparaîtront ici.',exact=True)).to_be_visible()
   await page.get_by_role('link',name='Favoris',exact=True).click()
   await expect(page.get_by_role('listitem').filter(has_text='Nouvelle phrase historique')).to_be_visible()
   print('Annulation, suppression refusée, effacement persistant des deux onglets et favoris préservés OK')
   await page.get_by_role('link',name='Je veux te dire',exact=True).click()
   await page.set_viewport_size({'width':390,'height':844})
   await expect(controls).to_be_visible()
   assert await page.evaluate('document.documentElement.scrollWidth <= window.innerWidth')
   await page.screenshot(path='/tmp/browser/phrase-history/mobile.png')
   print('Téléphone sans débordement OK')
  except Exception:
   print(await page.locator('body').aria_snapshot())
   await page.screenshot(path='/tmp/browser/phrase-history/failure.png')
   raise
  finally:
   if base and headers:
    for id in ids: await context.request.delete(base+'?id=eq.'+id,headers=headers)
    for id in favorite_ids: await context.request.delete(base.replace('user_phrase_history','user_favorites')+'?id=eq.'+id,headers=headers)
   await browser.close()
asyncio.run(main())
