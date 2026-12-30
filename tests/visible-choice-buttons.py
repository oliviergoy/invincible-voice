import asyncio
from pathlib import Path
from playwright.async_api import async_playwright, expect
from lovable_playwright_defaults import signed_in_context

SHOTS = Path('/tmp/browser/visible-choice-buttons')
SHOTS.mkdir(parents=True, exist_ok=True)
expect.set_options(timeout=15_000)
LONG_VOICE_NAME = 'V' * 80

async def check_target_sizes(page):
    sizes = await page.get_by_role('group').locator('button').evaluate_all(
        "buttons => buttons.filter(button => button.getBoundingClientRect().width > 0).map(button => ({name: button.textContent, height: button.getBoundingClientRect().height}))"
    )
    assert sizes, 'Aucun bouton de choix visible'
    assert all(item['height'] >= 48 for item in sizes), sizes

async def main():
    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=True)
        context = await signed_in_context(browser, viewport={'width': 1280, 'height': 1800})
        page = await context.new_page()
        page.on('pageerror', lambda e: print('PAGEERROR:', e))
        page.on('console', lambda m: m.type == 'error' and print('CONSOLE ERROR:', m.text))

        async def voices(route):
            if route.request.method == 'GET':
                await route.fulfill(json={'voices': [
                    {'id': 'own-test', 'name': 'Voix personnelle test', 'description': 'Voix de démonstration', 'language': 'fr', 'own': True},
                    {'id': 'long-test', 'name': LONG_VOICE_NAME, 'description': None, 'language': 'fr', 'own': True},
                    {'id': 'fr-test', 'name': 'Voix française test', 'description': None, 'language': 'fr', 'own': False},
                    {'id': 'de-test', 'name': 'Deutsche Teststimme', 'description': None, 'language': 'de', 'own': False},
                ]})
            else:
                await route.continue_()

        await page.route('**/api/gradium-voices', voices)
        saved = {}
        async def settings(route):
            if route.request.method == 'GET':
                response = await route.fetch()
                data = await response.json()
                rows = data if isinstance(data, list) else [data]
                if not rows:
                    rows = [{'display_name': 'Utilisateur test', 'bio': '', 'voice_provider': 'pocket', 'voice_id': '', 'gradium_voice_id': '', 'ai_provider': 'anthropic', 'history_limit': 50, 'reader_rotated': True}]
                    data = rows
                for row in rows:
                    row['elevenlabs_key'] = 'test-key'
                    row['gradium_key'] = 'test-key'
                    row.update(saved)
                await route.fulfill(response=response, json=data)
            else:
                body = route.request.post_data_json
                row = body[0] if isinstance(body, list) else body
                saved.update({key: row[key] for key in ['voice_id', 'voice_provider', 'ai_provider', 'history_limit']})
                await route.fulfill(status=201, json=[])
        await page.route('**/rest/v1/user_settings*', settings)
        await page.route('**/api/elevenlabs-voices', lambda route: route.fulfill(json={'voices': [
            {'id': 'el-own', 'name': 'Voix ElevenLabs personnelle', 'description': None, 'language': 'fr', 'own': True},
            {'id': 'el-long', 'name': LONG_VOICE_NAME, 'description': None, 'language': 'en', 'own': False},
        ]}))
        try:
            await page.goto('http://localhost:8080/parametres', wait_until='domcontentloaded')
            await expect(page.get_by_role('button', name='Enregistrer', exact=True)).to_be_visible()
            await expect(page.get_by_role('heading', name='Paramètres', exact=True)).to_be_visible()
            await expect(page.get_by_label('Mon prénom et nom', exact=True)).not_to_have_value('')
            print('Paramètres et réglages enregistrés chargés OK')

            history_group = page.get_by_role('group', name='Nombre de phrases à conserver dans l’historique', exact=True)
            await expect(history_group.get_by_role('button')).to_have_count(4)
            await expect(history_group.get_by_role('button', name='50 phrases', exact=True)).to_have_attribute('aria-pressed', 'true')
            await history_group.get_by_role('button', name='100 phrases', exact=True).click()
            await expect(history_group.get_by_role('button', name='100 phrases', exact=True)).to_have_attribute('aria-pressed', 'true')
            print('Choix visible de la limite d’historique OK')

            ai_group = page.get_by_role('group', name='Service d’IA', exact=True)
            await ai_group.get_by_role('button', name='ChatGPT (OpenAI)', exact=True).click()
            await expect(ai_group.get_by_role('button', name='ChatGPT (OpenAI)', exact=True)).to_have_attribute('aria-pressed', 'true')
            await ai_group.get_by_role('button', name='Le Chat (Mistral)', exact=True).click()
            await expect(ai_group.get_by_role('button', name='Le Chat (Mistral)', exact=True)).to_have_attribute('aria-pressed', 'true')
            await ai_group.get_by_role('button', name='Gemini (Google)', exact=True).click()
            await expect(ai_group.get_by_role('button', name='Gemini (Google)', exact=True)).to_have_attribute('aria-pressed', 'true')
            await expect(page.get_by_role('heading', name='Connecter Gemini (Google)', exact=True)).to_be_visible()
            await expect(page.get_by_role('link', name='aistudio.google.com', exact=True)).to_have_attribute('href', 'https://aistudio.google.com/api-keys')
            await ai_group.get_by_role('button', name='DeepSeek', exact=True).click()
            await expect(ai_group.get_by_role('button', name='DeepSeek', exact=True)).to_have_attribute('aria-pressed', 'true')
            await expect(page.get_by_role('heading', name='Connecter DeepSeek', exact=True)).to_be_visible()
            await expect(page.get_by_role('link', name='platform.deepseek.com', exact=True)).to_have_attribute('href', 'https://platform.deepseek.com/api_keys')
            await ai_group.get_by_role('button', name='Grok (xAI)', exact=True).click()
            await expect(ai_group.get_by_role('button', name='Grok (xAI)', exact=True)).to_have_attribute('aria-pressed', 'true')
            await expect(page.get_by_role('heading', name='Connecter Grok (xAI)', exact=True)).to_be_visible()
            await expect(page.get_by_role('link', name='console.x.ai', exact=True)).to_have_attribute('href', 'https://console.x.ai/')
            await expect(ai_group.get_by_role('button')).to_have_count(6)
            print('Choix visibles des six services IA et consignes associées OK')

            voice_group = page.get_by_role('group', name='Service de voix', exact=True)
            await voice_group.get_by_role('button', name='Kyutai (Gradium)', exact=True).click()
            await expect(voice_group.get_by_role('button', name='Kyutai (Gradium)', exact=True)).to_have_attribute('aria-pressed', 'true')
            own_voice = page.get_by_role('button', name='Voix personnelle test', exact=True)
            catalog = page.get_by_role('combobox', name='Voix du catalogue Gradium', exact=True)
            await expect(own_voice).to_be_visible()
            await expect(catalog).to_be_visible()
            await expect(page.get_by_role('combobox')).to_have_count(1)
            await expect(catalog.get_by_role('option', name='Deutsche Teststimme', exact=True)).to_have_count(1)
            await expect(page.get_by_role('button', name='Voix française test', exact=True)).to_have_count(0)
            await expect(page.get_by_role('button', name=LONG_VOICE_NAME, exact=True)).to_be_visible()
            await catalog.select_option('fr-test')
            await expect(catalog).to_have_value('fr-test')
            await expect(own_voice).to_have_attribute('aria-pressed', 'false')
            await catalog.select_option('de-test')
            await expect(catalog).to_have_value('de-test')
            await own_voice.click()
            await expect(own_voice).to_have_attribute('aria-pressed', 'true')
            await expect(catalog).to_have_value('')
            print('Catalogue compact et voix personnelles en boutons OK')

            await page.get_by_role('button', name='Créer ma voix', exact=True).click()
            language_group = page.get_by_role('group', name="Langue parlée dans l'enregistrement", exact=True)
            await expect(language_group.get_by_role('button')).to_have_count(5)
            await language_group.get_by_role('button', name='Deutsch', exact=True).click()
            await expect(language_group.get_by_role('button', name='Deutsch', exact=True)).to_have_attribute('aria-pressed', 'true')
            await page.get_by_role('button', name='Annuler', exact=True).click()
            print('Choix visible de la langue d’enregistrement OK')

            await voice_group.get_by_role('button', name='ElevenLabs', exact=True).click()
            eleven = page.get_by_role('combobox', name='Ma voix ElevenLabs', exact=True)
            await expect(eleven).to_be_visible()
            await eleven.select_option('el-own')
            await expect(page.get_by_label('Identifiant de ma voix', exact=True)).to_have_value('el-own')
            await eleven.select_option('el-long')
            await expect(page.get_by_label('Identifiant de ma voix', exact=True)).to_have_value('el-long')
            print('Liste ElevenLabs et identifiant synchronisés OK')
            await page.get_by_role('button', name='Enregistrer', exact=True).click()
            await expect(page.get_by_text('Enregistré ✓', exact=True)).to_be_visible()
            assert saved['voice_id'] == 'el-long'
            await page.reload(wait_until='domcontentloaded')
            await expect(eleven).to_have_value('el-long')
            await expect(ai_group.get_by_role('button', name='Grok (xAI)', exact=True)).to_have_attribute('aria-pressed', 'true')
            await expect(history_group.get_by_role('button', name='100 phrases', exact=True)).to_have_attribute('aria-pressed', 'true')
            print('Voix, service IA et limite d’historique restaurés après enregistrement simulé et rechargement OK')

            await page.route('**/api/elevenlabs-voices', lambda route: route.fulfill(status=400, json={'error': 'missing_permission'}))
            await voice_group.get_by_role('button', name='Kyutai (Gradium)', exact=True).click()
            await expect(catalog).to_be_visible()
            await voice_group.get_by_role('button', name='ElevenLabs', exact=True).click()
            await expect(page.get_by_role('alert')).to_contain_text('Voices Read')
            await page.unroute('**/api/elevenlabs-voices')
            await page.route('**/api/elevenlabs-voices', lambda route: route.fulfill(json={'voices': [
                {'id': 'el-long', 'name': LONG_VOICE_NAME, 'description': None, 'language': 'en', 'own': False},
            ]}))
            await page.get_by_role('button', name='Réessayer les voix ElevenLabs', exact=True).click()
            await expect(eleven).to_have_value('el-long')
            print('Erreur de permission et nouvel essai ElevenLabs OK')

            await page.set_viewport_size({'width': 390, 'height': 844})
            assert await page.evaluate('document.documentElement.scrollWidth <= window.innerWidth')
            await check_target_sizes(page)
            voice_section = page.locator('section').filter(has=page.get_by_role('heading', name='Ma voix', exact=True))
            await voice_section.screenshot(path=str(SHOTS / 'parametres-voix-mobile.png'))
            await voice_group.get_by_role('button', name='Kyutai (Gradium)', exact=True).click()
            await expect(catalog).to_be_visible()
            assert await page.evaluate('document.documentElement.scrollWidth <= window.innerWidth')
            await voice_section.screenshot(path=str(SHOTS / 'parametres-gradium-mobile.png'))
            ai_section = page.locator('section').filter(has=page.get_by_role('heading', name='Mon IA', exact=True))
            await ai_section.screenshot(path=str(SHOTS / 'parametres-ia-mobile.png'))
            print('Boutons de 48 px et paramètres sans débordement sur téléphone OK')

            await page.goto('http://localhost:8080/dire', wait_until='domcontentloaded')
            await expect(page.get_by_role('button', name='Tel quel', exact=True)).to_be_visible()
            await expect(page.get_by_role('combobox')).to_have_count(0)
            assert await page.evaluate('document.documentElement.scrollWidth <= window.innerWidth')
            await check_target_sizes(page)
            await page.screenshot(path=str(SHOTS / 'dire-mobile.png'))
            print('Discussion Je veux te dire sans débordement OK')

            await page.goto('http://localhost:8080/ask', wait_until='domcontentloaded')
            await expect(page.get_by_role('button', name='Bref', exact=True)).to_be_visible()
            await expect(page.get_by_role('button', name='Bref', exact=True)).to_have_attribute('aria-pressed', 'true')
            await expect(page.get_by_role('button', name='Long', exact=True)).to_have_attribute('aria-pressed', 'false')
            await expect(page.get_by_role('combobox')).to_have_count(0)
            assert await page.evaluate('document.documentElement.scrollWidth <= window.innerWidth')
            await check_target_sizes(page)
            print('Discussion Demandez-moi sans débordement OK')
        except Exception:
            print('FAILED at', page.url)
            print(await page.locator('body').aria_snapshot())
            await page.screenshot(path=str(SHOTS / 'failure.png'))
            raise
        await page.unroute_all(behavior='ignoreErrors')
        await browser.close()

asyncio.run(main())
