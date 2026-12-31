"""Record books: the tables and lists on a team's records, awards, captains, draft and quarterback pages, turned into lists a game can ask about.
Three shapes. rank: names in order of a number. year: a name for each year. book: a record, who holds it and the number."""
import functools, json, os, re
import deeper as D, tables as T, wseasons as W
YR = r'(1[89]\d\d|20[0-2]\d)'
nxt = lambda y: '%s-%02d' % (y, (int(y) + 1) % 100)
def prep(x):
    x = re.sub(r'<!--.*?-->|<ref[^>/]*/>|<ref.*?</ref>|<sup>.*?</sup>', '', x, flags=re.S | re.I)
    x = re.sub(r'\{\{\s*(?:#invoke:)?sort\s*\|(?:\s*sort\s*\|)?[^{}|]*\|((?:[^{}\[\]|]|\[\[[^\]]*\]\])*)[^{}]*\}\}', r'\1', x, flags=re.I)
    x = re.sub(r'\{\{\s*sort ?name\s*\|([^|{}]*)\|([^|{}]*)[^{}]*\}\}', r'\1 \2', x, flags=re.I)
    x = re.sub(r'\{\{\s*(?:nhl year|nhly|nbay|nba year)\s*\|\s*(\d{4})[^{}]*\}\}', lambda m: nxt(m[1]), x, flags=re.I)
    x = re.sub(r'\{\{\s*(?:mlby|nfly|nfl year|by|wsy|baseball year|afly|cfb link\|year=|f1)\s*\|\s*(\d{4})[^{}]*\}\}', r'\1', x, flags=re.I)
    x = re.sub(r'\{\{\s*(?:#invoke:)?dts\s*\|(?:[a-z]+=[^|{}]*\||dts\|)*([^{}]*)\}\}', lambda m: when(m[1]), x, flags=re.I)
    x = re.sub(r'\{\{\s*(?:[a-z0-9 ]*(?:style|color cell2?|baseball color)|dagger|double-dagger|asterisk|sort dash|hs|hidden sort key|legendsmember|note label|ref label|n/a|0|·|•|!|\u2020|\u2021|\^)\s*(?:\|[^{}]*)?\}\}', '', x, flags=re.I)
    return re.sub(r'\{\{\s*(?:hidden text|abbr|tooltip)\s*\|([^|{}]*)\|([^|{}]*)[^{}]*\}\}', r'\1', x, flags=re.I)
MO = 'January February March April May June July August September October November December'.split()
def when(s):
    p = [z.strip() for z in s.split('|') if '=' not in z]
    if len(p) >= 3 and p[0].isdigit() and len(p[0]) == 4 and p[1].isdigit() and 0 < int(p[1]) < 13: return '%s %s %s' % (p[2], MO[int(p[1]) - 1], p[0])
    return ' '.join(p)
@functools.lru_cache(200000)
def f(c):
    c = re.sub(r'^[^\[\]|]*\}\};"?\|', '', c); t = W.txt(W.plain(c)); t = re.sub(r'\[[^\]]{1,6}\]|[\u2020\u2021*^#\u00a7\u2666\u25ca~+]+(?=\s|$)|^[\u2020\u2021*^#\u00a7~+]+', '', t); return re.sub(r'\s+', ' ', t).strip(' ,;:/')
def who(c):
    t = re.sub(r'\s*\((?:[^()]*)\)\s*$', '', f(c)); t = re.sub(r'\s+(?:HOF|\(c\)|(?!II$|JR$|SR$)[A-Z1-3]{1,2}|LHP|RHP|(?:Jan|Feb|Mar|Apr|Nov|Dec|Oct)\.?)$', '', t).strip()
    return t if W.isname(t) and re.match(r"^[^\W\d_a-z][^\d|=<>{}\[\]:;]*$", t) and 1 < len(t.split()) < 6 and not re.search(r'national|playoffs?|troph|award|season|honou?rs|series|\bcup\b|\bgames?\b|\bfinals?\b|champion|league|conference|division|team|united|city|stadium|park|ground|\b(?:and|vs|v|of the|unknown|none|vacant|retired)\b|&|,', t, re.I) else None
PER = re.compile(r'^(?:record )?(?:player|name|captain|winner|holder|record holder|manager|head coach|coach|driver|rider|batsm[ae]n|batter|bowler|fielder|wicket.?keeper|goal(?:keeper|tender|scorer)|scorer|recipient|leader|all-time leader|quarterback)s?(?:\(s\))?(?: name)?$', re.I)
YEAR = re.compile(r'^(?:years?|seasons?|date|edition|tournament|draft|year\(s\)|season\(s\)|seasons? awarded|years? (?:won|awarded|inducted)|awards? year)$', re.I)
RANK = re.compile(r'^(?:rank|no\.?|#|pos\.?|position|ranking|number|)$', re.I)
UNIT = {'apps': 'appearances', 'app': 'appearances', 'app.': 'appearances', 'apps.': 'appearances', 'gp': 'games', 'gls': 'goals', 'pts': 'points', 'mat': 'matches', 'mat.': 'matches', 'inns': 'innings', 'wkts': 'wickets', 'w': 'wins', 'hr': 'home runs', 'rbi': 'runs batted in', 'avg': 'average', 'avg.': 'average', 'ave': 'average', 'ave.': 'average', 'pct': 'win rate', 'g': 'games', 'a': 'assists', 'gc': 'games', 'total': 'in total', 'pim': 'penalty minutes', 'yds': 'yards', 'td': 'touchdowns', 'tds': 'touchdowns', 'ga': 'goals', 'reb': 'rebounds', 'ast': 'assists', 'stl': 'steals', 'blk': 'blocks', 'so': 'strikeouts', 'sb': 'stolen bases', 'yrs': 'years', 'min': 'minutes'}
OKU = re.compile(r'^(?:caps|goals|appearances|games|points|matches|innings|wickets|wins|losses|home runs|runs batted in|runs|assists|penalty minutes|yards|touchdowns|rebounds|steals|blocks|strikeouts|stolen bases|years|minutes|tries|conversions|penalties|drop goals|catches|stumpings|dismissals|centuries|fifties|hundreds|sixes|fours|ducks|hits|doubles|triples|saves|shutouts|titles|trophies|championships|weeks|aces|podiums|poles?(?: positions)?|races|starts|entries|fastest laps|seasons|clean sheets|hat.tricks|awards|selections|times won|field goals|free throws|three.pointers(?: made)?|3-pointers|interceptions|sacks|tackles|receptions|completions|games played|games started|at bats|walks|losses|finals|grand slams|matches played|matches won|tournaments|medals|gold|goals scored|total caps|caps as captain|passing yards|rushing yards|receiving yards|turnovers|double.doubles|triple.doubles|fouls|innings pitched|ranking points|earnings|age|times|test matches|days)$', re.I)
SKIPH = re.compile(r'attendance|transfer|fee|signing|sold|bought|salary|kit|sponsor|ticket|current|active|key|legend|season results|season.by.season|head.to.head|opponents?|versus|record against|by country|by club|by nation|nationalit|stadium|women|\bB team|reserve|youth|under.\d|\bu-?\d\d\b|college|minor league|prospect|broadcast|owner|general manager|president|disciplin|bans?\b|red cards?|yellow|death|died|retired number|squad|line-?up|partnership|deliver|by an? opponent|against', re.I)
AWARD = re.compile(r'award|troph(?:y|ies)|player of|mvp|most valuable|rookie of|all-rookie|medal|hall of fame|golden|silver slugger|gold glove|cy young|\bboot|captain|manager|coach|top (?:goal ?)?scorers?$|triple crown|no.hitter|all-star|pro bowl|all-pro|ballon|prize|of the (?:year|month|season)', re.I)
SAYS = re.compile(r'most|top|best|high|leader|record|old|young|fast|long|appearan|scorer|goals|caps|runs|wicket|win|points|career|all.time|titles|poles|starts|of the (?:year|month|season|decade|century)|rookie|team of|award|troph|glove|slugger|captain|all-star|consecutive|centur', re.I)
def num(s):
    s = re.sub(r'(?<=\d),(?=\d{3})', '', s); m = re.match(r'^[$\u00a3\u20ac]?(\.?\d+(?:\.\d+)?)\s*(%|\*|\+)?$', s.strip()); return float(m[1]) if m else None
def years(s): return re.findall(YR + r'(?:\s*[-\u2013/]\s*(?:\d{4}|\d\d)\b)?', s)
def seas(s):
    out = []
    for m in re.finditer(YR + r'(?:\s*[-\u2013/]\s*(\d{4}|\d\d)\b)?', s):
        b = m[2] and int(m[2][-2:]); out.append(m[1] if not m[2] or (int(m[1]) + 1) % 100 != b else '%s-%02d' % (m[1], b))
    return out
def career(s): return any(m[2] and (int(m[1]) + 1) % 100 != int(m[2][-2:]) for m in re.finditer(YR + r'\s*[-\u2013]\s*(\d{4}|\d\d|present)\b'.replace('|present', ''), s)) or 'present' in s
VAGUE = re.compile(r'.*\bawards(?: and .*)?$|^(?:winners?|&? ?(?:individual|international|other|team|personal|domestic|club|player|national|awards?|honou?rs?|recognition|accolades|and|&|achievements|records)[\s:,]*)+$', re.I)
def tidy(h):
    h = re.sub(r'^[^|]*\|', '', h) if '|' in h else h; h = re.sub(r'(?i)\s+in baseballs?\b', '', h); h = re.sub(r'\s*\((?:\d+|[^()]*\d+ (?:games|matches|or more)[^()]*)\)$|\{\{[^}]*\}\}|[\[\]{}]', '', h); h = re.sub(r'(?i)^(?:list of|all[- ]time )|\s*\(as of.*?\)|\bnote \d+', '', h); return re.sub(r'\s+', ' ', h).strip(" :.,'\"")
def title(path, cap, over, r):
    last, up = tidy(path[-1]) if path else '', tidy(path[-2]) if len(path) > 1 else ''
    if over and not PER.match(over): t = over if SAYS.search(over) else (last + ': ' + over.lower() if last else over)
    elif last and (SAYS.search(last) or not up): t = last
    elif up and re.search(r'award|honou?r|achievement|troph', up, re.I) and re.search(r'cup|prize|star|team|man|most|unsung', last, re.I): t = last
    elif up: t = up + ': ' + last
    else: t = tidy(cap)
    m = re.match(r'(.*?)\s*\((most)\)$', t, re.I); t = 'Most ' + m[1].lower() if m else t
    t = re.sub(r'(?i)^(?:the )?%s\s+' % re.escape(r['name']), '', t); return t[:1].upper() + t[1:]
def body(rows):
    """The heading row and the rest, with a title that spans the whole table set apart."""
    over = ''
    while len(rows) > 3 and len({f(c) for c in rows[0][0]}) == 1 and len(rows[0][0]) > 1: over = tidy(f(rows[0][0][0])); rows = rows[1:]
    hd = [f(c) for c in rows[0][0]]; rest = rows[1:]
    if rest and rest[0][1] and len(set(hd)) < len(hd): hd2 = [f(c) for c in rest[0][0]]; hd = [b if b and b != a else a for a, b in zip(hd, hd2 + hd[len(hd2):])]; rest = rest[1:]
    return over, hd, [c for c, _ in rest if len(c) >= len(hd) - 1 and len({f(z) for z in c}) > 1]
def tab(path, cap, rows, r):
    over, hd, rs = body(rows)
    if len(rs) < 5 or any(SKIPH.search(h) for h in path[-2:]) or SKIPH.search(over): return
    t = title(path, cap, over, r); rs = [c + [''] * (len(hd) - len(c)) for c in rs]
    P = next((i for i, h in enumerate(hd) if PER.match(h)), None); cat = next((i for i, h in enumerate(hd) if re.match(r'^(?:statistic|record|category|award|trophy|stat|type|description|honou?r)$', h, re.I)), None)
    if P is None: return
    ns = [who(c[P]) for c in rs]; Y = [i for i, h in enumerate(hd) if i != P and YEAR.match(h)]
    if cat is not None and cat != P:                                 # a record in each row, or an award in each row
        V = next((i for i, h in enumerate(hd) if i not in (cat, P) and not YEAR.match(h) and sum(num(f(c[i])) is not None for c in rs) > .6 * len(rs)), None); out = []
        for c, n in zip(rs, ns):
            k = tidy(f(c[cat])); y = seas(f(c[Y[0]])) if Y else []
            if n and 2 < len(k) < 60 and not k[0].isdigit(): out.append(dict(k=k, a=n, x=f(c[V]) if V is not None and num(f(c[V])) is not None else '', y=y[0] if len(y) == 1 else ''))
        if V is None and Y:
            if len(out) >= 5: yield dict(kind='awards', t=t, rows=[o for o in out if o['y']])
        elif len(out) >= 5 and len({o['k'] for o in out}) > .9 * len(out): yield dict(kind='book', t=t, rows=out)
        return
    if sum(n is not None for n in ns) < .75 * len(rs) or not SAYS.search(t): return
    for i, h in enumerate(hd):                                       # the number the table is sorted by
        u = UNIT.get(h.lower().strip(), h.lower().strip())
        if i == P or i in Y or RANK.match(h) and not (h.lower() == 'number'): continue
        v = [num(f(c[i])) for c in rs]
        if sum(z is not None for z in v) < .85 * len(rs): continue
        s = [z for z in v if z is not None]
        if re.search('hauls|five.wicket|ten.wicket', t, re.I) and u == 'wickets': continue
        if not OKU.match(u) or not all(a >= b for a, b in zip(s, s[1:])) or s[0] <= s[-1]: continue
        seen, out = set(), []
        for c, n, z in zip(rs, ns, v):
            if n and z is not None and n not in seen: seen.add(n); out.append(dict(a=n, v=z if z % 1 else int(z), y=f(c[Y[0]]) if Y and re.match(r'^\d{4}(?:-\d\d)?$', f(c[Y[0]])) else ''))
        if len(out) >= 5 and s[0] >= 2: yield dict(kind='rank', t=t, u=u, rows=out[:30]); return
        break
    for i in Y or [i for i, h in enumerate(hd) if i != P and AWARD.search(h)]:
        if not AWARD.search(t): break
        out = [dict(k=y, a=n) for c, n in zip(rs, ns) if n for y in (seas(f(c[i])) if len(f(c[i])) < 90 else [])[:12]]
        if sum(career(f(c[i])) for c in rs) > .1 * len(rs) or VAGUE.match(t): continue
        if len(out) >= 5: yield dict(kind='year', t=t, rows=out); return
def bullets(x, r):
    """Awards written as a plain list: "* 1994, Alex Rodriguez" or "* Alex Rodriguez (1994, 1996)"."""
    path = []; got = {}
    for line in re.sub(r'\{\|.*?\n\|\}', '', x, flags=re.S).split('\n'):
        m = re.match(r'^(=+)\s*(.*?)\s*=+\s*$', line)
        if m:
            while path and path[-1][0] >= len(m[1]): path.pop()
            path.append((len(m[1]), W.txt(W.plain(m[2])))); continue
        m = re.match(r'^[*#:|]+\s*(?!.*\]\].*\]\].*\]\].*\]\])(.*)$', line)
        if not m or not path: continue
        s = f(m[1]); ys = seas(s); n = who(re.sub(r'\([^)]*$|\([^)]*\)|' + YR + r'(?:\s*[-\u2013/]\s*\d{2,4})?|\s[-\u2013\u2014:]\s?|^\s*[-\u2013\u2014:]+', ' ', re.sub(r"'{2,}", '', m[1])).strip(' -\u2013,:;'))
        if n and ys and not re.search(r'\d{4}\s*[-\u2013]\s*(?:present|\d{4})', s): got.setdefault(tuple(p[1] for p in path[-2:]), []).extend(dict(k=y, a=n) for y in ys[:14])
    for p, rows in got.items():
        t = title(list(p), '', '', r)
        if len(rows) >= 4 and AWARD.search(t) and not VAGUE.match(t) and not any(SKIPH.search(h) for h in p): yield dict(kind='year', t=t, rows=rows)
def lists(r):
    out, names = [], set()
    for kind in ('awards', 'records'):
        for page, x in D.pages(r['id'], kind):
            if re.search(r"women|under-|B team|reserve", page, re.I): continue
            x = prep(x); form = next((b for a, b in (('Test cricket', 'Tests'), ('One Day', 'one day matches'), ('Twenty20', 'T20 matches')) if a in page), '')
            for h, c, rows in W.grids(x):
                try: got = list(tab([z for z in h], c, rows, r))
                except (IndexError, ValueError): continue
                for g in got: g['page'] = page; g['form'] = form; out.append(g)
            for g in bullets(x, r): g['page'] = page; g['form'] = form; out.append(g)
    fin = []
    for g in out:
        if g['kind'] == 'awards':                                    # one list for each award won often, the rest together
            by = {}
            for o in g['rows']: by.setdefault(o['k'], []).append(o)
            for k, os_ in by.items():
                if len(os_) >= 4: fin.append(dict(kind='year', t=k, rows=[dict(k=o['y'], a=o['a']) for o in os_], page=g['page'], form=''))
            few = [dict(k=o['k'] + ', ' + o['y'], a=o['a'], x='', y='') for o in g['rows'] if len(by[o['k']]) < 4]
            if len(few) >= 5: fin.append(dict(kind='book', t=g['t'], rows=few, page=g['page'], form='', won=1))
        else: fin.append(g)
    for g in fin:
        if g['kind'] == 'year': g['rows'] = sorted({(o['k'], o['a']): o for o in g['rows'] if o['k']}.values(), key=lambda o: o['k'])
        if g['form']: g['t'] += ' in ' + g['form'] if not re.search(r'test|odi|t20', g['t'], re.I) else ''
        k = (g['kind'], D.norm(g['t']))
        if k in names or len(g['rows']) < 4: continue
        names.add(k); yield g
def whole(kind, r):
    for page, x in D.pages(r['id'], kind):
        for h, c, rows in W.grids(prep(x)):
            try: over, hd, rs = body(rows)
            except (IndexError, ValueError): continue
            yield h, hd, [c + [''] * (len(hd) - len(c)) for c in rs]
at = lambda hd, p: next((i for i, h in enumerate(hd) if re.match(p, h, re.I)), None)
def captains(r):
    got = {}
    for h, hd, rs in whole('captains', r):
        if any(re.search(r"women|under|youth|\bu-?\d\d|\bA team|other|vice", z, re.I) for z in h): continue
        P, Y = at(hd, r'(?:name|player|captain)s?$'), at(hd, r'(?:captaincy years|period|dates?|years?|tenure|seasons?|captaincy|first captaincy)$'); Z = at(hd, r'last captaincy$')
        if P is None or Y is None or P == Y: continue
        for c in rs:
            n, y = who(c[P]), [int(z) for z in re.findall(YR, f(c[Y]) + (' ' + f(c[Z]) if Z else ''))]; m = re.search(YR + r'\s*[-\u2013/]\s*(\d\d)$', f(c[Y])); now = 'present' in f(c[Y]).lower()
            if m: b = int(m[1][:2] + m[2]); y.append(b if b >= int(m[1]) else b + 100)
            if n and y and max(y) <= 2026: o = got.setdefault(n, dict(n=n, f=min(y), t=max(y))); o['f'] = min(o['f'], *y); o['t'] = 0 if now else max(o['t'], *y)
    return sorted(got.values(), key=lambda o: o['f'])
def draft(r):
    out = {}
    for h, hd, rs in whole('draft', r):
        N, Y = at(hd, r'(?:player|name)(?: name)?s?$'), at(hd, r'(?:year|season|draft)$'); K = at(hd, r'overall|o/a'); K = K if K is not None else at(hd, r'pick'); R = at(hd, r'(?:round|rnd\.?|rd\.?)$'); O = at(hd, r'pos'); C = at(hd, r'college|from|school|previous|team')
        if N is None or K is None: continue
        hy = next((int(m[0]) for z in reversed(h) for m in [re.search(YR, z)] if m), None)
        for c in rs:
            n = who(c[N]); y = re.search(YR, f(c[Y])) if Y is not None else None; y = int(y[0]) if y else hy; k = num(f(c[K])); rd = num(f(c[R])) if R is not None else 1
            if n and y and k and 0 < k < 400: out.setdefault((y, n), dict(n=n, y=y, r=int(rd or 1), k=int(k), p=(f(c[O]) if O is not None else '')[:22], col=re.sub(r" (?:men's|football|basketball|baseball|ice hockey).*$|\s*\(.*", '', f(c[C])) if C is not None and len(f(c[C])) < 60 else ''))
    return sorted(out.values(), key=lambda o: (o['y'], o['k']))
def starters(r):
    """Who started at quarterback each season, and how often."""
    out = {}
    for h, hd, rs in whole('qbs', r):
        if any(re.search('post|playoff|legend|key', z, re.I) for z in h[-1:]): continue
        Q = [i for i, z in enumerate(hd) if re.match('quarterback|regular season', z, re.I)]; Y = at(hd, 'seasons?')
        if not Q or Y is None or len(hd) > 6: continue
        for c in rs:
            y = re.search(YR, f(c[Y]))
            for part in re.split(r' / |<br ?/?>|\n|(?<=\))\s*[,;/]\s*|(?<=\))\s+(?=[A-Z\[])', ' / '.join(dict.fromkeys(c[i] for i in Q))) if y else []:
                m = re.match(r'(.*?)\s*\((\d+)(?:-(\d+))?(?:-(\d+))?\)', f(part).replace('\u2013', '-')); n = who(m[1]) if m else None; k = sum(int(z) for z in m.groups()[1:] if z) if m else 0
                if n and 0 < k < 18: out.setdefault(int(y[0]), {})[n] = k
    return [dict(k=str(y), a=max(q, key=q.get), x='%d starts' % max(q.values()), o=[n for n in q][:6]) for y, q in sorted(out.items())]
@functools.lru_cache(1)
def league():
    p = os.path.join(D.wiki.CACHE, 'league.json'); return json.load(open(p, encoding='utf8')) if os.path.exists(p) else {}
gist = lambda t: re.sub(r'\b(?:nba|nfl|ap|awards?|trophy|winners?|al|nl|the|of|list|premier league|rawlings|season|men s)\b|\s', '', D.norm(t))
GOOD = re.compile(r'most|top|leader|record|winner|award|troph|career|season|glove|slugger|mvp|valuable|captain|all-star|rookie', re.I)
def slim(r, t):
    """What goes into the team file: no list that a board already shows, the best of the rest, all in one shape."""
    tops = [[x['n'] for x in sorted((x for x in b['rows'] if x['v'][i] is not None), key=lambda x: -x['v'][i])[:4]] for b in t['boards'] for i in range(len(b['cols']))]; out = []
    for g in lists(r):
        if g['kind'] == 'rank' and [o['a'] for o in g['rows'][:4]] in tops: continue
        own = {D.norm(r['name']), D.norm(r['short']), D.norm(r['wiki'])}; g['rows'] = [o for o in g['rows'] if D.norm(o['a']) not in own]; rows = []
        if len(g['rows']) < 4: continue
        for o in g['rows'][:60 if g['kind'] == 'year' else 30]:
            x = [[l, o[k]] for l, k in (('Year', 'y'), ('Record', 'x')) if o.get(k)]; w = dict(a=o['a'])
            if o.get('k'): w['k'] = o['k']
            if 'v' in o: w['v'] = o['v']
            if x: w['x'] = x
            rows.append(w)
        if g['kind'] == 'year' and len(g['rows']) > 60: rows = [dict(a=o['a'], k=o['k']) for o in g['rows'][-60:]]
        t0 = re.sub(r'\s+', ' ', g['t']); e = dict(id=re.sub(r'\W+', '-', D.norm(t0))[:44], t=t0, kind=g['kind'], rows=rows, src='Wikipedia: ' + g['page'])
        if g.get('u'): e['u'] = g['u']
        if g.get('won'): e['won'] = 1
        out.append((-(5 if g['kind'] == 'book' else 0) - bool(GOOD.search(t0)) * 3 - min(len(rows), 20) / 10, len(out), e))
    ids = set(); keep = []
    for _, _, e in sorted(out, key=lambda z: z[:2])[:36]:
        if e['id'] not in ids: ids.add(e['id']); keep.append(e)
    big = league().get(r['id'], {}).get('lists', []); mine = {gist(e['t']) for e in keep if e['kind'] == 'year'}
    keep = [e for e in big if gist(e['t']) not in mine and e['id'] not in ids] + keep
    q = starters(r) if r['league'] == 'nfl' else []
    if len(q) > 6: keep.insert(0, dict(id='qb', t='Main starting quarterback, season by season', kind='year', rows=[dict(k=o['k'], a=o['a'], x=[['Games started', o['x'].split()[0]]] + ([['Also started', ', '.join(n for n in o['o'] if n != o['a'])]] if len(o['o']) > 1 else [])) for o in q], src='Wikipedia: List of %s starting quarterbacks' % r['wiki']))
    return keep
def picks(r, t):
    """Every first round pick, and later ones who made the team's own records."""
    d = {(o['y'], D.norm(o['n'])): o for o in t.get('draft', [])}; same = {(o['y'], D.norm(o['n'])[:4], D.norm(o['n']).split()[-1]) for o in t.get('draft', [])}; made = {D.norm(x['n']) for b in t['boards'] for x in b['rows'][:60]} | {D.norm(o['n']) for o in t.get('retired', [])}
    for o in league().get(r['id'], {}).get('draft', []) + draft(r):
        k = (o['y'], D.norm(o['n']))
        if k in d or r['league'] == 'nfl' and o['y'] >= 1980: continue
        z = (k[0], k[1][:4], k[1].split()[-1])
        if z in same: continue
        if o['r'] == 1 or k[1] in made: same.add(z); d[k] = {a: b for a, b in o.items() if b != ''}
    return sorted(d.values(), key=lambda o: (o['y'], o['k']))
def add(r, t):
    ls = slim(r, t)
    if ls: t['lists'] = ls
    c = captains(r)
    if len(c) >= 5 and len(c) > len(t.get('captains', [])): t['captains'] = c
    if r['league'] == 'tennis': import tour; tour.add(r, t)
    if r['league'] == 'f1': import racing; t['lists'] = racing.lists(r) + [l for l in ls if l['kind'] != 'year']
    if not t.get('lists'): t.pop('lists', None)
    if r['league'] in ('football-nations', 'rugby', 'cricket'):
        import squads; c = squads.cups(r); t.pop('cups', None)
        if c: t['cups'] = c
    if r['league'] in ('nba', 'nfl', 'mlb', 'nhl'):
        p = picks(r, t)
        if len(p) >= 4: t['draft'] = p
    return t
def job(r): return r['league'], r['id'], list(lists(r)), captains(r), draft(r), starters(r)
if __name__ == '__main__':
    import collections, random, sys, wiki
    from concurrent.futures import ProcessPoolExecutor
    random.seed(int(sys.argv[1]) if len(sys.argv) > 1 else 1)
    with ProcessPoolExecutor(6) as ex: al = list(ex.map(job, wiki.registry(), chunksize=6))
    flat = [(l, i, g) for l, i, gs, *_ in al for g in gs]; c = collections.Counter((l, g['kind']) for l, _, g in flat); t = collections.defaultdict(set)
    for l, i, g in flat: t[l].add(i)
    print(len(flat), 'lists', {l: (len(t[l]), *(c[l, k] for k in ('rank', 'year', 'book'))) for l in t})
    for name, k in (('captains', 3), ('draft', 4), ('starters', 5)):
        g = [z for z in al if z[k]]; print(name, collections.Counter(z[0] for z in g), sum(len(z[k]) for z in g)); print('    none:', [z[1] for z in al if not z[k] and D.pages(z[1], {'starters': 'qbs'}.get(name, name))][:20])
        for z in random.sample(g, min(len(g), 5)): print('    ', z[1], len(z[k]), [' '.join(str(v) for v in o.values() if not isinstance(v, list)) for o in z[k][::max(1, len(z[k]) // 3)]][:3])
    for l, i, g in random.sample(flat, int(sys.argv[2]) if len(sys.argv) > 2 else 40): print(i, g['kind'], '|', g['t'], '|', g.get('u', ''), len(g['rows']), '|', '; '.join(' '.join(str(z) for z in o.values() if z != '') for o in g['rows'][:3])[:100])
