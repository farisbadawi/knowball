"""NBA players from Wikipedia's all-time rosters (CC BY-SA 4.0). Every stint with every team, with true totals for that team."""
import collections, functools, json, os, re, sys, urllib.parse, urllib.request
import tables as T, wiki
META = os.path.join(wiki.CACHE, 'nba_meta.json')
POS = {'G': 'Guard', 'F': 'Forward', 'C': 'Center'}
num = lambda s: float(s) if re.fullmatch(r'\d+(\.\d+)?', s := T.clean(re.sub(r'<sup>.*?</sup>|\{\{[^{}]*\}\}|[*^\u2020\u2021]', '', s).replace("'''", '').replace("''", '')).replace(',', '').strip()) else None

def cells(r):
    out = []; r = re.sub(r'\{\{\s*sortname[^{}]*\}\}', lambda m: m[0].replace('||', '| |'), r, flags=re.I)
    for ln in r.split('\n'):
        if ln[:1] in '|!' and ln[:2] not in ('|}', '|-', '|+'): out += re.split(r'\|\||!!', ln[1:])
    fixed = []
    for c in out:
        m = re.match(r'^(?:\s*(?:align|style|bgcolor|scope|class|rowspan|colspan|valign|data-sort-value|id|width)\s*=[^|\[{]*)+\|(?!\|)(.*)$', c, re.S)
        fixed.append((m[1] if m else c).strip())
    return fixed
def years(c):
    """Spells as (first year, last year). {{nbay|1988|end}} is the season that ended in 1989."""
    out, open_ = [], None
    for m in re.finditer(r'\{\{nbay\|(\d{4})\|?([^}]*)\}\}', c, re.I):
        y = int(m[1])
        if 'end' in m[2] and open_ is not None: out.append((open_, y + 1)); open_ = None
        elif 'end' in m[2]: out.append((y, y + 1))
        elif 'start' in m[2]:
            if open_ is not None: out.append((open_, open_ + 1))
            open_ = y
        else: out.append((y, y + 1))
    if open_ is not None: out.append((open_, 0 if re.search('present', c, re.I) else open_ + 1))
    return out
def who(c):
    m = re.search(r'\{\{\s*sortname\s*\|([^{}]*)\}\}', c, re.I)
    if m:
        ps = [x.strip() for x in m[1].split('|')]; kw = dict(x.split('=', 1) for x in ps if '=' in x); ps = [x for x in ps if '=' not in x]
        n = ' '.join(ps[:2]).strip(); return T.clean(n), (ps[2] if len(ps) > 2 and ps[2] else n + (' (%s)' % kw['dab'] if kw.get('dab') else ''))
    m = re.search(r'\[\[([^|\]]+)(?:\|([^\]]+))?\]\]', c)
    return (T.clean(m[2] or m[1]), m[1]) if m else (None, None)
def read(page):
    s = open(wiki.path('wt', page + ' all-time roster'), encoding='utf8').read(); s = re.sub(r'<ref[^>]*/>|<ref.*?</ref>|<!--.*?-->', '', s, flags=re.S).replace('{{abay|', '{{nbay|')
    stats, out = s, []
    for x in re.split(r'\n\|-[^\n]*', s):
        if 'nbay' not in x.lower(): continue
        c = cells(x); i = next((k for k, z in enumerate(c) if 'ortname' in z), None)
        if i is None: i = next((k for k, z in enumerate(c[:2]) if re.match(r"^[*'\s]*\[\[(?!File)", z)), None)
        if i is None: continue
        c = c[i:]; n, link = who(c[0])
        if not n or len(c) < 5: continue
        yi = [k for k, z in enumerate(c) if 'nbay' in z.lower()]
        if not yi: continue
        a = yi[0]
        if a + 1 in yi and len(re.findall('nbay', c[a], re.I)) == 1 and len(re.findall('nbay', c[a + 1], re.I)) == 1:   # separate From and To columns
            f, t = (int(re.search(r'nbay\|(\d{4})', c[k], re.I)[1]) for k in (a, a + 1)); y = [(f, t + 1)]; yi = [a, a + 1]
        else: y = years(c[a]); yi = [a]
        p = next((POS.get(re.split(r'[/ -]', T.clean(z))[0][-1:]) for z in c[1:5] if re.fullmatch(r'(?:[PS]?[GFC])(?:\s*[/-]\s*(?:[PS]?[GFC]))*', T.clean(z))), None)
        e = dict(n=n, link=link, p=p, y=y); v = [num(z) for z in c[yi[-1] + 1:]]
        if len(v) >= 9 and v[0]: e.update(gp=v[0], reb=v[2], ast=v[3], pts=v[4], mpg=v[5], rpg=v[6], apg=v[7], ppg=v[8])
        elif len(c) >= 11 and 'nbay' in c[5].lower(): e.update(pts=v[1], reb=v[2], ast=v[3])          # Charlotte lists totals only
        out.append(e)
    return out, stats
@functools.lru_cache(None)
def team(page): return read(page)
TEAMS = lambda: [r for r in wiki.registry() if r['league'] == 'nba']
def leaders(s):
    """Top ten tables printed under the Miami and Dallas rosters."""
    out = {}
    for h, k in (('Points', 'pts'), ('Rebounds', 'reb'), ('Assists', 'ast'), ('Games', 'gp')):
        m = re.search(r'===\s*%s\s*===(.*?)\n\|\}' % h, s, re.S); rows = []; keep = None
        for x in re.split(r'\n\|-[^\n]*', m[1] if m else ''):
            c = cells(x); n = next((who(z)[0] for z in c if '[[' in z), None); v = num(c[-1]) if c else None
            if n and v: rows.append((n, int(v)))
        if len(rows) >= 8: out[k] = rows
    return out

def meta():
    """Birth, citizenship and fame (how many Wikipedias carry an article) from Wikidata, public domain."""
    if os.path.exists(META): return json.load(open(META))
    links = sorted({e['link'] for r in [*(r['wiki'] for r in TEAMS()), 'Seattle SuperSonics'] for e in team(r)[0]}); out = {}
    from concurrent.futures import ThreadPoolExecutor
    def ask(b):
        q = 'SELECT ?t (SAMPLE(?b) AS ?born) (SAMPLE(?cl) AS ?c) (SAMPLE(?k) AS ?n) WHERE { VALUES ?t {%s} ?a schema:name ?t; schema:isPartOf <https://en.wikipedia.org/>; schema:about ?p. ?p wikibase:sitelinks ?k. OPTIONAL{?p wdt:P569 ?b} OPTIONAL{?p wdt:P27 ?cc. ?cc rdfs:label ?cl. FILTER(LANG(?cl)="en")} } GROUP BY ?t' % ' '.join('"%s"@en' % t.replace('"', '') for t in b)
        req = urllib.request.Request('https://query.wikidata.org/sparql', data=urllib.parse.urlencode({'query': q, 'format': 'json'}).encode(), headers={'User-Agent': wiki.UA})
        return json.load(urllib.request.urlopen(req, timeout=70))['results']['bindings']
    with ThreadPoolExecutor(2) as ex:
        for r in ex.map(ask, [links[i:i + 250] for i in range(0, len(links), 250)]):
            for b in r: out[b['t']['value']] = [int((b.get('born', {}).get('value') or '0')[:4] or 0) if b.get('born', {}).get('value', '')[:4].isdigit() else 0, b.get('c', {}).get('value'), int(b['n']['value'])]
    json.dump(out, open(META, 'w'), ensure_ascii=False); return out

def careers(top=620):
    M = meta(); by = collections.defaultdict(list)
    for page, nm in [*((r['wiki'], r['name']) for r in TEAMS()), ('Seattle SuperSonics', 'Seattle SuperSonics')]:
        for e in team(page)[0]: by[e['link']].append((nm, e))
    out = []
    for link, es in by.items():
        born, c, k = M.get(link) or (0, None, 0); path = []
        if not k: continue
        for nm, e in es:
            for i, (a, b) in enumerate(e['y']): path.append([nm, a, b, int(e['gp']) if e.get('gp') and len(e['y']) == 1 else None, None])
        if any(z[0].startswith('Seattle') for z in path):          # the Thunder page repeats the last Seattle season
            for z in path:
                if z[0].startswith('Oklahoma') and z[1] == 2007: z[1] = 2008; z[3] = None
        path.sort(key=lambda z: (z[1], z[2] or 9999)); last = max(z[2] or 2027 for z in path)
        if last - path[0][1] > 24 or born and not 17 <= path[0][1] - born <= 40 or sum(e.get('gp') or 60 * sum((b or 2027) - a for a, b in e['y']) for _, e in es) < 150 or len(path) > 14: continue
        out.append(dict(n=es[0][1]['n'], p=next((e['p'] for _, e in es if e['p']), None), c={'United States of America': 'United States'}.get(c, c), b=born, q=round(min(1, k / 70), 3), path=path))
    return sorted(out, key=lambda x: -x['q'])[:top]
if __name__ == '__main__':
    tot = 0
    for r in TEAMS():
        rs, s = team(r['wiki']); tot += len(rs); print(r['short'], len(rs), 'with games', sum('gp' in e for e in rs), 'no pos', sum(not e['p'] for e in rs), 'leaders', {k: len(v) for k, v in leaders(s).items()} if r['short'] in ('MIA', 'DAL') else '', [e['n'] for e in rs if not e['y']][:3])
    M = meta(); print(tot, 'rows', len(M), 'people'); cs = careers(); print(len(cs))
    for n in ('Shaquille O\'Neal', 'Gary Payton', 'LeBron James', 'Kevin Durant', 'Yao Ming', 'Dirk Nowitzki', 'Moses Malone'): print(n, [c['path'] for c in cs if c['n'] == n][:2])
    print([e for r in TEAMS() for e in team(r['wiki'])[0] if 'LeBron' in e['n']], M.get('LeBron James')); print([c['n'] for c in cs[:40]], [c['n'] for c in cs[-15:]]); print(leaders(team('Miami Heat')[1])['reb'])
