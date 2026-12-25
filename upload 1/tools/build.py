#!/usr/bin/env python3
"""Builds what is generated from extensions/*/extension.json:

  manifests/<Name>.trex                -> the file people add in Tableau (points to GitHub Pages)
  manifests/localhost/<Name>.trex      -> for testing in Tableau Desktop with tools/serve.sh
  extensions/<id>/dev/*-preview.html   -> browser previews with sample data (no Tableau needed)
  the lists in index.html and README.md

The address comes from repo.json. Run after every change:  python3 tools/build.py
"""
import base64
import html
import json
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
EXT_DIR = ROOT / 'extensions'
OUT = ROOT / 'manifests'
RESERVED_IDS = {'tooltip', 'detail'}      # Tableau adds these tiles itself
MAX_ENCODINGS = 4                          # Tableau limit for custom encodings
ROLES = {'continuous-measure', 'discrete-dimension', 'continuous-dimension', 'discrete-measure'}
DATA_TYPES = {'numeric', 'temporal', 'string', 'boolean'}


def esc(s):
    return html.escape(str(s), quote=True)


def load_extensions():
    exts = []
    for f in sorted(EXT_DIR.glob('*/extension.json')):
        meta = json.loads(f.read_text(encoding='utf-8'))
        meta['id'] = f.parent.name
        validate(meta)
        exts.append(meta)
    return exts


def validate(m):
    where = f"extensions/{m['id']}/extension.json"
    if m.setdefault('type', 'worksheet') not in ('worksheet', 'dashboard'):
        sys.exit(f'{where}: "type" is worksheet (the default) or dashboard')
    if m['type'] == 'dashboard' and m.get('encodings'):
        sys.exit(f'{where}: a dashboard extension has no encodings')
    for key in ('name', 'manifestName', 'version', 'entry', 'icon', 'summary'):
        if not m.get(key):
            sys.exit(f'{where}: "{key}" is required')
    encs = m.get('encodings', [])
    if len(encs) > MAX_ENCODINGS:
        sys.exit(f'{where}: {len(encs)} encodings, Tableau allows at most {MAX_ENCODINGS} (Tooltip and Detail are built in)')
    ids = [e['id'] for e in encs]
    if len(ids) != len(set(ids)):
        sys.exit(f'{where}: encoding ids must be unique')
    # Tableau refuses a manifest where two encodings share an icon ("Cannot use the same icon for more than one encoding")
    icons = [e['icon'] for e in encs if e.get('icon')]
    dup = sorted({i for i in icons if icons.count(i) > 1})
    if dup:
        sys.exit(f'{where}: icon {", ".join(dup)} is used by more than one encoding; Tableau allows each icon once (or leave "icon" out)')
    for e in encs:
        if e['id'].lower() in RESERVED_IDS:
            sys.exit(f'{where}: encoding id "{e["id"]}" is reserved by Tableau')
        bad = set(e.get('roles', [])) - ROLES
        if bad:
            sys.exit(f'{where}: unknown role(s) {bad}')
        if e.get('dataType') and e['dataType'] not in DATA_TYPES:
            sys.exit(f'{where}: unknown dataType "{e["dataType"]}"')
    if not (EXT_DIR / m['id'] / m['icon']).exists():
        sys.exit(f'{where}: icon file "{m["icon"]}" not found')


def encoding_xml(e):
    x = [f'    <encoding id="{esc(e["id"])}">',
         f'      <display-name resource-id="{esc(e["id"])}-name">{esc(e["name"])}</display-name>']
    if e.get('dataType'):
        x += ['      <data-spec>', f'        <data-type>{e["dataType"]}</data-type>', '      </data-spec>']
    if e.get('roles'):
        x += ['      <role-spec>'] + [f'        <role-type>{r}</role-type>' for r in e['roles']] + ['      </role-spec>']
    if e.get('maxCount'):
        x.append(f'      <fields max-count="{int(e["maxCount"])}"/>')
    if e.get('icon'):
        x.append(f'      <encoding-icon token="{esc(e["icon"])}"/>')
    if e.get('tooltip'):
        x.append(f'      <tooltip resource-id="{esc(e["id"])}-tooltip">{esc(e["tooltip"])}</tooltip>')
    x.append('    </encoding>')
    return '\n'.join(x)


def manifest(m, repo, url, local):
    a = repo['author']
    icon = base64.b64encode((EXT_DIR / m['id'] / m['icon']).read_bytes()).decode()
    ext_id = f"{repo['idPrefix']}.{re.sub(r'[^a-z0-9]', '', m['id'].lower())}" + ('.dev' if local else '')
    name = m['name'] + (' (dev)' if local else '')
    encs = '\n'.join(encoding_xml(e) for e in m.get('encodings', []))
    res = [f'    <resource id="name"><text locale="en_US">{esc(name)}</text></resource>']
    for e in m.get('encodings', []):
        res.append(f'    <resource id="{esc(e["id"])}-name"><text locale="en_US">{esc(e["name"])}</text></resource>')
        if e.get('tooltip'):
            res.append(f'    <resource id="{esc(e["id"])}-tooltip"><text locale="en_US">{esc(e["tooltip"])}</text></resource>')
    menu = ('    <!-- Adds the "Format Extension" button (calls the configure callback) -->\n'
            '    <context-menu>\n      <configure-context-menu-item />\n    </context-menu>\n') if m.get('formatDialog') else ''
    # "fullData": false leaves the permission out; the extension then works with summary data and filters only
    perm = ('    <permissions>\n      <permission>full data</permission>\n    </permissions>\n') if m.get('fullData', True) else ''
    tag = f"{m['type']}-extension"
    return f'''<?xml version="1.0" encoding="utf-8"?>
<!-- GENERATED by tools/build.py from extensions/{m['id']}/extension.json. Do not edit by hand. -->
<manifest manifest-version="0.1" xmlns="http://www.tableau.com/xml/extension_manifest">
  <{tag} id="{ext_id}" extension-version="{esc(m['version'])}">
    <default-locale>en_US</default-locale>
    <name resource-id="name"/>
    <description>{esc(m.get('description', ''))}</description>
    <author name="{esc(a['name'])}" email="{esc(a['email'])}" organization="{esc(a['organization'])}" website="{esc(a['website'])}"/>
    <min-api-version>{m.get('minApiVersion', '1.11')}</min-api-version>
    <source-location>
      <url>{esc(url)}</url>
    </source-location>
    <icon>{icon}</icon>
{perm}{menu}{encs}
  </{tag}>
  <resources>
{chr(10).join(res)}
  </resources>
</manifest>
'''


def stamp_versions(m):
    """Cache-busting: every local .js/.css reference in the extension's pages gets ?v=<version>,
    and the page gets <meta name="ext-version">. Tableau (and GitHub Pages) cache files hard;
    a new version number makes them fetch the new code."""
    ext = EXT_DIR / m['id']
    ver = m['version']
    ref = re.compile(r'((?:src|href)="(?:\./|\.\./)[^"?]+\.(?:js|css))(?:\?v=[^"]*)?"')
    for page in ext.glob('*.html'):
        html = page.read_text(encoding='utf-8')
        out = ref.sub(lambda mm: f'{mm.group(1)}?v={ver}"', html)
        meta = f'<meta name="ext-version" content="{ver}" />'
        if 'name="ext-version"' in out:
            out = re.sub(r'<meta name="ext-version" content="[^"]*" />', meta, out)
        else:
            out = out.replace('<meta charset="utf-8" />', '<meta charset="utf-8" />\n  ' + meta, 1)
        if out != html:
            page.write_text(out, encoding='utf-8')


def build_previews(m):
    """dev/<page>-preview.html = the real page with the Tableau library swapped for the mock.
    A <base href="../"> keeps every relative path of the real page working unchanged."""
    ext = EXT_DIR / m['id']
    dev = ext / 'dev'
    dev.mkdir(exist_ok=True)
    lib_tag = re.compile(r'<script[^>]*tableau\.extensions[^>]*></script>')
    for i, page in enumerate(m.get('previewPages', [m['entry']])):
        src = (ext / page).read_text(encoding='utf-8')
        if i == 0:   # main viz page: mock API + this extension's sample data
            mock = ('<script src="../../shared/dev/mock-tableau.js"></script>\n'
                    + ('  <script src="../../shared/dev/mock-dashboard.js"></script>\n' if m['type'] == 'dashboard' else '') +
                    '  <script src="dev/scenarios.js"></script>')
        else:        # dialog pages run inside the mock's overlay iframe
            mock = '<script>window.tableau = window.parent.__mockDialogTableau;</script>'
        if not lib_tag.search(src):
            sys.exit(f'extensions/{m["id"]}/{page}: no tableau.extensions script tag found')
        out = lib_tag.sub(mock, src, count=1)
        out = out.replace('<head>', '<head>\n  <base href="../" />\n  <!-- GENERATED preview (tools/build.py): sample data instead of Tableau -->', 1)
        out = re.sub(r'<title>(.*?)</title>', r'<title>\1 (preview)</title>', out, count=1)
        name = 'preview.html' if i == 0 else page.replace('.html', '-preview.html')
        (dev / name).write_text(out, encoding='utf-8')


def home_card(m):
    d = f"extensions/{m['id']}/"
    pic = f"""
      <img src="{d}{esc(m['image'])}" alt="{esc(m.get('imageAlt', ''))}" />""" if m.get('image') else ''
    code = f"""
        <a href="{d}guide.html#code">Style code</a>""" if (EXT_DIR / m['id'] / 'style-codes.js').exists() else ''
    return f"""    <section class="ext">
      <h2>{esc(m['name'])} <span class="ver">v{esc(m['version'])}</span></h2>
      <p>{esc(m['summary'])}</p>{pic}
      <div class="actions">
        <a class="btn" href="manifests/{esc(m['manifestName'])}.trex" download>Download .trex</a>
        <a href="{d}guide.html">How to use, with pictures</a>{code}
        <a href="{d}dev/preview.html">Try it in the browser</a>
      </div>
    </section>"""


def readme_row(m, base):
    d = f"extensions/{m['id']}/"
    code = f"[Style code]({base}/{d}guide.html#code) · " if (EXT_DIR / m['id'] / 'style-codes.js').exists() else ''
    return f"| **[{m['name']}]({d})** | {m['summary']} | [Guide]({base}/{d}guide.html) · {code}[Try it]({base}/{d}dev/preview.html) |"


def fill(page, content):
    """Replaces what is between the list markers of index.html / README.md."""
    text = page.read_text(encoding='utf-8')
    start, end = '<!-- extensions:start -->', '<!-- extensions:end -->'
    i, j = text.index(start) + len(start), text.index(end)
    page.write_text(text[:i] + '\n' + content + '\n' + text[j:], encoding='utf-8')


def main():
    repo = json.loads((ROOT / 'repo.json').read_text(encoding='utf-8'))
    exts = load_extensions()
    (OUT / 'localhost').mkdir(parents=True, exist_ok=True)
    base = f"https://{repo['githubUser'].lower()}.github.io/{repo['repoName']}"
    for m in exts:
        stamp_versions(m)
        path = f"extensions/{m['id']}/"
        (OUT / f"{m['manifestName']}.trex").write_text(manifest(m, repo, f'{base}/{path}', False), encoding='utf-8')
        (OUT / 'localhost' / f"{m['manifestName']}.trex").write_text(manifest(m, repo, f"http://localhost:{repo['localPort']}/{path}", True), encoding='utf-8')
        build_previews(m)
        print(f"  {m['name']} v{m['version']}")
    fill(ROOT / 'index.html', '\n'.join(home_card(m) for m in exts))
    fill(ROOT / 'README.md', '| Extension | What it does | |\n|---|---|---|\n' + '\n'.join(readme_row(m, base) for m in exts))
    print(f'Built {len(exts)} extension(s) for {base}/')


if __name__ == '__main__':
    main()
