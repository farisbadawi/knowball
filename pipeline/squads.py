"""World Cup squads for the national teams in football, rugby and cricket, from the "squads" page of each tournament (Wikipedia, CC BY-SA 4.0). books.py adds them to the team file.
cups: [{y, e, c: coach, k: captain, p: [[name, position, shirt number, club]]}]"""
import functools, glob, os, re
import wiki, deeper as D, books as B, wseasons as W
WT = os.path.join(wiki.HERE, '.cache', 'wt')
KIND = {'football-nations': (r'(\d{4})_FIFA_World_Cup_squads', 'World Cup'), 'rugby': (r'(\d{4})_Rugby_World_Cup_squads', 'Rugby World Cup'), 'cricket': (r'(\d{4})_(?:Cricket_World_Cup|World_Twenty20|Men_s_T20_World_Cup)_squads', 'Cricket World Cup')}
ROLE = {'GK': 'Goalkeeper', 'DF': 'Defender', 'MF': 'Midfielder', 'FW': 'Forward', 'HK': 'Hooker', 'PR': 'Prop', 'LK': 'Lock', 'FL': 'Flanker', 'N8': 'Number 8', 'SH': 'Scrum-half', 'FH': 'Fly-half', 'CE': 'Centre', 'WG': 'Wing', 'FB': 'Full-back', 'BR': 'Back row', 'LF': 'Loose forward', 'UB': 'Utility back', 'OB': 'Outside back'}
RU = {'NZL': 'new zealand', 'RSA': 'south africa', 'SAF': 'south africa', 'ENG': 'england', 'IRE': 'ireland', 'FRA': 'france', 'WAL': 'wales', 'SCO': 'scotland', 'AUS': 'australia', 'ARG': 'argentina', 'ITA': 'italy'}
SAME = {'Türkiye': ('turkey', 'turkiye'), 'United States': ('usa', 'united states'), 'South Korea': ('korea republic', 'south korea'), 'Ivory Coast': ("cote d ivoire", 'ivory coast'), 'Czechia': ('czech republic', 'czechia', 'czechoslovakia'), 'Germany': ('germany', 'west germany'), 'Serbia': ('serbia', 'yugoslavia', 'serbia and montenegro', 'fr yugoslavia'), 'Russia': ('russia', 'soviet union'), 'Republic of Ireland': ('republic of ireland', 'ireland')}
def blocks(x, name):
    """Every {{name...}} template, with its fields."""
    for m in re.finditer(r'\{\{\s*' + name, x, re.I):
        d, i = 0, m.start()
        while i < len(x):
            if x[i:i + 2] == '{{': d += 1; i += 2; continue
            if x[i:i + 2] == '}}':
                d -= 1; i += 2
                if not d: break
                continue
            i += 1
        body, part, dep, k = x[m.start() + 2:i - 2], [''], 0, 0
        while k < len(body):
            two = body[k:k + 2]
            if two in ('{{', '[['): dep += 1; part[-1] += two; k += 2; continue
            if two in ('}}', ']]'): dep -= 1; part[-1] += two; k += 2; continue
            if body[k] == '|' and not dep: part.append('')
            else: part[-1] += body[k]
            k += 1
        yield {a.strip().lower(): b.strip() for p in part[1:] if '=' in p for a, b in [p.split('=', 1)]}
def plain(s):
    s = re.sub(r'\{\{\s*sortname\s*\|([^|}]*)\|([^|}]*)[^}]*\}\}', r'\1 \2', s, flags=re.I); s = re.sub(r'<ref.*?(?:/>|</ref>)|<sup.*?</sup>', '', s, flags=re.S); s = re.sub(r'\{\{[^{}]*\}\}', '', s); s = re.sub(r'\[\[(?:[^|\]]*\|)?([^\]]*)\]\]', r'\1', s)
    return re.sub(r'\s+', ' ', re.sub(r"'''?|<[^>]*>|&nbsp;|\*|†|‡", ' ', s)).strip(' ,')
def name(s):
    s = plain(s); s = re.sub(r'\s*\((?:[^)]*)\)|\s*\b(?:c|vc|wk|capt|captain)$', '', s, flags=re.I); return re.sub(r'\s*\d+$|\s*\($', '', s).strip()
def club(s):
    s = re.split(r'<br', s)[0]
    return re.sub(r'^(?:and|/)\s|\s*\([^)]*\)$', '', plain(s).split(' / ')[0]).strip()
@functools.lru_cache(None)
def page(f):
    """{heading: section text}"""
    x = re.sub(r'<!--.*?-->', '', open(f, encoding='utf8').read(), flags=re.S); x = re.sub(r'(?m)^(==+)\s*\{\{\s*ru[a-z-]*\s*\|\s*([A-Z]{3})[^{}]*\}\}\s*=+\s*$', lambda m: m[1] + RU.get(m[2], m[2]) + m[1], x); hs = [(m.start(), m.end(), D.norm(plain(m[2]))) for m in re.finditer(r'(?m)^(==+)\s*(.*?)\s*\1\s*$', x)]
    return {h: x[e:hs[i + 1][0] if i + 1 < len(hs) else len(x)] for i, (_, e, h) in enumerate(hs)}
def led(other, raw):
    """Is this player marked as the captain? Not the vice-captain, and not somebody who came in for one."""
    o = re.sub(r'<ref.*?(?:/>|</ref>)|<sup.*?</sup>', '', other, flags=re.S); o = re.sub(r'(?i)\[\[[^\]]*(?:vice|\|vc)[^\]]*\]\]', '', o)
    return bool(re.match(r"(?i)[\s(']*(?:\[\[\s*captain[^\]]*\]\]|c\b|captain\b)", o)) and not re.search('(?i)replac|vice|injur', o) or bool(re.search(r"(?i)\(\s*'*(?:\[\[\s*captain[^\]]*\]\]|c|captain)'*\s*\)", re.sub(r'(?i)\[\[[^\]]*vice[^\]]*\]\]', '', raw)))
def squad(x):
    out, cap = [], None
    for t in list(blocks(x, r'nat\s+(?:fs|rs|rugby|cs)[a-z ]*player')) + list(blocks(x, r'(?:National )?(?:football|rugby union|rugby) squad (?:g )?player')) + list(blocks(x, r'National cricket [a-z0-9 ]*squad player')):
        raw = t.get('name') or t.get('player') or ''
        if '<s>' in raw or not raw: continue
        n = name(raw); pos = ROLE.get(t.get('pos', '').upper()[:2], '') or plain(t.get('role', '')).capitalize(); no = re.sub(r'\D', '', t.get('no') or t.get('sn') or '')
        if len(n) < 3: continue
        out.append([n, pos, int(no) if no else 0, club(t.get('club') or t.get('domestic team') or '')])
        if not cap and led(t.get('other', ''), raw): cap = n
    if len(out) >= 11: return out, cap
    for path, _, rows in W.grids(B.prep(x)):
        try: over, hd, rs = B.body(rows)
        except (IndexError, ValueError): continue
        P, N, C, R = (B.at(hd, p) for p in (r'^(?:player|name)', r'^(?:no\.?|s ?n|number|shirt)', r'.*(?:team|club|province)', r'role|position'))
        if P is None: continue
        got = []
        for c in rs:
            c = c + [''] * (len(hd) - len(c)); n = name(c[P])
            if len(n) < 4 or re.search(r'\d', n) or len(n) > 40 or '<s>' in c[P]: continue
            no = re.sub(r'\D', '', B.f(c[N])) if N is not None else ''; got.append([n, plain(c[R]).capitalize() if R is not None else '', int(no) if no and len(no) < 4 else 0, club(c[C]) if C is not None else ''])
            if re.search(r'\((?:\[\[[^|\]]*\|)?(?:c|capt|captain)(?:\]\])?\b|\|\(c\)\]\]', c[P], re.I) and not cap: cap = n
        if len(got) > len(out): out = got
    return out, cap
def coach(x):
    m = re.search(r"(?im)^\W*(?:head )?(?:coach|manager|team director)(?:es|s)?[\s':]*(.*)$", x); s = name(m[1]) if m else ''
    s = re.split(r' and |, | & |/', s)[0].strip(': '); return s if 4 < len(s) < 40 and not re.search(r'\d|https?', s) else ''
def cups(r):
    if r['league'] not in KIND: return []
    pat, ev = KIND[r['league']]; keys = {D.norm(r['name'])} | set(SAME.get(r['name'], ())); out = []
    for f in sorted(glob.glob(os.path.join(WT, '*squads.txt'))):
        m = re.fullmatch(pat, os.path.basename(f)[:-4])
        if not m: continue
        sec = next((v for h, v in page(f).items() if h in keys), None)
        if not sec: continue
        p, cap = squad(sec)
        seen = set(); p = [z for z in p if not (z[0] in seen or seen.add(z[0]))]
        if len(p) < 11: continue
        if not cap:     # rugby pages list the captains in one table at the top
            for a, b in re.findall(r'\{\{\s*ru\s*\|\s*([A-Z]{3})[^{}]*\}\}((?:.|\n)*?)(?=\n\|-|\n\|\})', page(f).get('overview', '')):
                if RU.get(a) in keys: cap = name(re.split(r'\n\|', b)[-1].split('<br')[0]) or None
        d = dict(y=int(m[1]), e=ev if not re.search('T20|Twenty20', f) else 'T20 World Cup', p=p); c = coach(sec)
        if c: d['c'] = c
        if cap: d['k'] = cap
        out.append(d)
    return sorted(out, key=lambda d: (d['y'], d['e']))
if __name__ == '__main__':
    import json, collections
    tot = collections.Counter()
    for r in wiki.registry():
        c = cups(r)
        if r['league'] in KIND: print(r['id'], len(c), 'cups', sum(len(d['p']) for d in c), 'names', 'captains', sum('k' in d for d in c), 'coaches', sum('c' in d for d in c), 'numbers', sum(any(z[2] for z in d['p']) for d in c), 'clubs', sum(sum(bool(z[3]) for z in d['p']) > 8 for d in c), 'KB', len(json.dumps(c, ensure_ascii=False)) // 1024, [d['y'] for d in c if len(d['p']) > 40 or len(d['p']) < 13], c[-1]['p'][3] if c else '')
