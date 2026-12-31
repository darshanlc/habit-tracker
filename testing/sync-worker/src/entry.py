"""Sync Worker: takes changes from the habit app, saves them into data.json in the private GitHub
repository, and sends back all the data, so every device ends up with the same records.

Secrets (set with `npx wrangler secret put NAME`, never committed):
  APP_KEY       the key the app sends, so only my devices can write
  GITHUB_TOKEN  fine-grained token: the data repository only, Contents read and write
  DATA_REPO     owner/name of the private data repository
  ANTHROPIC_API_KEY  Claude API key, only for POST /suggest (AI suggestions on Today)
"""

import base64
import hmac
import json

from merge import apply_changes
from suggest import build_request, read_tips
from workers import Response, WorkerEntrypoint, fetch

# Pages allowed to call this Worker from a browser.
ALLOWED = ("https://habit-tracker.lc-habit-tracker.workers.dev", "https://darshanlc.github.io", "http://localhost:8000")
TRIES = 3  # times to retry when another device saved at the same moment
MAX_BODY = 1_000_000


class Conflict(Exception):
    """Another device saved data.json between our read and our write (the sha no longer matches)."""


def setting(env, name, default=None):
    value = getattr(env, name, None)
    return str(value) if isinstance(value, str) and value else default


class Default(WorkerEntrypoint):
    async def fetch(self, request):
        origin = request.headers.get("origin") or ""
        cors = {
            "Access-Control-Allow-Origin": origin if origin in ALLOWED else ALLOWED[0],
            "Access-Control-Allow-Methods": "POST, OPTIONS",
            "Access-Control-Allow-Headers": "Content-Type, X-App-Key",
            "Vary": "Origin",
        }

        def answer(data, status=200):
            return Response.json(data, status=status, headers=cors)

        if request.method == "OPTIONS":
            return Response("", status=204, headers=cors)
        path = request.url.split("?")[0]
        route = "sync" if path.endswith("/sync") else "suggest" if path.endswith("/suggest") else None
        if request.method != "POST" or not route:
            return answer({"error": "use POST /sync or POST /suggest"}, 404)

        app_key = setting(self.env, "APP_KEY")
        if not app_key:
            return answer({"error": "the Worker's secrets are not set yet"}, 500)
        # compare_digest takes the same time whatever the key, so the key can't be guessed letter by letter.
        if not hmac.compare_digest((request.headers.get("x-app-key") or "").encode(), app_key.encode()):
            return answer({"error": "wrong app key"}, 401)

        text = await request.text()
        if len(text) > MAX_BODY:
            return answer({"error": "too much at once"}, 413)
        if route == "suggest":
            return await self.suggest(text, answer)

        token, repo = setting(self.env, "GITHUB_TOKEN"), setting(self.env, "DATA_REPO")
        if not (token and repo):
            return answer({"error": "the Worker's secrets are not set yet"}, 500)
        try:
            changes = json.loads(text)["changes"]
            apply_changes({}, changes)  # checks the shape before touching GitHub
        except (ValueError, KeyError, TypeError) as e:
            return answer({"error": "bad request: %s" % e}, 400)

        github = GitHub(token, repo, setting(self.env, "GITHUB_API", "https://api.github.com"))
        try:
            for attempt in range(TRIES):
                data, sha = await github.read()
                apply_changes(data, changes)
                if not changes:
                    break  # only asking for the latest data
                try:
                    await github.write(data, sha, len(changes))
                    break
                except Conflict:
                    if attempt == TRIES - 1:
                        return answer({"error": "busy, try again"}, 409)
        except RuntimeError as e:
            return answer({"error": str(e)}, 502)
        return answer(data)

    async def suggest(self, text, answer):
        """Asks Claude for suggestions from the tracker summary the app sent: {part, summary} -> {tips}."""
        key = setting(self.env, "ANTHROPIC_API_KEY")
        if not key:
            return answer({"error": "the Claude key is not set yet"}, 500)
        try:
            ask = json.loads(text)
            body = build_request(ask.get("part"), ask.get("summary"))
        except (ValueError, AttributeError) as e:
            return answer({"error": "bad request: %s" % e}, 400)
        res = await fetch(
            setting(self.env, "ANTHROPIC_API", "https://api.anthropic.com") + "/v1/messages",
            method="POST",
            headers={"x-api-key": key, "anthropic-version": "2026-10-21", "content-type": "application/json"},
            body=json.dumps(body),
        )
        if res.status != 200:
            return answer({"error": "Claude failed (%d)" % res.status}, 502)
        try:
            return answer({"tips": read_tips(await res.json())})
        except ValueError as e:
            return answer({"error": str(e)}, 502)


class GitHub:
    """data.json in the private repository, through GitHub's contents API."""

    def __init__(self, token, repo, api):
        self.url = "%s/repos/%s/contents/data.json" % (api, repo)
        self.headers = {
            "Authorization": "Bearer " + token,
            "Accept": "application/vnd.github+json",
            "X-GitHub-Api-Version": "2022-11-28",
            "User-Agent": "habit-tracker-sync",
        }

    async def read(self):
        """Returns (data, sha). The sha names this exact version of the file; a write must send it back."""
        res = await fetch(self.url, method="GET", headers=self.headers)
        if res.status == 404:
            return {"records": {}}, None  # first sync: the file doesn't exist yet
        if res.status != 200:
            raise RuntimeError("GitHub read failed (%d)" % res.status)
        file = await res.json()
        # shortcut: the contents API includes the file only up to 1 MB; past that, read it from download_url.
        data = json.loads(base64.b64decode(file["content"]).decode() or "{}")
        return data, file["sha"]

    async def write(self, data, sha, count):
        body = {
            "message": "Sync %d change%s" % (count, "" if count == 1 else "s"),
            "content": base64.b64encode(json.dumps(data, indent=1, sort_keys=True).encode()).decode(),
        }
        if sha:
            body["sha"] = sha
        res = await fetch(self.url, method="PUT", headers=self.headers, body=json.dumps(body))
        if res.status in (409, 422):
            raise Conflict()
        if res.status not in (200, 201):
            raise RuntimeError("GitHub write failed (%d)" % res.status)
