#!/usr/bin/env python3
"""Check a running Cloudflare deployment without submitting an inquiry."""
import argparse
import concurrent.futures
import hashlib
import json
import socket
import urllib.error
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *args):
        return None


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("origin")
    parser.add_argument("--configured", action="store_true")
    parser.add_argument("--report", default="outputs/cloudflare-check-20261125.json")
    parser.add_argument("--resolve-ip", help="Diagnose one edge address while retaining the original TLS hostname")
    args = parser.parse_args()
    origin = args.origin.rstrip("/")
    if args.resolve_ip:
        hostname = urllib.parse.urlsplit(origin).hostname
        original_getaddrinfo = socket.getaddrinfo
        def getaddrinfo(host, *positional, **keywords):
            return original_getaddrinfo(args.resolve_ip if host == hostname else host, *positional, **keywords)
        socket.getaddrinfo = getaddrinfo
    opener = urllib.request.build_opener(NoRedirect)
    opener.addheaders = [("User-Agent", "GloryStarWear-Migration-Check/1.0 (+https://glorystarwears.com)")]
    ns = {"s": "http://www.sitemaps.org/schemas/sitemap/0.9"}
    paths = set()
    for filename in ["sitemap.xml", "sitemap-languages.xml"]:
        paths.update(urllib.parse.urlsplit(n.text).path for n in ET.parse(ROOT / filename).getroot().findall("s:url/s:loc", ns))
    paths.update(["/robots.txt", "/sitemap.xml", "/sitemap-languages.xml", "/llms.txt"])
    config = json.loads((ROOT / "vercel.json").read_text())
    redirects = {r["source"]: r["destination"] for r in config["redirects"] if not r.get("has")}
    probes = [(path, 200, None) for path in sorted(paths)]
    probes.extend((path, 308, target) for path, target in redirects.items())
    probes.extend((path, 404, None) for path in ["/missing-migration-test.html", "/fr/missing-migration-test.html", "/api/lead.js", "/.env.local", "/docs/LEAD_FORM_SETUP.md", "/workers/site/index.js", "/vercel.json"])

    def probe(case):
        path, expected, target = case
        for attempt in range(3):
            try:
                try:
                    response = opener.open(urllib.request.Request(origin + path, method="HEAD"), timeout=20)
                except urllib.error.HTTPError as error:
                    response = error
                with response:
                    status, location = response.status, response.headers.get("Location")
                target_ok = not target or urllib.parse.urlsplit(urllib.parse.urljoin(origin, location or "")).path == target
                return {"path": path, "status": status, "location": location, "ok": status == expected and target_ok}
            except (OSError, urllib.error.URLError) as error:
                if attempt == 2:
                    return {"path": path, "ok": False, "error": str(error)}

    with concurrent.futures.ThreadPoolExecutor(max_workers=8) as pool:
        results = []
        for future in concurrent.futures.as_completed([pool.submit(probe, case) for case in probes]):
            results.append(future.result())
            if len(results) % 100 == 0:
                print(f"Checked {len(results)}/{len(probes)} routes; {sum(not r['ok'] for r in results)} failures", flush=True)
    (ROOT / args.report).write_text(json.dumps({"origin": origin, "results": results}, indent=2) + "\n")
    samples = ["index.html", "contact.html", "products/index.html", "products/yoga-wear.html", "resources/index.html", "blog/index.html", "fr/index.html", "es/contact.html", "pt/index.html", "ru/index.html", "zh-cn/index.html", "styles.css", "script.js", "assets/logo-mark.svg", "assets/language.js", "assets/downloads/teamwear-roster-packing-template.csv"]
    for file in samples:
        path = "/" + file
        if file.endswith("index.html"):
            path = path[:-len("index.html")]
        try:
            with opener.open(origin + path, timeout=20) as response:
                data = response.read()
            ok = hashlib.sha256(data).digest() == hashlib.sha256((ROOT / file).read_bytes()).digest()
            results.append({"path": path, "check": "source_hash", "ok": ok})
        except OSError as error:
            results.append({"path": path, "check": "source_hash", "ok": False, "error": str(error)})
    with opener.open(origin + "/api/lead", timeout=20) as response:
        api = json.load(response)
        api_ok = api.get("configured") == args.configured and (not args.configured or bool(api.get("turnstileSiteKey")))
        api_ok = api_ok and response.headers.get("Cache-Control") == "no-store"
    results.append({"path": "/api/lead", "check": "availability", "ok": api_ok, "configured": api.get("configured")})
    report = {"origin": origin, "resolved_edge_ip": args.resolve_ip, "canonical_paths": len(paths), "checks": len(results), "errors": [r for r in results if not r["ok"]], "results": results}
    (ROOT / args.report).write_text(json.dumps(report, indent=2) + "\n")
    print(json.dumps({k: report[k] for k in ["origin", "canonical_paths", "checks", "errors"]}, indent=2))
    raise SystemExit(bool(report["errors"]))


if __name__ == "__main__":
    main()
