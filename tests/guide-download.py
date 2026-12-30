"""The guide PDF downloads for a signed-in user and is refused to a visitor without a session.
Nobody, signed in or not, reaches the storage space directly."""
import asyncio, os, urllib.error, urllib.request
from pathlib import Path
from playwright.async_api import async_playwright, expect
from lovable_playwright_defaults import signed_in_context
expect.set_options(timeout=15000)
ENV = dict(l.strip().split("=", 1) for l in Path(".env").read_text().splitlines() if "=" in l)
URL = ENV["SUPABASE_URL"].strip('"')
KEY = ENV["SUPABASE_PUBLISHABLE_KEY"].strip('"')
FILE = "guides/guide-invincible-voice.pdf"

def visitor(url, data=None, token=None):
    headers = {"apikey": KEY, "content-type": "application/json"}
    if token:
        headers["authorization"] = f"Bearer {token}"
    req = urllib.request.Request(url, data=data, headers=headers)
    try:
        with urllib.request.urlopen(req) as r:
            return r.status, r.read()
    except urllib.error.HTTPError as e:
        return e.code, e.read()

async def main():
    status, body = visitor("http://localhost:8080/guide-invincible-voice.pdf")
    assert not body.startswith(b"%PDF"), "old public copy still served"
    print("old public address:", status)
    for name, url, data in [
        ("public object", f"{URL}/storage/v1/object/public/{FILE}", None),
        ("direct object", f"{URL}/storage/v1/object/{FILE}", None),
        ("signed link", f"{URL}/storage/v1/object/sign/{FILE}", b'{"expiresIn":60}'),
    ]:
        status, body = visitor(url, data)
        assert status >= 400 and not body.startswith(b"%PDF"), (name, status)
        print("visitor refused:", name, status)
    status, _ = visitor("http://localhost:8080/api/guide-pdf")
    assert status == 401, status
    print("visitor refused: app link", status)
    status, body = visitor("http://localhost:8080/api/guide")
    assert status == 401 and b"<" not in body, status
    print("visitor refused: guide text", status)
    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=True)
        try:
            for size in ({"width": 1280, "height": 1800}, {"width": 390, "height": 844}):
                context = await signed_in_context(browser, viewport=size)
                page = await context.new_page()
                page.on("pageerror", lambda e: print("PAGEERROR", str(e)[:200]))
                try:
                    await page.goto("http://localhost:8080/guide", wait_until="domcontentloaded")
                    await expect(page.get_by_role("heading", name="Prise en mains en 30 minutes chrono", exact=True)).to_be_visible()
                    button = page.get_by_role("button", name="Télécharger le PDF", exact=True)
                    await expect(button).to_be_visible()
                    await expect(page.get_by_role("heading", name="Retrouvez et gérez votre historique", exact=True)).to_be_visible()
                    await expect(page.get_by_text("Mise à jour du 30 décembre 2026.", exact=False)).to_be_visible()
                    await expect(page.get_by_role("img", name="Vue sur iPad des paramètres Mon historique avec les boutons 50, 75, 100 et 125 phrases.", exact=True)).to_be_visible()
                    print("guide page shows the updated history chapter and iPad illustration")
                    async with page.expect_download() as info:
                        await button.click()
                    download = await info.value
                    content = Path(await download.path()).read_bytes()
                    assert download.suggested_filename == "guide-invincible-voice.pdf"
                    assert content.startswith(b"%PDF") and len(content) > 100_000
                    import io, pypdf
                    text = "\n".join((pg.extract_text() or "") for pg in pypdf.PdfReader(io.BytesIO(content)).pages).lower()
                    for service in ("claude", "chatgpt", "mistral", "gemini", "deepseek", "grok"):
                        assert service in text, service
                    print("pdf lists the six AI services")
                    for phrase in ("mon historique", "125 phrases", "bref est sélectionné par défaut"):
                        assert phrase in text, phrase
                    print("pdf explains the current history settings and default answer length")
                    await expect(button).to_be_enabled()
                    print("signed-in download ok:", size["width"], len(content))
                    token = await page.evaluate("""() => JSON.parse(localStorage.getItem(
                        Object.keys(localStorage).find((k) => k.endsWith('-auth-token')))).access_token""")
                    for name, url, data in [
                        ("direct object", f"{URL}/storage/v1/object/{FILE}", None),
                        ("own signed link", f"{URL}/storage/v1/object/sign/{FILE}", b'{"expiresIn":60}'),
                    ]:
                        status, body = visitor(url, data, token)
                        assert status >= 400 and not body.startswith(b"%PDF"), (name, status)
                        print("signed-in user refused:", name, status)
                    status, body = visitor(f"{URL}/storage/v1/object/list/guides", b'{"prefix":"","limit":10}', token)
                    assert body == b"[]" or status >= 400, (status, len(body))
                    print("signed-in user sees no files:", status)
                    # A refused link shows a message instead of doing nothing.
                    await context.route("**/api/guide-pdf", lambda r: r.fulfill(status=500, json={"message": "x"}))
                    await button.click()
                    await expect(page.get_by_role("alert")).to_contain_text("Réessayez")
                    await page.get_by_role("link", name="Connecter mon IA", exact=True).click()
                    await expect(page).to_have_url("http://localhost:8080/parametres")
                    await page.go_back()
                    await expect(page.get_by_role("heading", name="Prise en mains en 30 minutes chrono", exact=True)).to_be_visible()
                    print("guide links open inside the app")
                    if os.environ.get("SHOT"):
                        await page.screenshot(path=f"{os.environ['SHOT']}/{size['width']}.png")
                except Exception:
                    print((await page.locator("body").aria_snapshot())[:1500])
                    raise
                finally:
                    await context.close()
        finally:
            await browser.close()
asyncio.run(main())
