#!/usr/bin/env python3
"""Protect canonical routes, legacy destinations, and sitemap update dates."""
import json
import re
import tempfile
import unittest
from pathlib import Path
from urllib.parse import urlsplit
import xml.etree.ElementTree as ET

import build_full_locales as locales

ROOT = Path(__file__).resolve().parent.parent
CONFIG = json.loads((ROOT / "vercel.json").read_text())
REDIRECTS = {rule["source"]: rule for rule in CONFIG["redirects"] if not rule.get("has")}


class CrawlRoutes(unittest.TestCase):
    def test_localized_aliases_resolve_to_the_page_canonical(self):
        for locale in locales.LOCALE_ORDER:
            for directory in ["", "products", "resources", "blog"]:
                canonical_path = f"/{locale}/" + (f"{directory}/" if directory else "")
                page = (ROOT / canonical_path.lstrip("/") / "index.html").read_text()
                canonical = re.search(r'<link rel="canonical" href="([^"]+)"', page)[1]
                self.assertEqual(canonical, locales.ORIGIN + canonical_path)
                for alias in [canonical_path.rstrip("/"), canonical_path + "index.html"]:
                    with self.subTest(alias=alias):
                        rule = REDIRECTS[alias]
                        self.assertTrue(rule["permanent"])
                        self.assertEqual(locales.ORIGIN + rule["destination"], canonical)
                        self.assertNotIn(rule["destination"], REDIRECTS, "Avoid canonical redirect chains")

    def test_reported_legacy_paths_reach_the_relevant_resource(self):
        for prefix in [""] + [f"/{locale}" for locale in locales.LOCALE_ORDER]:
            target = REDIRECTS[prefix + "/products/basketball-uniforms.html"]["destination"]
            page = (ROOT / target.lstrip("/")).read_text()
            self.assertIn(f'href="{locales.ORIGIN}{target}"', page)
            self.assertEqual(target, prefix + "/products/basketball-wear.html")
        for locale in locales.LOCALE_ORDER:
            for filename in ["teamwear-roster-packing-template.csv", "private-label-activewear-collection-planner.csv", "sportswear-collection-development-brief.csv"]:
                rule = REDIRECTS[f"/{locale}/assets/downloads/{filename}"]
                self.assertTrue(rule["permanent"])
                target = rule["destination"]
                self.assertEqual(target, f"/assets/downloads/{filename}")
                self.assertTrue((ROOT / target.lstrip("/")).is_file())

    def test_sitemap_urls_are_final_routes(self):
        ns = {"s": "http://www.sitemaps.org/schemas/sitemap/0.9"}
        for name in ["sitemap.xml", "sitemap-languages.xml"]:
            for node in ET.parse(ROOT / name).getroot().findall("s:url/s:loc", ns):
                self.assertNotIn(urlsplit(node.text).path, REDIRECTS)
        self.assertNotIn("/not-a-real-product.html", REDIRECTS)
        self.assertEqual(len({r['source'] for r in CONFIG['redirects']}), len(CONFIG['redirects']))

    def test_language_dates_follow_content_and_not_build_time(self):
        with tempfile.TemporaryDirectory() as folder:
            path = Path(folder) / "sitemap.xml"
            path.write_text(f'''<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
                <url><loc>{locales.ORIGIN}/</loc><lastmod>2026-08-01</lastmod></url>
                <url><loc>{locales.ORIGIN}/contact.html</loc><lastmod>invalid</lastmod></url>
                <url><loc>{locales.ORIGIN}/privacy.html</loc><lastmod>2026-08-01</lastmod></url>
            </urlset>''')
            first = locales.language_sitemap(path, revisions={})
            self.assertEqual(ET.tostring(first), ET.tostring(locales.language_sitemap(path, revisions={})))
            records = {node.findtext("loc"): node.findtext("lastmod") for node in first}
            for locale in locales.LOCALE_ORDER:
                self.assertEqual(records[locales.ORIGIN + f"/{locale}/"], "2026-08-01")
                self.assertIsNone(records[locales.ORIGIN + f"/{locale}/contact.html"])
                self.assertIsNone(records[locales.ORIGIN + f"/{locale}/products/"])
                self.assertNotIn(locales.ORIGIN + f"/{locale}/privacy.html", records)
                self.assertNotIn(locales.ORIGIN + f"/{locale}/thank-you.html", records)

    def test_locale_review_dates_do_not_refresh_other_editions(self):
        with tempfile.TemporaryDirectory() as folder:
            path = Path(folder) / "sitemap.xml"
            path.write_text(f'''<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
                <url><loc>{locales.ORIGIN}/contact.html</loc><lastmod>2026-08-01</lastmod></url>
                <url><loc>{locales.ORIGIN}/products/yoga-wear.html</loc><lastmod>2026-11-18</lastmod></url>
            </urlset>''')
            revisions = {"es": {"contact": "2026-11-17", "products/yoga-wear": "2026-11-17"}}
            result = locales.language_sitemap(path, revisions)
            records = {node.findtext("loc"): node.findtext("lastmod") for node in result}
            self.assertEqual(records[locales.ORIGIN + "/es/contact.html"], "2026-11-17")
            self.assertEqual(records[locales.ORIGIN + "/es/products/yoga-wear.html"], "2026-11-18")
            for locale in ["fr", "pt", "ru", "zh-cn"]:
                self.assertEqual(records[locales.ORIGIN + f"/{locale}/contact.html"], "2026-08-01")
            self.assertIsNone(locales.latest_editorial_date("invalid", None))
            self.assertEqual(locales.latest_editorial_date("invalid", "2026-11-17"), "2026-11-17")

    def test_schema_review_dates_apply_only_to_the_current_page(self):
        page = "products/private-label-gym-clothing"
        origin = locales.ORIGIN
        source = {"@type": "CollectionPage", "url": origin + "/" + page + ".html", "dateModified": "2026-11-09",
                  "hasPart": {"@type": "WebPage", "url": origin + "/quality.html", "dateModified": "2026-08-01"}}
        spanish = locales.localize_schema(source, page, "es", {}, {})
        french = locales.localize_schema(source, page, "fr", {}, {})
        self.assertEqual(spanish["dateModified"], "2026-11-17")
        self.assertEqual(spanish["hasPart"]["dateModified"], "2026-08-01")
        self.assertEqual(french["dateModified"], "2026-11-09")


if __name__ == "__main__":
    unittest.main()
