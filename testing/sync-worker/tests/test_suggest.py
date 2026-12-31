"""Run: python3 -m unittest discover testing/sync-worker/tests"""

import json
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "src"))
from suggest import MAX_SUMMARY, MODEL, build_request, read_tips  # noqa: E402


def reply(tips, stop="end_turn"):
    return {"stop_reason": stop, "content": [{"type": "thinking", "thinking": ""}, {"type": "text", "text": json.dumps({"tips": tips})}]}


class BuildRequest(unittest.TestCase):
    def test_shape(self):
        body = build_request("morning", "Read: not done, streak 4")
        self.assertEqual(body["model"], MODEL)
        self.assertEqual(body["output_config"]["format"]["type"], "json_schema")
        self.assertIn("morning", body["messages"][0]["content"])
        self.assertIn("Read: not done, streak 4", body["messages"][0]["content"])

    def test_bad_part(self):
        with self.assertRaises(ValueError):
            build_request("midnight", "x")

    def test_empty_or_huge_summary(self):
        for s in ("", "   ", "x" * (MAX_SUMMARY + 1), None, 5):
            with self.assertRaises(ValueError):
                build_request("evening", s)


class ReadTips(unittest.TestCase):
    def test_tips(self):
        self.assertEqual(read_tips(reply(["Drink a glass of water now.", " Read 10 pages. "])), ["Drink a glass of water now.", "Read 10 pages."])

    def test_caps_at_three_and_drops_blank_or_long(self):
        self.assertEqual(read_tips(reply(["a", "", "b", "x" * 300, "c", "d"])), ["a", "b", "c"])

    def test_refusal_or_cut_off(self):
        for stop in ("refusal", "max_tokens"):
            with self.assertRaises(ValueError):
                read_tips(reply(["a"], stop))

    def test_not_json_or_no_tips(self):
        for res in ({"stop_reason": "end_turn", "content": [{"type": "text", "text": "hello"}]},
                    {"stop_reason": "end_turn", "content": []},
                    reply([]), reply("one string")):
            with self.assertRaises(ValueError):
                read_tips(res)


if __name__ == "__main__":
    unittest.main()
