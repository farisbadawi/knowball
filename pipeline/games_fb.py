"""Football clubs. Results and lineups since 2012: Transfermarkt open dataset (CC0). Older results: engsoccerdata. Older scorers, squads and cup final lineups: Wikipedia. South America: openfootball (CC0)."""
import bisect, collections, csv, functools, gzip, importlib, io, json, os, re, tarfile, wiki, tables as T
from clubnames import disp
from seasons import C, RAW, Season, split, won, write
COLS = [C('ap', 'Appearances', 'appearances'), C('g', 'Goals', 'goals'), C('a', 'Assists', 'assists'), C('min', 'Minutes', 'minutes'), C('yc', 'Yellow cards', 'yellow cards'), C('rc', 'Red cards', 'red cards')]
COMP = {'GB1': 'Premier League', 'ES1': 'La Liga', 'IT1': 'Serie A', 'FR1': 'Ligue 1', 'L1': 'Bundesliga', 'NL1': 'Eredivisie', 'PO1': 'Primeira Liga', 'SC1': 'Scottish Premiership', 'TR1': 'Süper Lig', 'GR1': 'Super League Greece', 'BE1': 'Belgian Pro League', 'RU1': 'Russian Premier League', 'CL': 'Champions League', 'CLQ': 'Champions League qualifying', 'EL': 'Europa League',
    'ELQ': 'Europa League qualifying', 'UCOL': 'Conference League', 'ECLQ': 'Conference League qualifying', 'FAC': 'FA Cup', 'CGB': 'League Cup', 'CDR': 'Copa del Rey', 'CIT': 'Coppa Italia', 'DFB': 'DFB-Pokal', 'SFA': 'Scottish Cup', 'NLP': 'KNVB Cup', 'GRP': 'Greek Cup', 'POCP': 'Taça de Portugal', 'SUC': 'Supercopa de España', 'SCI': 'Supercoppa Italiana', 'USC': 'UEFA Super Cup', 'GBCS': 'Community Shield',
    'DFL': 'DFL-Supercup', 'FRCH': 'Trophée des Champions', 'NLSC': 'Johan Cruyff Shield', 'POSU': 'Supertaça', 'KLUB': 'Club World Cup', 'MLS1': 'Major League Soccer', 'BRA1': 'Brasileirão', 'SA1': 'Saudi Pro League', 'SER1': 'Serbian SuperLiga', 'ARG1': 'Argentine Primera División', 'ARGC': 'Argentine Primera División', 'MEX1': 'Liga MX', 'MEXA': 'Liga MX', 'MEX2': 'Liga MX'}
LEAGUES = {'Premier League', 'La Liga', 'Serie A', 'Ligue 1', 'Bundesliga', 'Eredivisie', 'Primeira Liga', 'Scottish Premiership', 'Süper Lig', 'Super League Greece', 'Major League Soccer', 'Brasileirão', 'Saudi Pro League', 'Serbian SuperLiga', 'Argentine Primera División', 'Liga MX', 'First Division', 'Second Division', 'Third Division', 'Championship', 'League One', 'League Two', 'Fourth Division', 'Division 1', '2. Bundesliga', 'Scottish Premier League', 'Scottish Premier Division', 'Scottish First Division', 'Scottish Third Division', 'Scottish Second Division', 'Scottish League Two', 'Scottish League One', 'Scottish Championship'}
league = lambda c: c in LEAGUES
gz = lambda f: csv.DictReader(io.TextIOWrapper(gzip.open(os.path.join(RAW, f)), encoding='utf8'))
rd = lambda f: csv.DictReader(open(os.path.join(RAW, f), encoding='utf8'))
MINE = {r['name']: r['id'] for r in wiki.registry() if r['league'] == 'football-clubs'}
DEPTH = {'Goalkeeper': 0, 'Sweeper': 1, 'Centre-Back': 1.1, 'Left-Back': 1.2, 'Right-Back': 1.2, 'Defender': 1.2, 'Defensive Midfield': 2, 'Central Midfield': 3, 'midfield': 3, 'Left Midfield': 3.2, 'Right Midfield': 3.2, 'Attacking Midfield': 4, 'Left Winger': 4.5, 'Right Winger': 4.5, 'Second Striker': 5, 'Attack': 5.5, 'Centre-Forward': 6}
SIDE = lambda p: -1 if p.startswith('Left') else 1 if p.startswith('Right') else 0
PC = {'Goalkeeper': 'Goalkeeper', 'Sweeper': 'Defender', 'Centre-Back': 'Centre-back', 'Left-Back': 'Left-back', 'Right-Back': 'Right-back', 'midfield': 'Midfielder', 'Defensive Midfield': 'Defensive midfielder', 'Central Midfield': 'Central midfielder', 'Left Midfield': 'Left midfielder', 'Right Midfield': 'Right midfielder', 'Attacking Midfield': 'Attacking midfielder', 'Left Winger': 'Left winger', 'Right Winger': 'Right winger', 'Second Striker': 'Second striker', 'Attack': 'Forward', 'Centre-Forward': 'Centre-forward', 'Defender': 'Defender'}

def shape(form, men):
    """Put eleven (key, position) in the order they stood: keeper, then each line of the formation from left to right."""
    d = re.sub(r'\D', '', (form or '').split(' ')[0]); men = sorted(men, key=lambda m: DEPTH.get(m[1], 3)); gk, out = men[:1], men[1:]
    if len(men) != 11 or DEPTH.get(men[0][1]) != 0 or DEPTH.get(men[1][1]) == 0: return None, [m[0] for m in men]
    if sum(map(int, d)) != 10 or '0' in d:
        n = [sum(1 for m in out if a <= DEPTH.get(m[1], 3) < b) for a, b in ((1, 2), (2, 4.5), (4.5, 9))]; d = ''.join(str(x) for x in n if x)
    if 'Diamond' in (form or '') and d == '442': d = '4132' if False else '4312'
    lines, k = [], 0
    for n in map(int, d): lines.append(sorted(out[k:k + n], key=lambda m: SIDE(m[1]))); k += n
    return d, [m[0] for l in [gk] + lines for m in l]

def stage(r):
    r = (r or '').strip(); m = re.match(r'(\d+)\. Matchday$', r)
    if m: return 'Matchday ' + m[1]
    r = r.replace('1st leg', 'first leg').replace('2nd leg', 'second leg'); r = re.sub(r'^group ([A-Z])$', r'Group \1', r, flags=re.I); return r[:1].upper() + r[1:]

# ------------------------------------------------------------------ since 2012
def modern(names, COMP=COMP, disp=disp):
    """{club name: {season: Season}} for everything in the open Transfermarkt data."""
    games, clubs, out = {}, {}, collections.defaultdict(dict)
    for g in gz('tm_games.csv.gz'):
        if g['competition_id'] not in COMP: continue
        a, b = disp(g['home_club_name']), disp(g['away_club_name'])
        if a in names or b in names: games[g['game_id']] = (g, a, b)
    ev = collections.defaultdict(list); pl = {p['player_id']: p for p in gz('tm_players.csv.gz')}; nm = {}
    for e in gz('tm_game_events.csv.gz'):
        if e['game_id'] in games and e['type'] != 'Cards': ev[e['game_id']].append(e)
    lu = collections.defaultdict(list)
    for x in gz('tm_game_lineups.csv.gz'):
        if x['game_id'] in games:
            if x['type'] == 'starting_lineup': lu[(x['game_id'], x['club_id'])].append(x)
            nm.setdefault(x['player_id'], (x['player_name'], x['position'], x['number']))
    ap = collections.defaultdict(list)
    for a in gz('tm_appearances.csv.gz'):
        if a['game_id'] in games: ap[(a['game_id'], a['player_club_id'])].append(a)
    who = lambda i: (pl[i]['name'] if i in pl else (nm.get(i) or ['?'])[0])
    psn = lambda i: PC.get((pl.get(i) or {}).get('sub_position') or (nm.get(i) or ['', ''])[1], '')
    nums = collections.defaultdict(collections.Counter)
    for gid, (g, a, b) in games.items():
        es = ev[gid]; shoot = any(e['type'] == 'Shootout' for e in es); y = int(g['season'] if 'GB1' in COMP else g['date'][:4]); G = [e for e in es if e['type'] == 'Goals']
        hg, ag = g['home_club_goals'], g['away_club_goals']
        if hg == '' or ag == '': continue
        hg, ag = int(hg), int(ag); own = lambda e: 'own-goal' in e['description'].lower(); pens = None
        if shoot:       # the source counts the shootout in the score, so count the goals instead
            n = {c: sum(1 for e in G if e['club_id'] == c) for c in (g['home_club_id'], g['away_club_id'])}
            if sum(n.values()) == len(G) and n[g['home_club_id']] == n[g['away_club_id']]:
                hp, ap_ = hg - n[g['home_club_id']], ag - n[g['away_club_id']]; pens = (hp, ap_) if hp != ap_ and min(hp, ap_) >= 0 else (hg, ag) if hg != ag else None; hg = ag = n[g['home_club_id']]
        for side, me, you, cid, us, them in ((0, a, b, g['home_club_id'], hg, ag), (1, b, a, g['away_club_id'], ag, hg)):
            if me not in names or me == you: continue
            s = out[me].get(y) or out[me].setdefault(y, Season(y, label(COMP[g['competition_id']], y, me)))
            comp = COMP[g['competition_id']]; at = 2 if re.fullmatch(r'Final', g['round'], re.I) and g['competition_id'] in ('CL', 'EL', 'UCOL', 'FAC', 'CGB', 'CDR', 'DFB', 'CIT', 'SFA', 'NLP', 'GRP', 'POCP') or g['competition_id'] in ('GBCS', 'USC', 'KLUB', 'SUC', 'SCI', 'FRCH') else side
            P = lambda i: s.who(i, who(i), psn(i))
            men = lu[(gid, cid)]; f = l = None
            if len(men) == 11:
                f, l = shape(g[('home', 'away')[side] + '_club_formation'], [(x['player_id'], x['position']) for x in men])
                for x in men:
                    if x['number'].isdigit(): nums[(me, y, x['player_id'])][int(x['number'])] += 1
                cap = next((x['player_id'] for x in men if x['team_captain'] == '1'), None); l = [P(i) for i in l]; cap = P(cap) if cap else None
            else: cap = None
            mine, his = [], []
            for e in sorted(G, key=lambda e: int(float(e['minute'] or 0))):
                m = int(float(e['minute'] or 0)); og = own(e); kind = 2 if og else 1 if 'penalty' in e['description'].lower() else 0
                # an own goal is logged against the club that got the goal
                if e['club_id'] == cid: mine.append([m, who(e['player_id']) if og else P(e['player_id']), P(e['player_assist_id']) if e['player_assist_id'] and not og and e['player_assist_id'] in nm else -1, kind])
                else: his.append([m, who(e['player_id']), kind] if kind else [m, who(e['player_id'])])
            if len(mine) != us or len(his) != them: mine = his = None        # the goal list and the score disagree, so trust only the score
            subs = [P(e['player_in_id']) for e in es if e['type'] == 'Substitutions' and e['club_id'] == cid and e['player_in_id'] in nm] if l else None
            s.game(g['date'], comp, stage(g['round']), you, at, us, them, l=l, f=f, k=cap, b=subs, s=mine, t=his, a=int(g['attendance']) if g['attendance'].isdigit() else None, m=g[('home', 'away')[side] + '_club_manager_name'], p='%d-%d' % (pens if side == 0 else pens[::-1]) if pens else None)
            for x in ap[(gid, cid)]: s.stat(comp, P(x['player_id']), [1, int(x['goals'] or 0), int(x['assists'] or 0), int(x['minutes_played'] or 0), int(x['yellow_cards'] or 0), int(x['red_cards'] or 0)])
    for (me, y, i), c in nums.items():
        s = out[me][y]; k = s._p.get(i)
        if k is not None: s.p[k][2] = c.most_common(1)[0][0]
    return out
def label(comp, y, me): return str(y) if country(me) in ('Brazil', 'Argentina', 'United States', 'Canada') else split(y)
LAND = {r['name']: r['country'] for r in wiki.registry() if r['league'] == 'football-clubs'}
def country(n): return LAND.get(n, '')

# ------------------------------------------------------------------ results before that
def tier(c, y, t):
    if c == 'england': return {'1': 'Premier League' if y >= 1992 else 'First Division', '2': 'Championship' if y >= 2004 else 'First Division' if y >= 1992 else 'Second Division', '3': 'League One' if y >= 2004 else 'Second Division' if y >= 1992 else 'Third Division', '4': 'League Two' if y >= 2004 else 'Third Division' if y >= 1992 else 'Fourth Division'}[t]
    if c == 'scotland': return {'1': 'Scottish Premiership' if y >= 2013 else 'Scottish Premier League' if y >= 1998 else 'Scottish Premier Division', '2': 'Scottish Championship' if y >= 2013 else 'Scottish First Division', '3': 'Scottish League One' if y >= 2013 else 'Scottish Second Division', '4': 'Scottish League Two' if y >= 2013 else 'Scottish Third Division'}[t]
    return {'spain': 'La Liga', 'italy': 'Serie A', 'germany': 'Bundesliga' if t == '1' else '2. Bundesliga', 'france': 'Ligue 1' if y >= 2002 else 'Division 1', 'holland': 'Eredivisie', 'portugal': 'Primeira Liga', 'turkey': 'Süper Lig', 'greece': 'Super League Greece', 'mls': 'Major League Soccer'}[c]
H2H = {'spain', 'italy', 'portugal', 'greece', 'turkey'}        # level on points is settled between the teams, not by goal difference
DOCK = {('Juventus', 2005): 20, ('AC Milan', 2005): 3, ('Fiorentina', 2005): 9, ('Lazio', 2005): 16, ('Juventus', 2022): 7, ('Everton', 2023): 15, ('Nottingham Forest', 2023): 17}
def finish(c, y, rows, dock):
    """Final positions, worked out from every result. None where the rules at the time cannot be read off the results."""
    win = 3 if y >= {'england': 1981, 'spain': 1995, 'italy': 1994, 'germany': 1995, 'france': 1994, 'holland': 1995, 'scotland': 1994, 'portugal': 1995, 'turkey': 1987, 'greece': 1992, 'mls': 1996}[c] else 2
    t = collections.defaultdict(lambda: [0, 0, 0, 0])
    for a, b, x, z in rows:
        for m, f, g in ((a, x, z), (b, z, x)): e = t[m]; e[0] += win if f > g else 1 if f == g else 0; e[1] += f; e[2] += g; e[3] += 1
    for m, p in dock.items():
        if m in t: t[m][0] -= p
    avg = c == 'england' and y < 1976; keyf = lambda m: (t[m][0], (t[m][1] / max(1, t[m][2])) if avg else t[m][1] - t[m][2], t[m][1])
    ks = {m: keyf(m) for m in t}; n = len({e[3] for e in t.values()}); out = {}
    for m, k in ks.items():
        better = sum(1 for z in ks.values() if z > k); level = sum(1 for z in ks.values() if z[0] == k[0]) - 1
        out[m] = (None if n > 1 and max(e[3] for e in t.values()) - min(e[3] for e in t.values()) > 1 or level and c in H2H else better + 1, len(t))
    return out
SPLITS = {('scotland', y) for y in range(2000, 2030)}       # the table splits in two near the end
def old(names):
    out, place = collections.defaultdict(dict), {}
    docks = collections.defaultdict(dict)
    try:
        for d in rd('eng_deductions.csv'): docks[(int(d['Season']))][disp(d['team'])] = int(d['deduction'].lstrip('-'))
    except (FileNotFoundError, KeyError): pass
    for c in ('england', 'spain', 'italy', 'germany', 'france', 'holland', 'portugal', 'scotland', 'turkey', 'greece', 'mls'):
        tab = collections.defaultdict(list)
        for g in rd('eng_%s.csv' % c):
            if not g['hgoal'].isdigit(): continue
            y, a, b, x, z = int(g['Season']), disp(g['home']), disp(g['visitor']), int(g['hgoal']), int(g['vgoal']); t = g.get('tier') or '1'
            if g.get('round') not in (None, 'league', 'regular', ''):
                rnd = g['round']
            else: rnd = ''; tab[(y, t, g.get('division') if t == '3' else '')].append((a, b, x, z))
            for side, me, you, us, them in ((0, a, b, x, z), (1, b, a, z, x)):
                if me in names: (out[me].get(y) or out[me].setdefault(y, Season(y, label('', y, me)))).game(g['Date'], tier(c, y, t), {'final': 'Final'}.get(rnd, rnd.capitalize()), you, side, us, them)
        for (y, t, dv), rows in tab.items():
            if (c, y) in SPLITS or c == 'mls': continue
            for m, (p, n) in finish(c, y, rows, docks.get(y, {}) if c == 'england' else {}).items():
                if m in names: place[(m, y)] = (DOCK.get((m, y), p), n, tier(c, y, t))
    RN = {'f': 'Final', 'final': 'Final', 's': 'Semi-final', 'semi': 'Semi-final', '3pp': 'Third place play-off', '1': 'First round', '2': 'Second round', '3': 'Third round', '4': 'Fourth round', '5': 'Fifth round', '6': 'Quarter-final', 'prelim': 'Preliminary round'}
    for f, comp in (('facup', 'FA Cup'), ('leaguecup', 'League Cup')):
        for g in rd('eng_%s.csv' % f):
            if not g['hgoal'].isdigit() or g.get('nonmatch') not in (None, 'NA', ''): continue
            y, a, b, x, z = int(g['Season']), disp(g['home']), disp(g['visitor']), int(g['hgoal']), int(g['vgoal']); r = RN.get(g['round'], g['round']); r += ' replay' if 'replay' in g['tie'] else {'1': ' first leg', '2': ' second leg'}.get(g.get('leg'), '') if comp == 'League Cup' and r != 'Final' else ''
            att = re.sub(r'\D', '', g.get('attendance') or '')
            for side, me, you, us, them in ((0, a, b, x, z), (1, b, a, z, x)):
                if me in names: (out[me].get(y) or out[me].setdefault(y, Season(y, split(y)))).game(g['Date'], comp, r, you, 2 if g.get('neutral') == 'yes' or r.startswith('Final') and comp == 'League Cup' else side, us, them, a=int(att) if att else None, p=pens(g.get('pens'), side))
    for g in rd('eng_champs.csv'):
        if not g['hgoal'].isdigit(): continue
        y, a, b, x, z = int(g['Season']), disp(g['home']), disp(g['visitor']), int(g['hgoal']), int(g['vgoal']); r = g['round']
        if g['aethgoal'].isdigit() and int(g['aethgoal']) + int(g['aetvgoal']) >= x + z: x, z = int(g['aethgoal']), int(g['aetvgoal'])
        r = {'R16': 'Last 16', 'QF': 'Quarter-final', 'SF': 'Semi-final', 'final': 'Final', 'prelim': 'Preliminary round', 'Round1': 'First round', 'Round2': 'Second round'}.get(r) or re.sub(r'^Group([A-H]).*', r'Group \1', r); r = {'Q-1': 'First qualifying round', 'Q-2': 'Second qualifying round', 'Q-3': 'Third qualifying round', 'Q-PO': 'Play-off round', 'PrelimF': 'Preliminary round'}.get(r, r); lg = {'1': ' first leg', '2': ' second leg', 'replay': ' replay'}.get(g['leg'], '')
        for side, me, you, us, them in ((0, a, b, x, z), (1, b, a, z, x)):
            if me in names: (out[me].get(y) or out[me].setdefault(y, Season(y, split(y)))).game(g['Date'], ('Champions League' if y >= 1992 else 'European Cup') + (' qualifying' if re.search('qualifying|Play-off', r) and y >= 1992 else ''), r + (lg if r != 'Final' and not r.startswith('Group') else ''), you, 2 if r == 'Final' else side, us, them, p=pens(g['pens'], side))
    return out, place
def pens(s, side):
    m = re.search(r'(\d+)\s*-\s*(\d+)', s or ''); return None if not m else '%s-%s' % (m.groups() if side == 0 else m.groups()[::-1])

def south(names):
    """openfootball's plain text fixture lists."""
    out = collections.defaultdict(dict); MON = {m: i + 1 for i, m in enumerate('Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split())}
    KEEP = [(r'brazil/(\d{4})_br1', 'Brasileirão'), (r'argentina/(\d{4})(?:-\d\d)?_ar1', 'Argentine Primera División'), (r'copa-libertadores/(\d{4})_copal', 'Copa Libertadores'), (r'copa-libertadores/(\d{4})_copas', 'Copa Sudamericana'), (r'egypt/(\d{4})(?:-\d\d)?_eg1', 'Egyptian Premier League'), (r'saudi-arabia/(\d{4})(?:-\d\d)?_sa1', 'Saudi Pro League'), (r'mexico/(\d{4})(?:-\d\d)?_mx1', 'Liga MX'), (r'(?:usa|major-league-soccer)/(\d{4})_mls', 'Major League Soccer'), (r'serbia/(\d{4})(?:-\d\d)?_rs1', 'Serbian SuperLiga')]
    for tgz in ('of_south.tgz', 'of_world.tgz'):
        tf = tarfile.open(os.path.join(RAW, tgz))
        for m in tf:
            hit = next(((re.search(p, m.name), c) for p, c in KEEP if re.search(p, m.name)), None)
            if not hit or not m.isfile() or m.size > 3000000: continue
            y0 = y = int(hit[0][1]); comp, rnd, day, last = hit[1], '', None, 0
            for ln in tf.extractfile(m).read().decode('utf8', 'replace').split('\n'):
                q = re.match(r'\s*(?:▪|»|\W{1,3})\s*([A-Z][\w ,.-]+)$', ln)
                if q and not re.search(r'\d-\d', ln): rnd = stage(q[1].strip()); continue
                q = re.match(r'\s*\[?(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun)\w* (?:(\w{3})[ /](\d+)|(\d+)[ /.](\w{3}))(?: (\d{4}))?', ln)
                if q:
                    mo = MON.get(q[1] or q[4]); d = int(q[2] or q[3])
                    if q[5]: y = int(q[5])
                    elif mo and mo < last - 6: y += 1
                    if mo: last = mo; day = '%d-%02d-%02d' % (y, mo, d)
                    continue
                q = re.match(r'\s+(?:\d\d[:.]\d\d\s+)?(?:UTC\S*\s+)?(\S.*?)\s+v\s+(\S.*?)\s{2,}(\d+)-(\d+)(.*)$', ln)
                if not q or not day: continue
                a, b = (disp(re.sub(r' \([A-Z]{3}\)$', '', q[k].strip())) for k in (1, 2)); x, z = int(q[3]), int(q[4]); ps = re.search(r'(\d+)-(\d+) pen', ln)
                if ps and 'pen' in ln[:q.start(5) + 6]:        # "4-3 pen. 1-1": the shootout comes first
                    k = re.search(r'pen\.?\s*(?:\(?(\d+)-(\d+))', ln); x, z = (int(k[1]), int(k[2])) if k else (x, z)
                for side, me, you, us, them in ((0, a, b, x, z), (1, b, a, z, x)):
                    if me in names: (out[me].get(y0) or out[me].setdefault(y0, Season(y0, label('', y0, me)))).game(day, comp, rnd, you, 2 if rnd == 'Final' and y0 > 2018 else side, us, them, p=(('%s-%s' % (ps[1], ps[2])) if side == 0 else '%s-%s' % (ps[2], ps[1])) if ps else None)
    return out

# ------------------------------------------------------------------ one club
def club(rs):
    names = {r['name'] for r in rs}; new = modern(names); past, place = old(names); more = south(names); import wseasons; out = []
    for r in rs:
        n = r['name']; S = new.get(n, {})
        for y, s in past.get(n, {}).items():
            if y not in S: S[y] = s
            else:       # the modern data lacks some cups, so take those from the older source
                have = set(S[y].c)
                for g in s.g:
                    if s.c[g[1]] in ('League Cup',) and 'League Cup' not in have: S[y].game(g[0], 'League Cup', g[2], s.o[g[3]], g[4], g[5], g[6], **(g[7] if len(g) > 7 else {}))
        for y, s in more.get(n, {}).items():
            if y not in S: S[y] = s; continue
            have = {c for c in S[y].c if any(g[1] == S[y].c.index(c) for g in S[y].g)}
            for g in s.g:
                if s.c[g[1]] not in have: S[y].game(g[0], s.c[g[1]], g[2], s.o[g[3]], g[4], g[5], g[6], **(g[7] if len(g) > 7 else {}))
        got = wseasons.club(r, S); print(n, dict(got), flush=True)
        W = won(r['id'], lambda nm, y: y if label('', 0, n) == '0' or re.search(r'super ?cup|supercopa|supercoppa|shield|club world|intercontinental|catalan|supertaça|troph|schaal|libertadores|recopa|carioca|paulista', nm, re.I) else y - 1)
        extra = {}
        for y, s in S.items():
            e = extra[y] = {}; p = place.get((n, y))
            lg = next((c for c in s.c if league(c)), None)
            if p and p[0]: e.update(pos=p[0], of=p[1], lg=p[2])
            elif lg: e['lg'] = lg
            if W.get(y): e['won'] = W[y]
            ms = collections.Counter(g[7]['m'] for g in s.g if len(g) > 7 and g[7].get('m'))
            if ms: e['m'] = [m for m, k in ms.most_common(3) if k >= 3 or k == ms.most_common(1)[0][1]]
            if getattr(s, 'wm', None) and sum(ms.values()) < 5: e['m'] = s.wm
        table(n, S, extra)
        out.append((r['id'], write(r['id'], 'football', COLS, S.values(), league, (1, 0, 2), (1, 0), extra, ['Transfermarkt open dataset', 'engsoccerdata', 'Wikipedia'])))
    return out
@functools.lru_cache(None)
def moderntables():
    tab = collections.defaultdict(list)
    for g in gz('tm_games.csv.gz'):
        if COMP.get(g['competition_id']) in LEAGUES and g['home_club_goals'] and re.search('Matchday', g['round']): tab[(g['competition_id'], int(g['season']))].append((disp(g['home_club_name']), disp(g['away_club_name']), int(g['home_club_goals']), int(g['away_club_goals'])))
    KEY = {'GB1': 'england', 'ES1': 'spain', 'IT1': 'italy', 'L1': 'germany', 'FR1': 'france', 'NL1': 'holland', 'PO1': 'portugal', 'TR1': 'turkey'}; out = {}
    for (c, y), rows in tab.items():
        n = len({r[0] for r in rows})
        if c in KEY and len(rows) == n * (n - 1):
            for m, (p, k) in finish(KEY[c], y, rows, {'Everton': 8, 'Nottingham Forest': 4} if (c, y) == ('GB1', 2023) else {'Juventus': 10} if (c, y) == ('IT1', 2022) else {}).items(): out[(m, y)] = (DOCK.get((m, y), p), k)
    return out
def table(n, S, extra):
    t = moderntables()
    for y in S:
        if not extra[y].get('pos') and t.get((n, y), [None])[0]: extra[y].update(pos=t[(n, y)][0], of=t[(n, y)][1])

def run(job):
    """One league in its own process. A team that fails is reported and does not stop the rest."""
    mod, fn, rs = job; f = getattr(importlib.import_module(mod), fn)
    if fn == 'club': return rs[0]['league'], f(rs)
    import traceback; out = []
    for r in rs:
        try: out.append((r['id'], f(r)))
        except Exception: out.append((r['id'], traceback.format_exc()[-700:]))
    return rs[0]['league'], out
