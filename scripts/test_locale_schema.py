#!/usr/bin/env python3
"""Regression checks for localized page identity and visible FAQ markup."""
import json
import re
import unittest
from collections import Counter
from html import unescape
from html.parser import HTMLParser
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import patch
from urllib.parse import parse_qs, urlsplit

import build_full_locales as locales


def schema_blocks(markup):
    return [json.loads(raw) for raw in re.findall(
        r'<script\b[^>]*type=["\']application/ld\+json["\'][^>]*>([\s\S]*?)</script>',
        markup, flags=re.I,
    )]


def nodes(value):
    if isinstance(value, dict):
        yield value
        for item in value.values():
            yield from nodes(item)
    elif isinstance(value, list):
        for item in value:
            yield from nodes(item)


def strings(value):
    if isinstance(value, dict):
        for item in value.values():
            yield from strings(item)
    elif isinstance(value, list):
        for item in value:
            yield from strings(item)
    elif isinstance(value, str):
        yield value


class LocaleSchemaTests(unittest.TestCase):
    def test_reviewed_terms_are_scoped_to_page_and_language(self):
        source = '<html><head></head><body><p>Light custom</p></body></html>'
        original = {"Light custom": "GLOBAL TERM"}
        key = "resources/oem-vs-odm-sportswear"
        reviewed = locales.replace_html(source, key, "fr", original)
        self.assertIn("Personnalisation d’un modèle existant", reviewed)
        self.assertNotIn("GLOBAL TERM", reviewed)
        other_page = locales.replace_html(source, "resources/private-label-activewear-moq", "fr", original)
        other_language = locales.replace_html(source, key, "pt", original)
        self.assertIn("GLOBAL TERM", other_page)
        self.assertIn("GLOBAL TERM", other_language)
        self.assertEqual(original, {"Light custom": "GLOBAL TERM"})

    def test_reviewed_guide_identity_and_dates_remain_consistent(self):
        key = "resources/oem-vs-odm-sportswear"
        source = locales.source_for(key).read_text()
        for locale in ("fr", "es"):
            with self.subTest(locale=locale):
                entries = locales.PAGE_CONTENT_OVERRIDES[locale][key]
                rendered = locales.replace_html(source, key, locale, locales.load_content(locale))
                heading = unescape(re.search(r'<h1\b[^>]*>(.*?)</h1>', rendered, re.S)[1])
                self.assertEqual(heading, entries[locales.SOURCES[key].h1])
                article = next(node for block in schema_blocks(rendered) for node in nodes(block)
                               if node.get("@type") == "Article")
                self.assertEqual(article["headline"], heading)
                self.assertEqual(article["dateModified"], "2026-11-17")
                self.assertEqual(article["datePublished"], "2026-06-29")
                self.assertIn('<time datetime="2026-11-17">', rendered)
                self.assertIn(entries["November 9, 2026"], rendered)
                self.assertEqual(locales.LOCALE_REVISIONS[locale][key], article["dateModified"])
        tag = '<time datetime="2026-11-09">'
        untouched = locales.replace_tag(tag, "resources/private-label-activewear-moq", "fr", {"2026-11-09": "1900-01-01"})
        self.assertEqual(untouched, tag)

    def test_invalid_page_review_scope_or_values_are_rejected(self):
        invalid = [[], {"de": {}}, {"fr": {"not-a-site-page": {}}},
                   {"fr": {"index": {"Light custom": ""}}},
                   {"fr": {"index": {"2026-11-09": "not-a-date"}}}]
        with TemporaryDirectory() as directory:
            root = Path(directory)
            destination = root / "scripts/locales/page-content-overrides.json"
            destination.parent.mkdir(parents=True)
            with patch.object(locales, "ROOT", root):
                for value in invalid:
                    with self.subTest(value=value):
                        destination.write_text(json.dumps(value))
                        with self.assertRaises(ValueError):
                            locales.load_page_content_overrides()

    def test_localized_links_preserve_query_parameters(self):
        class Link(HTMLParser):
            def handle_starttag(self, tag, attrs):
                self.attrs = dict(attrs)

        for locale in locales.LOCALE_ORDER:
            for tag, expected_path, expected_query in [
                ('<a href="../contact.html?product=private_label&amp;development=oem#quote-form">',
                 f'/{locale}/contact.html', {'product': ['private_label'], 'development': ['oem']}),
                ('<a href="https://example.com/file?style=one&amp;color=blue">',
                 '/file', {'style': ['one'], 'color': ['blue']}),
                ('<a href="../assets/downloads/sportswear-tech-pack-intake-template.csv?style=one&amp;color=blue">',
                 '/assets/downloads/sportswear-tech-pack-intake-template.csv', {'style': ['one'], 'color': ['blue']}),
            ]:
                with self.subTest(locale=locale, tag=tag):
                    parser = Link()
                    parser.feed(locales.replace_tag(tag, 'resources/custom-sportswear-tech-pack', locale, {}))
                    url = urlsplit(parser.attrs['href'])
                    self.assertEqual(url.path, expected_path)
                    self.assertEqual(parse_qs(url.query), expected_query)

    def test_localized_company_name_keeps_the_public_brand(self):
        for locale in locales.LOCALE_ORDER:
            content = locales.load_content(locale)
            self.assertFalse(any(re.search(r"\bGloryStarWar\b", text) for text in content.values()))
            for key in ("index", "about-factory"):
                rendered = locales.replace_html(locales.source_for(key).read_text(), key, locale, content)
                with self.subTest(locale=locale, page=key):
                    self.assertIn("© 2026 GloryStarWear", rendered)
                    self.assertIn(content["GloryStarWear home"], rendered)

    def test_company_identity_and_program_routes_stay_connected(self):
        origin = locales.ORIGIN
        definitions = []
        for page in ("index", "about-factory"):
            markup = locales.source_for(page).read_text()
            company = next(n for b in schema_blocks(markup) for n in nodes(b)
                           if n.get("@type") == "Organization")
            definitions.append(company)
            self.assertIn(company["legalName"], markup)
            self.assertIn(company["email"], markup)
            self.assertIn(company["address"]["addressLocality"], markup)
        self.assertEqual(definitions[0], definitions[1])
        references = definitions[0]["hasOfferCatalog"]["itemListElement"]
        self.assertEqual(len(references), 2)
        for offer in references:
            service_id = offer["itemOffered"]["@id"]
            page = service_id.removeprefix(origin + "/").split(".html#")[0]
            markup = locales.source_for(page).read_text()
            service = next(n for b in schema_blocks(markup) for n in nodes(b)
                           if n.get("@id") == service_id and n.get("@type") == "Service")
            self.assertEqual(service["provider"]["@id"], definitions[0]["@id"])
            channel = service["availableChannel"]["serviceUrl"]
            self.assertIn(channel.removeprefix(origin + "/"), markup)

    def test_public_legal_name_is_not_replaced_by_a_translation(self):
        for locale in locales.LOCALE_ORDER:
            source = locales.source_for("about-factory").read_text()
            rendered = locales.replace_html(source, "about-factory", locale, locales.load_content(locale))
            with self.subTest(locale=locale):
                self.assertIn("<p>Xiamen Glorystar Import and Export Co., Ltd.</p>", rendered)

    def test_known_page_routes_only(self):
        origin = locales.ORIGIN
        examples = {
            origin + "/private-label-activewear-manufacturer.html#service": origin + "/fr/private-label-activewear-manufacturer.html#service",
            origin + "/products/?filter=activewear#range": origin + "/fr/products/?filter=activewear#range",
            origin + "/#organization": origin + "/#organization",
            origin + "/#website": origin + "/#website",
            origin + "/assets/images/hero-brand-campaign.jpg": origin + "/assets/images/hero-brand-campaign.jpg",
            origin + "/assets/downloads/private-label-activewear-collection-planner.csv": origin + "/assets/downloads/private-label-activewear-collection-planner.csv",
            "https://example.com/source.html": "https://example.com/source.html",
            "mailto:kevin@glorystarwears.com": "mailto:kevin@glorystarwears.com",
            "tel:+8618020755949": "tel:+8618020755949",
        }
        for source, expected in examples.items():
            with self.subTest(url=source):
                self.assertEqual(locales.localized_schema_url(source, "index", "fr"), expected)

    def test_real_pages_match_localized_content(self):
        keys = [
            "index", "about-factory", "faq", "private-label-activewear-manufacturer",
            "custom-teamwear-uniforms", "products/private-label-gym-clothing",
            "products/american-football-uniforms", "resources/custom-sportswear-tech-pack",
            "blog/clothing-sample-rounds-before-bulk-production",
        ]
        for locale in locales.LOCALE_ORDER:
            content = locales.load_content(locale)
            for key in keys:
                with self.subTest(locale=locale, page=key):
                    source = locales.source_for(key).read_text()
                    rendered = locales.replace_html(source, key, locale, content)
                    originals = schema_blocks(source)
                    translated = schema_blocks(rendered)
                    self.assertEqual(len(originals), len(translated))
                    canonical = locales.ORIGIN + locales.locale_route(key, locale)
                    self.assertIn(f'rel="canonical" href="{canonical}"', rendered)

                    visible_faq = locales.FaqText()
                    visible_faq.feed(rendered)
                    visible_pairs = dict(visible_faq.pairs)
                    for block in translated:
                        for node in nodes(block):
                            kind = node.get("@type")
                            if kind in locales.SCHEMA_PAGE_TYPES:
                                self.assertEqual(node.get("inLanguage"), locales.LOCALES[locale][0])
                                if node.get("url"):
                                    self.assertTrue(node["url"].startswith(locales.ORIGIN + f"/{locale}/"))
                            if kind == "Question":
                                self.assertIn(node["name"], visible_pairs)
                                self.assertEqual(node["acceptedAnswer"]["text"], visible_pairs[node["name"]])

                    # A locale must not invent a new organization/site entity or
                    # move media, English downloads, or external source links.
                    for original, localized in zip(originals, translated):
                        shared_before = [n for n in nodes(original) if n.get("@type") in ("Organization", "WebSite")]
                        shared_after = [n for n in nodes(localized) if n.get("@type") in ("Organization", "WebSite")]
                        self.assertEqual(shared_before, shared_after)
                        def fixed_urls(value):
                            return Counter(s for s in strings(value) if s in locales.SHARED_SCHEMA_IDS or "/assets/" in s or s.startswith("http") and not s.startswith(locales.ORIGIN + "/"))
                        self.assertEqual(fixed_urls(original), fixed_urls(localized))


if __name__ == "__main__":
    unittest.main()
