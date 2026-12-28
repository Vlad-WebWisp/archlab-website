"""Verify built route integrity, pricing, metadata and Office Automation removal."""
import json
import re
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urlparse

root = Path(__file__).resolve().parents[1] / 'dist'
failures = []

class Page(HTMLParser):
    def __init__(self):
        super().__init__()
        self.ids, self.refs, self.schemas = [], [], []
        self.h1 = self.headers = self.footers = 0
        self.in_schema = False
        self.parts = []

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if 'id' in attrs:
            self.ids.append(attrs['id'])
        self.h1 += tag == 'h1'
        self.headers += tag == 'header' and attrs.get('class') == 'site-header'
        self.footers += tag == 'footer'
        if tag == 'script' and attrs.get('type') == 'application/ld+json':
            self.in_schema, self.parts = True, []
        for key in ('href', 'src'):
            if attrs.get(key):
                self.refs.append(attrs[key])

    def handle_data(self, data):
        if self.in_schema:
            self.parts.append(data)

    def handle_endtag(self, tag):
        if tag == 'script' and self.in_schema:
            self.schemas.append(''.join(self.parts))
            self.in_schema = False

pages = list(root.rglob('*.html'))
if len(pages) != 21:
    failures.append(f'Expected 21 public pages, found {len(pages)}')
for path in pages:
    text = path.read_text(encoding='utf-8')
    page = Page()
    page.feed(text)
    if page.h1 != 1 or page.headers != 1 or page.footers != 1:
        failures.append(f'{path.relative_to(root)}: incorrect heading/header/footer count')
    if len(page.ids) != len(set(page.ids)):
        failures.append(f'{path.relative_to(root)}: duplicate IDs')
    if '/light-2026/site.css' not in text or 'content="#FFFFFF"' not in text:
        failures.append(f'{path.relative_to(root)}: missing light theme metadata')
    for schema in page.schemas:
        try:
            json.loads(schema)
        except ValueError:
            failures.append(f'{path.relative_to(root)}: invalid JSON-LD')
    for ref in page.refs:
        url = urlparse(ref)
        if url.scheme or url.netloc:
            continue
        if not url.path:
            if url.fragment and url.fragment not in page.ids:
                failures.append(f'{path.relative_to(root)}: missing anchor {ref}')
            continue
        target = root / unquote(url.path.lstrip('/')) if url.path.startswith('/') else path.parent / unquote(url.path)
        if not target.exists() and not (target / 'index.html').exists():
            failures.append(f'{path.relative_to(root)}: missing local target {ref}')

office = (root / 'office-automation/index.html').read_text(encoding='utf-8')
if re.search(r'€|\bEUR\b|\beuro\b|\$\d|priceCurrency|"price"|free audit|discount', office, re.I):
    failures.append('Office Automation still contains monetary or promotional pricing')
office_summary = (root / 'llms.txt').read_text(encoding='utf-8').split('## Office Automation')[1].split('## Company')[0]
if re.search(r'€|\bEUR\b|\$\d|\bfree\b|discount', office_summary, re.I):
    failures.append('Office Automation pricing remains in llms.txt')
pricing = (root / 'pricing/index.html').read_text(encoding='utf-8')
for required in ('$19', '$49', '$99', '500', '1,500', '4,000', '150', '75', '400', '200'):
    if required not in pricing:
        failures.append(f'Rendering plan schedule is missing {required}')
if 'plan-estimator' in pricing or 'estimate.js' in pricing:
    failures.append('Retired rendering calculator is still published')
home = (root / 'index.html').read_text(encoding='utf-8')
if any(value in home for value in ('hero-scroll', 'heroSticky', 'Asset pending', 'data-project="exterior"', 'brand-2026/hero.js')):
    failures.append('Pinned hero, old animation, or unfinished placeholder remains on homepage')
print(json.dumps({'public_pages': len(pages), 'failures': failures}, indent=2))
raise SystemExit(bool(failures))
