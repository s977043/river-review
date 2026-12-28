import unittest
from shadow import observe

class Strength(unittest.TestCase):
    def test_stricter_is_drift_but_not_weakening(self):
        spec = dict(id="quality",version="v1",threshold=90,checks=["unit","qa"])
        result = observe(spec, dict(spec,threshold=92), dict(score=91,passed=spec["checks"]))
        self.assertEqual(result["shadow"], "HOLD")
        self.assertFalse(result["weakened"])
        self.assertTrue(result["reference_pass"])
        self.assertFalse(result["candidate_pass"])
