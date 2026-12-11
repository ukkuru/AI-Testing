#!/usr/bin/env python3
"""Build a QualiPulse free tool page from tools/<slug>/spec.json + tool.html.
Usage: python3 build.py <slug>
Writes out/<slug>.blocks.html (WordPress block markup), out/<slug>.preview.html (standalone test page),
out/<slug>.report.md (word count and keyword density)."""
import json, re, sys, html, pathlib
ROOT = pathlib.Path(__file__).parent
T = ROOT / 'template'
def rd(p): return pathlib.Path(p).read_text()

def main_html(spec, tool_html):
    crumbs = ('<nav class="wrap crumbs" aria-label="Breadcrumb"><ol><li><a href="https://qualipulse.tech/">Home</a></li>'
              '<li><a href="https://qualipulse.tech/free-seo-tools/">Free SEO tools</a></li>'
              f'<li aria-current="page">{html.escape(spec["breadcrumb"])}</li></ol></nav>')
    hero = (f'<section class="wrap hero hero-short" aria-labelledby="hero-title">'
            f'<span class="eyebrow eyebrow-teal">{html.escape(spec["eyebrow"])}</span>'
            f'<h1 id="hero-title" class="h1-long">{spec["h1_html"]}</h1>'
            f'<p class="lede">{spec["lede"]}</p></section>')
    tool = f'<section class="wrap" aria-label="{html.escape(spec["breadcrumb"])}">{tool_html}</section>'
    secs = ''.join(f'<section class="wrap ft-sec"><h2>{s["h2"]}</h2>{s["html"]}</section>' for s in spec['sections'])
    faq = ('<section class="wrap ft-sec" aria-labelledby="faq-title"><h2 id="faq-title">Frequently asked questions</h2>' +
           ''.join(f'<details class="ft-faq"><summary><h3>{q}</h3></summary><p>{a}</p></details>' for q, a in spec['faq']) + '</section>')
    DESC = {'meta-description-length-checker':'Check title and description length with Google previews.',
            'faq-schema-generator':'Build FAQPage JSON-LD you can paste into your page.',
            'seo-cost-calculator':'Compare two SEO setups for ROI and payback.',
            'readability-checker':'Score your text and check keyword density.',
            'utm-builder':'Create clean GA4 campaign links, single or bulk.',
            'redirect-checker':'Trace 301 and 302 chains one hop at a time.',
            'robots-txt-tester':'Test a URL against robots.txt and validate a sitemap.',
            'broken-link-checker':'Find broken links on a page and export a CSV.',
            'cold-email-calculator':'Work out domains, mailboxes and emails per day.',
            'linkedin-post-formatter':'Format a post, preview the cut and check your draft.'}
    rel = ('<section class="wrap ft-sec ft-rel"><h2>More free tools to try</h2><div class="ft-relgrid">' +
           ''.join(f'<a class="card ft-relcard" href="https://qualipulse.tech/{r["slug"]}/"><strong>{html.escape(r["label"])}</strong><span>{DESC.get(r["slug"],"")}</span></a>' for r in spec['related']) +
           '</div></section>')
    cta = ('<section class="wrap ft-sec ft-cta"><h2>Want this done for you?</h2>'
           '<p>QualiPulse helps software companies turn search visibility into booked calls. If you would rather have an expert review your site, book a short call.</p>'
           '<a class="btn btn-mint" href="https://cal.com/qualipulse/30min" target="_blank" rel="noopener">Book a 30-minute call</a></section>')
    css = ('<style>.ft-sec{padding-top:8px;padding-bottom:28px;display:flex;flex-direction:column;gap:14px}.ft-sec>*{max-width:820px;width:100%}.ft-sec.ft-rel>.ft-relgrid{max-width:none}.ft-sec.ft-cta>*{max-width:640px}.ft-cta .btn{align-self:flex-start;width:auto}section[aria-label]+.ft-sec{margin-top:36px}'
           '.ft-sec h2{font-size:clamp(22px,3vw,30px)}.ft-sec p,.ft-sec li{color:var(--body);line-height:1.7;font-size:17px}'
           '.ft-faq{border:1px solid var(--line);border-radius:14px;padding:14px 18px;background:#fff}.ft-faq h3{font-size:17px}'
           '.ft-faq p{margin:10px 0 0}.ft-related{display:flex;flex-wrap:wrap;gap:10px 22px;padding-left:18px}'
           '.ft-cta{background:var(--mist);border-radius:24px;padding:28px 24px;margin-bottom:56px;align-items:flex-start}'
           '.ft-sec ul,.ft-sec ol{padding-left:22px}'
           '.ft-faq summary{list-style:none;display:flex;align-items:center;justify-content:space-between;gap:12px;cursor:pointer;min-height:44px}''.ft-faq summary::-webkit-details-marker{display:none}.ft-faq summary h3{margin:0}''.ft-faq summary::after{content:"+";font-size:24px;line-height:1;color:var(--teal-ink);font-weight:700}.ft-faq[open] summary::after{content:"\\2212"}''.ft-relgrid{display:grid;grid-template-columns:1fr;gap:14px}@media(min-width:640px){.ft-relgrid{grid-template-columns:1fr 1fr}}@media(min-width:1000px){.ft-relgrid{grid-template-columns:repeat(4,1fr)}}''.ft-relcard{display:flex;flex-direction:column;gap:6px;padding:18px;text-decoration:none;color:var(--navy)}.ft-relcard strong{font-family:var(--f-head);font-size:16px}.ft-relcard span{font-size:14px;color:var(--body);line-height:1.5}.ft-relcard:hover{border-color:var(--teal)}'
           '</style>')
    return f'<main id="main">{css}{crumbs}{hero}{tool}{secs}{faq}{rel}{cta}</main>'

def visible_text(main):
    t = re.sub(r'<(script|style)[\s\S]*?</\1>', ' ', main)
    t = re.sub(r'<[^>]+>', ' ', t)
    return html.unescape(re.sub(r'\s+', ' ', t)).strip()

def _norm(s):
    return re.sub(r'(?<=\w)\.(?=\w)', ' ', s.lower())

def count(text, phrase):
    return len(re.findall(r'(?<![\w-])' + re.escape(_norm(phrase)) + r'(?![\w-])', _norm(text)))

def build(slug):
    d = ROOT / 'tools' / slug
    spec = json.loads(rd(d / 'spec.json')); tool_html = rd(d / 'tool.html')
    main = main_html(spec, tool_html)
    pre, post = rd(T / 'pre_main.html'), rd(T / 'post_main.html')
    body = pre + main + post
    import base64
    def enc(m):
        return '<script src="data:text/javascript;base64,' + base64.b64encode(m.group(1).encode()).decode() + '"></script>'
    wp_body = re.sub(r'<script>([\s\S]*?)</script>', enc, body)
    blocks = (f'<!-- wp:html -->\n{rd(T/"script0.html")}\n<!-- /wp:html -->\n\n<!-- wp:block {{"ref":1710}} /-->\n\n'
              f'<!-- wp:html -->\n{wp_body}\n<!-- /wp:html -->\n\n<!-- wp:block {{"ref":1713}} /-->\n\n'
              f'<!-- wp:html -->\n{rd(T/"script_after_footer.html")}\n<!-- /wp:html -->')
    out = ROOT / 'out'; out.mkdir(exist_ok=True)
    (out / f'{slug}.blocks.html').write_text(blocks)
    foot = rd(T/'post_main.html')
    (out / f'{slug}.preview.html').write_text(
        '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'
        f'<title>{html.escape(spec["meta_title"])}</title></head><body>' + rd(T/'p1710.html') + body + '</body></html>')
    text = visible_text(main); words = len(text.split())
    kw = spec['focus_keyword']; n = count(text, kw)
    rep = [f'# {slug}', f'Words (visible, incl. tool labels): {words}', f'Title tag ({len(spec["meta_title"])} chars): {spec["meta_title"]}',
           f'Meta description ({len(spec["meta_description"])} chars): {spec["meta_description"]}',
           f'Primary "{kw}": {n} uses, density {100*n/words:.2f}% (target 0.8 to 1.2%)']
    for k in spec.get('secondary_keywords', []):
        c = count(text, k); rep.append(f'Secondary "{k}": {c} uses, {100*c/words:.2f}%')
    h1 = visible_text(spec['h1_html']).lower()
    rep.append(f'Primary keyword in H1: {kw.lower() in h1}; in lede: {kw.lower() in spec["lede"].lower()}; in meta title: {kw.lower() in spec["meta_title"].lower()}; in meta description: {kw.lower() in spec["meta_description"].lower()}')
    (out / f'{slug}.report.md').write_text('\n'.join(rep) + '\n')
    print('\n'.join(rep))

if __name__ == '__main__':
    build(sys.argv[1])
