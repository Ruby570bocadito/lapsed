import datetime as dt
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from lapsed import classify, doccheck, domains, report  # noqa: E402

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


class TestHandCheck(unittest.TestCase):
    """A registration date says a domain was registered again, not who holds it: the hand check adds that."""

    def snapshot(self):
        case = lambda d, h: {"domain": d, "health": h}  # noqa: E731
        return {"totals": {"reregistered_by_someone_else": 3},
                "cases": [case("same.org", True), case("casino.org", False), case("unchecked.com", True)]}

    def test_old_total_is_renamed(self):
        out = report.apply_verified(self.snapshot(), {})
        self.assertEqual(out["totals"], {"registered_again": 3})

    def test_cases_ordered_by_what_was_found(self):
        verified = {"same.org": {"note": "n", "kind": "original", "label": "Original group"},
                    "casino.org": {"note": "n", "kind": "gambling", "label": "Casino"}}
        out = report.apply_verified(self.snapshot(), verified)
        self.assertEqual([c["domain"] for c in out["cases"]], ["casino.org", "same.org", "unchecked.com"])
        self.assertEqual(out["hand_check"]["checked"], 2)
        self.assertEqual(out["hand_check"]["of"], 3)
        self.assertEqual(out["hand_check"]["by_kind"]["original"], 1)
        self.assertIsNone(out["cases"][2]["kind"])


class TestDocumentCheck(unittest.TestCase):
    """`lapsed check`: every address in a document, judged against the document's date."""

    def test_extracts_registrable_domains_once(self):
        psl = domains.PublicSuffixList("com\norg\nco.uk\n// ===BEGIN PRIVATE DOMAINS===\nblogspot.com\n")
        text = "See https://www.example.org/report.pdf, mail info@example.org, and shop.example.co.uk/x; x.blogspot.com"
        self.assertEqual(doccheck.extract_domains(text, psl), ["example.org", "example.co.uk", "blogspot.com"])

    def test_document_month_means_its_last_day(self):
        self.assertEqual(doccheck.document_end("2023-02"), dt.date(2023, 2, 28))
        self.assertEqual(doccheck.document_end("2023-12"), dt.date(2023, 12, 31))

    def test_verdicts(self):
        today, since = dt.date(2026, 12, 12), dt.date(2023, 5, 31)
        reg = lambda c, e: {"rdap": "registered", "created": c, "expires": e}  # noqa: E731
        self.assertEqual(doccheck.verdict(reg("2026-03-08", "2027-03-08"), since, today), "registered again")
        self.assertEqual(doccheck.verdict(reg("2001-01-01", "2027-01-20"), since, today), "renewal due")
        self.assertEqual(doccheck.verdict(reg("2001-01-01", "2030-01-01"), since, today), "same registration")
        self.assertEqual(doccheck.verdict({"rdap": "not-registered", "dns": "nxdomain"}, since, today), "free")
        self.assertTrue(doccheck.verdict({"rdap": "not-registered", "dns": "records"}, since, today).startswith("unclear"))


if __name__ == "__main__":
    unittest.main()
