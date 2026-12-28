"""Run: python3 -m unittest discover testing/sync-worker/tests"""

import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "src"))
from merge import apply_changes  # noqa: E402


class ApplyChanges(unittest.TestCase):
    def test_new_record(self):
        data = apply_changes({}, [{"id": "read", "patch": {"name": "Read", "done": {"2026-12-28": True}}}])
        self.assertEqual(data, {"records": {"read": {"name": "Read", "done": {"2026-12-28": True}}}})

    def test_two_devices_tick_different_days_both_kept(self):
        data = {"records": {"read": {"done": {"2026-12-27": True}}}}
        apply_changes(data, [{"id": "read", "patch": {"done": {"2026-12-28": "rest"}}}])
        self.assertEqual(data["records"]["read"]["done"], {"2026-12-27": True, "2026-12-28": "rest"})

    def test_later_change_wins(self):
        data = apply_changes({}, [{"id": "a", "patch": {"x": 1}}, {"id": "a", "patch": {"x": 2}}])
        self.assertEqual(data["records"]["a"]["x"], 2)

    def test_lists_are_replaced_not_merged(self):
        data = apply_changes({}, [{"id": "a", "patch": {"days": [0, 1]}}, {"id": "a", "patch": {"days": [3]}}])
        self.assertEqual(data["records"]["a"]["days"], [3])

    def test_bad_change_changes_nothing(self):
        data = {"records": {"a": {"x": 1}}}
        with self.assertRaises(ValueError):
            apply_changes(data, [{"id": "a", "patch": {"x": 2}}, {"id": "", "patch": {}}])
        self.assertEqual(data, {"records": {"a": {"x": 1}}})

    def test_rejects_non_list(self):
        for bad in [None, {}, "x", [1], [{"id": "a"}], [{"id": "a", "patch": []}]]:
            with self.assertRaises(ValueError):
                apply_changes({}, bad)


if __name__ == "__main__":
    unittest.main()
