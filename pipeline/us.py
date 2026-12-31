"""NBA, NFL, MLB, NHL and Formula 1 team files."""
import html, csv, gzip, io, json, os, re, zipfile, collections
import wiki, tables as T
import nba as nbaros
RAW = os.path.join(wiki.CACHE, 'raw'); SEED = os.path.join(wiki.CACHE, 'careers')
J = lambda f: json.load(open(os.path.join(RAW, f), encoding='utf8'))
PLAN = json.load(open(os.path.join(wiki.CACHE, 'plan.json')))
def C(k, n, u): return {'k': k, 'n': n, 'u': u}
def row(n, f, t, p, c, v, **x):
    r = {'n': T.clean(n), 'f': f, 't': t, 'v': v}
    if p: r['p'] = p
    if c: r['c'] = c
    r.update({k: a for k, a in x.items() if a not in (None, '')}); return r
CC = dict(CAN='Canada', USA='United States', SWE='Sweden', FIN='Finland', RUS='Russia', CZE='Czechia', SVK='Slovakia', CHE='Switzerland', SUI='Switzerland', DEU='Germany', GER='Germany', DNK='Denmark', DEN='Denmark', LVA='Latvia', LAT='Latvia', NOR='Norway', AUT='Austria', FRA='France', BLR='Belarus', UKR='Ukraine', SVN='Slovenia', SLO='Slovenia', KAZ='Kazakhstan', GBR='Great Britain', LTU='Lithuania', EST='Estonia', NLD='Netherlands', AUS='Australia', POL='Poland', ITA='Italy', KOR='South Korea', JPN='Japan', BGR='Bulgaria', HUN='Hungary', UZB='Uzbekistan')
def infobox(wt, *keys):
    for k in keys:
        m = re.search(r'\n\s*\|\s*%s\s*=(.*?)(?=\n\s*\|\s*[\w ]+\s*=|\n\}\})' % k, wt, re.S | re.I)
        if m and m.group(1).strip(): return m.group(1)
    return ''
def yrs(s):
    s = re.sub(r'<ref.*?</ref>|<!--.*?-->', '', s, flags=re.S); s = re.sub(r'\[\[[^|\]]*\|([^\]]*)\]\]', r'\1', s); s = re.sub(r'\[\[([^\]]*)\]\]', r'\1', s)
    return sorted({int(y) for y in re.findall(r'(?<!\d)(1[89]\d\d|20[012]\d)(?!\d)', s)})
def retired(s):
    out = []
    for m in re.finditer(r'\[\[([^|\]]+)\|(?:<[^>]+>)?(\d{1,2})(?:<[^>]+>)?\]\]', s): out.append({'no': m.group(2), 'n': T.name(m.group(1))})
    return out
# Won their league, then lost the Super Bowl that followed.
LOST = {('kansas-city-chiefs', 1966), ('las-vegas-raiders', 1967), ('indianapolis-colts', 1968)}
def nbatitles(i, ys):
    """Club infoboxes mix titles from two other leagues with NBA ones. Keep them apart."""
    aba = [y for y in ys if (i, y) in {('brooklyn-nets', 1974), ('brooklyn-nets', 1976), ('indiana-pacers', 1970), ('indiana-pacers', 1972), ('indiana-pacers', 1973)}]; nbl = [y for y in ys if y < 1947 or (i, y) == ('los-angeles-lakers', 1948)]
    return [{'n': 'NBA championship', 'y': [y for y in ys if y not in aba + nbl]}, {'n': 'ABA championship', 'y': aba}, {'n': 'NBL championship', 'y': nbl}]
def runs(ys):
    """First and last year, plus each separate spell when there was a gap. Season by season rows are joined first."""
    ys = sorted(ys); gap = 1 if len(ys) > 3 else 0; out = [list(ys[0])]
    for a, b in ys[1:]:
        if a - out[-1][1] <= gap: out[-1][1] = max(out[-1][1], b)
        else: out.append([a, b])
    out = [[a, 0 if b == 9999 else b] for a, b in out]
    return dict(f=out[0][0], t=out[-1][1], **({'s': out} if len(out) > 1 else {}))
def coaches(tid):
    """Head coach or manager tables: name, years, wins."""
    t = next((t for t in PLAN.get(tid, []) if re.search('coaches|managers', t)), None); own = bool(t); t = t or next((t for t in PLAN.get(tid, []) if 'records' in t), None); h = t and wiki.html(t, fetch=False)
    if not h: return []
    got = []
    for head, hd, rows in T.tables(h):
        if re.search(r'percentage|honours|trophies|most|by nationality|caretaker', head.split('  ')[-1][-60:], re.I) and own and len(rows) < 25: continue
        cn = T.col(hd, r'\bname$', r'^(coach|manager|head coach)', r'name|manager|coach', no='year|term|ref|caretaker|number|matches|career|national')
        cf = T.col(hd, r'\b(from|first|start)\b', no='game|loss|win'); ce = T.col(hd, r'^to$|until|\b(last|end|to)\b', no='game')
        ct = T.col(hd, r'term|tenure|career|period|stage', r'years?\b', r'^dates?$|season|^per\.?$', no=r'yrs|sort|total|no\.|caps|start|\bend\b|\bage\b|number') if cf is None else cf
        if cn is None or ct is None or len(rows) < 3 or not own and (len(rows) < 8 or not re.match(r'(head )?(coach|manager)$', hd[cn], re.I)): continue
        cw = T.col(hd, r'regular.*\bW\b|\bW\b.*reg', r'\bW\b', r'\bwins\b|\bwon\b', no='%|pct|per')
        out = {}
        for r in rows:
            if len(r) <= max(cn, ct): continue
            # Several spells can share one cell: "1981-1986, 1990-1991, 2005-2006".
            parts = [r[ct] + (' - ' + r[ce] if ce is not None and ce < len(r) else '')] if cf is not None else [p for p in re.split(r'[,;]', re.sub(r',\s*(?=$|present|current|ongoing|active)', ' - ', r[ct], flags=re.I)) if re.search(r'\d{4}', p)]
            when = [T.years(p) for p in parts]; when = [(f, l, (now or (l or 0) > 2026) and not re.search('caretaker|interim', r[cn], re.I)) for f, l, now in when if f]; f = when[0][0] if when else None
            who = [re.sub(r'[\s,&-]+$', '', T.name(x)) for x in r[cn].split(';')]; who = who[:1] if tid == 'nt-germany' else who   # Germany's table lists the assistants too
            n = who[0]
            if not n or not f or max(map(len, who)) > 40 or re.search(r'\d|commit|commission|selection|vacant|unknown|stadium|est[áa]dio|\barena\b|various|none$|total', ' '.join(who), re.I) or n == r[0] == r[-1]: continue
            w = T.num(r[cw]) if cw is not None and cw < len(r) else None
            for n in filter(None, who):
                z = out.setdefault(n, {'n': n, 'y': [], 'w': None}); z['y'] += [[f, 9999 if now else (l or f)] for f, l, now in when]; z['w'] = (z['w'] or 0) + (w if isinstance(w, int) else 0) or None
        if out: got.append(out)
    # Long lists come in several tables, one an era. Start with the biggest and add any that cover other years.
    got.sort(key=len, reverse=True); best = {}
    for out in got:
        have = {y for b in best.values() for a, z in b['y'] for y in range(a, min(z, 2026) + 1)}; mine = [y for b in out.values() for a, z in b['y'] for y in range(a, min(z, 2026) + 1)]
        if best and sum(y in have for y in mine) > len(mine) * .3: continue
        for n, z in out.items():
            if n in best: best[n]['y'] += z['y']; best[n]['w'] = (best[n]['w'] or 0) + (z['w'] or 0) or None
            else: best[n] = z
    best = list(best.values())
    if own and len(best) < 5:
        # Fall back to the box at the foot of the page: linked surname, then the years.
        out = {}
        for li in re.findall(r'<li>(.*?)</li>', h[h.find('navbox-inner'):] if 'navbox-inner' in h else '', re.S):
            a = re.search(r'title="([^"]+)"', li); m = re.search(r'\(([^()]*\d{4}[^()]*)\)\s*$', re.sub(r'[\u2013\u2014]', '-', html.unescape(re.sub('<[^>]+>', '', li))).replace('\xa0', ' '))
            if not a or not m or re.search('stadium|est[áa]dio|arena|ground|park$', a.group(1), re.I): continue
            when = [T.years(p) for p in re.split('[,;]', m.group(1))]; n = T.name(html.unescape(a.group(1)))
            if when[0][0]: out.setdefault(n, {'n': n, 'y': [], 'w': None})['y'] += [[f, 9999 if now else (l or f)] for f, l, now in when if f]
        if len(out) > 15: best = list(out.values())
    # A records page often names only the longest serving. That is not a list of managers, so leave it out.
    if not own and best:
        have = {y for b in best for a, z in b['y'] for y in range(a, min(z, 2026) + 1)}
        if len(best) < 15 and max(have) - min(have) > 25 or len(have) < .7 * (max(have) - min(have) + 1): return []
    if own and len(best) < 5 and best and 2026 - min(min(b['y'])[0] for b in best) > 40: return []
    return [dict(n=b['n'], **runs(b['y']), **({'w': b['w']} if b['w'] else {})) for b in sorted(best, key=lambda x: min(x['y']))]

# ------------------------------------------------------------------ NHL
NHLT = {'MTL': 1, 'TOR': 5, 'BOS': 6, 'NYR': 10, 'CHI': 11, 'DET': 12, 'LAK': 14, 'DAL': 15, 'PHI': 16, 'PIT': 17, 'STL': 18, 'BUF': 19, 'VAN': 20, 'CGY': 21, 'NYI': 22, 'NJD': 23, 'WSH': 24, 'EDM': 25, 'CAR': 26, 'COL': 27, 'SJS': 29, 'OTT': 30, 'TBL': 31, 'ANA': 32, 'FLA': 33, 'NSH': 34, 'WPG': 35, 'CBJ': 36, 'MIN': 37, 'VGK': 38, 'SEA': 39, 'UTA': 40}
def li(h): return [T.clean(re.sub('<[^>]+>', '', x)) for x in re.findall(r'<li>(.*?)</li>', h or '', re.S)]
def spells(items):
    out = []
    for x in items:
        m = re.match(r'^(.*?):\s*(.*)$', x)
        if not m or 'No Captain' in x: continue
        f, l, now = T.years(m.group(2))
        if f: out.append({'n': T.name(m.group(1)), 'f': f, 't': 0 if now or 'resent' in x else l})
    return out[::-1]
def nhl(r):
    fid = NHLT[r['short']]; fr = next(x for x in J('nhl_fr.json')['data'] if x['id'] == fid)
    pos = {'C': 'Centre', 'L': 'Left wing', 'R': 'Right wing', 'D': 'Defence', 'G': 'Goalkeeper'}
    y = lambda s, e=0: int(str(s)[4 if e else 0:8 if e else 4])
    cur = J('nhl_ros_%s.json' % r['short']); squad = []
    for g in ('forwards', 'defensemen', 'goalies'):
        for p in cur[g]: squad.append({'n': p['firstName']['default'] + ' ' + p['lastName']['default'], 'no': p.get('sweaterNumber'), 'p': pos[p['positionCode']], 'c': CC.get(p.get('birthCountry'), p.get('birthCountry')), 'b': int(p['birthDate'][:4])})
    now = {p['n'] for p in squad}
    sk = [row(p['firstName'] + ' ' + p['lastName'], y(p['firstSeasonForGameType']), 0 if p['firstName'] + ' ' + p['lastName'] in now else y(p['lastSeasonForGameType'], 1), pos.get(p['positionCode']), None, [p['points'], p['goals'], p['assists'], p['gamesPlayed']]) for p in J('nhl_sk_%d.json' % fid)['data'] if p['gamesPlayed'] >= 20][:140]
    go = [row(p['firstName'] + ' ' + p['lastName'], y(p['firstSeasonForGameType']), 0 if p['firstName'] + ' ' + p['lastName'] in now else y(p['lastSeasonForGameType'], 1), 'Goalkeeper', None, [p['wins'], p['shutouts'], p['gamesPlayed']]) for p in J('nhl_go_%d.json' % fid)['data'] if p['wins']][:20]
    cups, finals, seasons, rec = [], [], {}, []
    for s in J('nhl_se_%d.json' % fid)['data']:
        yy = y(s['seasonId'], 1)
        if s['gameTypeId'] == 2: seasons[yy] = dict(y='%d-%s' % (yy - 1, str(yy)[2:]), w=s['wins'], l=s['losses'], pts=s['points'], gp=s['gamesPlayed'])
        if s.get('seriesTitle') == 'Stanley Cup Final' and s.get('decision') in 'WL': (cups if s['decision'] == 'W' else finals).append(yy)
    co = {}
    for c in J('nhl_co_%d.json' % fid)['data']:
        if c['gameTypeId'] != 2: continue
        n = c['coachName']; e = co.setdefault(n, {'n': n, 'f': 9999, 't': 0, 'w': 0}); e['w'] += c['wins'] or 0; e['f'] = min(e['f'], int(c['firstCoachedDate'][:4])); e['t'] = max(e['t'], int(c['lastCoachedDate'][:4]))
        if e['t'] - e['f'] > len(c['seasons'] if isinstance(c['seasons'], list) else range(int(c['seasons'] or 0))) + 1: e['g'] = 1   # away for a while in between
        if c['activeCoach'] and c.get('lastCoachedDate', '') > '2026-10': e['t'] = 0
    ret = []
    for x in li(fr.get('retiredNumbersSummary')):
        m = re.match(r'^(\d+)\s*[-,]?\s*(.+?)(?:\s*\((.*)\))?$', x)
        if m and int(m.group(1)) < 99: ret.append({'no': m.group(1), 'n': T.name(m.group(2)).strip('- ')})
    good = [s for s in seasons.values() if s['gp'] > 60]
    return dict(boards=[{'id': 'skaters', 'n': 'Skaters', 'cols': [C('pts', 'Points', 'points'), C('g', 'Goals', 'goals'), C('a', 'Assists', 'assists'), C('gp', 'Games', 'games')], 'rows': sk}, {'id': 'goalies', 'n': 'Goaltenders', 'cols': [C('w', 'Wins', 'wins'), C('so', 'Shutouts', 'shutouts'), C('gp', 'Games', 'games')], 'rows': go}],
        honours=[{'n': 'Stanley Cup', 'y': sorted(set(cups))}, {'n': 'Stanley Cup runners-up', 'y': sorted(set(finals))}], squad=squad, bosses=sorted(co.values(), key=lambda x: x['f']), bossTitle='Head coaches', captains=spells(li(fr.get('captainHistory'))), retired=ret,
        seasons=[seasons[k] for k in sorted(seasons)], firsts={'nhl': y(fr['firstSeasonId'])}, src=['NHL Records'])

# ------------------------------------------------------------------ MLB
MLBT = {'BAL': 110, 'BOS': 111, 'NYY': 147, 'TB': 139, 'TOR': 141, 'CWS': 145, 'CLE': 114, 'DET': 116, 'KC': 118, 'MIN': 142, 'ATH': 133, 'HOU': 117, 'LAA': 108, 'SEA': 136, 'TEX': 140, 'ATL': 144, 'MIA': 146, 'NYM': 121, 'PHI': 143, 'WSH': 120, 'CHC': 112, 'CIN': 113, 'MIL': 158, 'PIT': 134, 'STL': 138, 'AZ': 109, 'COL': 115, 'LAD': 119, 'SD': 135, 'SF': 137}
LAHF = {'BAL': 'BAL', 'BOS': 'BOS', 'NYY': 'NYY', 'TB': 'TBD', 'TOR': 'TOR', 'CWS': 'CHW', 'CLE': 'CLE', 'DET': 'DET', 'KC': 'KCR', 'MIN': 'MIN', 'ATH': 'OAK', 'HOU': 'HOU', 'LAA': 'ANA', 'SEA': 'SEA', 'TEX': 'TEX', 'ATL': 'ATL', 'MIA': 'FLA', 'NYM': 'NYM', 'PHI': 'PHI', 'WSH': 'WSN', 'CHC': 'CHC', 'CIN': 'CIN', 'MIL': 'MIL', 'PIT': 'PIT', 'STL': 'STL', 'AZ': 'ARI', 'COL': 'COL', 'LAD': 'LAD', 'SD': 'SDP', 'SF': 'SFG'}
_lah = {}
def lahman():
    if _lah: return _lah
    rd = lambda f: csv.DictReader(open(os.path.join(RAW, 'lah_%s.csv' % f), encoding='utf8', errors='replace'))
    fr = {(t['teamID'], t['yearID']): t['franchID'] for t in rd('Teams')}
    ppl = {p['playerID']: p for p in rd('People')}
    span = collections.defaultdict(lambda: collections.defaultdict(lambda: [9999, 0, 0])); career = collections.defaultdict(list)
    for f in ('Batting', 'Pitching'):
        for b in rd(f):
            fid = fr.get((b['teamID'], b['yearID'])); p = ppl.get(b['playerID'])
            if not fid or not p: continue
            n = T.clean(p['nameFirst'] + ' ' + p['nameLast']); s = span[fid][n]; y = int(b['yearID']); s[0] = min(s[0], y); s[1] = max(s[1], y); s[2] += int(b['G'] or 0)
    _lah.update(span=span, teams=[t for t in rd('Teams')]); return _lah
def mlb(r):
    t = MLBT[r['short']]; L = lahman(); span = L['span'][LAHF[r['short']]]; recent = {}
    pos = {'P': 'Pitcher', 'C': 'Catcher', '1B': 'First base', '2B': 'Second base', '3B': 'Third base', 'SS': 'Shortstop', 'LF': 'Left field', 'CF': 'Centre field', 'RF': 'Right field', 'DH': 'Designated hitter', 'OF': 'Outfield', 'TWP': 'Two-way player', 'IF': 'Infield'}
    for yy in range(2022, 2027):
        for p in J('mlb_y%d_%d.json' % (yy, t)).get('roster', []): e = recent.setdefault(p['person']['fullName'], [yy, yy]); e[1] = yy
    squad = [{'n': p['person']['fullName'], 'no': p.get('jerseyNumber') or None, 'p': pos.get(p['position']['abbreviation'], p['position']['name']), 'c': {'USA': 'United States'}.get(p['person'].get('birthCountry'), p['person'].get('birthCountry')), 'b': int((p['person'].get('birthDate') or '0')[:4])} for p in J('mlb_ros_%d.json' % t).get('roster', [])]
    now = {p['n'] for p in squad}
    def yy(n):
        a = span.get(n) or span.get(re.sub(r',? (Jr|Sr|II|III|IV)\.?$', '', n)); b = recent.get(n)
        f = a[0] if a else b[0] if b else None; l = b[1] if b else a[1] if a else None
        return f, 0 if n in now else l
    def rows(g, keys, keep):
        out = []
        for s in J('mlb_%s_%d.json' % (g, t))['stats'][0]['splits']:
            n = s['player'].get('fullName')
            if not n: continue
            f, l = yy(n); v = [s['stat'].get(k) for k in keys]
            v = [float(x) if isinstance(x, str) and re.match(r'^[\d.]+$', x) else x for x in v]
            if f and all(isinstance(x, (int, float)) for x in v) and keep(s['stat']): out.append(row(n, f, l, pos.get((s.get('position') or {}).get('abbreviation')), None, v))
        return out
    h = rows('h', ['homeRuns', 'hits', 'rbi', 'stolenBases', 'avg', 'gamesPlayed'], lambda s: s['atBats'] >= 400); h.sort(key=lambda x: -x['v'][5])
    p = rows('p', ['wins', 'strikeOuts', 'saves', 'era', 'gamesPlayed'], lambda s: s['gamesPlayed'] >= 20)
    wt = open(wiki.path('wt', r['wiki']), encoding='utf8').read()
    ws = yrs(infobox(wt, 'WORLD CHAMPIONS')); pen = yrs(infobox(wt, 'PENNANTS'))
    seas = [dict(y=x['yearID'], w=int(x['W']), l=int(x['L'])) for x in L['teams'] if x['franchID'] == LAHF[r['short']]]
    return dict(boards=[{'id': 'hitters', 'n': 'Hitters', 'cols': [C('hr', 'Home runs', 'home runs'), C('h', 'Hits', 'hits'), C('rbi', 'Runs batted in', 'runs batted in'), C('sb', 'Stolen bases', 'stolen bases'), C('avg', 'Batting average', 'batting average'), C('g', 'Games', 'games')], 'rows': h[:170]}, {'id': 'pitchers', 'n': 'Pitchers', 'cols': [C('w', 'Wins', 'wins'), C('so', 'Strikeouts', 'strikeouts'), C('sv', 'Saves', 'saves'), C('era', 'Earned run average', 'earned run average'), C('g', 'Games', 'games')], 'rows': p[:90]}],
        honours=[{'n': 'World Series', 'y': ws}, {'n': 'League pennants', 'y': pen}], squad=squad, bosses=coaches(r['id']), bossTitle='Managers', retired=retired(infobox(wt, 'retirednumbers', 'retired numbers')), seasons=seas, src=['MLB Stats API', 'Lahman Baseball Database'])

# ------------------------------------------------------------------ NFL
_nfl = {}
NFLA = {'OAK': 'LV', 'SD': 'LAC', 'STL': 'LAR', 'LA': 'LAR', 'WSH': 'WAS', 'JAC': 'JAX'}
DRA = {'GNB': 'GB', 'KAN': 'KC', 'NOR': 'NO', 'NWE': 'NE', 'SFO': 'SF', 'TAM': 'TB', 'SDG': 'LAC', 'RAI': 'LV', 'OAK': 'LV', 'LVR': 'LV', 'RAM': 'LAR', 'STL': 'LAR', 'LAR': 'LAR', 'PHO': 'ARI', 'CRD': 'ARI', 'BOS': 'NE'}
def nflbase():
    if _nfl: return _nfl
    tot = collections.defaultdict(lambda: collections.defaultdict(lambda: collections.Counter())); meta = {}; span = collections.defaultdict(lambda: collections.defaultdict(lambda: [9999, 0]))
    yrs_ = collections.defaultdict(set); keys = ['passing_yards', 'passing_tds', 'rushing_yards', 'rushing_tds', 'receiving_yards', 'receiving_tds', 'receptions', 'def_sacks', 'def_interceptions']
    for y in range(1999, 2027):
        for g in csv.DictReader(io.TextIOWrapper(gzip.open(os.path.join(RAW, 'nfl_wk_%d.csv.gz' % y)), encoding='utf8')):
            if g['season_type'] != 'REG': continue
            tm = g.get('team') or g.get('recent_team'); tm = NFLA.get(tm, tm); c = tot[tm][g['player_id']]
            for k in keys:
                v = g.get(k)
                if v and v != 'NA': c[k] += float(v)
            c['gp'] += 1; meta[g['player_id']] = (g['player_display_name'], g['position']); s = span[tm][g['player_id']]; s[0] = min(s[0], y); s[1] = max(s[1], y); yrs_[(tm, g['player_id'])].add(y)
    ros = collections.defaultdict(list)
    for p in csv.DictReader(open(os.path.join(RAW, 'nfl_ros.csv'), encoding='utf8')): ros[NFLA.get(p['team'], p['team'])].append(p)
    dr = collections.defaultdict(list)
    for d in csv.DictReader(open(os.path.join(RAW, 'nfl_draft.csv'), encoding='utf8')):
        a = d['team']; a = DRA.get(a, a)
        if a == 'HOU' and int(d['season']) < 1997 or a == 'TEN': a = 'TEN'
        if a == 'BAL' and int(d['season']) < 1984: a = 'IND'
        if a == 'STL' and int(d['season']) < 1988: a = 'ARI'
        dr[a].append(d)
    _nfl.update(years=yrs_, tot=tot, meta=meta, span=span, ros=ros, draft=dr); return _nfl
NP = {'QB': 'Quarterback', 'RB': 'Running back', 'FB': 'Fullback', 'WR': 'Wide receiver', 'TE': 'Tight end', 'T': 'Offensive tackle', 'OT': 'Offensive tackle', 'G': 'Guard', 'OG': 'Guard', 'C': 'Centre', 'OL': 'Offensive line', 'DE': 'Defensive end', 'DT': 'Defensive tackle', 'DL': 'Defensive line', 'NT': 'Nose tackle', 'LB': 'Linebacker', 'OLB': 'Linebacker', 'ILB': 'Linebacker', 'MLB': 'Linebacker', 'CB': 'Cornerback', 'DB': 'Defensive back', 'S': 'Safety', 'FS': 'Safety', 'SS': 'Safety', 'SAF': 'Safety', 'K': 'Kicker', 'P': 'Punter', 'LS': 'Long snapper'}
def nfl(r):
    N = nflbase(); a = r['short']; squad = []
    for p in N['ros'][a]:
        if p['status'] in ('ACT', 'RES', 'INA', 'PUP', 'NWT') and p['jersey_number'] not in ('', 'NA'): squad.append({'n': p['full_name'], 'no': int(float(p['jersey_number'])), 'p': NP.get(p['depth_chart_position'] or p['position'], NP.get(p['position'], p['position'])), 'col': p['college'].split(';')[0], 'b': int((p['birth_date'] or '0')[:4] or 0)})
    now = {p['full_name'] for p in N['ros'][a]}
    def board(i, n, cols, keys, mn):
        rows = []
        for pid, c in N['tot'][a].items():
            if c[keys[0]] < mn: continue
            nm, ps = N['meta'][pid]; f, l = N['span'][a][pid]; v = [round(c[k], 1) for k in keys]; v = [int(x) if x == int(x) else x for x in v]
            rows.append(row(nm, f, 0 if nm in now and l >= 2025 else l, NP.get(ps, ps), None, v))
        return {'id': i, 'n': n, 'cols': cols, 'rows': sorted(rows, key=lambda x: -x['v'][0])[:60]}
    boards = [board('passing', 'Passing since 1999', [C('py', 'Passing yards', 'passing yards'), C('ptd', 'Passing touchdowns', 'passing touchdowns')], ['passing_yards', 'passing_tds'], 600),
              board('rushing', 'Rushing since 1999', [C('ry', 'Rushing yards', 'rushing yards'), C('rtd', 'Rushing touchdowns', 'rushing touchdowns')], ['rushing_yards', 'rushing_tds'], 400),
              board('receiving', 'Receiving since 1999', [C('cy', 'Receiving yards', 'receiving yards'), C('ctd', 'Receiving touchdowns', 'receiving touchdowns'), C('rec', 'Catches', 'catches')], ['receiving_yards', 'receiving_tds', 'receptions'], 500),
              board('sacks', 'Sacks since 1999', [C('sk', 'Sacks', 'sacks')], ['def_sacks'], 8)]
    dr = []
    for d in N['draft'][a]:
        hof = d['hof'] == 'TRUE'; pb = int(float(d['probowls'] or 0)) if d['probowls'] not in ('', 'NA') else 0
        if d['round'] == '1' or hof or pb >= 3: dr.append({'n': re.sub(r'\s*HOF$', '', d['pfr_player_name']), 'y': int(d['season']), 'r': int(d['round']), 'k': int(d['pick']), 'p': NP.get(d['position'], d['position']), 'col': d['college'] if d['college'] != 'NA' else '', 'pb': pb, 'hof': 1 if hof else 0})
    wt = open(wiki.path('wt', r['wiki']), encoding='utf8').read()
    sb = [int(y) for y in yrs(infobox(wt, 'sb_champs'))]; lc = yrs(infobox(wt, 'league_champs')); cc = yrs(infobox(wt, 'conf_champs'))
    seas = {}
    for g in csv.DictReader(open(os.path.join(RAW, 'nfl_games.csv'), encoding='utf8')):
        if g['game_type'] != 'REG' or g['home_score'] in ('', 'NA'): continue
        for me, you, tm in ((g['home_score'], g['away_score'], g['home_team']), (g['away_score'], g['home_score'], g['away_team'])):
            if NFLA.get(tm, tm) == a: s = seas.setdefault(g['season'], [0, 0, 0]); s[0 if float(me) > float(you) else 1 if float(me) < float(you) else 2] += 1
    return dict(boards=boards, draft=sorted(dr, key=lambda d: d['y']), honours=[{'n': 'Super Bowl', 'y': [y for y in sb if (r['id'], y) not in LOST], 'note': 'season'}, {'n': 'League championships before the Super Bowl', 'y': sorted({y for y in lc if y not in sb and y < 1970} | {y for i, y in LOST if i == r['id']})}, {'n': 'Conference title', 'y': cc}], squad=squad, bosses=coaches(r['id']), bossTitle='Head coaches', retired=nflret(wt), seasons=[dict(y=k, w=v[0], l=v[1], d=v[2]) for k, v in sorted(seas.items())], src=['nflverse'])
def nflret(wt):
    out = {}
    for m in re.finditer(r'\n\|-?[^\n]*\n(?:[!|][^\n|]*\|)?\s*[!|]?\s*(?:[^\n|]*\|)?\s*\'*(\d{1,2})\'*\s*(?:\n\||\|\|)\s*(?:[^\n|]*\|)?\s*(?:\{\{sortname\|([^|}]+)\|([^|}]+)[^}]*\}\}|\'*\[\[([^|\]]+)(?:\|([^\]]+))?\]\])', wt[wt.lower().find('retired numbers'):][:9000]):
        n = (m.group(2) + ' ' + m.group(3)) if m.group(2) else (m.group(5) or m.group(4)); out.setdefault(n, {'no': m.group(1), 'n': T.name(n)})
    return list(out.values()) if len(out) < 30 else []

# ------------------------------------------------------------------ NBA
def nba(r):
    """Boards from Wikipedia's all-time roster: every number is for this team only."""
    es, text = nbaros.team(r['wiki']); wt = open(wiki.path('wt', r['wiki']), encoding='utf8').read(); ros = open(wiki.path('wt', 'Template:%s roster' % r['wiki']), encoding='utf8').read(); squad = []
    for m in re.finditer(r'\{\{player2?\s*\|([^{}]*)\}\}', ros, re.I):
        f = dict((a.strip().lower(), b.strip()) for a, b in (x.split('=', 1) for x in m.group(1).split('|') if '=' in x))
        if f.get('first') and f.get('last'): squad.append({'n': T.clean(f['first'] + ' ' + f['last']), 'no': f.get('num') if re.match(r'^\d+$', f.get('num', '')) else None, 'p': {'G': 'Guard', 'F': 'Forward', 'C': 'Center', 'PG': 'Point guard', 'SG': 'Shooting guard', 'SF': 'Small forward', 'PF': 'Power forward'}.get(re.split(r'[/ -]', f.get('pos', ''))[0], f.get('pos', '')), 'col': T.clean(re.sub(r'\[\[(?:[^|\]]*\|)?([^\]]*)\]\]', r'\1', f.get('college', ''))), 'b': int(f['dob'][:4]) if re.match(r'^\d{4}', f.get('dob', '')) else 0})
    now = {p['n'] for p in squad}; boards = []
    mk = lambda e, v: row(e['n'], e['y'][0][0], 0 if e['n'] in now else e['y'][-1][1], e['p'], None, v)
    full = [e for e in es if e.get('gp')]; tot = sorted((e for e in es if e.get('pts')), key=lambda e: -e['pts'])
    if full:
        boards.append({'id': 'players', 'n': 'All-time players', 'cols': [C('pts', 'Points', 'points'), C('reb', 'Rebounds', 'rebounds'), C('ast', 'Assists', 'assists'), C('gp', 'Games', 'games')], 'rows': [mk(e, [int(e[k] or 0) for k in ('pts', 'reb', 'ast', 'gp')]) for e in tot[:130]]})
        boards.append({'id': 'pergame', 'n': 'Per game', 'cols': [C('ppg', 'Points a game', 'points a game'), C('rpg', 'Rebounds a game', 'rebounds a game'), C('apg', 'Assists a game', 'assists a game')], 'rows': [mk(e, [e['ppg'], e['rpg'], e['apg']]) for e in sorted((e for e in full if e['gp'] >= 82 and e['ppg']), key=lambda e: -e['ppg'])[:90]]})
    elif tot: boards.append({'id': 'players', 'n': 'All-time players', 'cols': [C('pts', 'Points', 'points'), C('reb', 'Rebounds', 'rebounds'), C('ast', 'Assists', 'assists')], 'rows': [mk(e, [int(e[k] or 0) for k in ('pts', 'reb', 'ast')]) for e in tot[:130]]})
    else:
        by = {e['n']: e for e in es}
        for k, rs in nbaros.leaders(text).items():
            nm, un = {'pts': ('Points', 'points'), 'reb': ('Rebounds', 'rebounds'), 'ast': ('Assists', 'assists'), 'gp': ('Games', 'games')}[k]
            boards.append({'id': 'top-' + k, 'n': 'All-time ' + un, 'cols': [C(k, nm, un)], 'rows': [mk(by[n], [v]) if n in by else row(n, None, None, None, None, [v]) for n, v in rs]})
    return dict(boards=boards, squad=squad, honours=[*nbatitles(r['id'], yrs(infobox(wt, 'league_champs'))), {'n': 'Conference title', 'y': yrs(infobox(wt, 'conf_champs'))}], bosses=coaches(r['id']), bossTitle='Head coaches', retired=retired(infobox(wt, 'ret_nums')), src=['Wikipedia'])

# ------------------------------------------------------------------ Formula 1
_f1 = {}
def f1base():
    if not _f1:
        j = json.loads(zipfile.ZipFile(os.path.join(RAW, 'f1db.zip')).read('f1db.json')); _f1.update(j=j, d={d['id']: d for d in j['drivers']}, c={c['id']: c for c in j['constructors']}, gp={g['id']: g for g in j['grandsPrix']}, nat={c['id']: c['name'] for c in j['countries']})
    return _f1
F1C = {'f1-ferrari': ['ferrari'], 'f1-mclaren': ['mclaren'], 'f1-mercedes': ['mercedes'], 'f1-red-bull': ['red-bull'], 'f1-williams': ['williams'], 'f1-alpine': ['alpine'], 'f1-aston-martin': ['aston-martin'], 'f1-racing-bulls': ['racing-bulls', 'rb', 'toro-rosso', 'alphatauri'], 'f1-haas': ['haas'], 'f1-audi': ['audi'], 'f1-cadillac': ['cadillac'], 'f1-lotus': ['lotus'], 'f1-brabham': ['brabham'], 'f1-benetton': ['benetton'], 'f1-tyrrell': ['tyrrell']}
def f1(r):
    F = f1base(); j = F['j']; nm = lambda i: F['d'][i]['name']; nat = lambda i: F['nat'].get(F['d'][i]['nationalityCountryId'], '')
    champs = {(s['year'], x['driverId']) for s in j['seasons'] for x in (s.get('driverStandings') or []) if x.get('championshipWon')}
    if r['id'] in F1C:
        ids = F1C[r['id']]; c = collections.defaultdict(lambda: collections.Counter()); sp = {}; wins = []; ys = collections.Counter()
        for ra in j['races']:
            for x in ra.get('raceResults') or []:
                if x['constructorId'] not in ids or x['positionText'] in ('DNQ', 'DNPQ', 'DNS', 'EX', 'DNP'): continue
                e = c[x['driverId']]; e['s'] += 1; ys[ra['year']] += 0; e['w'] += x['positionNumber'] == 1; e['p'] += (x['positionNumber'] or 99) <= 3; e['pole'] += bool(x.get('polePosition')); q = sp.setdefault(x['driverId'], [ra['year'], ra['year']]); q[1] = ra['year']
                if x['positionNumber'] == 1: wins.append((ra['year'], F['gp'][ra['grandPrixId']]['fullName'], nm(x['driverId']))); ys[ra['year']] += 1
        ct = sorted({s['year'] for s in j['seasons'] for x in (s.get('constructorStandings') or []) if x.get('championshipWon') and x['constructorId'] in ids})
        dt = [(y, d) for y, d in sorted(champs) if d in sp and sum(1 for ra in j['races'] if ra['year'] == y for x in ra.get('raceResults') or [] if x['driverId'] == d and x['constructorId'] in ids) > 4]
        rows = [row(nm(i), sp[i][0], 0 if sp[i][1] == 2026 else sp[i][1], None, nat(i), [e['w'], e['pole'], e['p'], e['s']]) for i, e in c.items()]; rows.sort(key=lambda x: (-x['v'][0], -x['v'][3]))
        return dict(kind='maker', boards=[{'id': 'drivers', 'n': 'Drivers', 'cols': [C('w', 'Wins', 'race wins'), C('pole', 'Poles', 'pole positions'), C('pod', 'Podiums', 'podiums'), C('st', 'Starts', 'race starts')], 'rows': rows[:120]}],
            honours=[{'n': "Constructors' championship", 'y': ct}, {'n': "Drivers' championship", 'y': [y for y, _ in dt], 'who': [nm(d) for _, d in dt]}], squad=[{'n': nm(i), 'no': F['d'][i]['permanentNumber'], 'p': 'Driver', 'c': nat(i), 'b': int(F['d'][i]['dateOfBirth'][:4])} for i in sp if sp[i][1] == 2026], seasons=[dict(y=str(y), w=ys[y]) for y in sorted(ys)], firstWin=wins[0] if wins else None, src=['F1DB'])
    i = {'nico-rosberg': 'nico-rosberg', 'kimi-antonelli': 'kimi-antonelli'}.get(r['id'], r['id'])
    if i not in F['d']: i = next(k for k, d in F['d'].items() if d['name'] == r['name'])
    d = F['d'][i]; by, gps = {}, collections.Counter(); wl = []
    for ra in j['races']:
        for x in ra.get('raceResults') or []:
            if x['driverId'] != i or x['positionText'] in ('DNQ', 'DNPQ', 'DNS', 'DNP'): continue
            e = by.setdefault(ra['year'], dict(y=str(ra['year']), w=0, p=0, s=0, teams=[])); e['s'] += 1; e['w'] += x['positionNumber'] == 1; e['p'] += (x['positionNumber'] or 99) <= 3; t = F['c'][x['constructorId']]['name']
            if t not in e['teams']: e['teams'].append(t)
            if x['positionNumber'] == 1: gps[F['gp'][ra['grandPrixId']]['fullName']] += 1; wl.append((ra['year'], F['gp'][ra['grandPrixId']]['fullName']))
    for s in j['seasons']:
        for x in s.get('driverStandings') or []:
            if x['driverId'] == i and s['year'] in by: by[s['year']]['pos'] = x['positionNumber']
    ch = sorted(y for y, a in champs if a == i); mates = collections.Counter()
    for ra in j['races']:
        rr = ra.get('raceResults') or []; mine = {x['constructorId'] for x in rr if x['driverId'] == i}
        for x in rr:
            if x['constructorId'] in mine and x['driverId'] != i: mates[nm(x['driverId'])] += 1
    path = []
    for y in sorted(by):
        for t in by[y]['teams']:
            if path and path[-1]['n'] == t and path[-1]['t'] >= y - 1: path[-1]['t'] = y; path[-1]['w'] += by[y]['w']
            else: path.append({'n': t, 'f': y, 't': y, 'w': by[y]['w']})
    return dict(kind='person', born=d['dateOfBirth'], person={'Race wins': d['totalRaceWins'], 'Pole positions': d['totalPolePositions'], 'Podiums': d['totalPodiums'], 'Fastest laps': d['totalFastestLaps'], 'Race starts': d['totalRaceStarts'], 'World titles': len(ch)}, honours=[{'n': 'World championship', 'y': ch}], path=path, seasons=[by[y] for y in sorted(by)],
        boards=[{'id': 'races', 'n': 'Wins by grand prix', 'what': 1, 'cols': [C('w', 'Wins', 'wins')], 'rows': [row(g, None, None, None, None, [n]) for g, n in gps.most_common(30)]}, {'id': 'mates', 'n': 'Races alongside each team-mate', 'cols': [C('s', 'Races together', 'races together')], 'rows': [row(g, None, None, None, None, [n]) for g, n in mates.most_common(20) if n >= 5]}], firstWin=wl[0] if wl else None, src=['F1DB'])
