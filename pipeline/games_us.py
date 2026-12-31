"""NBA, NFL, NHL and MLB. Results: FiveThirtyEight (CC BY 4.0, NBA from 1946 and NFL from 1920), nflverse (CC BY 4.0), sportsdataverse (CC BY 4.0), Retrosheet, NHL.
Player lines: sportsdataverse from 1993/94, nflverse from 1999, NHL for every season, Lahman and MLB Stats API for every season."""
import collections, csv, functools, glob, gzip, io, json, os, re, zipfile, wiki, tables as T, us
from seasons import C, RAW, Season, split, won, write
rd = lambda f: csv.DictReader(open(os.path.join(RAW, f), encoding='utf8'))
nn = lambda v: int(float(v)) if v not in (None, '', 'NA', 'nan') else 0
back = lambda nm, y: y - 1
same = lambda nm, y: y
# the one NBA Cup game that counts for nothing in the table. No other game is played that day
def cup(d): return 'NBA Cup final' if d in ('2023-12-09', '2024-12-17', '2025-12-16') else None
def reg(c): return c in ('Regular season', 'ABA regular season')
def series(s, comp='Playoffs'):
    """Name playoff games by series and game number when the source gives no round."""
    n, last, k = 0, None, 0
    for g in sorted((g for g in s.g if s.c[g[1]].endswith(comp)), key=lambda g: g[0]):
        if g[3] != last: n += 1; k = 0; last = g[3]
        k += 1
        if not g[2]: g[2] = 'Series %d, game %d' % (n, k)

# ------------------------------------------------------------------ NBA
FRAN = {'philadelphia-76ers': 'Sixers', 'portland-trail-blazers': 'Trailblazers'}
OLDNBA = {'BLB': 'Baltimore Bullets', 'STB': 'St. Louis Bombers', 'MIL': 'Milwaukee Bucks', 'CHI': 'Chicago Bulls', 'WSC': 'Washington Capitols', 'CLE': 'Cleveland Cavaliers', 'BOS': 'Boston Celtics', 'BUF': 'Buffalo Braves', 'LAC': 'Los Angeles Clippers', 'SDC': 'San Diego Clippers', 'KEN': 'Kentucky Colonels', 'MNP': 'Minnesota Pipers', 'PTC': 'Pittsburgh Condors', 'PTP': 'Pittsburgh Pipers', 'DNN': 'Denver Nuggets (1949)', 'DTF': 'Detroit Falcons', 'FLO': 'The Floridians', 'MMF': 'Miami Floridians', 'MNM': 'Minnesota Muskies', 'MEM': 'Memphis Grizzlies', 'VAN': 'Vancouver Grizzlies', 'ATL': 'Atlanta Hawks', 'MLH': 'Milwaukee Hawks', 'STL': 'St. Louis Hawks', 'TRI': 'Tri-Cities Blackhawks', 'MIA': 'Miami Heat', 'CHA': 'Charlotte Bobcats', 'CHO': 'Charlotte Hornets', 'TRH': 'Toronto Huskies', 'PIT': 'Pittsburgh Ironmen', 'NOJ': 'New Orleans Jazz', 'UTA': 'Utah Jazz', 'INJ': 'Indianapolis Jets', 'CIN': 'Cincinnati Royals', 'KCK': 'Kansas City Kings', 'KCO': 'Kansas City-Omaha Kings', 'ROC': 'Rochester Royals', 'SAC': 'Sacramento Kings', 'NYK': 'New York Knicks', 'LAL': 'Los Angeles Lakers', 'MNL': 'Minneapolis Lakers', 'ORL': 'Orlando Magic', 'DAL': 'Dallas Mavericks', 'BRK': 'Brooklyn Nets', 'NJA': 'New Jersey Americans', 'NJN': 'New Jersey Nets', 'NYA': 'New York Nets', 'NYN': 'New York Nets', 'DEN': 'Denver Nuggets', 'DNA': 'Denver Nuggets', 'DNR': 'Denver Rockets', 'INO': 'Indianapolis Olympians', 'INA': 'Indiana Pacers', 'IND': 'Indiana Pacers', 'AND': 'Anderson Packers', 'CHH': 'Charlotte Hornets', 'NOH': 'New Orleans Hornets', 'NOK': 'New Orleans Hornets', 'NOP': 'New Orleans Pelicans', 'DET': 'Detroit Pistons', 'FTW': 'Fort Wayne Pistons', 'TOR': 'Toronto Raptors', 'CLR': 'Cleveland Rebels', 'SHE': 'Sheboygan Red Skins', 'HOU': 'Houston Rockets', 'SDR': 'San Diego Rockets', 'SDA': 'San Diego Conquistadors', 'SDS': 'San Diego Sails', 'PHI': 'Philadelphia 76ers', 'SYR': 'Syracuse Nationals', 'MMP': 'Memphis Pros', 'MMS': 'Memphis Sounds', 'MMT': 'Memphis Tams', 'NOB': 'New Orleans Buccaneers', 'CAR': 'Carolina Cougars', 'HSM': 'Houston Mavericks', 'SSL': 'Spirits of St. Louis', 'DLC': 'Dallas Chaparrals', 'SAA': 'San Antonio Spurs', 'SAS': 'San Antonio Spurs', 'TEX': 'Texas Chaparrals', 'OAK': 'Oakland Oaks', 'VIR': 'Virginia Squires', 'WSA': 'Washington Caps', 'CHS': 'Chicago Stags', 'ANA': 'Anaheim Amigos', 'LAS': 'Los Angeles Stars', 'UTS': 'Utah Stars', 'PRO': 'Providence Steamrollers', 'PHO': 'Phoenix Suns', 'OKC': 'Oklahoma City Thunder', 'SEA': 'Seattle SuperSonics', 'MIN': 'Minnesota Timberwolves', 'POR': 'Portland Trail Blazers', 'GSW': 'Golden State Warriors', 'PHW': 'Philadelphia Warriors', 'SFW': 'San Francisco Warriors', 'WAT': 'Waterloo Hawks', 'BAL': 'Baltimore Bullets', 'CAP': 'Capital Bullets', 'CHP': 'Chicago Packers', 'CHZ': 'Chicago Zephyrs', 'WAS': 'Washington Wizards', 'WSB': 'Washington Bullets'}
@functools.lru_cache(None)
def nbaelo():
    out = collections.defaultdict(list)
    for g in rd('nba_elo.csv'):
        if int(g['year_id']) <= 2015: out[g['fran_id'] if g['team_id'] != 'CHH' else 'Hornets'].append(g)
    return out
ESPN = {'charlotte-hornets': (30, 2005, 2100), 'new-orleans-pelicans': (3, 2003, 2100)}
@functools.lru_cache(None)
def nbabox(y):
    import pyarrow.parquet as pq
    K = ['game_id', 'season_type', 'game_date', 'athlete_id', 'athlete_display_name', 'team_id', 'team_display_name', 'minutes', 'field_goals_made', 'three_point_field_goals_made', 'rebounds', 'assists', 'steals', 'blocks', 'points', 'starter', 'did_not_play', 'athlete_jersey', 'athlete_position_abbreviation', 'home_away', 'team_score', 'opponent_team_id', 'opponent_team_display_name', 'opponent_team_score']
    t = pq.read_table(os.path.join(RAW, 'nba_box_%d.parquet' % y)); K = [k for k in K if k in t.column_names]; by = collections.defaultdict(list); cols = {k: t.column(k).to_pylist() for k in K}
    for i in range(t.num_rows): by[(cols['team_id'][i], cols['game_id'][i])].append({k: cols[k][i] for k in K})
    csv.field_size_limit(10 ** 8); sch = {int(g['game_id']): g for g in rd('nba_sch_%d.csv' % y) if g['game_id']}
    return by, sch
@functools.lru_cache(None)
def nbatot(y):
    p = os.path.join(RAW, 'nba_ps_%d.csv' % y); out = collections.defaultdict(dict); K = {'gamesPlayed': 0, 'points': 1, 'totalRebounds': 2, 'assists': 3, 'steals': 4, 'blocks': 5, 'threePointFieldGoalsMade': 6}; csv.field_size_limit(10 ** 8)
    if not os.path.exists(p): return out
    for x in csv.DictReader(open(p, encoding='utf8')):
        n = x['stat_name'].split('-')[0]
        if x['season'] != str(y) or n not in K or not x['team_id'] or (x['category'] != 'totals' and n != 'gamesPlayed'): continue
        e = out[nn(x['team_id'])].setdefault(int(x['athlete_id']), (x['athlete_display_name'], x['athlete_position_abbreviation'], [0] * 7)); v = re.split('-', x['display_value'].replace(',', ''))[0]; e[2][K[n]] = max(e[2][K[n]], nn(v) if re.match(r'[\d.]+$', v) else 0)
    return out
NBAID = {'Hawks': 1, 'Celtics': 2, 'Pelicans': 3, 'Bulls': 4, 'Cavaliers': 5, 'Mavericks': 6, 'Nuggets': 7, 'Pistons': 8, 'Warriors': 9, 'Rockets': 10, 'Pacers': 11, 'Clippers': 12, 'Lakers': 13, 'Heat': 14, 'Bucks': 15, 'Timberwolves': 16, 'Nets': 17, 'Knicks': 18, 'Magic': 19, 'Sixers': 20, 'Suns': 21, 'Trailblazers': 22, 'Kings': 23, 'Spurs': 24, 'Thunder': 25, 'Jazz': 26, 'Wizards': 27, 'Raptors': 28, 'Grizzlies': 29, 'Hornets': 30}
BPOS = {'PG': 'Point guard', 'SG': 'Shooting guard', 'SF': 'Small forward', 'PF': 'Power forward', 'C': 'Center', 'G': 'Guard', 'F': 'Forward'}
def nba(r):
    fran = FRAN.get(r['id'], r['name'].split()[-1]); S = {}
    for g in nbaelo()[fran]:
        y = int(g['year_id']) - 1; s = S.get(y) or S.setdefault(y, Season(y, split(y))); m, d, yy = g['date_game'].split('/'); po = g['is_playoffs'] == '1'; aba = 'ABA ' if g['lg_id'] == 'ABA' else ''
        s.game('%s-%02d-%02d' % (yy, int(m), int(d)), (aba + 'playoffs' if aba else 'Playoffs') if po else aba + 'regular season' if aba else 'Regular season', '', OLDNBA[g['opp_id']], {'H': 0, 'A': 1}.get(g['game_location'], 2), nn(g['pts']), nn(g['opp_pts']))
    tid = NBAID[fran]
    for y in range(1994, 2028):
        me = 3 if fran == 'Hornets' and y <= 2002 else tid
        if fran == 'Pelicans' and y <= 2002: continue
        by, sch = nbabox(y); s = None
        for (t, gid), l in sorted(by.items(), key=lambda kv: str(kv[1][0]['game_date'])):
            a = l[0]
            if t != me or a['season_type'] not in (2, 3, 5) or a['team_score'] is None or not a['opponent_team_id'] or a['opponent_team_id'] > 30: continue
            s = s or S.setdefault(y - 1, Season(y - 1, split(y - 1))); g = sch.get(gid) or {}; comp = cup(str(a['game_date'])[:10]) or {2: 'Regular season', 3: 'Playoffs', 5: 'Play-in'}[a['season_type']]; played = [p for p in l if (p['minutes'] or 0) > 0 or (p['points'] or 0) > 0]
            P = lambda p: s.who(p['athlete_id'], p['athlete_display_name'], BPOS.get(p['athlete_position_abbreviation'], ''), nn(p['athlete_jersey']) if str(p['athlete_jersey'] or '').isdigit() else 0)
            for p in played: s.stat(comp, P(p), [1, p['points'], p['rebounds'], p['assists'], p['steals'], p['blocks'], p['three_point_field_goals_made']])
            st = sorted((p for p in l if p['starter']), key=lambda p: ['PG', 'SG', 'G', 'SF', 'F', 'PF', 'C'].index(p['athlete_position_abbreviation']) if p['athlete_position_abbreviation'] in BPOS else 3); top = []
            for k in ('points', 'rebounds', 'assists'):
                b = max(played, key=lambda p: p[k] or 0, default=None)
                if b and b[k]: top += [P(b), b[k]]
            note = re.sub(r'^(?:East|West)\w*\s*-?\s*', '', re.split(r' - Game', g.get('notes_headline') or '')[0]); gm = re.search(r'Game (\d)', g.get('notes_headline') or ''); rnd = (note + (', game ' + gm[1] if gm else '')) if comp == 'Playoffs' and gm else ''
            at = 2 if g.get('neutral_site') == 'true' else 0 if a['home_away'] == 'home' else 1
            x = {k: v for k, v in dict(l=[P(p) for p in st] if len(st) == 5 else None, q=top if len(top) == 6 else None, a=nn(g.get('attendance')) or None).items() if v}; day = str(a['game_date'])
            old = next((z for z in s.g if z[0] == day), None) or next((z for z in s.g if abs(int(z[0].replace('-', '')) - int(day.replace('-', ''))) <= 1 and (z[5], z[6]) == (nn(a['team_score']), nn(a['opponent_team_score']))), None) if y <= 2015 else None
            if old:         # the long results file has every game, the box scores add who played
                if x and len(old) < 8: old.append(x)
                if rnd: old[2] = rnd
            elif y > 2015: s.game(day, comp, rnd, a['opponent_team_display_name'], at, nn(a['team_score']), nn(a['opponent_team_score']), **x)
        if y > 2015 and s:                          # games with no box score still have a result
            have = {z[0] for z in s.g}
            for g in sch.values():
                h, v = nn(g['home_id']), nn(g['away_id'])
                if me not in (h, v) or g['season_type'] not in ('2', '3', '5') or g['status_type_completed'] != 'true' or g['game_date'] in have or max(h, v) > 30: continue
                sd, od = ('home', 'away') if h == me else ('away', 'home'); s.game(g['game_date'], cup(g['game_date'][:10]) or {'2': 'Regular season', '3': 'Playoffs', '5': 'Play-in'}[g['season_type']], '', g[od + '_display_name'], 0 if h == me else 1, nn(g[sd + '_score']), nn(g[od + '_score']))
        tot = nbatot(y).get(me) if s else None
        if tot:
            keep = s.st.pop(s.at(s.c, 'Regular season'), {})
            for i, (n, p, v) in tot.items():
                if v[0]: s.stat('Regular season', s.who(i, n, BPOS.get(p, '')), v)
    import wseasons; got = wseasons.nba(r, S); print(r['id'], dict(got), flush=True); W = won(r['id'], back)
    for y, s in S.items():
        series(s); series(s, 'ABA playoffs')
        l = sorted((g for g in s.g if s.c[g[1]] == 'Playoffs'), key=lambda g: g[0])
        if l and re.search('title|championship', ' '.join(W.get(y, []))) and l[-1][2].startswith('Series'):
            for g in l:
                if g[3] == l[-1][3]: g[2] = re.sub(r'Series \d+', 'NBA Finals', g[2])
    ex = {y: {'won': W[y]} for y in S if W.get(y)}
    for y in S:
        if y < 1993 and any(c.startswith('ABA') for c in S[y].c): ex.setdefault(y, {})['lg'] = 'ABA'
    return write(r['id'], 'basketball', [C('gp', 'Games', 'games'), C('pts', 'Points', 'points'), C('reb', 'Rebounds', 'rebounds'), C('ast', 'Assists', 'assists'), C('stl', 'Steals', 'steals'), C('blk', 'Blocks', 'blocks'), C('tpm', 'Three-pointers', 'three-pointers'), C('ppg', 'Points per game', 'points per game'), C('rpg', 'Rebounds per game', 'rebounds per game'), C('apg', 'Assists per game', 'assists per game')], S.values(), reg, (1, 2, 3, 7, 8, 9), (1, 7, 0), ex, ['FiveThirtyEight', 'sportsdataverse', 'Wikipedia'])

# ------------------------------------------------------------------ NFL
N538 = {'WAS': 'WSH', 'LV': 'OAK'}
OLDNFL = {'RII': 'Rock Island Independents', 'BCL': 'Baltimore Colts (1947 to 1950)', 'NYY': 'New York Yanks', 'DTX': 'Dallas Texans', 'CIN1': 'Cincinnati Reds', 'BKN': 'Brooklyn Dodgers', 'PRV': 'Providence Steam Roller', 'FYJ': 'Frankford Yellow Jackets', 'SIS': 'Staten Island Stapletons', 'POR': 'Portsmouth Spartans', 'CAN': 'Canton Bulldogs', 'AKR': 'Akron Pros', 'DAY': 'Dayton Triangles', 'BFF': 'Buffalo All-Americans', 'RCH': 'Rochester Jeffersons', 'DUL': 'Duluth Kelleys', 'RAC': 'Racine Legion', 'MIL': 'Milwaukee Badgers', 'MNN': 'Minneapolis Marines', 'COL': 'Columbus Panhandles', 'HAM': 'Hammond Pros', 'EVN': 'Evansville Crimson Giants', 'TOL': 'Toledo Maroons', 'KCB': 'Kansas City Cowboys', 'POT': 'Pottsville Maroons', 'LAB': 'Los Angeles Buccaneers', 'HRT': 'Hartford Blues', 'NYK': 'New York Yankees', 'CLT': 'Cleveland Tigers', 'CLI': 'Cleveland Indians', 'CLB': 'Cleveland Bulldogs', 'DTH': 'Detroit Heralds', 'DPN': 'Detroit Panthers', 'DWL': 'Detroit Wolverines', 'LOU': 'Louisville Brecks', 'MUN': 'Muncie Flyers', 'CHT': 'Chicago Tigers', 'BBA': 'Buffalo Bisons', 'BDA': 'Brooklyn Lions', 'ORG': 'Orange Tornadoes', 'NWK': 'Newark Tornadoes', 'SLG': 'St. Louis Gunners', 'CBD': 'Cleveland Bulldogs', 'TON': 'Tonawanda Kardex', 'WSN': 'Washington Senators', 'BRO': 'Brooklyn Dodgers', 'BTY': 'Boston Yanks', 'KEN': 'Kenosha Maroons', 'OOR': 'Oorang Indians', 'SEN': 'Washington Senators', 'STP': 'St. Paul Ideals', 'WHE': 'Wheeling Stogies'}
@functools.lru_cache(None)
def nflnames(): return {r['short']: r['name'] for r in wiki.registry() if r['league'] == 'nfl'}
def nflname(a, y=2030):
    MOVED = {'IND': [(1983, 'Baltimore Colts')], 'TEN': [(1996, 'Houston Oilers'), (1998, 'Tennessee Oilers')], 'LAR': [(1945, 'Cleveland Rams'), (1994, 'Los Angeles Rams'), (2015, 'St. Louis Rams')], 'ARI': [(1959, 'Chicago Cardinals'), (1987, 'St. Louis Cardinals'), (1993, 'Phoenix Cardinals')], 'LV': [(1981, 'Oakland Raiders'), (1994, 'Los Angeles Raiders'), (2019, 'Oakland Raiders')], 'LAC': [(1960, 'Los Angeles Chargers'), (2016, 'San Diego Chargers')], 'KC': [(1962, 'Dallas Texans')], 'NE': [(1970, 'Boston Patriots')], 'WAS': [(1936, 'Boston Redskins'), (2019, 'Washington Redskins'), (2021, 'Washington Football Team')], 'NYJ': [(1962, 'Titans of New York')], 'PIT': [(1939, 'Pittsburgh Pirates')], 'DET': [(1933, 'Portsmouth Spartans')], 'CHI': [(1920, 'Decatur Staleys'), (1921, 'Chicago Staleys')]}
    for last, n in MOVED.get(a, ()):
        if y <= last: return n
    return nflnames().get(a) or OLDNFL.get(a) or a
@functools.lru_cache(None)
def nflweeks():
    out = collections.defaultdict(list)
    for y in range(1999, 2027):
        for g in csv.DictReader(io.TextIOWrapper(gzip.open(os.path.join(RAW, 'nfl_wk_%d.csv.gz' % y)), encoding='utf8')):
            t = g.get('team') or g.get('recent_team'); out[(us.NFLA.get(t, t), y)].append(g)
    return out
@functools.lru_cache(None)
def depth(y):
    """First choices on the depth chart, counted over the season: (team) -> side -> position -> names."""
    p = os.path.join(RAW, 'nfl_dc_%d.csv' % y); out = collections.defaultdict(lambda: collections.defaultdict(collections.Counter)); weeks = collections.defaultdict(set)
    if os.path.exists(p):
        for x in csv.DictReader(open(p, encoding='utf8')):
            if x['depth_team'] != '1' or x['game_type'] != 'REG' or x['formation'] not in ('Offense', 'Defense'): continue
            t = us.NFLA.get(x['club_code'].strip(), x['club_code'].strip()); out[t][x['formation']][(x['depth_position'], x['position'], x['full_name'], nn(x['jersey_number']) if x['jersey_number'].isdigit() else 0)] += 1
    elif os.path.exists(p + '.gz'):
        for x in csv.DictReader(io.TextIOWrapper(gzip.open(p + '.gz'), encoding='utf8')):
            if x['pos_rank'] != '1' or not ('%d-09' % y <= x['dt'][:7] <= '%d-12' % y) or 'Special' in x['pos_grp']: continue
            t = us.NFLA.get(x['team'], x['team']); side = 'Defense' if ' D' in x['pos_grp'] else 'Offense'; out[t][side][(x['pos_abb'], x['pos_abb'], x['player_name'], 0)] += 1
    return out
OFF = [('LT', 1), ('LG', 1), ('C', 1), ('RG', 1), ('RT', 1), ('QB', 1), ('RB', 1), ('TE', 1), ('WR', 3)]
def nflxi(s, y, a):
    D = depth(y).get(a)
    if not D: return
    fix = {'HB': 'RB', 'TB': 'RB', 'LWR': 'WR', 'RWR': 'WR', 'SWR': 'WR', 'SE': 'WR', 'FL': 'WR', 'OC': 'C', 'LOT': 'LT', 'ROT': 'RT', 'LOG': 'LG', 'ROG': 'RG', 'T': 'LT'}; by = collections.defaultdict(list)
    for (dp, ps, n, no), c in D['Offense'].most_common(): by[fix.get(dp.strip().upper(), dp.strip().upper())].append((n, no))
    line = []; used = set()
    for ps, k in OFF:
        for n, no in by[ps]:
            if k and n not in used: used.add(n); line.append((ps, n, no)); k -= 1
        if k: break
    if len(line) >= 10: s.x['xi'] = [dict(n='Offence', l=[s.who(T.key(n), n, us.NP.get(p, 'Offensive tackle' if p in ('LT', 'RT') else 'Guard' if p in ('LG', 'RG') else p), no) for p, n, no in line], q=[p for p, _, _ in line])]
    d = [(dp, ps, n, no) for (dp, ps, n, no), c in D['Defense'].most_common()]; seen = set(); keep = []
    for dp, ps, n, no in d:
        if n not in seen and len(keep) < 11: seen.add(n); keep.append((dp, ps, n, no))
    if len(keep) == 11 and s.x.get('xi'):
        lay = lambda q: 0 if re.search(r'DE|DT|NT|^L?R?E$|DL', q[0] + q[1]) else 2 if re.search(r'CB|S$|DB|FS|SS', q[1] + ' ' + q[0]) else 1; keep.sort(key=lay)
        s.x['xi'].append(dict(n='Defence', l=[s.who(T.key(n), n, us.NP.get(ps, ps), no) for dp, ps, n, no in keep], q=[str(lay(k)) for k in keep]))
def nflcode(a, y):
    """Old rosters use the letters of the city at the time, and some letters were used by more than one team."""
    W = {'ARI': [(1920, 1943, 'CHC'), (1945, 1959, 'CHC'), (1960, 1987, 'STL'), (1988, 1993, 'PHO'), (1994, 1998, 'ARI')], 'ATL': [(1966, 1998, 'ATL')], 'BAL': [(1996, 1998, 'BAL')], 'BUF': [(1960, 1998, 'BUF')], 'CAR': [(1995, 1998, 'CAR')], 'CHI': [(1922, 1959, 'CHB'), (1960, 1998, 'CHI')], 'CIN': [(1968, 1998, 'CIN')], 'CLE': [(1946, 1995, 'CLE')],
         'DAL': [(1960, 1962, 'COW'), (1963, 1998, 'DAL')], 'DEN': [(1960, 1998, 'DEN')], 'DET': [(1930, 1933, 'POR'), (1934, 1998, 'DET')], 'GB': [(1921, 1998, 'GB')], 'TEN': [(1960, 1996, 'HOU'), (1997, 1998, 'TEN')], 'IND': [(1953, 1983, 'BAL'), (1984, 1998, 'IND')], 'JAX': [(1995, 1998, 'JAX')], 'KC': [(1960, 1962, 'TEX'), (1963, 1998, 'KC')],
         'LV': [(1960, 1981, 'OAK'), (1982, 1994, 'RAI'), (1995, 1998, 'OAK')], 'LAC': [(1961, 1998, 'SD')], 'LAR': [(1937, 1945, 'CLE'), (1946, 1949, 'RAM'), (1950, 1959, 'LA'), (1960, 1960, 'RAM'), (1961, 1981, 'LA'), (1982, 1994, 'RAM'), (1995, 1998, 'STL')], 'MIA': [(1966, 1998, 'MIA')], 'MIN': [(1961, 1998, 'MIN')], 'NE': [(1960, 1970, 'BOS'), (1971, 1998, 'NE')],
         'NO': [(1967, 1998, 'NO')], 'NYG': [(1925, 1926, 'NY'), (1927, 1928, 'NYG'), (1929, 1945, 'NY'), (1946, 1951, 'NYG'), (1952, 1959, 'NY'), (1960, 1998, 'NYG')], 'NYJ': [(1960, 1962, 'NYT'), (1963, 1998, 'NYJ')], 'PHI': [(1933, 1942, 'PHI'), (1944, 1998, 'PHI')], 'PIT': [(1933, 1942, 'PIT'), (1945, 1998, 'PIT')], 'SF': [(1946, 1998, 'SF')], 'SEA': [(1976, 1998, 'SEA')], 'TB': [(1976, 1998, 'TB')], 'WAS': [(1932, 1936, 'BOS'), (1937, 1998, 'WAS')]}
    return next((c for f, t, c in W[a] if f <= y <= t), None)
RP = {'OL': 'Offensive line', 'DL': 'Defensive line', 'DB': 'Defensive back', 'LB': 'Linebacker', 'RB': 'Running back', 'WR': 'Wide receiver', 'TE': 'Tight end', 'QB': 'Quarterback', 'K': 'Kicker', 'P': 'Punter', 'SPEC': 'Special teams'}
@functools.lru_cache(None)
def nflold(y):
    out = collections.defaultdict(list); p = os.path.join(RAW, 'nfl_ro_%d.csv' % y)
    for g in csv.DictReader(open(p, encoding='utf8')) if os.path.exists(p) else ():
        if g['status'] not in ('CUT', 'NWT', 'RET') and g['full_name'].strip(): out[g['team']].append(g)
    return out
NCOL = ['passing_yards', 'passing_tds', 'rushing_yards', 'rushing_tds', 'receiving_yards', 'receiving_tds', 'receptions', 'def_sacks', 'def_interceptions']
def nfl(r):
    a = r['short']; S = {}; old = N538.get(a, a); RND = {'WC': 'Wild card round', 'DIV': 'Divisional round', 'CON': 'Conference championship', 'SB': 'Super Bowl'}
    for g in rd('nfl_538.csv'):
        y = int(g['season'])
        if y >= 1999 or old not in (g['team1'], g['team2']) or not g['score1']: continue
        h = g['team1'] == old; opp = g['team2'] if h else g['team1']; opp = {'WSH': 'WAS', 'OAK': 'LV'}.get(opp, opp); s = S.get(y) or S.setdefault(y, Season(y, str(y))); us_, th = nn(g['score1']), nn(g['score2'])
        s.game(g['date'], 'Playoffs' if g['playoff'] == '1' else 'Regular season', '', nflname(opp, y), 2 if g['neutral'] == '1' else 0 if h else 1, *((us_, th) if h else (th, us_)))
    W = nflweeks(); lines = {}
    for (t, y), l in W.items():
        if t == a: lines[y] = collections.defaultdict(list); [lines[y][(g['season_type'], int(g['week']))].append(g) for g in l]
    for g in rd('nfl_games.csv'):
        y = int(g['season']); h, v = (us.NFLA.get(g[k], g[k]) for k in ('home_team', 'away_team'))
        if a not in (h, v): continue
        s = S.get(y) or S.setdefault(y, Season(y, str(y))); me, you = ('home', 'away') if h == a else ('away', 'home'); done = g['home_score'] not in ('', 'NA'); po = g['game_type'] != 'REG'
        if not done: continue
        P = lambda i, n, p='': s.who(T.key(n), n, us.NP.get(p, p)); pl = lines.get(y, {}).get(('POST' if po else 'REG', int(g['week'])), []); top = []
        for k in ('passing_yards', 'rushing_yards', 'receiving_yards'):
            b = max(pl, key=lambda p: nn(p[k]), default=None)
            if b and nn(b[k]) > 0: top += [P(0, b['player_display_name'], b['position']), nn(b[k])]
        for p in pl:
            v_ = [float(p[k]) if p.get(k) not in (None, '', 'NA') else 0 for k in NCOL]
            if any(v_): s.stat('Playoffs' if po else 'Regular season', P(0, p['player_display_name'], p['position']), [1] + v_)
        qb = g[me + '_qb_name']
        s.game(g['gameday'], 'Playoffs' if po else 'Regular season', RND.get(g['game_type'], 'Week ' + g['week']), nflname(v if h == a else h, y), 2 if g['location'] == 'Neutral' else 0 if h == a else 1, nn(g[me + '_score']), nn(g[you + '_score']), sp=P(0, qb, 'QB') if qb not in ('', 'NA') else None, q=top if len(top) == 6 else None, m=g[me + '_coach'], ot=1 if g['overtime'] == '1' else None)
    for y, s in S.items():
        ro = nflold(y).get(nflcode(a, y), []) if y < 1999 else []
        if len(ro) >= 14: s.x['r'] = list(dict.fromkeys(s.who(T.key(g['full_name']), g['full_name'].strip(), RP.get(g['position'], ''), nn(g['jersey_number']) or 0) for g in sorted(ro, key=lambda g: (list(RP).index(g['position']) if g['position'] in RP else 99, g['last_name']))))
        nflxi(s, y, a); series(s); s.g.sort(key=lambda g: g[0])
        for g in s.g:
            if g[2].startswith('Series'): g[2] = 'Super Bowl' if g[4] == 2 and y >= 1966 and g is s.g[-1] else ''
    W_ = won(r['id'], same); ex = {}
    for y, s in S.items():
        e = ex[y] = {'won': W_[y]} if W_.get(y) else {}; m = collections.Counter(g[7]['m'] for g in s.g if len(g) > 7 and g[7].get('m'))
        if m: e['m'] = [k for k, _ in m.most_common(2)]
        if nflname(a, y) != r['name']: e['lg'] = 'as the ' + nflname(a, y)
    return write(r['id'], 'american-football', [C('gp', 'Games', 'games'), C('py', 'Passing yards', 'passing yards'), C('ptd', 'Passing touchdowns', 'passing touchdowns'), C('ry', 'Rushing yards', 'rushing yards'), C('rtd', 'Rushing touchdowns', 'rushing touchdowns'), C('cy', 'Receiving yards', 'receiving yards'), C('ctd', 'Receiving touchdowns', 'receiving touchdowns'), C('rec', 'Catches', 'catches'), C('sk', 'Sacks', 'sacks'), C('int', 'Interceptions', 'interceptions')], S.values(), reg, (1, 3, 5, 8), (1, 3, 5), ex, ['nflverse', 'FiveThirtyEight'])

# ------------------------------------------------------------------ NHL
HP = {'C': 'Centre', 'L': 'Left wing', 'R': 'Right wing', 'D': 'Defence', 'G': 'Goalkeeper'}
def nhl(r):
    fid = us.NHLT[r['short']]; S = {}; ex = {}
    dn = lambda o: o.get('default', '') if isinstance(o, dict) else o or ''
    for t in {x['triCode'] for x in us.J('nhl_team.json')['data'] if x['franchiseId'] == fid}:
        for f in sorted(glob.glob(os.path.join(wiki.CACHE, 'nhl', 'g_%s_*.json' % t))):
            ss = f[-13:-5]; y = int(ss[:4]); mine = [x for x in us.J('nhl_team.json')['data'] if x['franchiseId'] == fid and x['triCode'] == t]
            if not any(x['firstSeasonId'] <= int(ss) <= (x['lastSeasonId'] or 99999999) for x in mine): continue
            s = S.get(y) or S.setdefault(y, Season(y, split(y))); nm = None
            for k in (2, 3):
                p = os.path.join(wiki.CACHE, 'nhl', 'p%d_%s_%s.json' % (k, t, ss))
                if not os.path.exists(p): continue
                d = json.load(open(p, encoding='utf8')); comp = 'Regular season' if k == 2 else 'Playoffs'
                for x in d.get('skaters') or []: s.stat(comp, s.who(x['playerId'], dn(x['firstName']) + ' ' + dn(x['lastName']), HP.get(x['positionCode'], '')), [x.get(k) or 0 for k in ('gamesPlayed', 'goals', 'assists', 'points', 'penaltyMinutes')])
                for x in d.get('goalies') or []: s.stat(comp, s.who(x['playerId'], dn(x['firstName']) + ' ' + dn(x['lastName']), 'Goalkeeper'), [x.get(k) or 0 for k in ('gamesPlayed', 'wins', 'shutouts', 'goalsAgainst', 'saves')], True)
            for g in json.load(open(f, encoding='utf8')).get('games') or []:
                if g['gameType'] not in (2, 3) or g['homeTeam'].get('score') is None: continue
                h = g['homeTeam']['abbrev'] == t; me, you = (g['homeTeam'], g['awayTeam']) if h else (g['awayTeam'], g['homeTeam']); full = lambda q: (dn(q['placeName']) + ' ' + dn(q.get('commonName'))).strip().replace('Montréal Can', 'Montreal Can'); nm = full(me); st = g.get('seriesStatus') or {}; rnd = ''
                if g['gameType'] == 3 and st: rnd = {'1st Round': 'First round', '2nd Round': 'Second round'}.get(st.get('seriesTitle', ''), st.get('seriesTitle', '')) + (', game %d' % st['gameNumberOfSeries'] if st.get('gameNumberOfSeries') else '')
                w = me['score'] > you['score']; ot = (g.get('gameOutcome') or {}).get('lastPeriodType'); pn = lambda q: (dn(q['firstInitial']) + ' ' + dn(q['lastName'])).strip() if q else None
                def full_(q):
                    if not q: return None
                    k = s._p.get(q['playerId']); return k if k is not None else None
                x = dict(ot={'OT': 1, 'SO': 2}.get(ot))
                if w: x.update(gk=full_(g.get('winningGoalie')), gw=full_(g.get('winningGoalScorer')))
                elif ot in ('OT', 'SO'): x['r'] = 'O'       # lost after overtime
                s.game(g['gameDate'], 'Regular season' if g['gameType'] == 2 else 'Playoffs', rnd, full(you), 2 if g.get('neutralSite') else 0 if h else 1, me['score'], you['score'], **{k: v for k, v in x.items() if v is not None})
            if nm and T.key(nm) != T.key(r['name']): ex.setdefault(y, {})['lg'] = 'as the ' + nm
    W = won(r['id'], back)
    for y, s in S.items():
        series(s)
        if W.get(y): ex.setdefault(y, {})['won'] = W[y]
    return write(r['id'], 'hockey', [C('gp', 'Games', 'games'), C('g', 'Goals', 'goals'), C('a', 'Assists', 'assists'), C('pts', 'Points', 'points'), C('pim', 'Penalty minutes', 'penalty minutes')], S.values(), reg, (3, 1, 2), (3, 1), ex, ['NHL'], cols2=[C('gp', 'Games', 'games'), C('w', 'Wins', 'wins'), C('so', 'Shutouts', 'shutouts'), C('ga', 'Goals conceded', 'goals conceded'), C('sv', 'Saves', 'saves')], n1='Skaters', n2='Goalkeepers')

# ------------------------------------------------------------------ MLB
@functools.lru_cache(None)
def retro():
    """Game log lines by Retrosheet team code and year. The playoff files are separate."""
    z = zipfile.ZipFile(os.path.join(RAW, 'retro_gl.zip')); out = collections.defaultdict(list)
    CUP = {'glws.txt': 'World Series', 'gllc.txt': 'League Championship Series', 'gldv.txt': 'Division Series', 'glwc.txt': 'Wild card round'}
    for i in z.namelist():
        if i == 'glas.txt' or not (i in CUP or re.match(r'gl\d{4}\.txt$', i)): continue
        for x in csv.reader(io.TextIOWrapper(z.open(i), encoding='latin1')):
            if len(x) < 159 or not x[9]: continue
            y = int(x[0][:4])
            for side, t in ((1, x[3]), (0, x[6])): out[(t, y)].append((CUP.get(i, ''), side, x))
    return out
MP = {'P': 'Pitcher', 'C': 'Catcher', '1B': 'First base', '2B': 'Second base', '3B': 'Third base', 'SS': 'Shortstop', 'OF': 'Outfield', 'LF': 'Left field', 'CF': 'Centre field', 'RF': 'Right field', 'DH': 'Designated hitter', 'TWP': 'Two-way player'}
@functools.lru_cache(None)
def lah():
    fr = {}; names = {}; rt = {}
    for t in rd('lah_Teams.csv'): fr[(t['teamID'], int(t['yearID']))] = t['franchID']; names[(t['teamIDretro'], int(t['yearID']))] = t['name']; rt[(t['franchID'], int(t['yearID']))] = t['teamIDretro']
    ppl = {p['playerID']: T.clean(p['nameFirst'] + ' ' + p['nameLast']) for p in rd('lah_People.csv')}; out = collections.defaultdict(list)
    for f, two, po in (('Batting', 0, 0), ('Pitching', 1, 0), ('BattingPost', 0, 1), ('PitchingPost', 1, 1)):
        for b in rd('lah_%s.csv' % f):
            k = fr.get((b['teamID'], int(b['yearID'])))
            if k: out[(k, int(b['yearID']))].append((two, po, ppl.get(b['playerID'], b['playerID']), [nn(b[c]) for c in (('W', 'L', 'SV', 'SO', 'IPouts', 'ER', 'G') if two else ('G', 'AB', 'R', 'H', 'HR', 'RBI', 'SB'))]))
    fld = collections.defaultdict(collections.Counter)
    for b in rd('lah_Fielding.csv'): fld[(b['playerID'], b['yearID'])][b['POS']] += nn(b['G'])
    pos = {(ppl.get(p, p), int(y)): MP.get(c.most_common(1)[0][0], '') for (p, y), c in fld.items()}
    return fr, names, rt, out, pos
RETNOW = {'ANA': 'Los Angeles Angels', 'ARI': 'Arizona Diamondbacks', 'ATL': 'Atlanta Braves', 'BAL': 'Baltimore Orioles', 'BOS': 'Boston Red Sox', 'CHA': 'Chicago White Sox', 'CHN': 'Chicago Cubs', 'CIN': 'Cincinnati Reds', 'CLE': 'Cleveland Guardians', 'COL': 'Colorado Rockies', 'DET': 'Detroit Tigers', 'HOU': 'Houston Astros', 'KCA': 'Kansas City Royals', 'LAN': 'Los Angeles Dodgers', 'MIA': 'Miami Marlins', 'MIL': 'Milwaukee Brewers', 'MIN': 'Minnesota Twins', 'NYA': 'New York Yankees', 'NYN': 'New York Mets', 'OAK': 'Oakland Athletics', 'ATH': 'Athletics', 'PHI': 'Philadelphia Phillies', 'PIT': 'Pittsburgh Pirates', 'SDN': 'San Diego Padres', 'SEA': 'Seattle Mariners', 'SFN': 'San Francisco Giants', 'SLN': 'St. Louis Cardinals', 'TBA': 'Tampa Bay Rays', 'TEX': 'Texas Rangers', 'TOR': 'Toronto Blue Jays', 'WAS': 'Washington Nationals'}
def mlb(r):
    F = us.LAHF[r['short']]; fr, names, rt, lines, pos = lah(); S = {}; ex = {}; short = lambda n: T.key(re.sub(r',? (Jr|Sr|II|III|IV)\.?$', '', n)); W = won(r['id'], same); last = max(y for _, y in rt)
    for y in range(1871, 2027):
        code = rt.get((F, y)) or (('ATH' if F == 'OAK' and y >= 2025 else next((k for (f, yy), k in rt.items() if f == F and yy == last), None)) if y > last else None)
        gl = retro().get((code, y)) if code else None
        if not gl: continue
        s = S.setdefault(y, Season(y, str(y))); P = lambda n, p='': s.who(short(n), n, p)
        for two, po, n, v in lines.get((F, y), []):
            if two or v[1] or v[0]: s.stat('Postseason' if po else 'Regular season', P(n, pos.get((n, y), '')), [v[6]] + v[:6] if two else v, bool(two))
        if y > last:
            for two, g in ((0, 'h'), (1, 'p')):
                for po in 'RP':
                    p = os.path.join(RAW, 'mlb_s%s%s_%d_%d.json' % (g, po, y, us.MLBT[r['short']]))
                    if not os.path.exists(p): continue
                    for x in ((json.load(open(p, encoding='utf8')).get('stats') or [{}])[0].get('splits') or []):
                        z = x['stat']; v = [z.get(k) or 0 for k in (('gamesPlayed', 'wins', 'losses', 'saves', 'strikeOuts', 'outs', 'earnedRuns') if two else ('gamesPlayed', 'atBats', 'runs', 'hits', 'homeRuns', 'rbi', 'stolenBases'))]
                        if two or v[1]: s.stat('Postseason' if po == 'P' else 'Regular season', P(x['player']['fullName'], MP.get((x.get('position') or {}).get('abbreviation'), 'Pitcher' if two else '')), v, bool(two))
        for cup, side, x in sorted(gl, key=lambda g: g[2][0] + g[2][1]):
            opp = x[6] if side else x[3]; on = names.get((opp, y)) or RETNOW.get(opp, opp); us_, th = (nn(x[9]), nn(x[10])) if side else (nn(x[10]), nn(x[9])); b = 105 if side else 132; l = []; q = ''
            for k in range(9):
                n, p = x[b + 1 + 3 * k], x[b + 2 + 3 * k]
                if n and p.isdigit() and n != '(none)': l.append(P(n)); q += {'10': 'D'}.get(p, p)
            sp = x[102 if side else 104]
            s.game('%s-%s-%s' % (x[0][:4], x[0][4:6], x[0][6:]), 'Postseason' if cup else 'Regular season', cup, on, side, us_, th, l=l if len(l) == 9 else None, f=q if len(l) == 9 else None, sp=P(sp, 'Pitcher') if sp and sp != '(none)' else None, a=nn(x[17]) or None)
        nm = names.get((code, y)); e = ex[y] = {}
        if W.get(y): e['won'] = W[y]
        if nm and y <= last and T.key(nm) != T.key(r['name']): e['lg'] = 'as the ' + nm
        n = 0; seen = collections.Counter()
        for g in s.g:
            if s.c[g[1]] == 'Postseason': seen[g[2]] += 1; g[2] += ', game %d' % seen[g[2]]
    return write(r['id'], 'baseball', [C('gp', 'Games', 'games'), C('ab', 'At bats', 'at bats'), C('r', 'Runs', 'runs'), C('h', 'Hits', 'hits'), C('hr', 'Home runs', 'home runs'), C('rbi', 'Runs batted in', 'runs batted in'), C('sb', 'Stolen bases', 'stolen bases')], S.values(), reg, (4, 3, 5, 6), (3, 0), ex, ['Retrosheet', 'Lahman Baseball Database', 'MLB Stats API'], cols2=[C('gp', 'Games', 'games'), C('w', 'Wins', 'wins'), C('l', 'Losses', 'losses'), C('sv', 'Saves', 'saves'), C('so', 'Strikeouts', 'strikeouts'), C('ip', 'Outs recorded', 'outs recorded'), C('er', 'Earned runs', 'earned runs')], n1='Hitters', n2='Pitchers')
