"""Splits the prize, leader and draft pages of a whole league (prizes.txt) between the teams. Writes .cache/league.json, which books.py reads."""
import collections, json, os, re, sys
import wiki, deeper as D, books as B, wseasons as W, tables as T
OUT = os.path.join(wiki.CACHE, 'league.json')
R = wiki.registry(); BY = collections.defaultdict(dict)
for r in R:
    for n in {r['name'], r['wiki'], re.sub(r' \(.*\)$', '', r['wiki'])}: BY[r['league']][D.norm(n)] = r['id']
OLD = {'nba': '''san diego rockets>houston-rockets|syracuse nationals>philadelphia-76ers|philadelphia warriors>golden-state-warriors|san francisco warriors>golden-state-warriors|minneapolis lakers>los-angeles-lakers|fort wayne pistons>detroit-pistons|rochester royals>sacramento-kings|cincinnati royals>sacramento-kings|kansas city kings>sacramento-kings|kansas city omaha kings>sacramento-kings|st louis hawks>atlanta-hawks|milwaukee hawks>atlanta-hawks|tri cities blackhawks>atlanta-hawks|baltimore bullets>washington-wizards>1963|capital bullets>washington-wizards|washington bullets>washington-wizards|chicago packers>washington-wizards|chicago zephyrs>washington-wizards|buffalo braves>la-clippers|san diego clippers>la-clippers|los angeles clippers>la-clippers|seattle supersonics>oklahoma-city-thunder|new orleans jazz>utah-jazz|new jersey nets>brooklyn-nets|new york nets>brooklyn-nets|vancouver grizzlies>memphis-grizzlies|charlotte bobcats>charlotte-hornets|new orleans hornets>new-orleans-pelicans|new orleans oklahoma city hornets>new-orleans-pelicans''',
 'nfl': '''boston patriots>new-england-patriots|houston oilers>tennessee-titans|tennessee oilers>tennessee-titans|baltimore colts>indianapolis-colts>1953|cleveland rams>los-angeles-rams|st louis rams>los-angeles-rams|oakland raiders>las-vegas-raiders|los angeles raiders>las-vegas-raiders|san diego chargers>los-angeles-chargers|chicago cardinals>arizona-cardinals|st louis cardinals>arizona-cardinals|phoenix cardinals>arizona-cardinals|boston redskins>washington-commanders|washington redskins>washington-commanders|washington football team>washington-commanders|dallas texans>kansas-city-chiefs>1960|new york titans>new-york-jets|titans of new york>new-york-jets|portsmouth spartans>detroit-lions|decatur staleys>chicago-bears|chicago staleys>chicago-bears|pittsburgh pirates>pittsburgh-steelers''',
 'football-clubs': '''bayern munich>bayern-munich|internazionale>inter-milan|inter>inter-milan|milan>ac-milan|barcelona>barcelona|atletico madrid>atletico-madrid|atletico de madrid>atletico-madrid|sporting lisbon>sporting-cp|sporting cp>sporting-cp|olympique lyonnais>lyon|olympique de marseille>marseille|paris saint germain>paris-saint-germain|as monaco>monaco|lille>lille|psv>psv-eindhoven|al nassr>al-nassr|al hilal>al-hilal|al ahly>al-ahly|red star belgrade>red-star-belgrade'''}
FROM = collections.defaultdict(dict)
IDS = {r['id'] for r in R}
for lg, s in OLD.items():
    for x in s.split('|'):
        a, b, *y = x.strip().split('>')
        if b in IDS: FROM[lg][a] = (b, int(y[0]) if y else 0)
# NFL pages often give only the city or the nickname
for r in R:
    if r['league'] == 'nfl':
        n = D.norm(r['name']).split(); FROM['nfl'].setdefault(n[-1], (r['id'], 0)); city = ' '.join(n[:-1])
        if city not in ('new york', 'los angeles'): FROM['nfl'].setdefault(city, (r['id'], 0))
CUT = re.compile(r'\b(?:fc|cf|afc|ac|as|sc|ss|ssc|sl|rc|sv|cr|ca|se|bv|vfb|vfl|tsv|bsc|fk|sk|jk|kv|ssd|us|acf|club|clube|calcio|futebol|de|do|1|04|05|09|1899|1909|1913)\b')
def core(s): return re.sub(r'\s+', ' ', CUT.sub(' ', s)).strip()
CORE = {core(n): i for n, i in BY['football-clubs'].items() if core(n)}
def ident(lg, s, y):
    n = D.norm(re.sub(r'\([^)]*\)', '', s))
    if not n: return
    if n in BY[lg]: return BY[lg][n] if y >= dict([('buffalo-bills', 1960), ('denver-nuggets', 1967)]).get(BY[lg][n], 0) else None   # older teams of the same name were other teams
    if n in FROM[lg]: i, since = FROM[lg][n]; return i if y >= since else None
    if lg == 'football-clubs': return CORE.get(core(n))
CODE = dict(x.split(':') for x in 'IND:India|AUS:Australia|ENG:England|PAK:Pakistan|NZ:New Zealand|NZL:New Zealand|RSA:South Africa|SA:South Africa|WIN:West Indies|WI:West Indies|SRI:Sri Lanka|SL:Sri Lanka|BAN:Bangladesh|AFG:Afghanistan|WAL:Wales|SCO:Scotland|IRE:Ireland|FRA:France|ITA:Italy|ARG:Argentina|BRA:Brazil|GER:Germany|FRG:Germany|West Germany:Germany|ESP:Spain|POR:Portugal|NED:Netherlands|BEL:Belgium|URU:Uruguay|MEX:Mexico|USA:United States|CRO:Croatia|DEN:Denmark|SWE:Sweden|POL:Poland|COL:Colombia|CHI:Chile|NGA:Nigeria|CMR:Cameroon|GHA:Ghana|CIV:Ivory Coast|SEN:Senegal|EGY:Egypt|MAR:Morocco|ALG:Algeria|TUN:Tunisia|JPN:Japan|KOR:South Korea|KSA:Saudi Arabia|IRN:Iran|IRQ:Iraq|QAT:Qatar|TUR:Turkey|SUI:Switzerland|AUT:Austria|NOR:Norway|SRB:Serbia|CAN:Canada'.split('|'))
def lands(x):
    """Country templates into names, which prep() would otherwise drop."""
    return re.sub(r'\{\{\s*(?:#invoke:)?(?:cr|cricon|ru|ru-rt|rut|fb|fb-rt|flag|flagu|flagcountry|fbu|nft|cr-rt|crw)\s*\|(?:flag\s*\|)?\s*([^|{}]+)[^{}]*\}\}', lambda m: CODE.get(m[1].strip(), m[1].strip()), x, flags=re.I)
PERSON = re.compile(r"^(?:.*[ ,:])?(?:players?|leaders?|winners?|recipients?|coach|manager|inductee|scorers?|top scorers?|footballer|bowler|batsman|batter|name|player name|executive|captain)(?:\(s\))?$", re.I)
TEAM = re.compile(r'^(?:.*[ ,:])?(?:teams?|clubs?|for|nation|country|international|winning nation)(?:\(s\))?$', re.I)
WHEN = re.compile(r'^(?:season|year|date|class|tournament|world cup|final|season\(s\))$', re.I)
FIG = re.compile(r'^(?:yds|yards|tds|touchdowns|goals|goals scored|points|pts|rec|receptions|sacks|ints|rate|rating|assists|clean sheets|runs|score|total (?:points|rebounds|assists|steals|blocks|minutes)|points per game|punt return yards|votes)$', re.I)
SAY = {'yds': 'Yards', 'tds': 'Touchdowns', 'pts': 'Points', 'rec': 'Catches', 'ints': 'Interceptions', 'rate': 'Rating'}
def name(t):
    t = re.sub(r' \(.*\)$', '', t); t = re.sub(r'^List of ', '', t); t = re.sub(r'\bannual ', '', t); t = re.sub(r'(?i) by season$| awards?$(?<!Kennedy Citizenship Award)', '', t)
    return {'Pro Football Hall of Fame inductees': 'Pro Football Hall of Fame', 'Golden Boy': 'Golden Boy', 'Capocannoniere': 'Serie A top scorers', 'Bola de Prata': 'Portuguese league top scorers', 'Pichichi Trophy': 'La Liga top scorers', 'Ricardo Zamora Trophy': 'La Liga goalkeeper of the season', 'NBA career triple-double leaders': '', 'rugby union test caps leaders': 'Most caps in rugby union', 'highest individual scores in One Day Internationals': 'One day double centuries'}.get(t, t[:1].upper() + t[1:])
def read(lg, t):
    """(team id, prize, season, player, extras) for every row of every table on the page."""
    x = B.prep(lands(D.raw(t))); seen = set()
    for path, cap, rows in W.grids(x):
        try: over, hd, rs = B.body(rows)
        except (IndexError, ValueError): continue
        first = [B.f(c) for c in rows[0][0]]
        if any(re.search(r"women|by (?:club|team|country|player|nation)|multiple|nominee|most |key|goalkeepers\b(?! of)|all.time|progress|ABA", z, re.I) for z in path[-1:]) or len(hd) < 3 and lg != 'nfl': continue
        Y = next((i for i, h in enumerate(hd) if WHEN.match(h)), None); rk = next((i for i, h in enumerate(hd) if h.lower() == 'rank'), None)
        for i, h in enumerate(hd):
            if not TEAM.match(h) or i == Y: continue
            P = next((j for j in range(i - 1, -1, -1) if PERSON.match(hd[j])), next((j for j, z in enumerate(hd) if PERSON.match(z)), None))
            if P is None or Y is None: continue
            part = next((z for z in (first[P] if P < len(first) else '', hd[P]) if re.search(r'(first|second|third) team', z, re.I)), ''); part = (re.search(r'(first|second|third) team', part, re.I) or [''])[0].lower()
            V = [j for j, z in enumerate(hd) if FIG.match(z)][:1]
            for c in rs:
                c = c + [''] * (len(hd) - len(c)); y = B.seas(B.f(c[Y])); n = B.who(c[P])
                if not y or not n: continue
                rank = B.f(c[rk]).lower() if rk is not None else ''
                if rk is not None and not re.match(r'^(?:1|2|3)(?:st|nd|rd)?$', rank): continue
                for tm in re.split(r'<br\s*/?>|\n| / |(?<=\]\])\s*[,/&]\s*(?=\[\[|\{\{|[A-Z])', c[i]):
                    who = ident(lg, B.f(tm), int(y[0][:4]))
                    if not who or (who, y[0], n, part, i) in seen: continue
                    seen.add((who, y[0], n, part, i)); ex = [[SAY.get(hd[j].lower(), hd[j][:1].upper() + hd[j][1:]), B.f(c[j])] for j in V if B.num(B.f(c[j])) is not None]
                    title = name(t)
                    if part: title = re.sub(r' Team$', '', title) + ' ' + part
                    if rk is not None and 'records' in title: continue     # a table of team results, not a prize
                    if rk is not None: title += ', top three'; ex = [['Place', rank]]
                    if title: yield who, title, y[0], n, ex
def drafts():
    """Every pick of every NBA draft, by the team that made it."""
    out = collections.defaultdict(list)
    for y in range(1947, 2027):
        t = '%d %s draft' % (y, 'BAA' if y < 1950 else 'NBA'); best = {}
        for path, cap, rows in W.grids(B.prep(D.raw(t))):
            try: over, hd, rs = B.body(rows)
            except (IndexError, ValueError): continue
            N, K, TM, RD, PO, SC = (B.at(hd, p) for p in (r'player', r'(?:overall )?pick|#$|no', r'(?:nba |baa )?team$|club$', r'(?:round|rnd\.?|rd\.?)$', r'pos', r'school|college|from|high school'))
            if N is None or TM is None or K is None: continue
            rnd = next((int(m[1]) for z in path[::-1] for m in [re.search(r'(\d+)(?:st|nd|rd|th) round', z, re.I)] if m), 0) or (1 if re.search('first round', ' '.join(path), re.I) else 2 if re.search('second round', ' '.join(path), re.I) else 0)
            for c in rs:
                c = c + [''] * (len(hd) - len(c)); n = B.who(c[N]); k = B.num(B.f(c[K])); who = ident('nba', re.split(r'\(|<br', B.f(c[TM]))[0], y); r = B.num(B.f(c[RD])) if RD is not None else rnd
                if n and who and k and (who, n) not in best: best[who, n] = dict(n=n, y=y, r=int(r or rnd or 1), k=int(k), p=B.f(c[PO])[:22] if PO is not None else '', col=re.sub(r" (?:men's|basketball).*$|\s*\(.*", '', B.f(c[SC]))[:60] if SC is not None else '')
        for (who, _), o in best.items(): out[who].append(o)
    return out
def main():
    E = json.load(open(os.path.join(wiki.CACHE, 'exists.json'))); got = collections.defaultdict(lambda: collections.defaultdict(dict)); pages = {}; count = collections.Counter()
    for l in open(os.path.join(wiki.HERE, 'prizes.txt'), encoding='utf8'):
        if ' | ' not in l or l[0] == '#': continue
        lg, t = [z.strip() for z in l.split(' | ')]; t = E.get(t)
        if not t or (lg, t) in pages: continue
        pages[lg, t] = 0
        for who, title, y, n, ex in read(lg, t): got[who][title].setdefault((y, n), dict(k=y, a=n, **({'x': ex} if ex else {}), src=t)); pages[lg, t] += 1
    res = {}
    for who, ls in got.items():
        lists, few = [], []
        for title, rows in ls.items():
            rows = sorted(rows.values(), key=lambda o: o['k']); src = rows[0]['src']
            for o in rows: o.pop('src')
            if len(rows) >= 4: lists.append(dict(id=re.sub(r'\W+', '-', D.norm(title))[:44], t=title, kind='year', rows=rows, src='Wikipedia: ' + src))
            else: few += [dict(k='%s, %s' % (title, o['k']), a=o['a'], **({'x': o['x']} if 'x' in o else {})) for o in rows]
        if len(few) >= 4: lists.append(dict(id='prizes', t='Prizes and league leaders' if lists == [] else 'Other prizes and league leaders', kind='book', won=1, rows=sorted(few, key=lambda o: o['k'])[:60], src='Wikipedia, the page of each prize'))
        res[who] = dict(lists=sorted(lists, key=lambda l: -len(l['rows'])))
    for who, d in drafts().items(): res.setdefault(who, {})['draft'] = d
    json.dump(res, open(OUT, 'w', encoding='utf8'), ensure_ascii=False)
    lg = {r['id']: r['league'] for r in R}; print('empty pages', [t for (l, t), n in pages.items() if not n])
    for l in dict.fromkeys(lg.values()):
        v = [res[i] for i in lg if lg[i] == l and i in res]
        if v: print(l, len(v), 'teams', sum(len(x.get('lists', [])) for x in v), 'lists', sum(len(z['rows']) for x in v for z in x.get('lists', [])), 'rows', sum(len(x.get('draft', [])) for x in v), 'picks')
    for i in sys.argv[1:]: print(i, [(z['t'], len(z['rows']), ' '.join(map(str, list(z['rows'][-1].values())))[:60]) for z in res.get(i, {}).get('lists', [])], (res.get(i, {}).get('draft') or [])[-2:])
if __name__ == '__main__': main()
