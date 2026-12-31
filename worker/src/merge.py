"""How changes from the app are folded into data.json. Plain Python, so it can be tested without Cloudflare."""

MAX_CHANGES = 5000


def merge(a, b):
    """Copy b into a, going inside nested dicts. The same rule as merge() in the app's js/state.js,
    so { "done": { "2026-12-28": true } } adds one day without wiping the others."""
    for k, v in b.items():
        a[k] = merge(a[k], v) if isinstance(v, dict) and isinstance(a.get(k), dict) else v
    return a


def check(changes):
    """Refuse anything that isn't a list of {"id": text, "patch": object}. Input from the internet is never trusted."""
    if not isinstance(changes, list) or len(changes) > MAX_CHANGES:
        raise ValueError("changes must be a list of at most %d items" % MAX_CHANGES)
    for c in changes:
        if not (isinstance(c, dict) and isinstance(c.get("id"), str) and c["id"] and isinstance(c.get("patch"), dict)):
            raise ValueError("each change needs an id (text) and a patch (object)")


def apply_changes(data, changes):
    """Apply the app's outbox to data, oldest first. Checks everything before changing anything."""
    check(changes)
    records = data.setdefault("records", {})
    for c in changes:
        old = records.get(c["id"])
        records[c["id"]] = merge(old if isinstance(old, dict) else {}, c["patch"])
    return data
