import unittest
from copy import deepcopy
from shadow import observe

BASE=dict(id="review", version="v1", threshold=90, checks=["tests","qa"])
OBS=dict(score=91, passed=["qa","tests"])

class TestScorer(unittest.TestCase):
    def test_equal(self):
        before=deepcopy((BASE,OBS))
        self.assertEqual(observe(BASE,BASE,OBS)["shadow"],"MATCH")
        self.assertFalse(observe(BASE,BASE,dict(OBS,score=89))["reference_pass"])
        self.assertFalse(observe(BASE,BASE,dict(OBS,passed=["qa"]))["reference_pass"])
        self.assertEqual(before,(BASE,OBS))

    def test_drift(self):
        for override in [dict(threshold=85),dict(checks=["qa"]),dict(id="other"),
                         dict(version="main"),dict(hook="run"),dict(threshold=True),
                         dict(checks=["qa","qa"]),dict(threshold=float("nan"))]:
            with self.subTest(change=override):
                self.assertEqual(observe(BASE,dict(BASE,**override),OBS)["shadow"],"HOLD")
        r=observe(BASE,dict(BASE, threshold=80),dict(OBS,score=82))
        self.assertEqual((r["reference_pass"],r["candidate_pass"]),(False, True))
        self.assertEqual(observe(BASE,BASE,dict(OBS,score=True))["shadow"],"HOLD")
