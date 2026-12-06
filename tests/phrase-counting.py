"""Requires a sandbox test-account session. Mocked provider responses; no collector events."""
import asyncio
from playwright.async_api import async_playwright
from lovable_playwright_defaults import signed_in_context

async def main():
    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=True)
        context = await signed_in_context(browser)
        await context.add_init_script('window.testEvents = []; window.__lovableEvents = {track: (name, properties) => {window.testEvents.push({name, properties}); return null;}};')
        await context.route('**/api/voices', lambda route: route.fulfill(json={'voice_id': 'test', 'name': 'Test voice'}))
        for mode in ['improve', 'ask']:
            for outcome in ['success', 'empty', 'failure']:
                page = await context.new_page()
                async def respond(route):
                    print('intercepted', mode, outcome)
                    await route.fulfill(status=500 if outcome == 'failure' else 200, json={'text': 'Je voudrais boire.' if outcome == 'success' else '   '})
                await page.route('**/api/expand' if mode == 'improve' else '**/api/chat', respond)
                await page.goto('http://localhost:8080/dire' if mode == 'improve' else 'http://localhost:8080/ask')
                await page.get_by_role('textbox').wait_for()
                await page.wait_for_timeout(700)
                page.on('console', lambda msg: print('console:', msg.type, msg.text) if msg.type == 'error' else None)
                page.on('request', lambda req: print('request:', req.url.split('?')[0]) if '/api/' in req.url else None)
                if mode == 'improve':
                    await page.get_by_role('button', name='Améliorer', exact=True).click()
                await page.get_by_role('textbox').fill('je boire' if mode == 'improve' else 'Que veux-tu boire ?')
                async with page.expect_response(lambda res: res.url.endswith('/api/expand' if mode == 'improve' else '/api/chat')) as response:
                    await page.locator('button[type=submit]').click()
                await (await response.value).finished()
                await page.wait_for_timeout(250)
                await page.wait_for_function("!document.querySelector('button[type=submit]').textContent.includes('…')")
                if outcome == 'success':
                    await page.get_by_text('Je voudrais boire.', exact=True).first.wait_for()
                events = await page.evaluate('window.testEvents')
                assert events == ([{'name': 'project.phrase_generated', 'properties': {'mode': mode}}] if outcome == 'success' else []), (mode, outcome, events)
                if outcome == 'success':
                    await page.screenshot(path=f'/tmp/browser/phrase-counting/{mode}.png')
                print(mode, outcome, 'PASS')
                await page.close()
        page = await context.new_page()
        await page.goto('http://localhost:8080/dire')
        await page.get_by_role('textbox').fill('Bonjour')
        await page.locator('button[type=submit]').click()
        await page.get_by_text('Bonjour', exact=True).first.wait_for()
        assert await page.evaluate('window.testEvents') == []
        print('typed text excluded PASS')
        await browser.close()

asyncio.run(main())
