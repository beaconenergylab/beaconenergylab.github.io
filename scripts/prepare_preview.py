"""Check built local URLs and create a file://-friendly preview. Never deploys."""
from pathlib import Path
from urllib.parse import urlsplit, unquote
from html.parser import HTMLParser
import re, shutil, os, html
root = Path('_site').resolve()
preview = Path('preview')
if preview.exists():
    shutil.rmtree(preview)
shutil.copytree(root, preview)
class Scan(HTMLParser):
    def __init__(self):
        super().__init__()
        self.ids=set()
        self.links=[]
    def handle_starttag(self, tag, attrs):
        a=dict(attrs)
        if a.get('id'): self.ids.add(a['id'])
        for key in ('href','src'):
            if a.get(key): self.links.append(a[key])
scans={}
for p in root.rglob('*.html'):
    s=Scan(); s.feed(p.read_text()); scans[p]=s
errors=[]
def target(p,url):
    parts=urlsplit(url)
    if parts.scheme or parts.netloc: return None
    path=unquote(parts.path)
    if not path: dest=p
    elif path.startswith('/'): dest=root/path.lstrip('/')
    else: dest=p.parent/path
    dest=dest.resolve()
    if dest.is_dir() or path.endswith('/'): dest=dest/'index.html'
    return dest,parts
for p,s in scans.items():
    for url in s.links:
        t=target(p,url)
        if t is None: continue
        dest,parts=t
        if not dest.is_file(): errors.append(f'{p.relative_to(root)}: missing {url}')
        elif parts.fragment and dest in scans and unquote(parts.fragment) not in scans[dest].ids:
            errors.append(f'{p.relative_to(root)}: missing anchor {url}')
if errors: raise SystemExit('\n'.join(errors))
for p in scans:
    out=preview/p.relative_to(root)
    def rewrite(m):
        key,q,url=m.groups()
        url=html.unescape(url)
        t=target(p,url)
        if t is None or not url.startswith('/'): return m.group(0)
        dest,parts=t
        rel=os.path.relpath(dest,p.parent).replace(os.sep,'/')
        if parts.query: rel+='?'+parts.query
        if parts.fragment: rel+='#'+parts.fragment
        return key+'='+q+html.escape(rel,quote=True)+q
    out.write_text(re.sub(r'(href|src)=(["\'])([^"\']+)\2',rewrite,p.read_text()))
(preview/'OPEN-ME.txt').write_text('Extract all files, then double-click index.html. The preview stays on your computer. Internet access is needed for external photographs and fonts. Do not publish or redistribute draft content.\n')
print(f'Checked {len(scans)} HTML pages; local links and anchors passed.')
