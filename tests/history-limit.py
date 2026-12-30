import asyncio
import json
from playwright.async_api import async_playwright, expect
from lovable_playwright_defaults import signed_in_context

HISTORY_GROUP = 'Nombre de phrases à conserver dans l’historique'

async def main():
    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=True)
        context = await signed_in_context(browser, viewport={'width': 1280, 'height': 1800})
        page = await context.new_page()
        history_url = None
        settings_url = None
        headers = None
        user_id = None
        original_settings = None
        try:
            async with page.expect_response(
                lambda response: '/rest/v1/user_phrase_history' in response.url and response.request.method == 'GET'
            ) as history_info:
                await page.goto('http://localhost:8080/parametres')
            history_response = await history_info.value
            history_url = history_response.url.split('?')[0]
            headers = {key: value for key, value in (await history_response.request.all_headers()).items() if not key.startswith(':')}
            group = page.get_by_role('group', name=HISTORY_GROUP, exact=True)
            await expect(group).to_be_visible()
            await expect(page.get_by_role('button', name='Enregistrer', exact=True)).to_be_visible()
            assert history_url and headers
            settings_url = history_url.replace('user_phrase_history', 'user_settings')

            response = await context.request.get(history_url + '?select=id', headers=headers)
            assert response.status == 200
            assert await response.json() == [], 'Le test exige un historique vide pour ne toucher à aucune phrase existante.'
            response = await context.request.get(settings_url + '?select=*', headers=headers)
            settings = await response.json()
            original_settings = settings[0] if settings else None

            async def choose_limit(limit):
                choice = group.get_by_role('button', name=f'{limit} phrases', exact=True)
                await choice.click()
                await expect(choice).to_have_attribute('aria-pressed', 'true')
                await page.get_by_role('button', name='Enregistrer', exact=True).click()
                await expect(page.get_by_text('Enregistré ✓', exact=True)).to_be_visible()

            async def read_history():
                response = await context.request.get(
                    history_url + '?select=id,sentence,position&order=position.asc', headers=headers
                )
                assert response.status == 200
                return await response.json()

            await choose_limit(125)
            response = await context.request.get(settings_url + '?select=user_id,history_limit', headers=headers)
            saved = (await response.json())[0]
            user_id = saved['user_id']
            assert saved['history_limit'] == 125
            phrases = [
                {'mode': 'dire', 'sentence': f'Phrase limite {i:03d}', 'prompt': ''}
                for i in range(126)
            ]
            response = await context.request.post(
                history_url,
                headers={**headers, 'content-type': 'application/json', 'prefer': 'return=representation'},
                data=json.dumps(phrases),
            )
            assert response.status == 201, await response.text()
            rows = await read_history()
            assert len(rows) == 125 and rows[0]['sentence'] == 'Phrase limite 001'
            print('125 phrases : limite réelle et suppression de la plus ancienne OK')

            await choose_limit(75)
            rows = await read_history()
            assert len(rows) == 75 and rows[0]['sentence'] == 'Phrase limite 051'
            print('Réduction à 75 phrases : suppression immédiate des plus anciennes OK')

            await choose_limit(100)
            extra = [
                {'mode': 'dire', 'sentence': f'Phrase complément {i:03d}', 'prompt': ''}
                for i in range(26)
            ]
            response = await context.request.post(
                history_url,
                headers={**headers, 'content-type': 'application/json', 'prefer': 'return=representation'},
                data=json.dumps(extra),
            )
            assert response.status == 201, await response.text()
            rows = await read_history()
            assert len(rows) == 100
            print('100 phrases : nouvelle limite appliquée aux phrases suivantes OK')

            await choose_limit(50)
            rows = await read_history()
            assert len(rows) == 50
            await page.goto('http://localhost:8080/dire')
            controls = page.get_by_role('region', name='Historique', exact=True)
            await expect(controls.get_by_role('heading')).to_have_text('Historique · 50 / 50')
            await controls.get_by_role('button', name='Effacer', exact=True).click()
            await controls.get_by_role('button', name='Confirmer l’effacement', exact=True).click()
            await expect(controls.get_by_role('heading')).to_have_text('Historique · 0 / 50')
            print('50 phrases : retour à la valeur par défaut, affichage et effacement OK')
        except Exception:
            print(await page.locator('body').aria_snapshot())
            raise
        finally:
            if history_url and settings_url and headers and user_id:
                await context.request.delete(history_url + '?user_id=eq.' + user_id, headers=headers)
                if original_settings is None:
                    await context.request.delete(settings_url + '?user_id=eq.' + user_id, headers=headers)
                else:
                    await context.request.patch(
                        settings_url + '?user_id=eq.' + user_id,
                        headers={**headers, 'content-type': 'application/json', 'prefer': 'return=minimal'},
                        data=json.dumps({'history_limit': original_settings['history_limit']}),
                    )
            await browser.close()

asyncio.run(main())
