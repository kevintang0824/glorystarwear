#!/usr/bin/env python3
"""Audit complete static locale editions against the English source DOM."""
from html.parser import HTMLParser
from pathlib import Path
from datetime import date
from urllib.parse import urljoin, urlsplit
import json
import re
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parent.parent
ORIGIN = "https://glorystarwears.com"
LOCALES = {"fr": "fr", "es": "es", "pt": "pt", "ru": "ru", "zh-cn": "zh-CN"}


def table(name):
    result = {}
    for line in (ROOT / "scripts/locales" / name).read_text().splitlines():
        if line.strip():
            key, *values = line.split("|")
            result[key] = values
    return result


PAGES = table("pages.tsv")
UI = table("ui.tsv")
RUNTIME_COPY = {}
for match in re.finditer(r'localeText\("([^"\\]+)",\s*("(?:[^"\\]|\\.)*")\)', (ROOT / "script.js").read_text()):
    RUNTIME_COPY.setdefault(match[1], set()).add(json.loads(match[2]))


def runtime_ui_errors(source_html, locale):
    """Catch missing runtime translations and broken substitution slots."""
    issues = []
    matches = re.findall(r'<script\b[^>]*\bid="locale-ui"[^>]*>([\s\S]*?)</script>', source_html)
    if len(matches) != 1:
        return ["expected one runtime translation payload"]
    try:
        runtime = json.loads(matches[0])
    except (ValueError, TypeError):
        return ["invalid runtime translation JSON"]
    if not isinstance(runtime, dict):
        return ["runtime translation payload must be an object"]
    index = list(LOCALES).index(locale)
    for key, values in UI.items():
        if len(values) != len(LOCALES) or not all(value.strip() for value in values):
            issues.append(f"incomplete translation table entry: {key}")
        elif runtime.get(key) != values[index]:
            issues.append(f"runtime translation missing or stale: {key}")
    for key, fallbacks in RUNTIME_COPY.items():
        translated = runtime.get(key)
        if not isinstance(translated, str) or not translated.strip():
            issues.append(f"missing runtime text: {key}")
            continue
        slots = set(re.findall(r"\{[a-zA-Z_]+\}", translated))
        for fallback in fallbacks:
            if slots != set(re.findall(r"\{[a-zA-Z_]+\}", fallback)):
                issues.append(f"runtime substitution slots differ: {key}")
                break
    return issues


def route(key):
    return "/" + (key[:-5] if key.endswith("index") else key + ".html")


class Page(HTMLParser):
    def __init__(self):
        super().__init__()
        self.lang = ""; self.title = ""; self.description = ""; self.canonical = ""; self.alternates = []
        self.main = False; self.skip = 0; self.tags = []; self.text = []; self.images = 0; self.forms = 0; self.controls = 0; self.links = []; self.scripts = []; self.in_title = False
        self.option_values = []; self.required_fields = []

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == "html": self.lang = attrs.get("lang", "")
        if tag == "title": self.in_title = True
        if tag == "meta" and attrs.get("name") == "description": self.description = attrs.get("content", "")
        if tag == "link" and attrs.get("rel") == "canonical": self.canonical = attrs.get("href", "")
        if tag == "link" and attrs.get("rel") == "alternate" and attrs.get("hreflang"): self.alternates.append((attrs.get("hreflang", ""), attrs.get("href", "")))
        if tag == "main": self.main = True
        if self.main:
            self.tags.append(tag)
            if tag == "img": self.images += 1
            if tag == "form": self.forms += 1
            if tag in ("input", "select", "textarea", "button"): self.controls += 1
            if tag == "option": self.option_values.append(attrs.get("value"))
            if tag in ("input", "select", "textarea") and "required" in attrs: self.required_fields.append(attrs.get("name"))
            if tag == "a" and attrs.get("href"): self.links.append(attrs["href"])
        if tag == "script" and attrs.get("src"): self.scripts.append(attrs["src"])
        if tag in ("script", "style", "svg"): self.skip += 1

    def handle_endtag(self, tag):
        if self.main: self.tags.append("/" + tag)
        if tag == "main": self.main = False
        if tag == "title": self.in_title = False
        if tag in ("script", "style", "svg") and self.skip: self.skip -= 1

    def handle_data(self, data):
        if self.in_title: self.title += data
        if self.main and not self.skip and data.strip(): self.text.append(" ".join(data.split()))


def local_file(current_key, href):
    parsed = urlsplit(urljoin(ORIGIN + route(current_key), href))
    if parsed.netloc and parsed.netloc != "glorystarwears.com": return None
    path = parsed.path
    if path.endswith("/"): path += "index.html"
    target = ROOT / path.lstrip("/")
    return target if target.exists() else None


GSC_CAMPAIGN_BLOCK_RE = re.compile(
    r"<!-- GSC_[A-Z0-9_]+_START -->[\s\S]*?<!-- GSC_[A-Z0-9_]+_END -->"
)


def comparable_markup(source):
    """Ignore explicitly marked English discovery campaign blocks in parity checks."""
    return GSC_CAMPAIGN_BLOCK_RE.sub("", source)


errors = []
source_pages = {}
source_long_text = {}
long_english_pages = {}
long_english_passages = {locale: 0 for locale in LOCALES}
new_long_english_passages = 0
for key in PAGES:
    path = ROOT / (key + ".html")
    page = Page(); page.feed(comparable_markup(path.read_text())); source_pages[key] = page
    # Content coverage must include campaign blocks excluded from DOM parity.
    full_source = Page(); full_source.feed(path.read_text())
    source_long_text[key] = {text for text in full_source.text if len(text) > 90 and re.search(r"[A-Za-z]", text)}
    if None in page.option_values: errors.append(f"{path}: options need explicit values to preserve localized form behavior")

for locale, language in LOCALES.items():
    for key, values in PAGES.items():
        path = ROOT / locale / (key + ".html")
        if not path.exists(): errors.append(f"{path}: missing"); continue
        source = source_pages[key]; page = Page(); page.feed(comparable_markup(path.read_text()))
        expected_title = values[list(LOCALES).index(locale) + 1] + " | GloryStarWear"
        expected_alt = [("en", ORIGIN + route(key))] + [(lang, ORIGIN + f"/{loc}{route(key)}") for loc, lang in LOCALES.items()] + [("x-default", ORIGIN + route(key))]
        if page.lang != language: errors.append(f"{path}: lang mismatch")
        if page.title.strip() != expected_title: errors.append(f"{path}: title mismatch")
        if len(page.description.strip()) < 25 and key != "404": errors.append(f"{path}: short description")
        if page.canonical != ORIGIN + f"/{locale}{route(key)}": errors.append(f"{path}: canonical mismatch")
        if page.alternates != expected_alt: errors.append(f"{path}: hreflang mismatch")
        if page.tags != source.tags: errors.append(f"{path}: main DOM structure differs from English")
        if len(page.text) != len(source.text): errors.append(f"{path}: visible content nodes differ from English")
        if (page.images, page.forms, page.controls, len(page.links)) != (source.images, source.forms, source.controls, len(source.links)): errors.append(f"{path}: controls or links differ from English")
        if page.option_values != source.option_values: errors.append(f"{path}: translated option values break form routing")
        if page.required_fields != source.required_fields: errors.append(f"{path}: required form fields differ from English")
        source_html = path.read_text()
        errors.extend(f"{locale}/{key}.html: {issue}" for issue in runtime_ui_errors(source_html, locale))
        full_page = Page(); full_page.feed(source_html)
        unchanged = [text for text in full_page.text if text in source_long_text[key]]
        if unchanged:
            long_english_pages[f"{locale}/{key}.html"] = len(unchanged)
            long_english_passages[locale] += len(unchanged)
        unexpected = unchanged
        new_long_english_passages += len(unexpected)
        for text in unexpected:
            errors.append(f"{locale}/{key}.html: new untranslated English passage: {text[:95]}")
        if any(text.startswith("What to define before requesting ") for text in full_page.text):
            errors.append(f"{locale}/{key}.html: untranslated product-inquiry heading")
        menu = re.findall(r'<a href="([^"]+)" data-site-language="([^"]+)"', source_html)
        expected_menu = [(route(key), "en")] + [(f"/{loc}{route(key)}", lang) for loc, lang in LOCALES.items()]
        if menu != expected_menu: errors.append(f"{path}: language menu mismatch")
        current = re.findall(r'<a href="[^"]+" data-site-language="([^"]+)"[^>]*aria-current="true"', source_html)
        if current != [language]: errors.append(f"{path}: current language mismatch")
        if not any("/script.js" in src for src in page.scripts): errors.append(f"{path}: shared runtime missing")
        if not any("/assets/language.js" in src for src in page.scripts): errors.append(f"{path}: language runtime missing")
        for href in page.links:
            if href.startswith(("mailto:", "tel:", "https://", "http://", "#", "?")): continue
            if local_file(key, href) is None and not (href.startswith("/") and (ROOT / href.lstrip("/")).exists()): errors.append(f"{path}: missing target {href}")
        body = " ".join(page.text)
        if locale == "zh-cn" and len(re.findall(r"[\u4e00-\u9fff]", body)) < 80 and key != "404": errors.append(f"{path}: insufficient Chinese content")
        if locale == "ru" and len(re.findall(r"[А-Яа-яЁё]", body)) < 150: errors.append(f"{path}: insufficient Russian content")
        if locale in ("fr", "es", "pt") and len(body) < 500 and key != "404": errors.append(f"{path}: insufficient localized content")
        for marker in ("translate.google", "gtranslate", "goog-te-combo", "gloryStarTranslateInit"):
            if marker.lower() in source_html.lower(): errors.append(f"{path}: translator marker {marker}")

for key in PAGES:
    path = ROOT / (key + ".html"); page = Page(); page.feed(path.read_text())
    expected_alt = [("en", ORIGIN + route(key))] + [(lang, ORIGIN + f"/{loc}{route(key)}") for loc, lang in LOCALES.items()] + [("x-default", ORIGIN + route(key))]
    if page.alternates != expected_alt: errors.append(f"{path}: English hreflang mismatch")

try:
    ns = {"s": "http://www.sitemaps.org/schemas/sitemap/0.9"}; urls = [node.text for node in ET.parse(ROOT / "sitemap-languages.xml").getroot().findall("s:url/s:loc", ns)]
    source_dates = {node.findtext("s:loc", namespaces=ns): node.findtext("s:lastmod", namespaces=ns) for node in ET.parse(ROOT / "sitemap.xml").getroot().findall("s:url", ns)}
    revisions_path = ROOT / "scripts/locales/reviewed-lastmods.json"
    revisions = json.loads(revisions_path.read_text()) if revisions_path.exists() else {}
    reviewed_dates = {}
    for locale, pages in revisions.items():
        if locale not in LOCALES or not isinstance(pages, dict):
            raise ValueError(f"Unknown editorial locale: {locale}")
        for key, modified in pages.items():
            if key not in PAGES or ORIGIN + route(key) not in source_dates:
                raise ValueError(f"Unknown or non-indexable editorial page: {locale}/{key}")
            if not isinstance(modified, str) or not re.fullmatch(r"\d{4}-\d{2}-\d{2}", modified):
                raise ValueError(f"Invalid editorial date: {locale}/{key}")
            date.fromisoformat(modified)
            reviewed_dates[ORIGIN + f"/{locale}" + route(key)] = modified
    for node in ET.parse(ROOT / "sitemap-languages.xml").getroot().findall("s:url", ns):
        url = node.findtext("s:loc", default="", namespaces=ns)
        source_url = re.sub(r"^" + re.escape(ORIGIN) + r"/(?:fr|es|pt|ru|zh-cn)/", ORIGIN + "/", url)
        expected = max(filter(None, [source_dates.get(source_url), reviewed_dates.get(url)]), default=None)
        if node.findtext("s:lastmod", namespaces=ns) != expected:
            errors.append(f"sitemap-languages.xml: editorial date mismatch for {url}")
except Exception as exc:
    urls = []; errors.append(f"sitemap-languages.xml: {exc}")
expected_urls = [ORIGIN + f"/{locale}{route(key)}" for locale in LOCALES for key in PAGES if "noindex" not in (ROOT / (key + ".html")).read_text().split("</head>", 1)[0]]
if sorted(urls) != sorted(expected_urls): errors.append("sitemap-languages.xml: URL set mismatch")

summary = {"languages": len(LOCALES), "source_routes": len(PAGES), "localized_pages": len(PAGES) * len(LOCALES), "localized_sitemap_urls": len(urls), "runtime_ui_keys": len(UI), "runtime_literal_keys": len(RUNTIME_COPY), "long_english_passages_by_locale": long_english_passages, "pages_with_untranslated_english_passages": long_english_pages, "new_untranslated_english_passages": new_long_english_passages, "errors": errors}
print(json.dumps(summary, ensure_ascii=False, indent=2)); raise SystemExit(bool(errors))
