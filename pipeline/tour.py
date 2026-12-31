"""Tennis: every singles final a player reached and how far they got at each major, from their career statistics page. books.py adds it to the player's file."""
import json, os, re
import wiki, deeper as D, books as B, wseasons as W
BIG = {'australian': 'Australian Open', 'french': 'French Open', 'wimbledon': 'Wimbledon', 'championships': 'Wimbledon', 'us': 'US Open', 'u s': 'US Open'}
ROUND = {'W': 'Champion', 'F': 'Final', 'SF': 'Semi-final', 'QF': 'Quarter-final', '4R': 'Fourth round', '3R': 'Third round', '2R': 'Second round', '1R': 'First round'}
ALIAS = {'Billie-Jean Moffitt': 'Billie Jean King', 'Billie Jean Moffitt': 'Billie Jean King', 'Helga Schultze': 'Helga Masthoff', 'Kerry Harris': 'Kerry Melville', 'Kerry Reid': 'Kerry Melville', 'Kerry Melville Reid': 'Kerry Melville', 'Anders Järryd': 'Anders Jarryd', 'Françoise Durr': 'Françoise Dürr', 'Margaret Smith': 'Margaret Court', 'Margaret Smith Court': 'Margaret Court'}
def major(s):
    n = D.norm(re.sub(r'\(.*?\)', '', s)); n = re.sub(r'^(?:the )', '', n)
    return next((v for k, v in BIG.items() if re.match(k + r'\b(?: open| wimbledon| championships?(?: wimbledon)?| national championships)?$', n)), None)
def score(s):
    s = re.sub(r'\((\d+)-(\d+)\)', '', s.replace('\u2013', '-')); return re.sub(r'\s+', ' ', re.sub(r'\s*,\s*', ', ', s)).strip(' ,')[:60]
def event(s):
    s = re.sub(r'\s*\(\d+(?:st|nd|rd|th)?\)', '', s).strip(' ,'); s = re.sub(r'\s*\((?:i|I)\)$', '', s); return re.sub(r'\s+', ' ', s)
def finals(r):
    out = {}; slam = set()
    for page, x in D.pages(r['id'], 'records'):
        if 'career statistics' not in page: continue
        for path, cap, rows in W.grids(B.prep(x)):
            h = ' '.join(path + [cap]).lower()
            if re.search(r'mixed|doubles|exhibition|junior|itf|challenger|team|davis|hopman|laver cup|fed cup|king cup|participat|united cup|futures|125|pro slam', ' '.join(path[-2:]).lower()) and not re.search('singles', path[-1].lower()) or path[-2:] == ['Tournament finals', 'Singles'] or re.search(r'other professional|unofficial|invitational event|challenger|\bitf\b|futures|junior|exhibition|125|participat|hopman|davis|world team', h): continue
            try: over, hd, rs = B.body(rows)
            except (IndexError, ValueError): continue
            RS, Y, E, SU, O, SC, P = (B.at(hd, p) for p in (r'result|outcome|w/l', r'date|year', r'tournament|championship|event', r'surface', r'opponents?(?: in .*)?$', r'score', r'partner'))
            if None in (Y, E, O) or P is not None: continue
            wins = RS is None and re.search(r'title|won', h)
            if RS is None and not wins: continue
            for c in rs:
                c = c + [''] * (len(hd) - len(c)); y = re.search(B.YR, B.f(c[Y])); o = B.who(c[O]); e = event(B.f(c[E])); res = B.f(c[RS]).lower() if RS is not None else 'win'
                if not y or not o or len(e) < 3 or not re.match(r'win|won|loss|lost|w$|l$|runner|gold|silver|champ', res): continue
                m = major(e); e = m or e; real = bool(re.search(r'grand slam|major', h)) and not re.search(r'pro slam|pro major', h); w = 1 if re.match(r'w|gold|champ', res) else 0; sf = re.sub(r'\s*\(i\)| court.*', '', B.f(c[SU])).strip().title() if SU is not None else ''; mo = re.search(r'\b(' + '|'.join(z[:3] for z in B.MO) + r')', B.f(c[Y]))
                v = [int(y[0]), e.split(', ')[0] if not m else e, w, o, score(B.f(c[SC])) if SC is not None else '', sf if sf in ('Clay', 'Grass', 'Hard', 'Carpet', 'Wood') else '', ([z[:3] for z in B.MO].index(mo[1]) + 1) if mo else 0]
                pal = out.setdefault((v[0], D.norm(o).split()[-1]), []); flat = lambda z: re.sub(r'\D', '', z[4]); twin = next((z for z in pal if z[2] == w and (z[1] == v[1] or flat(z) == flat(v) and flat(v) or not (major(z[1]) or major(v[1])) and D.norm(z[1]).split()[0] == D.norm(v[1]).split()[0]) and not (z[6] and v[6] and z[6] != v[6])), None)
                if real and m: slam.add((v[0], m, v[2]))
                if not twin: pal.append(v); continue
                if m: twin[1] = m
                if len(v[4]) > len(twin[4]): twin[4] = v[4]
                twin[5] = twin[5] or v[5]; twin[6] = twin[6] or v[6]
    # a "US" or "French" title that the page's own table of majors does not list was some other tournament
    got = sorted((v for l in out.values() for v in l if not (slam and v[1] in BIG.values() and (v[0], v[1], v[2]) not in slam)), key=lambda v: (v[0], v[6]))
    # one person, one name: "Chris Evert-Lloyd" and "Chris Evert" are the same opponent
    n = {}; [n.__setitem__(v[3], n.get(v[3], 0) + 1) for v in got]
    def one(x):
        w = D.norm(x).split(); same = [z for z in n if D.norm(z).split()[:2] == w[:2]]; return ALIAS.get(x) or (max(same, key=lambda z: (n[z], -len(z))) if len(w) > 1 else x)
    for v in got: v[3] = one(v[3])
    return got
def slams(r):
    """{major: [[year, round]]} from the singles performance timeline."""
    best = {}
    for page, x in D.pages(r['id'], 'records'):
        for path, cap, rows in W.grids(B.prep(x)):
            if re.search(r'doubles', ' '.join(path[-1:] + [cap]), re.I): continue
            for q, (c0, _) in enumerate(rows[:4]):
                ys = {i: int(m[0]) for i, c in enumerate(c0) for z in [re.sub(r"^['’](\d\d)$", r'19\1', B.f(c))] for m in [re.fullmatch(B.YR, z[:4]) if len(z) in (4, 7) else None] if m}
                if len(ys) > 4: break
            else: continue
            got = {}
            for c, _ in rows[q + 1:]:
                m = major(B.f(c[0])) if c else None
                if not m or m in got: continue
                l = [[y, ROUND[z]] for i, y in ys.items() if i < len(c) for z in [re.sub(r'[^A-Z0-9]', '', B.f(c[i]).upper())] if z in ROUND]; per = {}; [per.setdefault(y, set()).add(z) for y, z in l]; got[m] = [[y, min(z)] for y, z in sorted(per.items()) if len(z) == 1]     # 1977 had two Australian Opens
            if len(got) >= 3 and sum(map(len, got.values())) > sum(map(len, best.values())): best = got
    return {k: v for k, v in best.items() if len(v) > 1}
def add(r, t):
    """Finals, majors, two boards and a season by season file for the games built on numbers."""
    f, m = finals(r), slams(r)
    if m: t['slams'] = m
    if len(f) < 5: return t
    t['tour'] = f; opp, cup = {}, {}
    for y, e, w, o, s, sf, mo in f:
        a = opp.setdefault(D.norm(o).split()[-1] + D.norm(o)[0], dict(n=o, v=[0, 0], f=y, t=y)); a['v'][0] += 1; a['v'][1] += w; a['t'] = y; a['f'] = min(a['f'], y)
        b = cup.setdefault(D.norm(e), dict(n=e, v=[0, 0], f=y, t=y)); b['v'][0] += w; b['v'][1] += 1; b['t'] = y
    top = lambda d: sorted(d.values(), key=lambda x: (-x['v'][0], -x['v'][1], x['f']))[:60]; t['boards'] = [b for b in t['boards'] if b['id'] not in ('met', 'cups')]
    if len(opp) >= 5: t['boards'].append(dict(id='met', n='Opponents in finals', cols=[dict(k='m', n='Finals', u='finals'), dict(k='w', n='Beaten', u='wins')], rows=top(opp)))
    if len(cup) >= 5: t['boards'].append(dict(id='cups', n='Tournaments', what=1, cols=[dict(k='c', n='Titles', u='titles'), dict(k='m', n='Finals', u='finals')], rows=[x for x in top(cup) if x['v'][0]]))
    ys = {}
    for v in f:
        a = ys.setdefault(str(v[0]), [0] * 7); a[1] += v[2]; a[2] += 1; k = {'Hard': 3, 'Clay': 4, 'Grass': 5}.get(v[5])
        if v[2] and k: a[k] += 1
        if v[2] and v[1] in BIG.values(): a[6] += 1
    if len(ys) >= 4:
        C = lambda k, n, u: dict(k=k, n=n, u=u)
        json.dump(dict(k='tennis', n=[r['name']], p=[''], y={y: y for y in ys}, sets=[dict(n='Season', cols=[C('ti', 'Titles', 'titles'), C('fi', 'Finals', 'finals'), C('th', 'Hard court titles', 'hard court titles'), C('tc', 'Clay titles', 'clay titles'), C('tg', 'Grass titles', 'grass titles'), C('tm', 'Majors', 'majors')], y={y: [a] for y, a in ys.items()})]), open(os.path.join(wiki.HERE, '..', 'public', 'data', 'p', r['id'] + '.json'), 'w', encoding='utf8'), ensure_ascii=False, separators=(',', ':'))
    return t
if __name__ == '__main__':
    for r in wiki.registry():
        if r['league'] == 'tennis': f, s = finals(r), slams(r); print(r['id'], len(f), 'finals', sum(v[2] for v in f), 'won', sum(1 for v in f if v[1] in BIG.values()), 'majors', {k[:3]: (len(v), sum(z[1] == 'Champion' for z in v)) for k, v in s.items()}, f[len(f) // 2] if f else '')
