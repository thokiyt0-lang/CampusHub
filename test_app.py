"""Automated checks. Run:  python -m unittest discover tests"""
import io
import re
import sys
import tempfile
import unittest
from contextlib import redirect_stdout
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from app import create_app  # noqa: E402
from init_db import set_admin  # noqa: E402
from seed_data import LISTINGS, seed  # noqa: E402

PROFILE = dict(state="Tamil Nadu", age="19", course="Engineering", level="UG", year="1", income="1",
               institution="Government", has_id="yes", has_email="yes", gender="female", govt_school="yes")


class CampusHubTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        path = Path(self.tmp.name) / "test.db"
        with redirect_stdout(io.StringIO()):
            seed(path)
        set_admin("tester", "a-test-password", path)
        self.client = create_app(path).test_client()

    def tearDown(self):
        self.tmp.cleanup()

    def token(self, url="/about"):
        return re.search(r'name="csrf" content="(\w+)"', self.client.get(url).text).group(1)

    def post(self, url, **data):
        return self.client.post(url, data={"csrf": self.token(), **data}, follow_redirects=True)

    def test_public_pages(self):
        for url in ["/", "/schemes", "/scholarships", "/offers", "/resources", "/search", "/saved",
                    "/about", "/eligibility", "/privacy", "/terms", "/disclaimer", "/admin/login"]:
            self.assertEqual(self.client.get(url).status_code, 200, url)
        for i in range(1, len(LISTINGS) + 1):
            self.assertEqual(self.client.get(f"/benefit/{i}").status_code, 200, i)
        self.assertEqual(self.client.get("/benefit/9999").status_code, 404)

    def test_search_filters_and_suggestions(self):
        page = self.client.get("/search?q=spotify", headers={"X-Partial": "1"}).text
        self.assertIn("1 result<", page)
        page = self.client.get("/offers?category=travel", headers={"X-Partial": "1"}).text
        self.assertIn("IndiGo", page)
        self.assertNotIn("Spotify", page)
        self.assertIn("No matching benefits", self.client.get("/schemes?q=zzzz").text)
        self.assertEqual(self.client.get("/api/suggest?q=git").json[0]["title"], "GitHub Student Developer Pack")

    def test_every_category_has_listings(self):
        from app import CATEGORIES
        used = {(i["type"], c) for i in LISTINGS for c in i.get("categories", "").split(",")}
        for kind, names in CATEGORIES.items():
            for name in names:
                self.assertIn((kind, name), used)

    def test_eligibility(self):
        url, header = "/api/eligibility", {"X-CSRF-Token": self.token()}
        girl = self.client.post(url, data=PROFILE, headers=header).text
        self.assertIn("Pudhumai Penn", girl)
        self.assertNotIn("Tamil Pudhalvan Scheme", girl)
        other = self.client.post(url, data={**PROFILE, "state": "Kerala", "income": "4"}, headers=header).text
        self.assertNotIn("Pudhumai Penn", other)
        self.assertNotIn("AICTE Pragati", other)
        self.assertEqual(self.client.post(url, data={**PROFILE, "age": "x"}, headers=header).status_code, 400)
        self.assertEqual(self.client.post(url, data=PROFILE).status_code, 400)  # no CSRF token

    def test_saved_ignores_bad_ids(self):
        self.assertIn("1 result<", self.client.get("/api/saved?ids=1,abc,999").text)
        self.assertIn("Nothing saved yet", self.client.get("/api/saved?ids=").text)

    def test_feedback(self):
        self.assertIn("has been saved", self.post("/about", name="Asha", message="Very useful website!").text)
        self.assertIn("10 to 1000", self.post("/about", name="Asha", message="hi").text)

    def test_admin_is_protected(self):
        self.assertEqual(self.client.get("/admin/").status_code, 302)
        self.assertEqual(self.client.get("/admin/new").status_code, 302)
        self.assertEqual(self.post("/admin/action/1/delete").request.path, "/admin/login")
        self.assertEqual(self.client.get("/benefit/1").status_code, 200)
        self.assertIn("Wrong username", self.post("/admin/login", username="tester", password="nope").text)

    def test_admin_add_edit_expire_delete(self):
        self.assertIn("Dashboard", self.post("/admin/login", username="tester", password="a-test-password").text)
        form = dict(type="offer", title="Demo <b>Offer</b>", provider="Demo", description="Demo only",
                    official_url="https://example.com", deadline_type="ongoing", benefit_type="free",
                    verification="demo", gender="")
        self.assertIn("Listing saved", self.post("/admin/new", **form).text)
        new_id = len(LISTINGS) + 1
        page = self.client.get(f"/benefit/{new_id}").text
        self.assertIn("Demonstration data", page)
        self.assertNotIn("<b>Offer</b>", page)  # HTML is escaped
        bad = self.post(f"/admin/edit/{new_id}", **{**form, "official_url": "javascript:alert(1)"})
        self.assertIn("Links must start", bad.text)
        self.post(f"/admin/action/{new_id}/deadline", deadline="2000-01-01")
        self.assertIn('badge red">Closed', self.client.get(f"/benefit/{new_id}").text)
        self.post(f"/admin/action/{new_id}/delete")
        self.assertEqual(self.client.get(f"/benefit/{new_id}").status_code, 404)


if __name__ == "__main__":
    unittest.main()
