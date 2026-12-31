"""Rugby union tests from Wikipedia (CC BY-SA 4.0): match boxes on the tournament and tour pages, and the full lists kept for New Zealand, South Africa, Australia and Wales.
Points were not used before the 1890/91 season, so games before then are left out."""
import collections, datetime, functools, json, os, re, tables as T, wiki
from seasons import C, Season, won, write
import wseasons as W
CODE = dict(ENG='England', SCO='Scotland', WAL='Wales', IRE='Ireland', FRA='France', ITA='Italy', AUS='Australia', NZL='New Zealand', RSA='South Africa', ARG='Argentina', JPN='Japan', CAN='Canada', GEO='Georgia', USA='United States', SAM='Samoa', FIJ='Fiji', URU='Uruguay', ROM='Romania', ROU='Romania', POR='Portugal', TON='Tonga', TGA='Tonga', NAM='Namibia', ESP='Spain', RUS='Russia', CHI='Chile', ZIM='Zimbabwe', BRA='Brazil', BEL='Belgium', HKG='Hong Kong', KEN='Kenya', CIV='Ivory Coast', GER='Germany', NED='Netherlands', KOR='South Korea', PAR='Paraguay', POL='Poland', UKR='Ukraine', MAR='Morocco', TUN='Tunisia', SUI='Switzerland')
NAMES = set(CODE.values()); MONTHS = 'january february march april may june july august september october november december'.split()
def side(v):
    """The country, or None when it was not a test side."""
    if re.search(r'\bA\b|\bXV\b|Under|U20|U21|Women|M[āa]ori|Barbarian|Pacific Islanders|Saxons|Wolfhounds|Emerging|Junior|Sevens', v) and not re.search(r'\{\{\s*[Rr]u(-rt|-big)?\s*\|\s*[A-Z]{3}\s*(\||\}\})', v): return None
    if re.search(r'\{\{\s*[Rr]uA\b', v): return None
    if re.search(r'(British|Lions)', v): return 'British and Irish Lions'
    m = re.search(r'\{\{\s*[Rr]u(?:-rt|-big|-rt-big)?\s*\|\s*([^|}]+)', v) or re.search(r'\{\{\s*flag(?:icon|country)?\s*\|\s*([^|}]+)', v)
    n = m[1].strip() if m else re.sub(r"'''?|\(.*?\)", '', W.plain(v)).strip(); n = CODE.get(n, n)
    return n if n in NAMES else None
def when(v):
    v = re.sub(r'<ref.*?(</ref>|/>)', '', v); m = re.search(r'(\d{4})-(\d\d)-(\d\d)', v) or re.search(r'\{\{\s*(?:[Ss]tart ?date|dts)[^|]*\|(?:df=\w+\|)?(\d{4})\|(\d+)\|(\d+)', v)
    if m: a = int(m[1]), int(m[2]), int(m[3])
    else:
        m = re.search(r'(\d{1,2})\s+([A-Z][a-z]+),?\s+(\d{4})', v); n = re.search(r'([A-Z][a-z]+)\s+(\d{1,2}),?\s+(\d{4})', v)
        if m and m[2].lower() in MONTHS: a = int(m[3]), MONTHS.index(m[2].lower()) + 1, int(m[1])
        elif n and n[1].lower() in MONTHS: a = int(n[3]), MONTHS.index(n[1].lower()) + 1, int(n[2])
        else: return None
    try: return datetime.date(*a).isoformat()
    except ValueError: return None
def score(v):
    v = re.sub(r'<ref.*?(</ref>|/>)|<small>.*?</small>|\'\'+', '', v); v = re.sub(r'&ndash;|\{\{\s*(?:nd|ndash|en dash|snd)\s*\}\}|[\u2013\u2014\u2212]', '-', v); m = re.fullmatch(r'\s*(\d{1,3})\s*-\s*(\d{1,3})\s*(?:\(.*\))?\s*(?:\{\{.*)?', re.sub(r'\[\[(?:[^|\]]*\|)?([^\]]*)\]\]', r'\1', v)); return (int(m[1]), int(m[2])) if m else None
def tries(v):
    out = []
    for m in re.finditer(r"\[\[([^\]|]+)(?:\|[^\]]*)?\]\]([^\[]*)", re.sub(r'<ref.*?(</ref>|/>)', '', v)):
        n = re.sub(r'\s*\(.*?\)', '', m[1]).strip()
        if re.search(r'[Pp]enalty', n): continue
        t = [int(x) for x in re.findall(r"(\d{1,2})(?:\+\d+)?\s*(?:'|\u2032|\u2019)", m[2])]; k = re.search(r'\((\d)\)', m[2]); out += [(n, x) for x in t] or [(n, 0)] * (int(k[1]) if k else 1)
    return out
def comp(title, head):
    y = re.match(r'(\d{4}) ', title); n = title[5:] if y else title
    if 'World Cup' in n:
        r = re.sub(r'.*World Cup ?', '', n); r = 'Final' if r == 'final' else head if r in ('', 'knockout stage') else r
        r = re.sub(r'\s*(match(es)?)$', '', r or ''); r = {'Quarter-finals': 'Quarter-final', 'Semi-finals': 'Semi-final', 'Bronze final': 'Third place play-off', 'Third place play-off': 'Third place play-off', 'Third-place play-off': 'Third place play-off'}.get(r, r)
        return 'World Cup', r if re.fullmatch(r'Pool \w|Final|Quarter-final|Semi-final|Third place play-off|Quarter-final play-offs?', r) else ''
    n = {'Six Nations Championship': 'Six Nations', 'Five Nations Championship': 'Five Nations', 'Home Nations Championship': 'Home Nations', 'Tri Nations Series': 'Tri Nations'}.get(n, n)
    if n in ('Six Nations', 'Five Nations', 'Home Nations', 'Tri Nations', 'Rugby Championship', 'Nations Championship', 'Autumn Nations Cup'): return n, head if re.fullmatch(r'Round \d+|Final', head or '') else ''
    return 'Test match', ''
# Two pages give different scores for these. Checked by hand: which of the two is right.
SECOND = {'1923-02-03', '1929-02-02'}; FIRST = {'1995-02-18', '2001-10-13', '2016-03-19', '2018-06-09'}
RANK = lambda c: c == 'Test match'
@functools.lru_cache(None)
def matches():
    M = {}; w = wiki.wikitext(json.load(open(os.path.join(wiki.CACHE, 'rugby_pages.json'))))
    def add(d, h, a, s, c, r='', /, **x):
        if not d or not h or not a or h == a or not s or d < '1890-10-01' or d > datetime.date.today().isoformat(): return
        k = next((q for q in ((datetime.date.fromisoformat(d) + datetime.timedelta(i)).isoformat() for i in (0, -1, 1)) if (q, frozenset((h, a))) in M), None)
        if k is None: M[(d, frozenset((h, a)))] = dict(d=d, h=h, a=a, s=s, c=c, r=r, x=x); return
        m = M[(k, frozenset((h, a)))]; same = s if m['h'] == h else s[::-1]
        if m['s'] != same:
            if m['d'] in SECOND: m['s'] = same
            elif m['d'] not in FIRST: m['odd'] = 1          # nobody has checked this one: leave it out
        if RANK(m['c']) and not RANK(c): m['c'], m['r'] = c, r
        elif m['c'] == c and r and not m['r']: m['r'] = r
        for f, v in x.items():
            if f == 't': v = v if m['h'] == h else v[::-1]
            if v and not m['x'].get(f): m['x'][f] = v
    for title, t in w.items():
        if title.startswith('List'): continue
        heads = [(m.start(), W.plain(m[1]).strip()) for m in re.finditer(r'^==+\s*(.*?)\s*==+\s*$', t, re.M)]
        for i, f in boxes(t):
            d = when(f.get('date', '')); h = side(f.get('home', '')); a = side(f.get('away', '')); s = score(f.get('score', '')); c, r = comp(title, next((x for p, x in reversed(heads) if p < i), ''))
            add(d, h, a, s, c, r, v=re.sub(r'\s*,\s*', ', ', W.plain(f.get('stadium', ''))).strip(' ,'), a=att(f.get('attendance', '')), t=(tries(f.get('try1', '')), tries(f.get('try2', ''))))
    for title, me in (('List of New Zealand rugby union test matches', 'New Zealand'), ('List of Australia national rugby union team test match results', 'Australia'), ('List of South Africa rugby union test matches', 'South Africa'), ('List of Wales national rugby union team results', 'Wales')):
        t = w.get(title, '')
        for i, f in boxes(t): add(when(f.get('date', '')), side(f.get('home', '')), side(f.get('away', '')), score(f.get('score', '')), 'Test match', v=W.plain(f.get('stadium', '')).strip(' ,'), a=att(f.get('attendance', '')), t=(tries(f.get('try1', '')), tries(f.get('try2', ''))))
        for row, head in rows(t):
            q = {re.sub(r'[^a-z ]', '', W.plain(h).lower()).strip(): v for h, v in zip(head, row)}; d = when(q.get('date', ''))
            if 'opponent' in q and re.fullmatch(r'\d+', W.plain(q.get('f', '')).strip()) and re.fullmatch(r'\d+', W.plain(q.get('a', '')).strip()): add(d, me, side(q['opponent']), (int(W.plain(q['f'])), int(W.plain(q['a']))), 'Test match', n=1, v=', '.join(x for x in (W.plain(q.get('venue', '')).strip(), W.plain(q.get('city', '')).strip()) if x))
            elif 'home team' in q: add(d, side(q['home team']), side(q.get('away team', '')), score(q.get('score', '')), 'Test match', v=W.plain(q.get('venue', '')).strip())
    return list(M.values())
def att(v): m = re.search(r'\d{1,3}(?:,\d{3})+|\d{4,6}', re.sub(r'<ref.*?(</ref>|/>)', '', v)); return int(m[0].replace(',', '')) if m else None
def boxes(t):
    for m in re.finditer(r'\{\{\s*(?:#invoke:\s*)?[Rr]ugby ?[Bb]ox', t):
        i, dep = m.start(), 0; j = i
        while j < len(t):
            if t.startswith('{{', j): dep += 1; j += 2
            elif t.startswith('}}', j):
                dep -= 1; j += 2
                if not dep: break
            else: j += 1
        f, cur, sq, cb = [], '', 0, 0; body = t[i + 2:j - 2]; k = 0
        while k < len(body):
            two = body[k:k + 2]
            if two in ('[[', '{{'): sq += 1; cur += two; k += 2; continue
            if two in (']]', '}}'): sq -= 1; cur += two; k += 2; continue
            if body[k] == '|' and not sq: f.append(cur); cur = ''
            else: cur += body[k]
            k += 1
        f.append(cur); yield i, {a.strip(): b.strip() for a, _, b in (x.partition('=') for x in f[1:]) if a.strip()}
def rows(t):
    """Raw cells of every table, with row and column spans filled in."""
    for m in re.finditer(r'\{\|.*?\n\|\}', t, re.S):
        head, span = None, {}
        for r in re.split(r'\n\|-[^\n]*', m[0]):
            cells = []
            for line in re.findall(r'(?:^|\n)([|!](?![}+-])[^\n]*(?:\n(?![|!])[^\n]*)*)', r):
                for c in re.split(r'\|\||!!', line[1:]) if line[0] == '!' or '||' in line else [line[1:]]:
                    a = re.match(r'^((?:\s*[a-z]+\s*=\s*(?:"[^"]*"|[^\s|"]+))+)\s*\|(?!\|)', c); at = a[1] if a else ''; v = c[a.end():] if a else c; n = lambda k: int((re.search(k + r'\s*=\s*"?(\d+)', at) or [0, 1])[1]); cells.append((line[0], v.strip(), n('rowspan'), n('colspan')))
            if not cells: continue
            out, k = [], 0; it = iter(cells); c = next(it, None)
            while c or k in span:
                if k in span: v, left = span[k]; out.append(v); span[k] = (v, left - 1); (left <= 1) and span.pop(k); k += 1; continue
                for _ in range(c[3]):
                    out.append(c[1]); (c[2] > 1) and span.__setitem__(k, (c[1], c[2] - 1)); k += 1
                c = next(it, None)
            if all(c[0] == '!' for c in cells): head = out if len(out) > 4 else head
            elif head: yield out, head
def team(r):
    me = r['name']; S = {}; full = me in ('New Zealand', 'South Africa', 'Australia', 'Wales')
    for m in sorted(matches(), key=lambda m: m['d']):
        if me not in (m['h'], m['a']) or m.get('odd'): continue
        y = int(m['d'][:4]); s = S.get(y) or S.setdefault(y, Season(y, str(y))); h = m['h'] == me; us, th = m['s'] if h else m['s'][::-1]; x = {}; t = (m['x'].get('t') or ((), ()))[0 if h else 1]
        if m['x'].get('a'): x['a'] = m['x']['a']
        if m['x'].get('v'): x['v'] = m['x']['v']
        if t and len(t) * 4 <= us + 8: x['s'] = [[mi, s.who(T.key(n), n), -1, 0] for n, mi in sorted(t, key=lambda z: z[1] or 99)]
        s.game(m['d'], m['c'], m['r'], m['a'] if h else m['h'], (2 if m['x'].get('n') or m['r'] in ('Final',) or m['c'] == 'World Cup' else 0) if h else (2 if m['c'] == 'World Cup' else 1), us, th, **x)
    W_ = won(r['id'], lambda n, y: y); ex = {y: {'won': W_[y]} for y in S if W_.get(y)}
    for y, s in S.items():          # tours before 1996 are only complete for the teams with a full list, so the others show their championship record, or none
        if full and me != 'South Africa' or y >= 1996: continue
        e = ex.setdefault(y, {}); g = [g for g in s.g if s.c[g[1]] not in ('Test match', 'World Cup')]; n = {s.c[q[1]] for q in g}
        if len(n) == 1: e.update(lg=n.pop(), w=sum(q[5] > q[6] for q in g), d=sum(q[5] == q[6] for q in g), l=sum(q[5] < q[6] for q in g), gf=sum(q[5] for q in g), ga=sum(q[6] for q in g))
        else: e.update(w=None, d=None, l=None, gf=None, ga=None)
    return write(r['id'], 'rugby', [], [s for s in S.values() if len(s.g) > 1], lambda c: True, (), (), ex, ['Wikipedia'])
if __name__ == '__main__':
    A = matches(); print(len(A), 'matches', sum(1 for m in A if m.get('odd')), 'disagree', sum(1 for m in A if m['x'].get('t') and any(m['x']['t'])), 'with tries', collections.Counter(m['c'] for m in A).most_common(9))
    for n in ('New Zealand', 'South Africa', 'Australia', 'Wales', 'England', 'Ireland', 'France', 'Scotland', 'Argentina', 'Italy'):
        g = [m for m in A if n in (m['h'], m['a'])]; w = sum(1 for m in g if (m['s'][0] > m['s'][1]) == (m['h'] == n) and m['s'][0] != m['s'][1]); d = sum(1 for m in g if m['s'][0] == m['s'][1]); print(n, len(g), 'won', w, 'drew', d, 'lost', len(g) - w - d, g and min(m['d'] for m in g))
    for m in A:
        if m['r'] == 'Final': print(m['d'], m['h'], m['s'], m['a'], m['x'].get('v'), m['x'].get('a'), m['x'].get('t'))
    print([(m['d'], m['h'], m['a'], m['s']) for m in A if m.get('odd')][:12])
