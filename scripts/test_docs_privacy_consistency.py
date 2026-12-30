#!/usr/bin/env python3
"""Verify doc relative links, outreach privacy hygiene, six-locale privacy disclosures,
and deterministic locale/Cloudflare build generation consistency."""
from __future__ import annotations

import re
import sys
import tempfile
import unittest
from pathlib import Path
from unittest import mock

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "scripts"))

import audit_static_site
import build_cloudflare_site
import build_full_locales


MD_LINK_RE = re.compile(r"\[[^\]]+\]\(([^)]+)\)")
EMAIL_RE = re.compile(r"[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}")
ALLOWED_DOC_EMAIL_DOMAINS = {"glorystarwears.com", "example.com", "example.test", "brand.com"}
PRIVACY_PAGES = [
    ROOT / "privacy.html",
    ROOT / "fr" / "privacy.html",
    ROOT / "es" / "privacy.html",
    ROOT / "pt" / "privacy.html",
    ROOT / "ru" / "privacy.html",
    ROOT / "zh-cn" / "privacy.html",
]


class DocsPrivacyAndGenerationConsistencyTests(unittest.TestCase):
    def test_markdown_relative_links_resolve(self):
        md_files = (
            sorted(ROOT.glob("*.md"))
            + sorted((ROOT / "docs").glob("*.md"))
            + sorted(p for p in (ROOT / "workers").rglob("*.md") if "node_modules" not in p.parts)
        )
        self.assertGreaterEqual(len(md_files), 40)
        for required_doc in [
            ROOT / "docs" / "LEAD_FORM_SETUP.md",
            ROOT / "docs" / "CLOUDFLARE_HOSTING.md",
            ROOT / "docs" / "SEO_ITERATION_2026-11-27_LEGGINGS.md",
        ]:
            self.assertIn(required_doc, md_files)
        broken = []
        for md_path in md_files:
            text = md_path.read_text(encoding="utf-8")
            for match in MD_LINK_RE.finditer(text):
                raw_target = match.group(1).strip().split()[0]
                if raw_target.startswith(("http://", "https://", "mailto:", "tel:", "#")):
                    continue
                target_part = raw_target.split("#", 1)[0].split("?", 1)[0]
                if not target_part:
                    continue
                resolved = (md_path.parent / target_part).resolve()
                if not resolved.exists():
                    broken.append((md_path.relative_to(ROOT).as_posix(), raw_target))
        self.assertEqual(broken, [], f"Broken relative Markdown links: {broken}")

    def test_docs_have_no_personal_gmail_direct_links_or_third_party_editor_emails(self):
        # No file under docs/ may expose private Gmail webmail direct links or thread IDs.
        for doc_path in sorted((ROOT / "docs").rglob("*")):
            if not doc_path.is_file():
                continue
            text = doc_path.read_text(encoding="utf-8", errors="replace")
            rel = doc_path.relative_to(ROOT).as_posix()
            self.assertNotIn("mail.google.com", text, f"Private Gmail webmail URL found in {rel}")
            self.assertNotIn("authuser=", text, f"Private authuser parameter found in {rel}")

        # Outreach logs, November 2026 iteration records, and operational lead docs must
        # never expose personal Gmail accounts or third-party editor email addresses.
        scoped_docs = [
            ROOT / "docs" / "brand-authority-outreach-log.csv",
            ROOT / "docs" / "LEAD_FORM_SETUP.md",
            ROOT / "docs" / "CLOUDFLARE_HOSTING.md",
            *sorted((ROOT / "docs").glob("SEO_ITERATION_2026-11-*.md")),
        ]
        self.assertIn(ROOT / "docs" / "SEO_ITERATION_2026-11-27_LEGGINGS.md", scoped_docs)
        for doc_path in scoped_docs:
            self.assertTrue(doc_path.exists(), f"Expected doc missing: {doc_path}")
            text = doc_path.read_text(encoding="utf-8")
            rel = doc_path.relative_to(ROOT).as_posix()
            emails = sorted(set(EMAIL_RE.findall(text)))
            disallowed = [
                email for email in emails
                if email.rsplit("@", 1)[1].lower() not in ALLOWED_DOC_EMAIL_DOMAINS
            ]
            self.assertEqual(disallowed, [], f"Disallowed personal/third-party email(s) in {rel}: {disallowed}")

    def test_six_locale_privacy_pages_reflect_cloudflare_without_vercel(self):
        required_cloudflare_terms = [
            "Cloudflare Turnstile",
            "Cloudflare Workers",
            "Cloudflare D1",
            "Cloudflare Email Service",
        ]
        for page in PRIVACY_PAGES:
            self.assertTrue(page.exists(), f"Missing privacy page: {page}")
            html = page.read_text(encoding="utf-8")
            rel = page.relative_to(ROOT).as_posix()
            self.assertNotIn("vercel", html.lower(), f"Outdated Vercel disclosure remains in {rel}")
            for term in required_cloudflare_terms:
                self.assertIn(term, html, f"{rel} is missing required disclosure term: {term}")

        groups_tsv = (ROOT / "scripts" / "locales" / "groups.tsv").read_text(encoding="utf-8")
        privacy_intro_lines = [line for line in groups_tsv.splitlines() if line.startswith("privacy.intro|")]
        self.assertEqual(len(privacy_intro_lines), 1)
        self.assertNotIn("vercel", privacy_intro_lines[0].lower())
        self.assertIn("Cloudflare Email Service", privacy_intro_lines[0])

    def test_localized_generation_matches_committed_html_deterministically(self):
        checked_keys = ["privacy", "contact", "index", "thank-you"]
        for locale in build_full_locales.LOCALE_ORDER:
            content = build_full_locales.load_content(locale)
            for key in checked_keys:
                source_html = build_full_locales.source_for(key).read_text(encoding="utf-8")
                expected_html = build_full_locales.replace_html(source_html, key, locale, content)
                committed_path = ROOT / locale / f"{key}.html"
                actual_html = committed_path.read_text(encoding="utf-8")
                self.assertEqual(
                    actual_html,
                    expected_html,
                    f"Committed {committed_path.relative_to(ROOT)} diverges from build_full_locales.py output",
                )

    def test_cloudflare_build_stages_clean_current_dist_without_stale_assets(self):
        expected_script_tag = f"script.js?v={audit_static_site.EXPECTED_SCRIPT_VERSION}"
        with tempfile.TemporaryDirectory() as tmpdir:
            tmp_root = Path(tmpdir)
            dest = tmp_root / "dist"
            manifest_out = tmp_root / "outputs" / "cloudflare-site-manifest-20261125.json"

            original_write_text = Path.write_text
            original_mkdir = Path.mkdir

            def redirected_write_text(path_obj: Path, data: str, *args, **kwargs):
                if path_obj == ROOT / "outputs/cloudflare-site-manifest-20261125.json":
                    manifest_out.parent.mkdir(parents=True, exist_ok=True)
                    return original_write_text(manifest_out, data, *args, **kwargs)
                return original_write_text(path_obj, data, *args, **kwargs)

            def redirected_mkdir(path_obj: Path, *args, **kwargs):
                if path_obj == ROOT / "outputs":
                    return original_mkdir(manifest_out.parent, *args, **kwargs)
                return original_mkdir(path_obj, *args, **kwargs)

            with (
                mock.patch.object(build_cloudflare_site, "DEST", dest),
                mock.patch.object(Path, "write_text", redirected_write_text),
                mock.patch.object(Path, "mkdir", redirected_mkdir),
            ):
                build_cloudflare_site.build()

            html_files = sorted(dest.rglob("*.html"))
            self.assertEqual(len(html_files), 900)
            for html_file in html_files:
                text = html_file.read_text(encoding="utf-8")
                rel = html_file.relative_to(dest).as_posix()
                self.assertNotIn("script.js?v=20261223-1", text, f"Stale script version in dist/{rel}")
                self.assertIn(expected_script_tag, text, f"Missing current script version in dist/{rel}")

            for rel_privacy in ["privacy.html", "fr/privacy.html", "es/privacy.html", "pt/privacy.html", "ru/privacy.html", "zh-cn/privacy.html"]:
                privacy_text = (dest / rel_privacy).read_text(encoding="utf-8")
                self.assertNotIn("vercel", privacy_text.lower(), f"Outdated Vercel text in dist/{rel_privacy}")
                self.assertIn("Cloudflare Email Service", privacy_text)

            for private_path in ["docs", "scripts", "workers", "api", ".env.local", "vercel.json"]:
                self.assertFalse((dest / private_path).exists(), f"Private path leaked into dist/: {private_path}")


if __name__ == "__main__":
    unittest.main()
