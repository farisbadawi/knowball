"""The longer pages about a team: its own history article, its drafts, quarterbacks and captains. build.py calls this for every team.
Run alone it adds them to the files already in public/data/t, which is quicker: python deeper.py [ids]"""
import json, os, re, sys, unicodedata
import wiki, tables as T
P = os.path.join(wiki.CACHE, 'more_pages.json')
MORE = json.load(open(P, encoding='utf8')) if os.path.exists(P) else {}
NOT = re.compile(r'^(references?|notes?|see also|external links?|further reading|bibliography|sources?|citations?|footnotes?|works cited|gallery|notable (players|people|members).*|team colou?rs.*|.*\b(logos?|uniforms?|kits?|crests?|badges?|colou?rs|mascots?|broadcast\w*|sponsors?\w*|honou?rs|statistics|records?|results|squads?|rosters?|attendances?)\b.*)$', re.I)
OFF = re.compile(r'personal life|private life|controvers|politic|legal|legislat|death|illness|health|family|relationship|racis|abuse|scandal|hooligan|violen|financ|ownership|sponsor|academy|reserve|women|other sports|in media|popular culture|later life|fixtures|players|squad|head-to-head|external', re.I)
def off(t, h): return bool((OFF.search(t) or NOT.match(t)) and not re.search(r'1[89]\d\d|20\d\d', h))   # "2009 to 2016: new ownership" is still history
def raw(t):
    p = wiki.path('wt', t); return open(p, encoding='utf8').read() if os.path.exists(p) else ''
def pages(i, kind): return [(t, x) for k, t in MORE.get(i, []) if k == kind for x in [raw(t)] if len(x) > 4000]
def cut(ss, n):
    out, k = [], 0
    for s in ss:
        if k + len(s) > n and out: break
        out.append(s); k += len(s)
    return ' '.join(out)
def chapters(text, room=30000, most=34):
    """Whole paragraphs under their headings, thinned evenly so the last years get as much room as the first."""
    secs = []
    for s, t, broken in T.plain(re.sub(r'\{\{\s*(?:en ?dash|ndash|snd|spnd|en dash)\s*\}\}', '-', text, flags=re.I)):
        if not s: continue
        lv, h, top = s
        if broken or len(t) < 110 or off(top, h) or off(h, h): continue
        h = re.sub(r'\[\[(?:[^|\]]*\|)?([^\]]*)\]\]', r'\1', h).strip(" :;,-\u2013'")
        if not secs or secs[-1][0] != h: secs.append((h, top, []))
        secs[-1][2].append(t)
    if len(secs) > most:                    # too many small headings: gather them under the larger ones
        big = []
        for h, top, ps in secs:
            if not big or big[-1][0] != top: big.append((top, top, []))
            big[-1][2].extend(ps)
        if len(big) >= 5: secs = big
    names = {}
    for k in (5, 4, 3, 2, 1):
        for size in (950, 700, 520):
            out = [dict(h=h, p=[p if len(p) <= size else cut(T.sentences(p), size) for p in thin(ps, k)]) for h, _, ps in secs[:most]]
            if sum(len(p) for c in out for p in c['p']) <= room: break
        else: continue
        break
    for c in out:                           # two chapters may not share a name
        names[c['h']] = names.get(c['h'], 0) + 1
        if names[c['h']] > 1: c['h'] += ', part %d' % names[c['h']]
    return [c for c in out if c['p'] and c['h']]
def thin(ps, k): return ps if len(ps) <= k else [ps[round(i * (len(ps) - 1) / (k - 1))] for i in range(k)] if k > 1 else ps[:1]
size = lambda cs: sum(len(p) for c in cs for p in c['p'])
norm = lambda t: re.sub(r'[^a-z0-9]+', ' ', unicodedata.normalize('NFD', t).encode('ascii', 'ignore').decode().lower()).strip()
def about(r, t):
    """Is this article about the team? "History of India" and "History of Barcelona" are not."""
    a, w = norm(re.sub(r'\(.*?\)', '', re.sub(r'^(?:The )?[Hh]istory of (?:the )?', '', t))), norm(re.sub(r' \(.*\)$', '', r['wiki']))
    if r['league'] in ('football-nations', 'cricket', 'rugby'): return bool(re.search(r'national|cricket team', a)) and 'women' not in a and norm(r['name']) in a
    if r['league'] in ('nba', 'nfl', 'mlb', 'nhl'): return a.startswith(w)
    if a == w or a.startswith(w + ' '): return True
    return bool(re.search(r'\b(fc|cf|afc|ac|as|sc|ss|ssc|sl|rc|sv|cr|ca|se|club|clube|calcio|united|city|hotspur|borussia|olympique)\b', a)) and norm(r['name']) in a
def span(t):
    m = re.search(r'\((?:since )?(\d{4})(?:\D+(\d{4}|present))?\)', t) or re.search(r' from (\d{4})(?:\D+(\d{4}))?', t)
    if m: return int(m[1]), 9999 if not m[2] or m[2] == 'present' else int(m[2])
    m = re.search(r' to (\d{4})$', t); return (0, int(m[1])) if m else None
year = lambda h: int(m[0]) if (m := re.search(r'1[89]\d\d|20\d\d', h)) else None
def story(r, old):
    """The team's own history article when it says more than the history section of its main page. Articles split by period are joined in order."""
    ps = [(t, x) for t, x in pages(r['id'], 'history') if about(r, t)]; whole = [(t, x) for t, x in ps if not span(t)]; part = sorted(((span(t), t, x) for t, x in ps if span(t)), key=lambda z: z[0]); was = [c for c in old['chapters'] if not c.get('x')]
    got = []
    for t, x in whole: got.append((chapters(x), [t]))
    if part:
        n = len(part); cs = []; a, b = part[0][0][0], part[-1][0][1]
        for (_, t, x) in part: cs += chapters(x, 32000 // n, max(6, 40 // n))
        early, late = [c for c in was if year(c['h']) and year(c['h']) < a - 1], [c for c in was if year(c['h']) and year(c['h']) >= b]
        got.append((early + cs + late, [t for _, t, _ in part]))
    best, src = was, old.get('from')
    for c, t in got:
        if len(c) >= 3 and size(c) > size(best) * 1.15: best, src = c, t
    if size(best) < 9000:                   # the history sits under other headings: "Formula One", "Constructor", "Rivalries"
        c = [c for c in chapters(raw(r['wiki']), 26000, 30) if not off(c['h'], c['h'])]
        if size(c) > size(best) * 1.3: best, src = c, None
    seen = {}
    for c in best:
        h = re.sub(r', part \d+$', '', c['h']); seen[h] = seen.get(h, 0) + 1; c['h'] = h if seen[h] == 1 else h + ', part %d' % seen[h]
    out = dict(intro=old['intro'], chapters=best)
    if src: out['from'] = src
    return out
def facts():
    out = {}
    for l in open(os.path.join(wiki.HERE, 'facts.txt'), encoding='utf8'):
        if l.strip() and l[0] != '#': i, q, a, o, w = (x.strip() for x in l.split(' | ')); out.setdefault(i, []).append(dict(q=q, a=a, o=[x.strip() for x in o.split(';')], w=w))
    return out
def whole(x):
    # drops the odd sentence that lost its last word along with a template, and tidies "the World Championship in."
    x = re.sub(r'(?<=[a-z]{4}) in\.(?=$|\s+[A-Z])', lambda m: '.' if re.search(r'[A-Z][a-z]+$', x[:m.start()]) else m[0], x)
    return re.sub(r'(?:(?<=[.!?] )|^)[^.!?]*\b(?:and|an?|the|from|between|against)\.(?=\s|$)\s*', '', x).strip()
def one(r):
    import books, build
    p = os.path.join(build.OUT, 't', r['id'] + '.json'); t = json.load(open(p, encoding='utf8')); was = size(t['story']['chapters'])
    t['story'] = story(r, t['story']); t['story']['chapters'] = [c for c in ({**c, 'p': [y for y in map(whole, c['p']) if y]} for c in t['story']['chapters']) if c['p']]; books.add(r, t); t['facts'] = facts().get(r['id'], []); json.dump(build.dashes(t), open(p, 'w', encoding='utf8'), ensure_ascii=False, separators=(',', ':'))
    return r['id'], was, size(t['story']['chapters']), len(t.get('lists', [])), len(t.get('draft', [])), len(t.get('captains', [])), os.path.getsize(p) // 1024
if __name__ == '__main__':
    from concurrent.futures import ProcessPoolExecutor
    want = set(sys.argv[1:])
    with ProcessPoolExecutor(6) as ex: z = list(ex.map(one, [r for r in wiki.registry() if not want or r['id'] in want], chunksize=2))
    if want: print(*z, sep='\n')
    print('teams', len(z), 'story characters', sum(a[1] for a in z), 'to', sum(a[2] for a in z), 'lists', sum(a[3] for a in z), 'on', sum(a[3] > 0 for a in z), 'teams, picks', sum(a[4] for a in z), 'captains', sum(a[5] for a in z), 'largest KB', max((a[6], a[0]) for a in z))
