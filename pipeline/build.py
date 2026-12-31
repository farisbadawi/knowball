"""Assemble every file the site reads. Run after sources.sh, facts.py and fetch.py. Handwritten questions live in facts.txt."""
import collections, json, os, re, sys, time
from concurrent.futures import ProcessPoolExecutor
import wiki, tables as T, us, world, packs, nba as nbaros, deeper, books
OUT = os.path.join(wiki.HERE, '..', 'public', 'data'); WD = json.load(open(os.path.join(wiki.CACHE, 'wikidata.json')))
SPORT = {'football-clubs': 'football', 'football-nations': 'football', 'nba': 'basketball', 'nfl': 'american-football', 'mlb': 'baseball', 'nhl': 'hockey', 'f1': 'f1', 'tennis': 'tennis', 'cricket': 'cricket', 'rugby': 'rugby'}
SHAPE = {'football-clubs': 'tee', 'football-nations': 'tee', 'nba': 'singlet', 'nfl': 'gridiron', 'mlb': 'button', 'nhl': 'sweater', 'f1': 'suit', 'tennis': 'polo', 'cricket': 'polo', 'rugby': 'rugby'}
FN = {'football-clubs': world.club, 'football-nations': world.nation, 'nba': us.nba, 'nfl': us.nfl, 'mlb': us.mlb, 'nhl': us.nhl, 'f1': us.f1, 'tennis': world.tennis, 'cricket': world.cricket, 'rugby': world.rugby}
VENUEFIX = {'philadelphia-76ers': ('Xfinity Mobile Arena', None), 'philadelphia-flyers': ('Xfinity Mobile Arena', None)}
WANT = re.compile(r'histor|origin|found|early|era\b|years|\d{4}|dynasty|beginn|career|golden|rise|decline|professional', re.I)
SKIP = re.compile(r'colou?r|kit|crest|badge|logo|uniform|support|fans|mascot|sponsor|owner|financ|stadi|arena|ground|rival|player|squad|roster|record|statist|honou?r|coach|manager|staff|media|broadcast|academy|reserve|women|popular|personal|in media|equipment|endors|note|reference|see also|legacy|philanth|business|controvers|playing style|political', re.I)
def story(r):
    """The history section of the Wikipedia article, cut to whole paragraphs. CC BY-SA, credited on the page."""
    p = wiki.path('wt', r['wiki']); text = open(p, encoding='utf8').read(); ps = T.plain(text)
    intro = [t for s, t, b in ps if s == '' and not b][:3]
    out, cur, inside, n = [], None, False, 0
    for s, t, broken in ps:
        if s == '': continue
        lv, h, top = s; inside = bool(WANT.search(top)) and not SKIP.search(top)
        if not inside or (lv > 2 and SKIP.search(h) and not re.search(r'\d{4}|era', h)): continue
        if broken or len(t) < 120: continue
        h = re.sub(r'\[\[(?:[^|\]]*\|)?([^\]]*)\]\]', r'\1', h).strip(' :;,-\u2013')
        if cur is None or cur['h'] != h: cur = {'h': h, 'p': []}; out.append(cur)
        if len(cur['p']) < 3 and n < 16000: cur['p'].append(t if len(t) < 950 else ' '.join(cutto(T.sentences(t), 900))); n += len(cur['p'][-1])
    out = [c for c in out if c['p']]
    return dict(intro=intro, chapters=out[:26])
def cutto(ss, n):
    out, k = [], 0
    for s in ss:
        if k + len(s) > n and out: break
        out.append(s); k += len(s)
    return out
def venue(r):
    w = WD.get(r['id']) or {}; v = w.get('venues') or {}
    best = max(v.items(), key=lambda kv: (bool(kv[1]['cap']), int(kv[1]['op'] or 0) if (kv[1]['op'] or '').isdigit() else 0, float(kv[1]['cap'] or 0)), default=None)
    text = open(wiki.path('wt', r['wiki']), encoding='utf8').read(); ib = us.infobox(text, 'ground', 'stadium', 'arena', 'ballpark'); nm = re.search(r'\[\[(?:[^|\]]*\|)?([^\]]+)\]\]', ib or ''); wn = T.name(nm.group(1)) if nm else None
    if wn and v and wn in v: best = (wn, v[wn])
    if best and wn and best[0] != wn and r['league'] in ('football-clubs', 'nba', 'nfl', 'mlb', 'nhl'): return dict(name=wn, ll=ll(best[1]['co']) )
    if not best: return dict(name=wn) if wn else None
    d = dict(name=best[0]); 
    if best[1]['cap']: d['cap'] = int(float(best[1]['cap']))
    if best[1]['op']: d['op'] = int(best[1]['op'])
    if best[1]['co']: d['ll'] = ll(best[1]['co'])
    return d
def ll(s):
    m = re.match(r'Point\(([-\d.]+) ([-\d.]+)\)', s or ''); return [round(float(m.group(2)), 4), round(float(m.group(1)), 4)] if m else None
def founded(r):
    text = open(wiki.path('wt', r['wiki']), encoding='utf8').read(); y = re.search(r'(1[89]\d\d|20\d\d)', re.sub(r'<ref.*?</ref>', '', us.infobox(text, 'founded', 'found', 'established', 'formation'), flags=re.S)); f = [int(x) for x in (WD.get(r['id']) or {}).get('founded', []) if x.isdigit()]
    if y: return int(y.group(1))
    return min(f) if f else None
def nick(r):
    text = open(wiki.path('wt', r['wiki']), encoding='utf8').read(); ib = us.infobox(text, 'nickname', 'nicknames'); xs = []
    if ib:
        ib = re.sub(r'<ref.*?</ref>|<ref[^>]*/>|<!--.*?-->|\{\{efn.*?\}\}', '', ib, flags=re.S); ib = re.sub(r'\{\{(?:lang|nowrap|langx|transl(?:iteration)?)\|(?:[a-z-]+\|)?([^{}|]*)[^{}]*\}\}', r'\1', ib); ib = re.sub(r'\{\{(?:hlist|unbulleted list|plainlist|ubl|flatlist)\|?', '*', ib, flags=re.I).replace('}}', '')
        import html as H
        ib = re.sub(r"''|<(?!br)[^>]+>", '', re.sub(r'\[\[(?:[^|\]]*\|)?([^\]]+)\]\]', r'\1', H.unescape(ib))); ib = re.sub(r'\([^()]*\)', '', re.sub(r'\([^()]*\)', '', ib)); ib = re.sub(r'\([^*\n]*', '', ib)
        for x in re.split(r'<br ?/?>|\n?\*|,|;|\|', ib):
            x = re.sub(r"\(.*?\)|'{2,}|<[^>]+>|\[\[(?:[^|\]]*\|)?|\]\]|\"", '', x); x = T.clean(x).strip(' .\u201c\u201d')
            if 3 < len(x) < 34 and re.match(r'^[A-Z]', x) and not re.search(r'[{}=\[\]()#&:]|F\.C\.|supporter|List of|^see |^none|lang', x, re.I): xs.append(x)
    xs = xs or [x for x in (WD.get(r['id']) or {}).get('nick', [])]
    return list(dict.fromkeys(xs))[:4]
def winners(r, b, P):
    """National rugby and cricket articles often leave out the big titles, so take them from the lists of winners."""
    for lid, sp, nm, old in (('cwc', 'cricket', 'World Cup', r'^(ICC |Cricket )*(Men.s )?World Cup$'), ('rwc', 'rugby', 'Rugby World Cup', r'^Rugby World Cup$'), ('six', 'rugby', 'Six Nations', r'Six Nations')):
        ys = sorted(int(x['k']) for l in P.get(sp, []) if l['id'] == lid and SPORT[r['league']] == sp for x in l['rows'] if x['a'] == r['name'] and x['k'].isdigit())
        if not ys or lid == 'six' and any(re.search(old, h['n']) for h in b['honours']): continue
        b['honours'] = [{'n': nm, 'c': len(ys), 'y': ys}] + [h for h in b['honours'] if not re.search(old, h['n'])]
def tidy(h):
    """Keep trophy years only when they agree with the stated count."""
    out = []
    for x in h:
        ys = sorted(set(x['y'])); c = x.get('c') or len(ys)
        if not c or re.search(r'silver medal|bronze|gold medal|runners|^total$|of the year|award|laureus|centenary|friendly|multi-sport|ODI Championship|sixes', x['n'], re.I) and 'Stanley' not in x['n']: continue
        if abs(c - len(ys)) > max(1, c * .1): continue
        e = {'n': re.sub(r'^(\d+px )', '', x['n']), 'c': c}
        if len(ys) == c: e['y'] = ys if not x.get('who') else x['y']
        for k in ('who', 'note'):
            if x.get(k): e[k] = x[k]
        out.append(e)
    return out
def one(r):
    try: d = FN[r['league']](r)
    except Exception as e:
        import traceback; return r['id'], None, traceback.format_exc()[-400:]
    body = dict(id=r['id'], name=r['name'], short=r['short'], sport=SPORT[r['league']], league=r['league'], group=r['group'], city=r['city'], country=r['country'], wiki=r['wiki'], kind=d.pop('kind', 'team'))
    if r['league'] not in ('tennis',) and body['kind'] == 'team':
        info = dict(founded=founded(r), nick=nick(r), venue=venue(r)); body['info'] = {k: v for k, v in info.items() if v}
    d['honours'] = tidy(d.get('honours', [])); body.update(d); body['story'] = deeper.story(r, story(r))
    books.add(r, body)
    for k in ('bosses', 'captains'):
        if body.get(k): body[k] = [b for b in body[k] if '/' not in b['n'] and len(b['n']) > 3 and not re.search(r'committee|vacant|caretaker', b['n'], re.I) and (b.get('f') or 0) <= 2026 and (b.get('t') or 0) <= 2026 and (not b.get('t') or b['t'] >= (b.get('f') or 0))]
    for k in ('squad', 'bosses', 'retired', 'captains', 'draft', 'seasons'):
        if k in body and not body[k]: body.pop(k)
    return r['id'], body, None
def careers(built):
    """Club by club careers for the guess the player games, only for players with a real spread of clubs."""
    out = {}
    d = json.load(open(us.SEED + '/soccer.json')); note = {p['id']: p for p in d['players']}; S = world.stints(); by = collections.defaultdict(list); g = lambda b, k: b[k]['value'] if k in b else None
    keys = [k for k in S['raw'][0]]
    for b in S['raw']:
        by[g(b, 'player').split('/')[-1]].append(b)
    fc = []; tp = {(x['name'], (x['date_of_birth'] or '')[:4]): {'Attack': 'Forward', 'Midfield': 'Midfielder'}.get(x['position'], x['position']) for x in world.tm()['pl'].values() if x['position'] != 'Missing'}
    for pid, bs in by.items():
        p = note.get(pid)
        if not p or p['notability'] < .72: continue
        seen = {}
        for b in bs:
            cid = g(b, 'club').split('/')[-1]; lb = S['lab'].get(cid) or g(b, 'clubLabel'); st = (g(b, 'start') or '')[:4]; en = (g(b, 'end') or '')[:4]
            en = en if en.isdigit() else ''
            if not lb or not st.isdigit() or re.search(r'national|under-|U-?\d\d|Olympic|youth|\bB\b|II\b|Atl[eè]tic B|Castilla|reserve|academy', lb, re.I): continue
            k = (lb, st); a = g(b, 'apps') or g(b, 'matches'); gl = g(b, 'goals')
            if k not in seen: seen[k] = [clubname(T.clean(lb)), int(st), int(en) if en else 0, nn(a), nn(gl)]
        born = int((p.get('birthDate') or '0')[:4]); raw = sorted((x for x in seen.values() if not born or x[1] - born >= 15 and (x[2] or 9999) - born >= 17), key=lambda x: (x[1], x[2] or 9999)); path = []
        for x in raw:
            z = path[-1] if path else None
            if z and z[0] == x[0] and z[2] and x[1] <= z[2] + 1: z[2] = x[2]; z[3] = (z[3] or 0) + (x[3] or 0) or None; z[4] = (z[4] or 0) + (x[4] or 0) or None
            else: path.append(x)
        if 2 <= len(path) <= 14: fc.append(dict(n=p['name'], p=tp.get((p['name'], (p.get('birthDate') or '')[:4])) or {'FW': 'Forward', 'MF': 'Midfielder', 'DF': 'Defender', 'GK': 'Goalkeeper'}.get((p.get('positions') or [''])[0]), c={'Kingdom of the Netherlands': 'Netherlands', 'Kingdom of Denmark': 'Denmark'}.get(p.get('country'), p.get('country')), b=int((p.get('birthDate') or '0')[:4]), q=round(p['notability'], 2), path=path))
    out['football'] = sorted(fc, key=lambda x: -x['q'])[:900]
    out['basketball'] = nbaros.careers(620); reg = {r['id']: r for r in wiki.registry()}
    # NHL: the league's own totals for each player with each franchise. NFL: weekly records since 1999, with the draft filling in earlier starts.
    N = us.nflbase(); team = collections.defaultdict(list); drafted = {}; short = {(r['league'], r['short']): r['name'] for r in reg.values()}
    for r in reg.values():
        if r['league'] != 'nhl': continue
        for kind in ('sk', 'go'):
            for p in us.J('nhl_%s_%d.json' % (kind, us.NHLT[r['short']]))['data']: team[str(p['playerId'])].append([r['name'], int(str(p['firstSeasonForGameType'])[:4]), int(str(p['lastSeasonForGameType'])[4:]), p['gamesPlayed'], None])
    for a, ps in N['span'].items():
        for pid in ps:
            ys = sorted(N['years'][(a, pid)]); runs = [[ys[0], ys[0]]]
            for y in ys[1:]:                                        # a gap spent with another team makes a second spell
                if y - runs[-1][1] > 1 and any(y0 <= y - 1 and y1 >= runs[-1][1] + 1 for b, qs in N['span'].items() if b != a and pid in qs for y0, y1 in [qs[pid]]): runs.append([y, y])
                else: runs[-1][1] = y
            for y0, y1 in runs: team[pid].append([short.get(('nfl', a), a), y0, y1, None, None])
    for a, ds in N['draft'].items():
        for d in ds:
            if d['gsis_id'] and int(d['season']) < 1999: drafted[d['gsis_id']] = (int(d['season']), short.get(('nfl', a)))
    for sp, f, top in (('american-football', 'nfl', 520), ('hockey', 'nhl', 620)):
        rows = []
        D = json.load(open(us.SEED + '/%s.json' % f)); at = collections.defaultdict(dict); nm = {x['id']: x['name'] for x in D['franchises']}
        for s in D['playerSeasons']: at[s['playerId']][s['season']] = nm.get(s['franchiseId'])
        for p in D['players']:
            path = []
            for z in team.get(p['id'], []):
                away = [y for y in range(z[1] + 2, z[2]) if at[p['id']].get(y) and at[p['id']][y] != z[0]] if f == 'nhl' else []
                if away and away[-1] - away[0] + 1 == len(away): path += [[z[0], z[1], away[0] - 1, None, None], [z[0], away[-1], z[2], None, None]]
                else: path.append(z)
            path.sort(key=lambda z: (z[1], z[2])); b0 = int((p.get('birthDate') or '0')[:4]); ps = (p.get('positions') or [''])[0]
            if not path or len(path) > 12: continue
            if f == 'nfl' and path[0][1] == 1999:
                d = drafted.get(p['id'])
                if d and d[1] == path[0][0]: path[0][1] = d[0]
                elif d or b0 < 1976: continue                      # started before the records and somewhere else: leave out rather than guess
            rows.append(dict(n=p['name'], p=us.NP.get(ps) if f == 'nfl' else {'G': 'Goalkeeper', 'F': 'Forward', 'C': 'Centre', 'D': 'Defence', 'L': 'Left wing', 'R': 'Right wing', 'LW': 'Left wing', 'RW': 'Right wing'}.get(ps), c=us.CC.get(p.get('country'), p.get('country')), b=b0, q=round(p.get('notability', 0), 2), path=path))
        out[sp] = sorted(rows, key=lambda x: -x['q'])[:top]
    squads = {t['name']: {p['n'] for p in t.get('squad', [])} for t in built.values()}
    for sp in ('basketball', 'american-football', 'hockey'):
        for x in out[sp]:
            for z in x['path']:
                if z[2] and z[2] >= (2025 if sp == 'american-football' else 2026) and x['n'] in squads.get(z[0], ()): z[2] = 0
    L = us.lahman(); names = {}
    for r in wiki.registry():
        if r['league'] == 'mlb': names[us.LAHF[r['short']]] = r['name']
    pp = collections.defaultdict(list)
    for fr, ps in L['span'].items():
        for n, (a, b, g_) in ps.items():
            if fr in names and g_ >= 20: pp[n].append([names[fr], a, b, g_, None])
    star = collections.Counter()
    for tid, t in built.items():
        if t['league'] == 'mlb':
            for bd in t['boards']:
                for i, x in enumerate(bd['rows']): star[x['n']] += x['v'][0] / (60 if bd['id'] == 'hitters' else 45)
    out['baseball'] = [dict(n=n, q=round(min(1, s / 10), 2), path=sorted(pp[n], key=lambda z: z[1])) for n, s in star.most_common(700) if 1 <= len(pp[n]) <= 10 and max((z[2] - z[1] for z in pp[n]), default=99) < 26]
    return out
CLUB = {}
def clubname(l):
    if not CLUB:
        for r in wiki.registry():
            if r['league'] == 'football-clubs':
                for n in (r['name'], r['wiki']): CLUB[ck(n)] = r['name']
        CLUB.update({'internazionale milano': 'Inter Milan', 'milan': 'AC Milan', 'bayern': 'Bayern Munich', 'sporting de portugal': 'Sporting CP', 'atletico de madrid': 'Atletico Madrid', 'olympique lyonnais': 'Lyon', 'olympique de marseille': 'Marseille', 'los angeles galaxy': 'LA Galaxy', 'real madrid de': 'Real Madrid', 'real madrid de futbol': 'Real Madrid', 'cr vasco da gama': 'Vasco da Gama', 'girondins de bordeaux': 'Bordeaux', 'athletic': 'Athletic Bilbao', 'sociedade esportiva palmeiras': 'Palmeiras', 'feyenoord rotterdam': 'Feyenoord', 'botafogo fr': 'Botafogo', 'gremio fbpa': 'Grêmio', 'internacional': 'Internacional', 'cruzeiro ec': 'Cruzeiro', 'nacional de football': 'Nacional', 'atletico penarol': 'Peñarol', 'atletico independiente': 'Independiente'})
    k = ck(l)
    return CLUB.get(k) or re.sub(r'^(?:A?FC|CF|SC|AS|AC|SS|US|RC|SV|VfB|VfL|TSV|1\. FC) (?=\S{4})| (?:A?FC|F\.C\.|A\.F\.C\.|CF|C\.F\.|SC|S\.C\.|FK|SK|S\.p\.A\.)$|,? \(.*\)$', '', l).strip()
def ck(s):
    import unicodedata
    s = unicodedata.normalize('NFD', s).encode('ascii', 'ignore').decode().lower().replace('.', ''); s = re.sub(r'\(.*?\)', '', s); s = re.sub(r'\b(a?fc|cf|sc|ac|as|ssc|ss|us|bsc|fk|sk|bk|club|clube|1|calcio|futebol|futbol|de regatas do|1899|1846|04|05|09)\b', ' ', s); return ' '.join(s.split())
def nn(x):
    try: return int(float(x))
    except (TypeError, ValueError): return None
def dashes(o):
    if isinstance(o, str): return o.replace('\u2013', '-').replace('\u2014', ', ').replace('\u2212', '-')
    if isinstance(o, list): return [dashes(x) for x in o]
    if isinstance(o, dict): return {k: dashes(v) for k, v in o.items() if v is not None}
    return o
if __name__ == '__main__':
    t0 = time.time(); R = wiki.registry(); os.makedirs(OUT + '/t', exist_ok=True); os.makedirs(OUT + '/s', exist_ok=True)
    groups = collections.defaultdict(list)
    for r in R: groups[r['league']].append(r)
    built, errs = {}, []
    with ProcessPoolExecutor(8) as ex:
        for i, b, e in ex.map(one, R, chunksize=12):
            if e: errs.append((i, e))
            else: built[i] = b
    P, bad = packs.build(0)
    try: car = careers(built)
    except Exception as e: import traceback; traceback.print_exc(); car = {}
    facts = collections.defaultdict(list)
    for l in open(os.path.join(wiki.HERE, 'facts.txt'), encoding='utf8'):
        if l.strip() and l[0] != '#': i, q, a, o, w = (x.strip() for x in l.split(' | ')); facts[i].append(dict(q=q, a=a, o=[x.strip() for x in o.split(';')], w=w))
    idx = []; who = collections.defaultdict(list)
    for r in R:
        b = built.get(r['id'])
        if not b: continue
        winners(r, b, P)
        b['facts'] = facts.get(r['id'], []); json.dump(dashes(b), open(OUT + '/t/%s.json' % r['id'], 'w', encoding='utf8'), ensure_ascii=False, separators=(',', ':'))
        for n in {x['n'] for bd in b['boards'] if not bd.get('what') for x in bd['rows']} | {x['n'] for x in b.get('squad', [])} | {x['n'] for x in b.get('bosses', [])}: who[n].append(len(idx))
        k = r['kit']; shape = SHAPE[r['league']]
        if k[0] == 'tank': shape = 'tank'
        if r['league'] == 'f1' and k[0] in ('hoops', 'plain', 'checks') : shape = 'suit'
        e = dict(id=r['id'], n=r['name'], s=r['short'], sp=SPORT[r['league']], lg=r['league'], g=r['groupName'], c=r['city'], cc=r['country'], kd=b['kind'], kit=[shape, *k], pc=len({x['n'] for bd in b['boards'] if not bd.get('what') for x in bd['rows']} | {x['n'] for x in b.get('squad', [])}))
        v = (b.get('info') or {}).get('venue')
        if v and v.get('ll'): e['ll'] = v['ll']; e['v'] = v['name']; e['cap'] = v.get('cap')
        if (b.get('info') or {}).get('founded'): e['f'] = b['info']['founded']
        idx.append({a: z for a, z in e.items() if z is not None})
    fame = {}
    for l in car.values():
        for x in l: fame[x['n']] = max(fame.get(x['n'], 0), x.get('q') or 0)
    for sp in set(P) | set(car): json.dump(dashes(dict(lists=P.get(sp, []), careers=car.get(sp, []))), open(OUT + '/s/%s.json' % sp, 'w', encoding='utf8'), ensure_ascii=False, separators=(',', ':'))
    json.dump(dashes(dict(built=time.strftime('%Y-%m-%d'), teams=idx, packs={s: [[p['id'], p['t'], p['kind'], len(p['rows'])] for p in l] for s, l in P.items()})), open(OUT + '/index.json', 'w', encoding='utf8'), ensure_ascii=False, separators=(',', ':'))
    json.dump(dashes([[n, *t] for n, t in sorted(who.items(), key=lambda kv: (-fame.get(kv[0], 0), -len(kv[1]), kv[0])) if len(n) > 2]), open(OUT + '/players.json', 'w', encoding='utf8'), ensure_ascii=False, separators=(',', ':')); print(len(who), 'people')
    print(len(built), 'teams', len(errs), 'errors', {k: len(v) for k, v in P.items()}, {k: len(v) for k, v in car.items()}, round(time.time() - t0), 's')
    for e in errs[:4]: print(e)
    print('lists missing:', [b[0] for b in bad if 'page not fetched' not in b], 'waiting', sum('page not fetched' in b for b in bad))
