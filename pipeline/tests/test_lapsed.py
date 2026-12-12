import datetime as dt
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from lapsed import classify, domains  # noqa: E402

PSL_SAMPLE = """
// ===BEGIN ICANN DOMAINS===
com
org
uk
co.uk
ca
gc.ca
*.ck
!www.ck
// ===END ICANN DOMAINS===
// ===BEGIN PRIVATE DOMAINS===
withgoogle.com
s3.us-gov-west-1.amazonaws.com
"""


class TestPsl(unittest.TestCase):
    def setUp(self):
        self.psl = domains.PublicSuffixList(PSL_SAMPLE)

    def test_basic(self):
        self.assertEqual(self.psl.registrable("www.advancingpartners.org"), "advancingpartners.org")
        self.assertEqual(self.psl.registrable("a.b.example.co.uk"), "example.co.uk")

    def test_private_suffixes_are_ignored(self):
        # these used to produce false "free to register" results
        self.assertEqual(self.psl.registrable("impactchallenge.withgoogle.com"), "withgoogle.com")
        self.assertEqual(self.psl.registrable("bucket.s3.us-gov-west-1.amazonaws.com"), "amazonaws.com")

    def test_wildcards_and_exceptions(self):
        self.assertEqual(self.psl.registrable("foo.bar.ck"), "foo.bar.ck")
        self.assertEqual(self.psl.registrable("www.ck"), "www.ck")

    def test_official_tlds_are_not_candidates(self):
        self.assertFalse(domains.is_candidate("cdc.gov", set(), set()))
        self.assertFalse(domains.is_candidate("example.gov.uk", set(), set()))
        self.assertTrue(domains.is_candidate("advancingpartners.org", set(), set()))


class TestStatus(unittest.TestCase):
    today = dt.date(2026, 12, 12)
    since = dt.date(2024, 4, 19)

    def test_free(self):
        self.assertEqual(classify.status({"rdap": "not-registered"}, self.since, self.today), "free")

    def test_reregistered_after_link(self):
        info = {"rdap": "registered", "created": "2026-06-13T00:00:00Z", "expires": "2027-06-13T00:00:00Z"}
        self.assertEqual(classify.status(info, self.since, self.today), "reregistered")

    def test_old_registration_still_valid(self):
        info = {"rdap": "registered", "created": "2009-01-01T00:00:00Z", "expires": "2027-09-01T00:00:00Z"}
        self.assertEqual(classify.status(info, self.since, self.today), "registered")

    def test_renewal_due(self):
        info = {"rdap": "registered", "created": "2009-01-01T00:00:00Z", "expires": "2027-01-20T00:00:00Z"}
        self.assertEqual(classify.status(info, self.since, self.today), "expiring")

    def test_unknown(self):
        self.assertEqual(classify.status({"rdap": "no-rdap"}, self.since, self.today), "unknown")


class TestLabels(unittest.TestCase):
    def test_gambling_titles(self):
        self.assertIn("gambling", classify.content_labels("OLXTOTO | Situs Toto 4D", ""))
        self.assertIn("gambling", classify.content_labels("Casino ohne OASIS: Mein Vergleich", ""))
        self.assertIn("gambling", classify.content_labels("OMPONG188: Link Alternatif Slot", ""))

    def test_neutral(self):
        self.assertEqual(classify.content_labels("Saving Lives at Birth", "maternal and newborn health"), [])

    def test_health(self):
        ctx = [{"page": "https://www.usaid.gov/global-health/health-areas/hiv-and-aids", "anchor": "QA tool"}]
        self.assertTrue(classify.is_health("advancingpartners.org", ctx))


class TestWilson(unittest.TestCase):
    def test_interval_contains_point(self):
        lo, hi = classify.wilson(19, 437)
        self.assertLess(lo, 19 / 437)
        self.assertGreater(hi, 19 / 437)

    def test_zero(self):
        self.assertEqual(classify.wilson(0, 0), (0.0, 0.0))


if __name__ == "__main__":
    unittest.main()
