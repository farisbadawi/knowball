"""Season files: every game, the lineup, who scored, and what each player did. Run after build.py: python3 seasons.py [team ids]
public/data/g/<team>.json      one line per season, enough to draw the timeline and ask questions about it
public/data/g/<team>.<n>.json  the seasons themselves, a few to a file"""
import collections, json, os, re, sys, time, tables as T, wiki
OUT = os.path.join(wiki.HERE, '..', 'public', 'data')
RAW = os.path.join(wiki.CACHE, 'raw')
C = lambda k, n, u: dict(k=k, n=n, u=u)

# People listed under more than one name in the sources.
SAME = {'Akeem Olajuwon': 'Hakeem Olajuwon', 'Lew Alcindor': 'Kareem Abdul-Jabbar', 'Chris Jackson': 'Mahmoud Abdul-Rauf', 'Lloyd Free': 'World B. Free', 'Enes Kanter': 'Enes Freedom', 'Enes Kanter Freedom': 'Enes Freedom', 'Ron Artest': 'Metta World Peace', 'Metta Sandiford-Artest': 'Metta World Peace', 'Nene Hilario': 'Nene', 'Maybyner Hilario': 'Nene', 'Walt Hazzard': 'Mahdi Abdul-Rahman', 'Keith Wilkes': 'Jamaal Wilkes'}
class Season:
    """One team, one season. People, opponents and competitions are stored once and pointed at by number."""
    def __init__(s, y, n): s.y, s.n, s.c, s.o, s.p, s.g, s.st, s.st2, s.x, s._p = y, n, [], [], [], [], {}, {}, {}, {}
    def at(s, l, v):
        if v not in l: l.append(v)
        return l.index(v)
    def who(s, key, name, pos='', no=0):
        name = re.sub(r'^([A-Z])\. ?([A-Z])\.? (?=[A-Z])', r'\1.\2. ', name)
        name = SAME.get(name, name); key = T.key(name) if name in SAME.values() else key
        i = s._p.get(key)
        if i is None: i = s._p[key] = len(s.p); s.p.append([name, pos, no])
        else:
            if pos and not s.p[i][1]: s.p[i][1] = pos
            if no and not s.p[i][2]: s.p[i][2] = no
        return i
    def stat(s, comp, i, vals, two=False):
        t = (s.st2 if two else s.st).setdefault(s.at(s.c, comp), {}); a = t.setdefault(i, [0] * len(vals))
        for k, v in enumerate(vals): a[k] += v or 0
    def game(s, date, comp, rnd, opp, at, us, them, /, **x):
        x = {k: v for k, v in x.items() if v is not None and v != '' and v != []}
        g = [date, s.at(s.c, comp), rnd or '', s.at(s.o, opp), at, us, them]
        if x: g.append(x)
        s.g.append(g); return g
    def dump(s, big):
        s.g.sort(key=lambda g: g[0]); d = dict(n=s.n, c=s.c, o=s.o, p=s.p, g=s.g, **s.x)
        for n, st in (('st', s.st), ('st2', s.st2)):
            if st: d[n] = {str(c): sorted(([i] + [round(v, 1) if isinstance(v, float) else v for v in a] for i, a in t.items()), key=lambda r: [-((r[1 + k] if len(r) > 1 + k else 0) or 0) for k in big] if n == 'st' else -(r[1] or 0)) for c, t in st.items()}
        return d

def res(g):
    """Win, draw or loss. A cup tie settled on penalties still counts as a draw, as it does in the record books."""
    r = (g[7] if len(g) > 7 else {}).get('r')
    return r or ('W' if g[5] > g[6] else 'L' if g[5] < g[6] else 'D')

def summary(s, main, tops, only=False):
    """The line for the timeline. main(comp) says which competitions make up the record."""
    gs = [g for g in s.g if main(s.c[g[1]]) and g[5] is not None]; r = collections.Counter(res(g) for g in gs); out = dict(y=s.y, n=s.n, w=r['W'], d=r['D'], l=r['L'])
    if r['O']: out['o'] = r['O']
    if gs and all(isinstance(g[k], int) for g in gs for k in (5, 6)): out.update(gf=sum(g[5] for g in gs), ga=sum(g[6] for g in gs))
    h = ''.join(k for k, ok in (('l', sum(1 for g in s.g if len(g) > 7 and g[7].get('l')) >= 1), ('p', bool(s.st)), ('r', bool(s.x.get('r'))), ('s', any(len(g) > 7 and g[7].get('s') for g in s.g)), ('g', len(s.g) > 4)) if ok)
    if h: out['h'] = h
    tot = collections.defaultdict(lambda: [0] * 12); part = getattr(s, 'part', False)      # some cups are missing from the player table, so only the league counts are complete
    for c, t in s.st.items():
        for i, a in t.items() if not (only or part) or main(s.c[c]) else ():
            for k, v in enumerate(a): tot[i][k] += v or 0
    best = []; rate = getattr(s, 'rate', False)
    for k in tops:
        most = max((v[0] for v in tot.values()), default=0); l = sorted(((v[k], i) for i, v in tot.items() if not (rate and k > 6) or v[0] >= most / 2), key=lambda x: -x[0])      # an average only counts for someone who played half the games
        if l and l[0][0] > 0 and (len(l) < 2 or l[0][0] > l[1][0]): best.append([k, s.p[l[0][1]][0], round(l[0][0], 1) if isinstance(l[0][0], float) else l[0][0]])
    if best: out['t'] = best
    if best and part: out['lo'] = 1
    return out

def write(tid, kind, cols, seasons, main, tops, big, extra=None, src=(), limit=95000, **more):
    """Pack the seasons into files small enough to load at once."""
    os.makedirs(OUT + '/g', exist_ok=True); rows, chunk, size, n = [], {}, 0, 0
    ready = {id(s): json.dumps(tidy(s.dump(big)), ensure_ascii=False, separators=(',', ':')) for s in seasons if s.g or s.st}      # before anything old is removed, in case it fails
    for f in os.listdir(OUT + '/g'):
        if f == tid + '.json' or re.match(re.escape(tid) + r'\.\d+\.json$', f): os.remove(os.path.join(OUT, 'g', f))
    def flush():
        nonlocal chunk, size, n
        if chunk: open(os.path.join(OUT, 'g', '%s.%d.json' % (tid, n)), 'w', encoding='utf8').write('{' + ','.join('"%s":%s' % kv for kv in chunk.items()) + '}'); n += 1; chunk, size = {}, 0
    for s in sorted(seasons, key=lambda s: s.y):
        if not s.g and not s.st: continue
        t = ready[id(s)]
        if size and size + len(t) > limit: flush()
        row = summary(s, main, tops, kind != 'football'); row.update((extra or {}).get(s.y, {})); row['f'] = n; rows.append(tidy(row)); chunk[s.y] = t; size += len(t)
    flush(); mates(tid, seasons); numbers(tid, kind, cols, more.get('cols2'), seasons, main)
    if rows: json.dump(dict(k=kind, cols=cols, s=rows, src=list(src), **more), open(os.path.join(OUT, 'g', tid + '.json'), 'w', encoding='utf8'), ensure_ascii=False, separators=(',', ':'))
    return len(rows), sum(len(s.g) for s in seasons)
def mates(tid, seasons):
    """public/data/m/<team>.json: every season's players, with the names stored once."""
    ys, at, first = {}, {}, {}      # one spelling for each person: B.J. and B. J. are the same man
    for s in sorted(seasons, key=lambda s: s.y):
        on = {i for t in s.st.values() for i, v in t.items() if (v[0] or 0) > 0 or any(v[1:])} | {i for t in s.st2.values() for i in t} | {i for g in s.g if len(g) > 7 for k in ('l', 'b') for i in g[7].get(k) or []} | set(s.x.get('r') or ())
        on = {s.p[i][0] for i in on if s.p[i][0] and s.p[i][0] != '?'}
        if len(on) < 8: continue
        ys[s.y] = [s.n, *sorted({at.setdefault(first.setdefault(T.key(n) or n, n), len(at)) for n in sorted(on)})]
    f = os.path.join(OUT, 'm', tid + '.json'); os.makedirs(os.path.dirname(f), exist_ok=True)
    if len(ys) >= 6: json.dump(dict(n=list(at), y=ys), open(f, 'w', encoding='utf8'), ensure_ascii=False, separators=(',', ':'))
    elif os.path.exists(f): os.remove(f)
EURO = re.compile(r"Champions League|European Cup|Europa|UEFA Cup|Cup Winners|Fairs Cup|Conference League|Libertadores|Sudamericana|CAF |AFC |CONCACAF|Champions Cup")
def numbers(tid, kind, cols, cols2, seasons, main):
    """public/data/p/<team>.json: each player's numbers season by season, for the games built on statistics."""
    po = lambda c: c == 'Playoffs'; notpo = lambda c: c != 'Playoffs'
    plan = {'football': [('League', 'st', main), ('Europe', 'st', EURO.search)], 'nation': [('Internationals', 'st', bool)], 'cricket': [(n, 'st', lambda c, n=n: c == n) for n in ('Test matches', 'One-day internationals', 'Twenty20 internationals')], 'racing': [('Races', 'st', bool)],
            'basketball': [('Regular season', 'st', notpo), ('Playoffs', 'st', po)], 'american-football': [('Regular season', 'st', notpo), ('Playoffs', 'st', po)], 'hockey': [('Skaters', 'st', notpo), ('Goalkeepers', 'st2', notpo), ('Playoffs', 'st', po)], 'baseball': [('Hitters', 'st', notpo), ('Pitchers', 'st2', notpo)]}.get(kind, [])
    skip = {'min', 'rc', 'ab', 'ip', 'er', 'ga', 'pim'}; at, names, pos, sets, yr = {}, [], [], [], {}
    for n, src, ok in plan:
        cs = (cols2 if src == 'st2' else cols) or []; keep = [k for k, c in enumerate(cs) if c['k'] not in skip and (kind != 'nation' or c['k'] == 'g')]; ys = {}      # caps are only partly on file for nations, goals are complete
        ab = [next((k for k, c in enumerate(cs) if c['k'] == x), None) for x in ('h', 'ab')] if n == 'Hitters' else None
        for s in seasons:
            tot = {}
            for ci, t in getattr(s, src).items():
                if not ok(s.c[ci]): continue
                for i, v in t.items():
                    a = tot.setdefault(i, [None] * len(cs))
                    for k, x in enumerate(v[:len(cs)]):
                        if x is not None: a[k] = (a[k] or 0) + x
            rows = []
            for i, a in tot.items():
                who = s.p[i][0]
                if not who or who == '?' or not any(a[k] for k in keep): continue
                key = T.key(who) or who
                if key not in at: at[key] = len(names); names.append(who); pos.append(s.p[i][1] or '')
                elif not pos[at[key]] and s.p[i][1]: pos[at[key]] = s.p[i][1]
                if kind == 'basketball' and a[0]:
                    for j, k in ((7, 1), (8, 2), (9, 3)):
                        if a[k] is not None and a[1] is not None: a[j] = round(a[k] / a[0], 1)
                row = [at[key]] + [round(a[k], 1) if isinstance(a[k], float) else a[k] for k in keep]
                if ab: row.append(round(a[ab[0]] / a[ab[1]], 3) if (a[ab[1]] or 0) >= 200 else None)
                rows.append(row)
            if rows: ys[s.y] = rows; yr[s.y] = s.n
        if ys: sets.append(dict(n=n, cols=[cs[k] for k in keep] + ([C('avg', 'Batting average', 'batting average')] if ab else []), y=ys))
    f = os.path.join(OUT, 'p', tid + '.json'); os.makedirs(os.path.dirname(f), exist_ok=True)
    if len(yr) >= 4: json.dump(tidy(dict(k=kind, n=names, p=pos, y=yr, sets=sets)), open(f, 'w', encoding='utf8'), ensure_ascii=False, separators=(',', ':'))
    elif os.path.exists(f): os.remove(f)
def run(tid):
    """The longest unbroken run of years with a proper squad on file. Naming who was not there needs one."""
    f = os.path.join(OUT, 'm', tid + '.json')
    if not os.path.exists(f): return None
    y = {int(k): len(v) - 1 for k, v in json.load(open(f, encoding='utf8'))['y'].items()}; mid = sorted(y.values())[len(y) // 2]; best = n = 0
    for k in range(min(y), max(y) + 1): n = n + 1 if y.get(k, 0) >= mid * .6 else 0; best = max(best, n)
    return best
def linked(tid):
    """Whether two regulars who never met can be joined through one teammate."""
    ys = [set(v[1:]) for v in json.load(open(os.path.join(OUT, 'm', tid + '.json'), encoding='utf8'))['y'].values()]; n = collections.Counter(i for y in ys for i in y); big = [i for i, k in n.most_common(140) if k >= 3]; near = {i: set().union(*(y for y in ys if i in y)) for i in n}
    return any(b not in near[a] and near[a] & near[b] for a in big for b in big)
def tidy(o):
    """No long dashes anywhere, and no empty values."""
    if isinstance(o, str): return re.sub(r'\s*\u2014\s*', ', ', o).replace('\u2013', '-').replace('\u2212', '-').replace('\xa0', ' ')
    if isinstance(o, (list, tuple)): return [tidy(x) for x in o]
    if isinstance(o, dict): return {str(k): tidy(v) for k, v in o.items() if v is not None}
    return int(o) if isinstance(o, float) and o == int(o) else o
split = lambda y: '%d/%02d' % (y, (y + 1) % 100)
def won(tid, shift):
    """Trophies by season, from the team file. shift(name, year) turns the year in the record books into our season."""
    out = collections.defaultdict(list)
    for h in json.load(open(os.path.join(OUT, 't', tid + '.json'), encoding='utf8'))['honours']:
        for y in h.get('y') or []: out[shift(h['n'], y)].append(h['n'])
    return out

if __name__ == '__main__':
    import games_fb, games_us, games_rest
    only = set(sys.argv[1:]); R = [r for r in wiki.registry() if not only or r['id'] in only or r['league'] in only]; t0 = time.time(); bad = []
    make = {'football-clubs': games_fb.club, 'football-nations': games_rest.nation, 'nba': games_us.nba, 'nfl': games_us.nfl, 'nhl': games_us.nhl, 'mlb': games_us.mlb, 'cricket': games_rest.cricket, 'f1': games_rest.f1, 'rugby': games_rest.rugby}
    from concurrent.futures import ProcessPoolExecutor
    by = collections.defaultdict(list)
    for r in R:
        if r['league'] in make: by[r['league']].append(r)
    with ProcessPoolExecutor(5) as ex:
        for lg, out in ex.map(games_fb.run, [(make[k].__module__, make[k].__name__, l) for k, l in by.items()]):
            for i, a in out: print(lg, i, a) if isinstance(a, str) or 'v' in sys.argv else None; bad += [i] if isinstance(a, str) else []
            print(lg, len(out), 'teams', sum(a[0] for _, a in out if not isinstance(a, str)), 'seasons', sum(a[1] for _, a in out if not isinstance(a, str)), 'games', round(time.time() - t0), 's', flush=True)
    print('failed', bad)
    # tell the app which teams have seasons, how many games, and what is in them (l line-ups, p players, s scorers, g games, n scores that are numbers)
    p = os.path.join(OUT, 'index.json'); ix = json.load(open(p, encoding='utf8'))
    for t in ix['teams']:
        f = os.path.join(OUT, 'g', t['id'] + '.json'); t.pop('gs', None)
        t.pop('sq', None); T_ = json.load(open(os.path.join(OUT, 't', t['id'] + '.json'), encoding='utf8'))
        if len({str(q.get('no')) for q in T_.get('squad') or [] if q.get('no') not in (None, '')}) >= 8: t['sq'] = 1
        if not os.path.exists(f): continue
        b = json.load(open(f, encoding='utf8')); n = 0; num = 0
        for k in {x['f'] for x in b['s']}:
            for y in json.load(open(os.path.join(OUT, 'g', '%s.%d.json' % (t['id'], k)), encoding='utf8')).values(): n += len(y['g']); num += sum(1 for g in y['g'] if isinstance(g[5], int) and isinstance(g[6], int))
        t['gs'] = [len(b['s']), n, ''.join(sorted(set(''.join(x.get('h', '') for x in b['s'])))) + ('n' if num > 40 else '') + ('v' if os.path.exists(os.path.join(OUT, 'p', t['id'] + '.json')) else '') + ('' if run(t['id']) is None else ('m' if linked(t['id']) else '') + ('i' if run(t['id']) > 11 else ''))]
    json.dump(ix, open(p, 'w', encoding='utf8'), ensure_ascii=False, separators=(',', ':')); print('games in all', sum(t.get('gs', [0, 0])[1] for t in ix['teams']))
