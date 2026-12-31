"""AI suggestions for the Today page: builds the Claude request from a short tracker summary the app
sends, and reads the suggestions back out of Claude's answer. No network here, so it can be tested."""

import json

MODEL = "claude-haiku-5-5"
PARTS = ("morning", "afternoon", "evening")
MAX_SUMMARY = 4000  # characters; the app's summary is well under 1,000
MAX_TIPS = 3
MAX_TIP = 200  # characters per suggestion

SYSTEM = (
    "You are a warm, practical habit coach inside a personal habit tracker. "
    "From the user's tracker summary, give up to 3 suggestions for the rest of this part of the day. "
    "Each suggestion is one sentence under 20 words, names a specific habit or number from the summary, "
    "and is something they can do now. Celebrate what is going well. Never guilt-trip, never give "
    "medical advice, and don't repeat the summary back."
)

SCHEMA = {
    "type": "object",
    "properties": {"tips": {"type": "array", "items": {"type": "string"}}},
    "required": ["tips"],
    "additionalProperties": False,
}


def build_request(part, summary):
    """The body for POST /v1/messages. Raises ValueError on a bad part or summary."""
    if part not in PARTS:
        raise ValueError("part must be one of %s" % ", ".join(PARTS))
    if not isinstance(summary, str) or not summary.strip() or len(summary) > MAX_SUMMARY:
        raise ValueError("summary must be text of 1 to %d characters" % MAX_SUMMARY)
    return {
        "model": MODEL,
        "max_tokens": 2000,
        "system": SYSTEM,
        "output_config": {"effort": "low", "format": {"type": "json_schema", "schema": SCHEMA}},
        "messages": [{"role": "user", "content": "It is %s. My trackers right now:\n%s" % (part, summary.strip())}],
    }


def read_tips(response):
    """The suggestions from Claude's answer: up to 3 non-empty strings. Raises ValueError otherwise."""
    if response.get("stop_reason") != "end_turn":
        raise ValueError("Claude stopped early (%s)" % response.get("stop_reason"))
    text = next((b.get("text", "") for b in response.get("content", []) if b.get("type") == "text"), "")
    try:
        tips = json.loads(text)["tips"]
    except (ValueError, KeyError, TypeError):
        raise ValueError("Claude's answer was not the expected JSON")
    if not isinstance(tips, list):
        raise ValueError("tips is not a list")
    tips = [t.strip() for t in tips if isinstance(t, str) and t.strip() and len(t.strip()) <= MAX_TIP][:MAX_TIPS]
    if not tips:
        raise ValueError("Claude gave no suggestions")
    return tips
