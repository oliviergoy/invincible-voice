"""Authenticated UI regression: count playback starts, not failures or generation.

Requires a sandbox test-account session. Provider audio is mocked; no collector events.
"""
import asyncio
from pathlib import Path
from playwright.async_api import async_playwright
from lovable_playwright_defaults import signed_in_context


async def main():
    screenshots = Path('/tmp/browser/reading-counting')
    screenshots.mkdir(parents=True, exist_ok=True)
    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=True)
        context = await signed_in_context(browser)
        await context.add_init_script('window.testEvents = []; window.__lovableEvents = {track: (name, properties) => {window.testEvents.push({name, properties}); return null;}};')
        await context.route('**/api/voices', lambda route: route.fulfill(json={'voice_id': 'test', 'name': 'Test voice'}))
        await context.route('**/api/chat', lambda route: route.fulfill(json={'text': 'Bonjour.'}))
        for mode in ['dire', 'ask']:
            page = await context.new_page()
            outcome = 'success'

            async def audio(route):
                if outcome == 'failure':
                    await route.fulfill(status=500, body='invalid_audio')
                elif outcome == 'empty':
                    await route.fulfill(body=b'', headers={'content-type': 'audio/pcm', 'x-audio-sample-rate': '24000'})
                else:
                    # Multiple PCM chunks: callback still counts once per playback.
                    await route.fulfill(body=b'\x01\x00' * 24000, headers={'content-type': 'audio/pcm', 'x-audio-sample-rate': '24000'})

            await page.route('**/api/tts', audio)
            await page.goto(f'http://localhost:8080/{mode}')
            await page.get_by_role('textbox').fill('Bonjour' if mode == 'dire' else 'Comment vas-tu ?')
            await page.locator('button[type=submit]').click()
            await page.get_by_role('button', name='Lire', exact=True).first.wait_for()
            await page.wait_for_timeout(300)
            expected_generation = [] if mode == 'dire' else [{'name': 'project.phrase_generated', 'properties': {'mode': 'ask'}}]
            assert await page.evaluate('window.testEvents') == expected_generation
            await page.evaluate('window.testEvents = []')
            for outcome in ['failure', 'empty', 'success', 'success']:
                await page.get_by_role('button', name='Lire', exact=True).first.click()
                await page.wait_for_timeout(1600)
                events = await page.evaluate('window.testEvents')
                expected = [{'name': 'project.phrase_read', 'properties': {'mode': mode}}] if outcome == 'success' else []
                assert events == expected, (mode, outcome, events)
                await page.evaluate('window.testEvents = []')
                print(mode, outcome, 'PASS')
            await page.screenshot(path=str(screenshots / f'{mode}.png'))
            await page.close()
        await browser.close()


asyncio.run(main())