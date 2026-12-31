"""National football teams, cricket, Formula 1 and rugby.
Football: international results since 1872 (CC0), World Cup line-ups since 1970 (Fjelstul World Cup Database, CC BY-SA 4.0), other tournaments from the Transfermarkt open dataset (CC0).
Cricket: Cricsheet (ODC-BY). Formula 1: f1db (CC BY 4.0). Rugby: Wikipedia (CC BY-SA 4.0)."""
import collections, csv, datetime, functools, json, os, re, zipfile, wiki, tables as T, games_fb as FB, us
from seasons import C, RAW, Season, won, write
rd = lambda f: csv.DictReader(open(os.path.join(RAW, f), encoding='utf8'))
same = lambda nm, y: y
near = lambda a, b: abs((datetime.date.fromisoformat(a) - datetime.date.fromisoformat(b)).days) <= 1
# ------------------------------------------------------------------ national teams
NAME = {'Türkiye': 'Turkey', 'Turkiye': 'Turkey', 'Bosnia-Herzegovina': 'Bosnia and Herzegovina', 'Democratic Republic of the Congo': 'DR Congo', 'Serbia and Montenegro': 'Serbia', 'Soviet Union': 'Russia', 'West Germany': 'Germany', 'Zaire': 'DR Congo', 'Dutch East Indies': 'Indonesia', 'Chinese Taipei': 'Taiwan', 'Czechoslovakia': 'Czech Republic', 'Yugoslavia': 'Serbia'}
N = lambda n: NAME.get(n, n)
CUPS = {'FIFA World Cup': 'World Cup', 'UEFA Euro': 'European Championship', 'FIFA World Cup qualification': 'World Cup qualifying', 'UEFA Euro qualification': 'European Championship qualifying', 'UEFA Nations League': 'Nations League', 'African Cup of Nations': 'Africa Cup of Nations', 'African Cup of Nations qualification': 'Africa Cup of Nations qualifying', 'AFC Asian Cup': 'Asian Cup', 'AFC Asian Cup qualification': 'Asian Cup qualifying', 'Friendly': 'Friendlies', 'CONMEBOL-UEFA Cup of Champions': 'Finalissima'}
TM = {'FIWC': 'World Cup', 'EURO': 'European Championship', 'AFCN': 'Africa Cup of Nations', 'COPA': 'Copa América', 'AFAC': 'Asian Cup'}
WP = {'GK': 'Goalkeeper', 'DF': 'Defender', 'MF': 'midfield', 'FW': 'Attack', 'CB': 'Centre-Back', 'CM': 'Central Midfield', 'CF': 'Centre-Forward', 'RB': 'Right-Back', 'LB': 'Left-Back', 'RM': 'Right Midfield', 'LM': 'Left Midfield', 'AM': 'Attacking Midfield', 'LW': 'Left Winger', 'RW': 'Right Winger', 'DM': 'Defensive Midfield', 'LF': 'Left Winger', 'RF': 'Right Winger', 'SW': 'Sweeper', 'SS': 'Second Striker', 'LWB': 'Left-Back', 'RWB': 'Right-Back'}
per = lambda x: T.clean(' '.join(p for p in (x['given_name'], x['family_name']) if p and p != 'not applicable'))
@functools.lru_cache(None)
def intl():
    G = collections.defaultdict(list)
    for g in rd('intl_goals.csv'): G[(g['date'], g['home_team'], g['away_team'])].append(g)
    pens = {(g['date'], g['home_team'], g['away_team']): g['winner'] for g in rd('intl_shoot.csv')}; res = [g for g in rd('intl_results.csv') if g['home_score'].isdigit()]
    wm = {m['match_id']: m for m in rd('wc_matches.csv')}; ap = collections.defaultdict(list)
    for a in rd('wc_player_appearances.csv'): ap[(a['match_id'], N(a['team_name']))].append(a)
    boss = {}
    for a in rd('wc_manager_appearances.csv'): boss[(a['match_id'], N(a['team_name']))] = per(a)
    tm = FB.modern({N(r['name']) for r in wiki.registry() if r['league'] == 'football-nations'}, TM, N)
    return G, pens, res, wm, ap, boss, tm
def mins(m):
    m = re.match(r'\d+', m or ''); return int(m[0]) if m else 0
@functools.lru_cache(None)
def former(): return [(N(x['current']), x['former'], x['start_date'], x['end_date']) for x in rd('intl_former.csv') if x['former'] not in ('Bohemia', 'Representation of Czechs and Slovaks', 'CIS')] + [('Germany', 'West Germany', '1950-11-01', '1990-10-02'), ('Russia', 'CIS', '1992-01-25', '1992-06-18')]
def period(s):
    """Call each opponent what it was called on the day."""
    names = [next((f for c, f, a, b in former() if c == s.o[g[3]] and a <= g[0] <= b), s.o[g[3]]) for g in s.g]; s.o = list(dict.fromkeys(names))
    for g, n in zip(s.g, names): g[3] = s.o.index(n)
def nation(r):
    me = N(r['name']); G, pens, res, wm, ap, boss, tm = intl(); S = {}; mod = [(s, g) for s in tm.get(me, {}).values() for g in s.g]; cups = [m for m in wm.values() if me in (N(m['home_team_name']), N(m['away_team_name']))]; K = lambda n: T.key(n)
    for g in res:
        if me not in (g['home_team'], g['away_team']): continue
        y = int(g['date'][:4]); s = S.get(y) or S.setdefault(y, Season(y, str(y))); h = g['home_team'] == me; opp = g['away_team'] if h else g['home_team']; us_, th = int(g['home_score']), int(g['away_score']); us_, th = (us_, th) if h else (th, us_)
        comp = CUPS.get(g['tournament'], g['tournament']); gl = G.get((g['date'], g['home_team'], g['away_team']), []); x = {}; rnd = ''; w = pens.get((g['date'], g['home_team'], g['away_team']))
        P = lambda n, p='', no=0: s.who(K(n), n, p, no); seen = {}
        a = next(((q, z) for q, z in mod if q.o[z[3]] == opp and near(z[0], g['date']) and len(z) > 7), None)
        if a:           # full detail: line-up, scorers, attendance
            q, z = a; e = dict(z[7]); mv = lambda i: P(*q.p[i]); rnd = z[2]; k = q.c[z[1]]
            for f in ('l', 'b'):
                if e.get(f): e[f] = [mv(i) for i in e[f]]
            if e.get('k') is not None: e['k'] = mv(e['k'])
            if e.get('s'): e['s'] = [[t[0], mv(t[1]) if isinstance(t[1], int) else t[1], mv(t[2]) if t[2] >= 0 else -1, t[3]] for t in e['s']]
            if (z[5], z[6]) != (us_, th): e.pop('s', None); e.pop('t', None)
            x = e; seen = {i for i in (e.get('l') or []) + (e.get('b') or [])}
        if not x.get('l'):
            m = next((m for m in cups if near(m['match_date'], g['date']) and opp in (N(m['home_team_name']), N(m['away_team_name']))), None)
            if m:
                rnd = rnd or {'group stage': m['group_name'] or 'Group stage', 'round of 16': 'Round of 16', 'quarter-finals': 'Quarter-final', 'semi-finals': 'Semi-final', 'final': 'Final', 'third-place match': 'Third place play-off', 'second group stage': 'Second group stage', 'final round': 'Final round'}.get(m['stage_name'], m['stage_name']); men = ap.get((m['match_id'], me)) or []; st = [p for p in men if p['starter'] == '1']
                if m['penalty_shootout'] == '1' and not x.get('p'): x['p'] = '%s-%s' % ((m['home_team_score_penalties'], m['away_team_score_penalties']) if N(m['home_team_name']) == me else (m['away_team_score_penalties'], m['home_team_score_penalties']))
                if len(st) == 11:
                    f, l = FB.shape('', [(per(p), WP.get(p['position_code'], 'midfield')) for p in st]); by = {per(p): p for p in men}; Q = lambda n: P(n, FB.PC.get(WP.get(by[n]['position_code']), ''), int(by[n]['shirt_number'] or 0)); x.update(l=[Q(n) for n in l], f=f, b=[Q(per(p)) for p in men if p['substitute'] == '1']); seen = set(x['l'] + x['b'])
                x['m'] = x.get('m') or boss.get((m['match_id'], me))
            if gl and not x.get('s') and not x.get('t'):
                name = lambda n: next((s.p[i][0] for i in seen if K(s.p[i][0]) == K(n)), None) or next((s.p[i][0] for i in seen if K(s.p[i][0].split()[-1]) == K(n.split()[-1])), n)
                mine = [[mins(e['minute']), e['scorer'] if e['own_goal'] == 'TRUE' else P(name(e['scorer'])), -1, 2 if e['own_goal'] == 'TRUE' else 1 if e['penalty'] == 'TRUE' else 0] for e in gl if e['team'] == me]
                his = [[mins(e['minute']), e['scorer']] + ([2] if e['own_goal'] == 'TRUE' else [1] if e['penalty'] == 'TRUE' else []) for e in gl if e['team'] != me]
                if len(mine) == us_ and len(his) == th: x.update(s=sorted(mine, key=lambda e: e[0]), t=sorted(his, key=lambda e: e[0]))
        if w and not x.get('p'): x['pw'] = 1 if w == me else 0
        s.game(g['date'], comp, rnd, opp, 2 if g['neutral'] == 'TRUE' else 0 if h else 1, us_, th, **x)
        for i in seen: s.stat(comp, i, [1, 0, 0])
        for t in x.get('s') or []:
            if isinstance(t[1], int): s.stat(comp, t[1], [0, 1, 0])
            if t[2] >= 0: s.stat(comp, t[2], [0, 0, 1])
    import wseasons; wseasons.attach(me, S)
    for s in S.values(): period(s)
    W = won(r['id'], same); ex = {}
    for y, s in S.items():
        e = ex[y] = {'won': W[y]} if W.get(y) else {}; c = [c for c in ('World Cup', 'European Championship', 'Copa América', 'Africa Cup of Nations', 'Asian Cup', 'Gold Cup') if c in s.c]
        if c: e['lg'] = c[0]
        m = collections.Counter(g[7]['m'] for g in s.g if len(g) > 7 and g[7].get('m'))
        if m: e['m'] = [k for k, _ in m.most_common(2)]
    return write(r['id'], 'nation', [C('ap', 'Known appearances', 'appearances'), C('g', 'Goals', 'goals'), C('a', 'Assists', 'assists')], S.values(), lambda c: True, (1, 2), (1, 0), ex, ['International football results', 'Fjelstul World Cup Database', 'Wikipedia', 'Transfermarkt open dataset'])

# ------------------------------------------------------------------ cricket
@functools.lru_cache(None)
def crick():
    names = {}; full = collections.defaultdict(list)
    for x in rd('wd_cricinfo.csv'): full[x['c']].append(x['l'])
    for p in rd('cric_people.csv'):
        l = full.get(p['key_cricinfo']) or full.get(p['key_cricinfo_2'])
        if l: names[p['identifier']] = min(l, key=len)
    teams = {r['name'] for r in wiki.registry() if r['league'] == 'cricket'}; out = collections.defaultdict(list)
    for f, comp in (('tests', 'Test matches'), ('odis', 'One-day internationals'), ('t20s', 'Twenty20 internationals')):
        z = zipfile.ZipFile(os.path.join(RAW, 'cric_%s.zip' % f))
        for n in z.namelist():
            if not n.endswith('.json'): continue
            raw = z.read(n)
            d = json.loads(raw); i = d['info']
            if not teams & set(i['teams']) or i.get('gender') != 'male': continue
            who = lambda s: (i['registry']['people'].get(s, s), s); inn = []; bat = collections.defaultdict(lambda: [0, 0]); bowl = collections.defaultdict(lambda: [0, 0]); high = collections.defaultdict(int)
            for v in d['innings']:
                if v.get('super_over'): continue
                runs = w = 0; b = collections.Counter()
                for o in v.get('overs') or []:
                    for q in o['deliveries']:
                        runs += q['runs']['total']; b[q['batter']] += q['runs']['batter']; bat[q['batter']][1] += 1; ex_ = q.get('extras') or {}; bowl[q['bowler']][1] += q['runs']['total'] - ex_.get('byes', 0) - ex_.get('legbyes', 0) - ex_.get('penalty', 0)
                        for k in q.get('wickets') or []:
                            if k['kind'] != 'retired hurt' and k['kind'] != 'retired not out': w += 1
                            if k['kind'] not in ('run out', 'retired hurt', 'retired out', 'retired not out', 'obstructing the field', 'hit the ball twice', 'timed out', 'handled the ball'): bowl[q['bowler']][0] += 1
                for m, k in b.items(): bat[m][0] += k; high[m] = max(high[m], k)
                inn.append((v['team'], runs, w, bool(v.get('declared'))))
            oc = i.get('outcome', {}); by = oc.get('by') or {}
            out[comp].append(dict(date=i['dates'][0], teams=i['teams'], xi={t: [who(p) for p in l] for t, l in i['players'].items()}, inn=inn, bat={who(k): v for k, v in bat.items()}, high={who(k): v for k, v in high.items()}, bowl={who(k): v for k, v in bowl.items()}, win=oc.get('winner') or oc.get('eliminator'), res=oc.get('result'), by=('%d runs' % by['runs'] if 'runs' in by else '%d wicket%s' % (by['wickets'], '' if by['wickets'] == 1 else 's') if 'wickets' in by else '') + (' and an innings' if by.get('innings') else ''), ev=(i.get('event') or {}), venue=i.get('venue', ''), pm=[who(p) for p in i.get('player_of_match') or []]))
    return names, out
def cricket(r):
    me = r['name']; names, all_ = crick(); S = {}; full = {x['n'] for b in json.load(open(os.path.join(wiki.HERE, '..', 'public', 'data', 't', r['id'] + '.json'), encoding='utf8'))['boards'] for x in b['rows']}
    def nm(k):          # scorecards say "SR Tendulkar"; the records tables have the full name
        if k[0] in names: return names[k[0]]
        l = [n for n in full if T.key(n.split()[-1]) == T.key(k[1].split()[-1]) and n[0] == k[1][0]]
        return l[0] if len(l) == 1 else re.sub(r' \(\d\)$', '', k[1])
    for comp, l in all_.items():
        for g in l:
            if me not in g['teams']: continue
            y = int(g['date'][:4]); s = S.get(y) or S.setdefault(y, Season(y, str(y))); opp = next(t for t in g['teams'] if t != me); P = lambda k: s.who(k[0], nm(k)); sc = lambda t: ' and '.join('%d%s%s' % (n, '' if w >= 10 else '/%d' % w, ' dec' if d else '') for q, n, w, d in g['inn'] if q == t)
            xi = g['xi'].get(me) or []; mine = set(xi)
            for k in xi:
                b, w = g['bat'].get(k, [0, 0]), g['bowl'].get(k, [0, 0]); s.stat(comp, P(k), [1, b[0], 1 if 50 <= g['high'].get(k, 0) < 100 else 0, 1 if g['high'].get(k, 0) >= 100 else 0, w[0]])
            tb = max((k for k in g['bat'] if k in mine), key=lambda k: g['bat'][k][0], default=None); tw = max((k for k in g['bowl'] if k in mine), key=lambda k: (g['bowl'][k][0], -g['bowl'][k][1]), default=None); ev = g['ev']; rnd = ev.get('name', '')
            if ev.get('stage'): rnd += ', ' + ev['stage'].lower()
            elif ev.get('group'): rnd += ', group ' + str(ev['group'])
            elif ev.get('match_number'): rnd += ', match %d' % ev['match_number']
            x = dict(l=[P(k) for k in xi] if len(xi) == 11 else None, r='W' if g['win'] == me else 'L' if g['win'] else 'D', by=g['by'], v=g['venue'], nr=1 if g['res'] == 'no result' else None, ti=1 if g['res'] == 'tie' else None)
            if tb and g['bat'][tb][0]: x['bt'] = [P(tb), g['bat'][tb][0]]
            if tw and g['bowl'][tw][0]: x['bw'] = [P(tw)] + g['bowl'][tw]
            if g['pm']: x['pm'] = P(g['pm'][0]) if g['pm'][0] in mine else nm(g['pm'][0])
            s.game(g['date'], comp, rnd, opp, 2, sc(me) or None, sc(opp) or None, **x)
    W = won(r['id'], same)
    return write(r['id'], 'cricket', [C('m', 'Matches', 'matches'), C('r', 'Runs', 'runs'), C('fif', 'Fifties', 'fifties'), C('hun', 'Hundreds', 'hundreds'), C('w', 'Wickets', 'wickets')], S.values(), lambda c: True, (1, 4, 3), (1, 4), {y: {'won': W[y]} for y in S if W.get(y)}, ['Cricsheet', 'Wikidata'])

# ------------------------------------------------------------------ Formula 1
def f1(r):
    F = us.f1base(); j = F['j']; ids = us.F1C.get(r['id']); S = {}; ex = {}; nm = lambda i: F['d'][i]['name']; cn = lambda i: F['c'][i]['name']; me = r['id']; circ = {c['id']: c['name'] for c in j['circuits']}
    OUT = ('DNQ', 'DNPQ', 'DNP', 'EX')
    for ra in j['races']:
        rr = [x for x in ra.get('raceResults') or [] if x['positionText'] not in OUT]; mine = [x for x in rr if (x['constructorId'] in ids if ids else x['driverId'] == me)]
        if not mine: continue
        y = ra['year']; s = S.get(y) or S.setdefault(y, Season(y, str(y))); P = lambda i: s.who(i, nm(i)); rows = []; best = min((x['positionNumber'] or 99) for x in mine); win = next((x for x in rr if x['positionNumber'] == 1), None); sp = {x['driverId']: x['points'] or 0 for x in ra.get('sprintRaceResults') or []}; fast = {x['driverId'] for x in ra.get('fastestLaps') or [] if x['positionNumber'] == 1}
        for x in mine:
            pos = x['positionNumber'] or x['positionText']; rows.append([P(x['driverId']), x['gridPositionNumber'] or 0, pos, x['points'] or 0] + ([x['reasonRetired']] if x['reasonRetired'] else []))
            s.stat('Races', P(x['driverId']), [1, pos == 1, isinstance(pos, int) and pos <= 3, bool(x['polePosition']), x['driverId'] in fast, (x['points'] or 0) + sp.get(x['driverId'], 0)])
        s.game(ra['date'], 'Races', 'Round %d' % ra['round'], F['gp'][ra['grandPrixId']]['fullName'], 2, best if best < 99 else None, None, d=rows, w=nm(win['driverId']) + ', ' + cn(win['constructorId']) if win and win not in mine else None, wi=P(win['driverId']) if win in mine else None, v=circ.get(ra['circuitId']), r='W' if best == 1 else 'L', tm=cn(mine[0]['constructorId']) if not ids else None)
    for se in j['seasons']:
        y = se['year']
        if y not in S: continue
        e = ex[y] = {}
        for x in se.get('constructorStandings' if ids else 'driverStandings') or []:
            if (x['constructorId'] in ids if ids else x['driverId'] == me) and x['positionNumber']:
                e.update(pos=x['positionNumber'], pts=x['points'], of=len(se['constructorStandings' if ids else 'driverStandings']))
                if x['championshipWon']: e['won'] = ["Constructors' Championship" if ids else 'World Championship']
        if ids:
            for x in se.get('driverStandings') or []:
                if x.get('championshipWon') and sum(1 for g in S[y].g for q in g[7]['d'] if S[y].p[q[0]][0] == nm(x['driverId'])) > 4: e.setdefault('won', []).append("Drivers' Championship, " + nm(x['driverId']))
        else:
            t = [g[7].get('tm') for g in S[y].g]; e['lg'] = ', '.join(dict.fromkeys(t))
    return write(r['id'], 'racing', [C('r', 'Races', 'races'), C('w', 'Wins', 'wins'), C('pod', 'Podiums', 'podiums'), C('pol', 'Pole positions', 'pole positions'), C('fl', 'Fastest laps', 'fastest laps'), C('pts', 'Points', 'points')], S.values(), lambda c: True, (1, 2, 5) if ids else (), (5, 1), ex, ['f1db'])
def rugby(r): import rugby as R; return R.team(r)
