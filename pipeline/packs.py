"""Sport wide lists. Each line: sport | id | title | kind | page | heading filter | key | answer | extra columns | value: unit"""
import re, wiki, tables as T
CFG = r'''
football|wc-winners|World Cup winners|year|List of FIFA World Cup finals|final match|^Year|^Winners|Runners-up=Runners-up;Score=Score;Host city=^Location|
football|wc-scorers|Top World Cup goalscorers|rank|FIFA World Cup top goalscorers|at least 5 goals||^Player|Country=^Team;Tournaments=^Tournaments|^Goals.*scored:World Cup goals
football|ucl-winners|European Cup and Champions League winners|year|List of European Cup and UEFA Champions League finals|Champions League finals|^Season|^Winners|Runners-up=Runners-up;Score=Score|
football|uel-winners|UEFA Cup and Europa League winners|year|List of UEFA Europa League finals|finals|^Season|^Winners?|Runners-up=Runners-up;Score=Score|
football|ucl-scorers|Champions League top scorers|rank|List of UEFA Champions League top scorers|All-time||^Player|Appearances=^Apps|^Goals:Champions League goals
football|euro-winners|European Championship winners|year|UEFA European Championship|Results|^Year|Winners|Host=^Hosts;Runners-up=Runners-up|
football|copa-winners|Copa América winners|year|Copa América|Results|^Year|Champion|Host=^Host;Runners-up=Runner-up|
football|afcon-winners|Africa Cup of Nations winners|year|Africa Cup of Nations|Results|^Year|First place game~0|Host=^Host;Runners-up=First place game~2|
football|asian-winners|Asian Cup winners|year|AFC Asian Cup|Results|^Year|Champions|Host=^Hosts;Runners-up=Runners-up|
football|liberta-winners|Copa Libertadores winners|year|List of Copa Libertadores finals|finals|^Year|Winners?|Runners-up=Runners-up|
football|england-champs|English champions|year|List of English football champions|by season|^Season|^Champions|Runners-up=^Runners-up|
football|spain-champs|Spanish champions|year|List of Spanish football champions|Champions|^Season|^Winners|Runners-up=^Runners-up;Top scorer=^Top scorer\(s\)|
football|italy-champs|Serie A champions|year|List of Italian football champions|Serie A|^Season|^Winners|Runners-up=^Runners-up|
football|germany-champs|Bundesliga champions|year|List of German football champions|since 1963|^Season|^Champions|Runners-up=^Runners-up|
football|france-champs|French champions|year|List of French football champions|List of champions|^Season|^Winners|Runners-up=^Runners-up|
football|facup|FA Cup winners|year|List of FA Cup finals|FA Cup finals|^Season|^Winners|Runners-up=Runners-up;Score=Score|
football|ballon|Ballon d'Or winners|year|Ballon d'Or|Ballon d'Or winners|^Year|^Player|Club=^Team|;^Rank=1
football|ballon-f|Women's Ballon d'Or winners|year|Ballon d'Or Féminin|Winners|^Year|^Player|Club=^Club|;^Rank=1
football|wwc-winners|Women's World Cup winners|year|FIFA Women's World Cup|Results|^Year|Champions|Host=^Hosts;Runners-up=Runners-up|
football|golden-shoe|European Golden Shoe winners|year|European Golden Shoe|winners Winners|^Season|^Player|Club=^Club|^Goals:goals
football|pl-boot|Premier League Golden Boot winners|year|Premier League Golden Boot|winners Winners|^Season|^Player|Club=^Club|^Goals:goals
football|pl-goals|Premier League top scorers|rank|Premier League records and statistics|Most goals .career||^Player|Games=^Games|^Goals:Premier League goals
football|pl-apps|Most Premier League appearances|rank|Premier League records and statistics|Most appearances .career||^Player|Position=^Position|^Games:Premier League games
football|pl-assists|Most Premier League assists|rank|Premier League records and statistics|Most assists .career||^Player|Games=^Games|^Assists:Premier League assists
football|int-goals|Most international goals (men)|rank|List of men's footballers with 50 or more international goals|By player||^Player|Country=^Nation;Caps=^Caps|^Goals:international goals
football|int-caps|Most international caps (men)|rank|List of men's footballers with 100 or more international caps|100 or more||^Player|Country=^Nation|^Caps:caps
football|transfers|Most expensive transfers|rank|List of most expensive association football transfers|Top 50||^Player|From=^From;To=^To;Year=^Year|^Fee.*€:million euros
football|stadiums|Biggest football stadiums|rank|List of association football stadiums by capacity|capac||^Stadium|Country=^Country;City=^City|capacity:seats
basketball|nba-champs|NBA champions|year|List of NBA champions|Champions|^Year|@nba||
basketball|nba-mvp|NBA Most Valuable Player|year|NBA Most Valuable Player Award|Winners|^Season|^Player|Team=^Team|
basketball|nba-fmvp|NBA Finals Most Valuable Player|year|NBA Finals Most Valuable Player Award|Winners|^Year|^Player|Team=^Team|^PPG:points a game in the Finals
basketball|nba-roty|NBA Rookie of the Year|year|NBA Rookie of the Year Award|Winners|^Season|^Player|Team=^Team|
basketball|nba-dpoy|NBA Defensive Player of the Year|year|NBA Defensive Player of the Year Award|Winners|^Season|^Player|Team=^Team|
basketball|nba-points|NBA all-time top scorers|rank|List of NBA career scoring leaders|Scoring leaders||^Player|Points a game=^Points per game|^Total points:points
basketball|nba-assists|NBA all-time assists|rank|List of NBA career assists leaders|assist||^Player|Games=^Games|^Total assists:assists
basketball|nba-rebounds|NBA all-time rebounds|rank|List of NBA career rebounding leaders|rebound||^Player|Games=^Games|^Total rebounds:rebounds
basketball|nba-threes|NBA all-time three-pointers|rank|List of NBA career 3-point scoring leaders|leaders||^(Player|Name)|Attempts=attempted|Total 3-point:three-pointers
basketball|nba-steals|NBA all-time steals|rank|List of NBA career steals leaders|steal||^Player|Games=^Games|^Total steals:steals
basketball|nba-blocks|NBA all-time blocks|rank|List of NBA career blocks leaders|block||^Player|Games=^Games|^Total blocks:blocks
basketball|nba-first|First overall NBA draft picks|year|List of first overall NBA draft picks|first overall picks|^Draft|^Player|Team=^Selected by;College or school=^College|
basketball|nba-scoring|NBA season scoring leaders|year|List of NBA annual scoring leaders|scoring|^Season|^Player|Team=^Team|per game:points a game
basketball|wnba-champs|WNBA champions|year|List of WNBA champions|Results|^Year|^Champions Team|Runners-up=^(Losing|Runner)|
basketball|wnba-mvp|WNBA Most Valuable Player|year|WNBA Most Valuable Player Award|Winners|^(Season|Year)|^Player|Team=^Team|
basketball|wnba-points|WNBA all-time top scorers|rank|List of WNBA career scoring leaders|scoring||^Player||^Total.*points:points
american-football|sb-winners|Super Bowl winners|year|List of Super Bowl champions|championships|^Date|^Winning|Game=^Game;Beat=^Losing;Score=^Score|
american-football|sb-mvp|Super Bowl Most Valuable Player|year|Super Bowl Most Valuable Player Award|Players|^Year|^Winner|Team=^Team;Position=^Position|
american-football|nfl-mvp|NFL Most Valuable Player|year|AP NFL Most Valuable Player Award|winners|^Season|^Player|Team=^Team;Position=^Position|
american-football|nfl-dpoy|NFL Defensive Player of the Year|year|AP NFL Defensive Player of the Year Award|winners|^Season|^Player|Team=^Team|
american-football|nfl-pass|All-time passing yards|rank|List of NFL career passing yards leaders|regular season||^Player|Games=^GP|^Yds:passing yards
american-football|nfl-ptd|All-time passing touchdowns|rank|List of NFL career passing touchdowns leaders|regular season||^Player|Games=^GP|^(TD|Pass):passing touchdowns
american-football|nfl-rush|All-time rushing yards|rank|List of NFL career rushing yards leaders|regular season||^Player|Games=^GP|^(Yds|Yards):rushing yards
american-football|nfl-rtd|All-time rushing touchdowns|rank|List of NFL career rushing touchdowns leaders|regular season||^Player||^(TD|Rush|Touch):rushing touchdowns
american-football|nfl-rec|All-time receiving yards|rank|List of NFL career receiving yards leaders|regular season||^Player|Games=^GP|^(Yds|Yards):receiving yards
american-football|nfl-ctd|All-time receiving touchdowns|rank|List of NFL career receiving touchdowns leaders|regular season||^Player||^(TD|Rec|Touch):receiving touchdowns
american-football|nfl-catches|All-time catches|rank|List of NFL career receptions leaders|regular season||^Player||^(Rec):catches
american-football|nfl-sacks|All-time sacks|rank|List of NFL career sacks leaders|sack||^Player||^Sacks:sacks
american-football|nfl-ints|All-time interceptions|rank|List of NFL career interceptions leaders|intercept||^Player||^(Int|INT):interceptions
american-football|nfl-first|First overall NFL draft picks|year|List of first overall NFL draft picks|overall|^(Year|Draft|Season)|^(Player|Name)|Team=^(Team|NFL|Selected|Draft.*team);College=^College;Position=^Pos|
american-football|heisman|Heisman Trophy winners|year|List of Heisman Trophy winners|winner|^(Year|Season)|^(Winner|Player|Name)|School=^School;Position=^Pos|
american-football|nfl-stadiums|NFL stadiums by capacity|rank|List of current NFL stadiums|stadium||^(Name|Stadium)|Team=^Team;City=^Location|^(Seating )?[Cc]apacity:seats
baseball|ws-winners|World Series winners|year|List of World Series champions|World Series|^Year|^(Winning|Champion)|Beat=^(Losing|Runner)|
baseball|mlb-hr|All-time home runs|rank|List of Major League Baseball career home run leaders|||^Player||^(HR|Home):home runs
baseball|mlb-hits|All-time hits|rank|List of Major League Baseball career hits leaders|||^Player||^(H$|Hits|Career):hits
baseball|mlb-rbi|All-time runs batted in|rank|List of Major League Baseball career runs batted in leaders|||^Player||^(RBI|Runs):runs batted in
baseball|mlb-sb|All-time stolen bases|rank|List of Major League Baseball career stolen bases leaders|||^Player||^(SB|Stolen):stolen bases
baseball|mlb-wins|All-time pitching wins|rank|List of Major League Baseball career wins leaders|||^(Player|Pitcher|Name)||^(W$|Wins):wins
baseball|mlb-so|All-time strikeouts|rank|List of Major League Baseball career strikeout leaders|||^(Player|Pitcher|Name)||^(SO|K$|Strikeouts|Career):strikeouts
baseball|mlb-perfect|Perfect games|year|List of Major League Baseball perfect games|century~Modern|^Date|^Pitcher|Team=^(Team|Club);Opponent=^Opponent|
baseball|mlb-parks|Ballparks by capacity|rank|List of current Major League Baseball stadiums|stadium||^(Name|Stadium)|Team=^Team;City=^Location|[Cc]apacity:seats
hockey|cup-winners|Stanley Cup winners since 1915|year|List of Stanley Cup champions|NHL|^(Year|Season)|^(Winning|Champion)|Beat=^(Losing|Runner)|
hockey|nhl-hart|Hart Trophy winners (most valuable player)|year|Hart Memorial Trophy|Winners|^Season|^(Winner|Player)|Team=^Team|
hockey|nhl-smythe|Conn Smythe winners (playoff most valuable player)|year|Conn Smythe Trophy|winner|^(Season|Year)|^(Winner|Player)|Team=^Team|
hockey|nhl-ross|Art Ross winners (most points)|year|Art Ross Trophy|winner|^Season|^(Winner|Player)|Team=^Team|^Points:points
hockey|nhl-vezina|Vezina winners (best goaltender)|year|Vezina Trophy|winner|^Season|^(Winner|Player)|Team=^Team|
hockey|nhl-calder|Calder winners (best rookie)|year|Calder Memorial Trophy|winner|^Season|^(Winner|Player)|Team=^Team|
hockey|nhl-norris|Norris winners (best defenceman)|year|James Norris Memorial Trophy|winner|^Season|^(Winner|Player)|Team=^Team|
hockey|nhl-points|All-time NHL points|rank|List of NHL statistical leaders|season: Points||^Name||^Pts:points
hockey|nhl-goals|All-time NHL goals|rank|List of NHL statistical leaders|season: Goals||^Name||^(Goals|G$):goals
hockey|nhl-assists|All-time NHL assists|rank|List of NHL statistical leaders|season: Assists||^Name||^(Assists|A$):assists
tennis|no1-men|Weeks at number 1 (men)|rank|List of ATP number 1 ranked singles tennis players|^Total||^Player||^Total:weeks at number 1
golf|majors-men|Most men's majors|rank|List of men's major championships winning golfers|||^(Golfer|Player|Name)|Country=^(Country|Nat);Years=^(Winning|Years)|^(Total|Majors|Wins):majors
golf|masters|Masters champions|year|List of Masters Tournament champions|champion|^Year|^Champion|Country=^(Country|Nat);Runner-up=^Runner|
golf|majors-women|Most women's majors|rank|List of LPGA major championship winning golfers|||^(Golfer|Player|Name)|Country=^(Country|Nat)|^(Total|Majors|Wins):majors
cricket|cwc|Cricket World Cup winners|year|List of Cricket World Cup finals|final|^Year|^(Winners?|Champion)|Beat=^Runner;Venue=^Venue|
cricket|wcwc|Women's Cricket World Cup winners|year|ICC Women's Cricket World Cup|[Rr]esults|^Year|(Winner|Champion)|Beat=Runner|
cricket|ipl|IPL champions|year|List of Indian Premier League seasons and results|[Rr]esult|^(Year|Season)|(Winner|Champion)|Beat=Runner|
cricket|test-runs|Most Test runs|rank|List of Test cricket records|^Most career runs$||^Player|Period=^Period|^Runs:Test runs
cricket|test-wkts|Most Test wickets|rank|List of Test cricket records|^Most wickets in a career$||^Player|Matches=^Matches|^Wickets:Test wickets
cricket|test-avg|Best Test batting averages|rank|List of Test cricket records|^Highest career batting average$||^Player|Period=^Period|^Average:runs an innings
cricket|test-six|Most sixes in Tests|rank|List of Test cricket records|^Most sixes in career$||^Player||^Sixes:sixes
cricket|test-year|Most Test runs in a calendar year|rank|List of Test cricket records|^Most runs in a calendar year$||^Player|Year=^Year|^Runs:runs
cricket|odi-runs|Most one-day international runs|rank|List of One Day International cricket records|^Most career runs$||^Player|Team=^Team|^Runs:runs
cricket|odi-wkts|Most one-day international wickets|rank|List of One Day International cricket records|^Most wickets$||^Player|Team=^Team|^Wickets:wickets
cricket|odi-six|Most sixes in one-day internationals|rank|List of One Day International cricket records|^Most sixes in career$||^Player|Team=^Team|^Sixes:sixes
cricket|t20-runs|Most T20 international runs|rank|List of Twenty20 International records|^Most career runs$||^Batter|Team=^Team|^Runs:runs
cricket|t20-six|Most sixes in T20 internationals|rank|List of Twenty20 International records|^Most career sixes$||^Batter|Team=^Team|^Sixes:sixes
olympics|medals|All-time Olympic medal table|rank|All-time Olympic Games medal table|^Combined total||^NOC|Gold=^Gold|^Total:medals
olympics|medals-w|Winter Olympic medal table|rank|All-time Olympic Games medal table|^Winter Olympics .19||^NOC|Gold=^Gold|^Total:medals
olympics|men100|Men's 100 metres Olympic champions|year|100 metres at the Olympics|^edit Men$|^Games|^Gold|Silver=^Silver|
olympics|women100|Women's 100 metres Olympic champions|year|100 metres at the Olympics|^edit Women$|^Games|^Gold|Silver=^Silver|
tennis|no1-women|Weeks at number 1 (women)|rank|List of WTA number 1 ranked singles tennis players|^Total$||^Player||^Weeks:weeks at number 1
cricket|centuries|Most international centuries|rank|List of cricketers by number of international centuries scored|||^(Player|Name|Batter)|Team=^(Team|Nation|Country)|^(Total|Cent):centuries
rugby|rwc|Rugby World Cup winners|year|List of Rugby World Cup finals|final|^Year|^(Winner|Champion)|Beat=^Runner;Score=Score|
rugby|six|Six Nations winners|year|Six Nations Championship|Six Nations|^Year|(Winner|Champion|Title)|Grand Slam=Grand|
rugby|caps|Most Test caps|rank|List of rugby union test caps leaders|||^(Player|Name)|Country=^(Country|Nation|Team)|^(Caps|Total|Matches|Tests):caps
rugby|points|Most Test points|rank|List of leading rugby union test point scorers|||^(Player|Name)|Country=^(Country|Nation|Team)|^(Points|Total):points
rugby|tries|Most Test tries|rank|List of leading rugby union test try scorers|||^(Player|Name)|Country=^(Country|Nation|Team)|^Tries:tries
rugby|poty|World Rugby Player of the Year (men)|year|World Rugby Men's 15s Player of the Year||^Year|^(Winner|Player)|Country=^(Country|Nation|Team)|
combat|heavyweight|Undisputed heavyweight boxing champions|year|List of undisputed boxing champions|^Heavy|^(Date|Reign|Won|Year|Began|From)|^(Name|Champion|Boxer)||
combat|ufc-hw|UFC heavyweight champions|year|List of UFC champions|^Heavy|^(Date|Reign|Won)|^(Name|Champion)|Event=^Event|
combat|ufc-lhw|UFC light heavyweight champions|year|List of UFC champions|^Light [Hh]eavy|^(Date|Reign|Won)|^(Name|Champion)|Event=^Event|
combat|ufc-mw|UFC middleweight champions|year|List of UFC champions|^Middleweight Champ|^(Date|Reign|Won)|^(Name|Champion)|Event=^Event|
combat|ufc-ww|UFC welterweight champions|year|List of UFC champions|^Welter|^(Date|Reign|Won)|^(Name|Champion)|Event=^Event|
combat|ufc-lw|UFC lightweight champions|year|List of UFC champions|^Lightweight|^(Date|Reign|Won)|^(Name|Champion)|Event=^Event|
combat|ufc-fw|UFC featherweight champions|year|List of UFC champions|^(Men's )?Feather|^(Date|Reign|Won)|^(Name|Champion)|Event=^Event|
combat|ufc-fly|UFC flyweight champions|year|List of UFC champions|^Flyweight Champ|^(Date|Reign|Won)|^(Name|Champion)|Event=^Event|
combat|ufc-wbw|UFC women's bantamweight champions|year|List of UFC champions|^Women's Bantam|^(Date|Reign|Won)|^(Name|Champion)|Event=^Event|
combat|ufc-wsw|UFC women's strawweight champions|year|List of UFC champions|^Women's Straw|^(Date|Reign|Won)|^(Name|Champion)|Event=^Event|
combat|ufc-bw|UFC bantamweight champions|year|List of UFC champions|^(Men's )?Bantam|^(Date|Reign|Won)|^(Name|Champion)|Event=^Event|
olympics|hosts-s|Summer Olympics host cities|year|List of Olympic Games host cities||^Year|^City|Country=^Country|;^Summer$=\S
olympics|golds|Most Olympic gold medals|rank|List of multiple Olympic gold medalists|||^(Athlete|Name|Competitor)|Country=^(Nation|Country);Sport=^Sport|^Gold:gold medals
olympics|medallists|Most Olympic medals|rank|List of multiple Olympic medalists|||^(Athlete|Name|Competitor)|Country=^(Nation|Country);Sport=^Sport|^Total:medals
olympics|wr100|Men's 100 metres world record holders|year|Men's 100 metres world record progression|1977|^Date|^Athlete|Time=^Time|
cycling|tdf|Tour de France winners|year|List of Tour de France general classification winners|winner|^Year|^Cyclist|Country=^Country;Team=^(Sponsor|Team)|
cycling|giro|Giro d'Italia winners|year|List of Giro d'Italia general classification winners|winner|^Year|^Cyclist|Country=^Country|
cycling|yellow|Most days in the yellow jersey|rank|Yellow jersey statistics|||^(Name|Rider|Cyclist)|Country=^(Country|Nation)|^(Jersey|Yellow|Total|Days):days in yellow
'''
ALIAS = {'Madrid FC': 'Real Madrid', 'Atlético Aviación': 'Atlético Madrid', 'Atlético de Aviación': 'Atlético Madrid', 'Ambrosiana-Inter': 'Inter Milan', 'Ambrosiana': 'Inter Milan', 'Internazionale': 'Inter Milan', 'Milan': 'AC Milan'}
def person(s):
    parts = [ALIAS.get(n, n) for n in (T.name(re.sub('[ǂ†‡]', '', p)) for p in re.split(r' ; |;\s', s))]; parts = [p for p in parts if len(p) > 1]
    return parts or ['']
def build(have):
    out, bad = {}, []
    for line in CFG.strip().split('\n'):
        if line.count('|') < 6: continue
        sport, id_, title, kind, page, *rest = line.split('|')
        h = wiki.html(page, fetch=False)
        if h is None: bad.append((id_, 'page not fetched')); continue
        tail = '|'.join(rest); f = split(tail, kind); heads, key, ans, extra, val, cond = f
        best, bs = None, 0; tabs = T.tables(h); hit = [t for t in tabs if not heads or re.search(heads.replace('~', '|'), t[0], re.I)]
        if id_ == 'heavyweight': hit = [t for t in tabs if t[1][:2] == ['No.', 'Name']][:4]
        use = hit if sum(len(t[2]) for t in hit) >= 5 or heads[:1] == '^' else tabs; merged = []
        for head, hd, rows in use:
            same = next((m for m in merged if (m[1] == hd or len(hd) == len(m[1]) == 3 and head == m[0]) and (kind == 'year' or m[0] == head)), None)
            if same: same[2] = same[2] + rows
            else: merged.append([head, hd, rows])
        for head, hd, rows in merged:
            if len(rows) < 5: continue
            if ans == '@nba': cols = (T.col(hd, r'^Year'), None)
            elif '~' in ans: a, k = ans.split('~'); m = [i for i, x in enumerate(hd) if re.search(a, x)]; cols = (T.col(hd, key), m[int(k)] if len(m) > int(k) else None)
            else: cols = (T.col(hd, key) if key else None, T.col(hd, ans))
            if kind == 'year' and cols[0] is None or cols[1] is None and ans != '@nba': continue
            vc = T.col(hd, val[0]) if val else None
            if kind == 'rank' and vc is None: continue
            got, seen = [], set()
            for r in rows:
                if len(set(r)) == 1 or len(r) < 3 or max(c for c in (*cols, vc) if c is not None) >= len(r): continue
                if sport == 'combat' and not re.match(r'\d+$', r[0]): continue
                if cond:
                    cc = T.col(hd, cond[0])
                    if cc is not None and not re.search(cond[1], r[cc]): continue
                if kind == 'year':
                    if not r[cols[0]] and cols[0] + 1 < len(r): r = r[1:cols[0] + 2] + r[cols[0] + 2:] if False else [*r[:cols[0]], r[cols[0] + 1], *r[cols[0] + 1:]]
                    y = re.search(r'(1[89]\d\d|20\d\d)(?:-(\d{4}|\d{2})(?![-\d]| [A-Z]))?', r[cols[0]])
                    if not y: continue
                    k = y.group(0)
                    if id_ == 'sb-winners': m = re.search(r'\((1\d{3}|20\d\d)\)', r[cols[0]]); k = m.group(1) if m else k
                    if ans == '@nba': continue_ = None; a = r[1] if num2(r[3]) else r[4]; ps = [T.name(a)]
                    else: ps = person(r[cols[1]])
                    a = re.sub(r'(?<=[a-z]{3})[A-Z]$', '', ps[0])
                    if not a or re.search(r'not (held|awarded|contested|played)|cancel|no (final|winner|champion|award|race|tournament|competition)|vacant|world war|^n/?a$|^totals?$|last updated|^tba$|^tie|suspend|abandon|TBD|^v$|^,$|^-$', a, re.I) or len(a) > 44: continue
                    if (k, a) in seen: continue
                    seen.add((k, a)); e = {'k': k, 'a': a}
                    if len(ps) > 1 and ans != '@nba' and len(ps) < 4 and re.match(r'^[A-Z]', ps[1]) and id_ in ('nhl-ross', 'golden-shoe', 'pl-boot', 'ucl-scorers'): e['alt'] = ps[1:]
                else:
                    ps = person(r[cols[1]]); a = ps[0]; v = T.num(r[vc])
                    if not a or v is None or a in seen or len(a) > 44 or re.search(r'^totals?$|last updated|^average', a, re.I): continue
                    seen.add(a); e = {'a': a}
                if vc is not None: 
                    v = T.num(r[vc])
                    if v is not None: e['v'] = v
                xs = []
                for x in extra:
                    lb, pt = x.split('=', 1)
                    if '~' in pt: a_, k_ = pt.split('~'); m = [i for i, z in enumerate(hd) if re.search(a_, z)]; i = m[int(k_)] if len(m) > int(k_) else None
                    else: i = T.col(hd, pt)
                    if i is not None and i < len(r): t = re.sub(r'[*†‡§^#♦]+', '', T.clean(re.split(r' ; ', r[i])[0])).strip(' ;,'); t = re.sub(r';\s*\d.*$', '', t); t = re.sub(r'\s*;?\s*\((?:[\d, /-]+|WC|AL|NL|E|W)[^)]*\)', '', t).strip(' ;'); xs.append([lb, t]) if t and len(t) < 60 else None
                if xs: e['x'] = xs
                got.append(e)
            if kind == 'rank': got.sort(key=lambda e: -e['v'])
            if len(got) > bs: best, bs = got, len(got)
        if not best or bs < 5: bad.append((id_, bs, [(x[0][:30], x[1][:5]) for x in T.tables(h)[:4]])); continue
        o = {'id': id_, 't': title, 'kind': kind, 'rows': best[:60] if kind == 'rank' else best, 'src': page}
        if val: o['u'] = val[1]
        out.setdefault(sport, []).append(o)
    return out, bad
def num2(res): m = re.match(r'\D*(\d)-(\d)', res); return int(m.group(1)) > int(m.group(2)) if m else True
def split(tail, kind):
    """heading filter | key | answer | extras | value ; condition. Alternation bars are only used inside brackets."""
    parts, d, cur = [], 0, ''
    for ch in tail:
        if ch == '(' : d += 1
        if ch == ')': d -= 1
        if ch == '|' and d <= 0: parts.append(cur); cur = ''
        else: cur += ch
    parts.append(cur); cond = None; val = None; parts += [''] * (6 - len(parts))
    heads = parts[0]; key = parts[1] if len(parts) > 1 else ''; ans = parts[2] if len(parts) > 2 else ''; ex = parts[3] if len(parts) > 3 else ''; v = parts[4] if len(parts) > 4 else ''
    if kind == 'year' and not re.search('Year|Season|Date|Draft|Games|Reign', key) and re.search('Year|Season', heads): parts = [''] + parts; heads, key, ans = parts[:3]; ex = parts[3] if len(parts) > 3 else ''; v = parts[4] if len(parts) > 4 else ''
    if ';' in v or v.startswith(';'):
        v, c = v.split(';', 1); cond = c.split('=', 1)
    if ':' in v: val = v.rsplit(':', 1)
    return heads, key, ans, [e for e in ex.split(';') if '=' in e], val, cond
