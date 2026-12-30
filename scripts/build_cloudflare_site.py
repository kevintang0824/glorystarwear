#!/usr/bin/env python3
"""Stage only public website files and translate the existing Vercel routes."""
import fnmatch
import hashlib
import json
import shutil
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DEST = ROOT / "dist"
PUBLIC_DIRS = {"assets", "products", "resources", "blog", "fr", "es", "pt", "ru", "zh-cn"}
ROOT_FILES = {"styles.css", "script.js", "robots.txt", "llms.txt", "sitemap.xml", "sitemap-languages.xml"}
IGNORE = [line.strip().rstrip("/") for line in (ROOT / ".vercelignore").read_text().splitlines() if line.strip() and not line.startswith("#")]


def excluded(path):
    relative = path.relative_to(ROOT).as_posix()
    if any(part.startswith(".") or part in {"node_modules", "__pycache__"} for part in path.relative_to(ROOT).parts):
        return True
    return any(fnmatch.fnmatch(relative, rule) or relative.startswith(rule + "/") for rule in IGNORE)


def build():
    if DEST.exists():
        shutil.rmtree(DEST)
    DEST.mkdir()
    selected = [p for p in ROOT.iterdir() if p.is_file() and (p.suffix == ".html" or p.name in ROOT_FILES or (p.suffix == ".txt" and len(p.stem) == 32))]
    for directory in sorted(PUBLIC_DIRS):
        selected.extend(p for p in (ROOT / directory).rglob("*") if p.is_file())

    manifest = []
    for source in sorted(selected):
        if excluded(source):
            continue
        if source.is_symlink():
            raise ValueError(f"Public assets must not be symlinks: {source}")
        data = source.read_bytes()
        if len(data) > 25 * 1024 * 1024:
            raise ValueError(f"Asset exceeds Cloudflare's 25 MiB limit: {source}")
        relative = source.relative_to(ROOT)
        target = DEST / relative
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_bytes(data)
        manifest.append({"path": relative.as_posix(), "bytes": len(data), "sha256": hashlib.sha256(data).hexdigest()})

    config = json.loads((ROOT / "vercel.json").read_text())
    redirects = [f'{rule["source"]} {rule["destination"]} {308 if rule.get("permanent") else 307}' for rule in config["redirects"] if not rule.get("has")]
    # Only the first matching _redirects rule applies, so the internal index
    # rewrite does not re-enter the public /index.html -> / redirect.
    for page in sorted(DEST.rglob("index.html")):
        directory = page.parent.relative_to(DEST).as_posix()
        path = "/" if directory == "." else f"/{directory}/"
        redirects.append(f"{path} {path}index.html 200")
    (DEST / "_redirects").write_text("\n".join(redirects) + "\n")

    headers = []
    for rule in config["headers"]:
        pattern = rule["source"].replace("(.*)", "*")
        headers.append(pattern)
        headers.extend(f'  {entry["key"]}: {entry["value"]}' for entry in rule["headers"])
        headers.append("")
    headers.extend(["https://glorystarwear-site.kevintang0824.workers.dev/*", "  X-Robots-Tag: noindex", ""])
    headers.extend(["https://migration-preview.glorystarwears.com/*", "  X-Robots-Tag: noindex", ""])
    (DEST / "_headers").write_text("\n".join(headers))
    output = ROOT / "outputs/cloudflare-site-manifest-20261125.json"
    output.parent.mkdir(exist_ok=True)
    output.write_text(json.dumps({"files": manifest, "file_count": len(manifest), "bytes": sum(f["bytes"] for f in manifest), "redirect_rules": len(redirects)}, indent=2) + "\n")
    print(f"Staged {len(manifest)} public files ({sum(f['bytes'] for f in manifest):,} bytes), {len(redirects)} route rules, plus _redirects and _headers.")


if __name__ == "__main__":
    build()
