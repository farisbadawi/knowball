"""Football clubs and nations, tennis, cricket and rugby."""
import csv, collections, datetime, glob, gzip, io, json, os, re
import wiki, tables as T
from us import C, row, PLAN, RAW, coaches, runs
FIFA = dict(l.split('=') for l in '''AFG=Afghanistan|ALB=Albania|ALG=Algeria|AND=Andorra|ANG=Angola|ARG=Argentina|ARM=Armenia|AUS=Australia|AUT=Austria|AZE=Azerbaijan|BHR=Bahrain|BAN=Bangladesh|BLR=Belarus|BEL=Belgium|BEN=Benin|BER=Bermuda|BOL=Bolivia|BIH=Bosnia and Herzegovina|BRA=Brazil|BUL=Bulgaria|BFA=Burkina Faso|BDI=Burundi|CMR=Cameroon|CAN=Canada|CPV=Cape Verde|CTA=Central African Republic|CHA=Chad|CHI=Chile|CHN=China|COL=Colombia|COM=Comoros|CGO=Congo|COD=DR Congo|CRC=Costa Rica|CIV=Ivory Coast|CRO=Croatia|CUB=Cuba|CUW=Curaçao|CYP=Cyprus|CZE=Czechia|DEN=Denmark|DNK=Denmark|DOM=Dominican Republic|ECU=Ecuador|EGY=Egypt|SLV=El Salvador|ENG=England|EQG=Equatorial Guinea|EST=Estonia|ETH=Ethiopia|FRO=Faroe Islands|FIN=Finland|FRA=France|GAB=Gabon|GAM=Gambia|GEO=Georgia|GER=Germany|DEU=Germany|GHA=Ghana|GRE=Greece|GRC=Greece|GRN=Grenada|GUA=Guatemala|GUI=Guinea|GNB=Guinea-Bissau|GUY=Guyana|HAI=Haiti|HON=Honduras|HUN=Hungary|ISL=Iceland|IND=India|IDN=Indonesia|IRN=Iran|IRQ=Iraq|IRL=Republic of Ireland|ISR=Israel|ITA=Italy|JAM=Jamaica|JPN=Japan|JOR=Jordan|KAZ=Kazakhstan|KEN=Kenya|KOS=Kosovo|KVX=Kosovo|KUW=Kuwait|LVA=Latvia|LBN=Lebanon|LBR=Liberia|LBY=Libya|LTU=Lithuania|LUX=Luxembourg|MAD=Madagascar|MWI=Malawi|MAS=Malaysia|MLI=Mali|MLT=Malta|MTN=Mauritania|MRI=Mauritius|MEX=Mexico|MDA=Moldova|MNE=Montenegro|MAR=Morocco|MOZ=Mozambique|NAM=Namibia|NED=Netherlands|NLD=Netherlands|NZL=New Zealand|NCA=Nicaragua|NIG=Niger|NGA=Nigeria|MKD=North Macedonia|NIR=Northern Ireland|NOR=Norway|OMA=Oman|PAK=Pakistan|PLE=Palestine|PSE=Palestine|PAN=Panama|PAR=Paraguay|PER=Peru|PHI=Philippines|POL=Poland|POR=Portugal|PRT=Portugal|QAT=Qatar|ROU=Romania|RUS=Russia|RWA=Rwanda|KSA=Saudi Arabia|SCO=Scotland|SEN=Senegal|SRB=Serbia|SLE=Sierra Leone|SGP=Singapore|SVK=Slovakia|SVN=Slovenia|SOM=Somalia|RSA=South Africa|ZAF=South Africa|KOR=South Korea|ESP=Spain|SRI=Sri Lanka|SDN=Sudan|SUR=Suriname|SWE=Sweden|SUI=Switzerland|CHE=Switzerland|SYR=Syria|TAN=Tanzania|THA=Thailand|TOG=Togo|TRI=Trinidad and Tobago|TUN=Tunisia|TUR=Türkiye|UGA=Uganda|UKR=Ukraine|UAE=United Arab Emirates|USA=United States|URU=Uruguay|UZB=Uzbekistan|VEN=Venezuela|VIE=Vietnam|WAL=Wales|YEM=Yemen|ZAM=Zambia|ZIM=Zimbabwe|MSR=Montserrat|SKN=Saint Kitts and Nevis|ATG=Antigua and Barbuda|MTQ=Martinique|GLP=Guadeloupe|GUF=French Guiana|PUR=Puerto Rico|TKM=Turkmenistan|TJK=Tajikistan|KGZ=Kyrgyzstan|LIE=Liechtenstein|SMR=San Marino|GIB=Gibraltar'''.split('|'))
FIFA.update({'Turkey': 'Türkiye', 'Czech Republic': 'Czechia', "Côte d'Ivoire": 'Ivory Coast', 'Ireland': 'Republic of Ireland', "Cote d'Ivoire": 'Ivory Coast', 'Korea, South': 'South Korea', 'Bosnia-Herzegovina': 'Bosnia and Herzegovina'})
POS = {'GK': 'Goalkeeper', 'DF': 'Defender', 'MF': 'Midfielder', 'FW': 'Forward', 'CB': 'Defender', 'RB': 'Defender', 'LB': 'Defender', 'CM': 'Midfielder', 'DM': 'Midfielder', 'AM': 'Midfielder', 'LW': 'Forward', 'RW': 'Forward', 'CF': 'Forward', 'ST': 'Forward', 'FB': 'Defender', 'HB': 'Midfielder', 'WG': 'Forward', 'IF': 'Forward', 'WH': 'Midfielder', 'D': 'Defender', 'M': 'Midfielder', 'F': 'Forward', 'G': 'Goalkeeper', 'WB': 'Defender', 'OL': 'Forward', 'OR': 'Forward', 'IL': 'Forward', 'IR': 'Forward', 'W': 'Forward', 'FH': 'Forward', 'CH': 'Defender', 'WI': 'Forward', 'UT': 'Utility player', 'LH': 'Midfielder', 'RH': 'Midfielder'}
def pos(s):
    s = T.clean(re.sub(r'\(.*?\)', '', s or '')); k = re.split(r'[/,; ]', s)[0].upper()
    if k in POS: return POS[k]
    l = s.lower()
    for a, b in (('goal', 'Goalkeeper'), ('keeper', 'Goalkeeper'), ('midf', 'Midfielder'), ('half', 'Midfielder'), ('centre-back', 'Defender'), ('back', 'Defender'), ('defen', 'Defender'), ('forward', 'Forward'), ('wing', 'Forward'), ('strik', 'Forward'), ('attack', 'Forward'), ('outside', 'Forward'), ('inside', 'Forward'), ('sweep', 'Defender'), ('libero', 'Defender')):
        if a in l: return b
    return None
nat = lambda s: FIFA.get(T.clean(s or ''), T.clean(s or '')) or None
wt = lambda t: open(wiki.path('wt', t), encoding='utf8').read()
def delink(s):
    s = re.sub(r'<ref[^>]*/>|<ref.*?</ref>|<!--.*?-->', '', s, flags=re.S); s = re.sub(r'\{\{(?:nowrap|nobr|small)\|([^{}]*)\}\}', r'\1', s, flags=re.I); s = re.sub(r'\{\{sortname\|([^|}]+)\|([^|}]+)[^}]*\}\}', r'\1 \2', s, flags=re.I)
    s = re.sub(r'\{\{[^{}]*\}\}', '', s); s = re.sub(r'\[\[(?:[^|\]]*\|)?([^\]]*)\]\]', r'\1', s); return T.name(re.sub(r"'{2,}|<[^>]+>", '', s))
def squad(text, tag):
    out, seen = [], set()
    for m in re.finditer(r'\{\{\s*' + tag + r'\s*\|((?:[^{}]|\{\{(?:[^{}]|\{\{[^{}]*\}\})*\}\})*)\}\}', text, re.I):
        body = re.sub(r'\[\[([^\]|]*)\|([^\]]*)\]\]', r'\2', m.group(1)); body = re.sub(r'\[\[([^\]]*)\]\]', r'\1', body); b = re.search(r'birth date and age2?\|(?:df=\w+\||mf=\w+\|)*(?:\d{4}\|\d+\|\d+\|)?(\d{4})', body)
        flat = body
        for _ in range(3): flat = re.sub(r'\{\{[^{}]*\}\}', '', flat)
        f = dict((a.strip().lower(), v.strip()) for a, v in (x.split('=', 1) for x in flat.split('|') if '=' in x)); n = delink(f.get('name', ''))
        if not n or n in seen: continue
        seen.add(n); e = {'n': n, 'no': int(f['no']) if f.get('no', '').isdigit() else None, 'p': pos(f.get('pos'))}
        if f.get('nat'): e['c'] = nat(f['nat'])
        if b: e['b'] = int(b.group(1))
        if f.get('caps', '').isdigit(): e['caps'] = int(f['caps']); e['g'] = int(f['goals']) if f.get('goals', '').isdigit() else 0
        if f.get('club'): e['club'] = delink(f['club'])
        out.append(e)
    return out
TYPES = re.compile(r'^(domestic|national|international|continental|worldwide|european?|regional|intercontinental|global|state|others?|friendly|league|cups?|africa|asia|world|south american?|north american?|minor|inter-?regional|state/?.*|domestic.*)$', re.I)
def honours(text):
    """Competition, count and years from the honours section, whether it is a table or a list."""
    m = re.search(r'\n==+\s*(?:\'*)(?:Honou?rs|Achievements|Titles|Trophies|Honou?rs and achievements|Major honou?rs|Club honou?rs|Honou?rs and records)[^=]*==+\s*\n(.*?)(?=\n==[^=]|\Z)', text, re.S | re.I)
    if not m: return []
    s = re.sub(r'\[\[(?:File|Image):[^\[\]]*\]\]\s*', '', m.group(1)); s = re.sub(r'<ref[^>]*/>|<ref.*?</ref>|<!--.*?-->|\{\{efn[^{}]*(?:\{\{[^{}]*\}\}[^{}]*)*\}\}', '', s, flags=re.S); out = []
    link = lambda x: T.clean(re.sub(r"'{2,}|<[^>]+>|\{\{[^{}]*\}\}|\]\]|\[\[", '', re.sub(r'\[\[(?:[^|\]]*\|)?([^\]]*)\]\]', r'\1', x)))
    def yy(x):
        ys = []
        for a, b in re.findall(r'(?<!\d)(1[89]\d\d|20\d\d)(?:\s*[-\u2013/]\s*(\d{4}|\d{2}))?(?!\d)', x):
            ys.append(int(b) if len(b) == 4 else (int(a) // 100 * 100 + int(b) + (100 if int(b) < int(a) % 100 else 0)) if b else int(a))
        return sorted(set(ys))
    if '{|' in s:
        for r in re.split(r'\n\|-+[^\n]*', s):
            cells = [c for c in re.split(r'\n[|!]|\|\||!!', '\n' + r)][1:]; cells = [link(re.sub(r'^\s*(?:[a-z-]+\s*=\s*(?:"[^"]*"|[^\s|"]+)\s*)+\|', '', c)) for c in cells]; comp = next((c for c in cells if re.search(r'[A-Za-z]{3}', c) and not TYPES.match(c) and not yy(c)[:1] and len(c) < 70), None); n = next((int(c) for c in cells if re.match(r'^\d{1,2}$', c)), None); ys = max((yy(c) for c in cells), key=len, default=[])
            if comp and n and ys: out.append({'n': comp, 'y': ys, 'c': n})
    if len(out) < 2:
        cur = None; runner = re.compile(r'runner|second|final(?:ist)|third|semi', re.I)
        for l in s.split('\n'):
            if not l.startswith('*') and not l.startswith("'''") and not l.startswith(';'): continue
            t = link(l.lstrip("*;:' ")); ys = yy(l_links(l)); head = re.split(r'[:(]|\s[-\u2013]\s', t)[0].strip()
            if ys and not runner.search(t.split(':')[0]):
                nm = cur if re.match(r'^(winners?|champions?|titles?)', head, re.I) and cur else head
                c = re.search(r'\((\d{1,2})\)|^\D*?(\d{1,2})\s*(?:times|×)', t)
                if nm and 2 < len(nm) < 60 and not re.search(r'\d{4}|^(promot|play-?off|gold|silver|bronze|champions?$|winners?$)', nm, re.I): out.append({'n': T.clean(nm), 'y': ys, 'c': int(next(g for g in c.groups() if g)) if c else len(ys)})
            elif not ys and re.search('[A-Za-z]{3}', head): cur = head
    seen, res = set(), []
    for h in out:
        if h['n'] in seen or re.search(r'reserve|youth|under|women|academy|junior|fair ?play|of the year|award', h['n'], re.I): continue
        seen.add(h['n']); h['n'] = 'Intercontinental Cup' if h['n'] == '|Worldwide' else re.sub(r'\s*/\s*', ' / ', h['n']); res.append(h)
    return res[:16]
def l_links(l): return re.sub(r'\[\[(?:[^|\]]*\|)?([^\]]*)\]\]', r'\1', l)

# ------------------------------------------------------------------ club players
_tm = {}
TMFIX = {'inter-milan': 'inter mailand|fc internazionale', 'ac-milan': 'ac mailand|associazione calcio milan', 'sporting-cp': 'sporting lissabon|sporting clube de portugal', 'athletic-bilbao': 'athletic club bilbao', 'olympiacos': 'olympiakos', 'red-star-belgrade': 'roter stern', 'wolves': 'wolverhampton wanderers', 'besiktas': 'beşiktaş|besiktas', 'fenerbahce': 'fenerbahçe|fenerbahce', 'galatasaray': 'galatasaray', 'saint-etienne': 'saint-étienne', 'psv': 'eindhoven|psv', 'porto': 'futebol clube do porto|fc porto', 'roma': 'associazione sportiva roma|as roma', 'lazio': 'lazio', 'napoli': 'napoli', 'lyon': 'olympique lyonnais|olympique lyon', 'marseille': 'olympique de marseille|olympique marseille', 'lille': 'lille olympique|losc lille', 'monaco': 'association sportive de monaco|as monaco', 'sevilla': 'sevilla', 'valencia': 'valencia', 'benfica': 'benfica', 'hamburger-sv': 'hamburger', 'werder-bremen': 'werder', 'schalke-04': 'schalke', 'manchester-city': 'manchester city', 'rangers': 'rangers football club|glasgow rangers|rangers fc'}
def tm():
    """Appearances, goals and assists by club since 2012."""
    if _tm: return _tm
    rd = lambda f: csv.DictReader(io.TextIOWrapper(gzip.open(os.path.join(RAW, 'tm_%s.csv.gz' % f)), encoding='utf8'))
    clubs = {c['club_id']: (c['name'] + ' | ' + c['club_code'].replace('-', ' ')).lower() for c in rd('clubs')}
    pl = {p['player_id']: p for p in rd('players')}; ag = collections.defaultdict(lambda: collections.defaultdict(lambda: [0, 0, 0, 9999, 0]))
    for a in rd('appearances'):
        e = ag[a['player_club_id']][a['player_id']]; e[0] += 1; e[1] += int(a['goals'] or 0); e[2] += int(a['assists'] or 0); y = int(a['date'][:4]); e[3] = min(e[3], y); e[4] = max(e[4], y)
    _tm.update(clubs=clubs, pl=pl, ag=ag); return _tm
def tmboard(r, names):
    D = tm(); pat = TMFIX.get(r['id'], r['name'].lower()); cand = [c for c, n in D['clubs'].items() if any(p in n for p in pat.split('|')) and not re.search(r'espanyol|sc beira', n)]
    if not cand: return None
    cid = max(cand, key=lambda c: sum(e[0] for e in D['ag'][c].values())); rows = []
    for pid, e in D['ag'][cid].items():
        p = D['pl'].get(pid)
        if p and e[0] >= 30: rows.append(row(p['name'], max(e[3], 2012), 0 if p['name'] in names else e[4], {'Attack': 'Forward', 'Midfield': 'Midfielder'}.get(p['position'], p['position']), nat(p['country_of_citizenship']), [e[1], e[2], e[0]]))
    rows.sort(key=lambda x: (-x['v'][0], -x['v'][2]))
    return {'id': 'modern', 'n': 'Since 2012', 'cols': [C('g', 'Goals', 'goals'), C('as', 'Assists', 'assists'), C('ap', 'Appearances', 'appearances')], 'rows': rows[:150]} if len(rows) >= 15 else None
def clubplayers(r, names):
    pages = [t for t in PLAN.get(r['id'], []) if re.search(r'players|records', t)]; best = []; scorers = {}
    for t in pages:
        h = wiki.html(t, fetch=False)
        if not h: continue
        for head, hd, rows in T.tables(h):
            if (re.search(r'capped|\bcaps\b|international|hall of fame|award|captain', head[-90:], re.I) or any(re.search(r'\bcaps\b', z, re.I) for z in hd)) and len(rows) < 60: continue
            if len(hd) == 6 and re.match(r'(GK|DF|MF|FW)$', hd[2]) and hd[5].isdigit(): rows, hd = [hd] + rows, ['Player', 'Nationality', 'Position', 'Career', 'Appearances', 'Goals']   # header sits in a table of its own
            hd = [{'P': 'Position', 'M': 'Matches', 'G': 'Goals'}.get(z, z) for z in hd] if {'M', 'G', 'Player'} <= set(hd) else hd
            cn = T.col(hd, r'^(player|name|footballer)', r'player|name', no='rank|ref|former|nationality'); ca = T.col(hd, r'total.*(app|games|match|pld)', r'(app|games|match|caps|pld).*total', r'^app|appearances|^apps|games|matches|played', no='goals|per|ratio|sub|league(?!.*total)' if any('otal' in x for x in hd) else 'goals|per|ratio|sub'); cg = T.col(hd, r'total.*goal', r'goals.*total', r'^goals|goals', no='per|ratio|average|conced|/')
            gp = [k for k, z in enumerate(hd) if re.match(r'GP\b(?!.*total)', z, re.I)]; gs = [k for k, z in enumerate(hd) if re.match(r'G\b(?!.*total)', z, re.I)]
            if len(gp) > 1 and len(gp) == len(gs):                  # one pair of columns per competition: add them up
                hd = hd + ['Total appearances', 'Total goals']; rows = [x + [str(sum(T.num(x[k]) or 0 for k in q)) for q in (gp, gs)] for x in rows if len(x) == len(hd) - 2]; ca, cg = len(hd) - 2, len(hd) - 1
            if ca is None: ca = T.col(hd, r'app|games|match|total', no='goal|per|ratio')
            if cn is None or ca is None: continue
            league = any(re.search(r'league|serie a|bundesliga|la liga', hd[k], re.I) and not re.search('total|all comp', hd[k], re.I) for k in (ca, cg) if k is not None)
            cp, cc = T.col(hd, r'^pos|position'), T.col(hd, r'^nat|country|nationality'); cy = T.col(hd, r'career|years|period|spell|seasons|tenure|from|dates|first|debut', no='ref|born|birth'); ce = T.col(hd, r'^to$|until|last|final')
            got = []
            for x in rows:
                if len(x) <= max(cn, ca, cg or 0): continue
                n = T.name(re.split(r' ; ', x[cn])[0]); a = T.num(x[ca]); g = T.num(x[cg]) if cg is not None else None
                if not n or len(n) > 34 or not isinstance(a, int) or a < 1 or a > 1300 or re.search(r'\d', n) or (g or 0) > 2 * a: continue
                f, l, now = T.years((x[cy] if cy is not None and cy < len(x) else '') + (' - ' + x[ce] if ce is not None and ce < len(x) and ce != cy else ''))
                got.append(row(n, f, 0 if now or n in names else l, pos(x[cp]) if cp is not None and cp < len(x) else None, nat(T.name(x[cc])) if cc is not None and cc < len(x) else None, [int(g) if g is not None else None, a]))
            full = [x for x in got if x['v'][0] is not None and x['f']]
            if len(full) >= (5 if 'players' in t else 10): best.append((league, full))
            for x in got:
                if x['v'][0] is not None: scorers.setdefault(x['n'], x)
    if not best: best = [(False, [x for x in scorers.values()])] if len(scorers) >= 12 else []
    best.sort(key=lambda b: -len(b[1])); league = best[0][0] if best else False; m = {}
    for b in [b for l, b in best if l == league]:   # never mix league totals with totals in every competition
        for x in b:
            if x['n'] not in m: m[x['n']] = x
    rows = sorted(m.values(), key=lambda x: (-x['v'][0], -x['v'][1]))
    if len(rows) < 12: return None
    keep = rows[:170] + [x for x in sorted(rows[170:], key=lambda x: -x['v'][1])[:90]]
    # A list of "notable players" can leave out the record scorer. If Wikidata knows someone with clearly more league goals, say it is only a selection.
    L = legends(r); same = [(x['v'][0], L[x['n']]) for x in keep if L.get(x['n'], 0) >= 15]
    if len(same) >= 4 and sorted(abs(a - b) / b for a, b in same)[len(same) // 2] < .02: league = True       # the page counts league games only, whatever its headings say
    top = max(x['v'][0] for x in keep); have = {T.key(x['n']) for x in keep}; miss = [n for n, g in L.items() if g > top * 1.03 and T.key(n) not in have] or r['id'] in ('real-betis', 'vancouver-whitecaps')
    return {'id': 'players', 'n': 'Famous players' if miss else 'All-time players', **({'part': 1} if miss else {}), 'cols': [C('g', 'League goals', 'league goals'), C('ap', 'League appearances', 'league appearances')] if league else [C('g', 'Goals', 'goals'), C('ap', 'Appearances', 'appearances')], 'rows': keep}
def legends(r):
    """League goals of well known players for this club, from Wikidata."""
    S = stints(); g = lambda b, k: b[k]['value'] if k in b else None; want = {T.key(r['wiki']), T.key(r['name'])}
    if 'byclub' not in S:
        S['byclub'] = collections.defaultdict(lambda: collections.defaultdict(dict))
        for b in S['raw']:
            p = S['pl'].get(g(b, 'player').split('/')[-1]); lb = S['lab'].get(g(b, 'club').split('/')[-1]) or ''; f = (g(b, 'start') or '')[:4]; a = g(b, 'apps') or g(b, 'matches')
            if p and p['n'] and f.isdigit() and re.match(r'\d+(\.0)?$', g(b, 'goals') or '') and re.match(r'\d+(\.0)?$', a or '') and float(g(b, 'goals')) <= float(a) * 1.7 and float(a) < 700: S['byclub'][T.key(lb)][p['n']][f] = int(float(g(b, 'goals')))
    out = collections.Counter()
    for w in want:
        for n, z in S['byclub'].get(w, {}).items(): out[n] = max(out[n], sum(z.values()))
    return out
_st = {}
def stints():
    """Club careers of about 3,600 famous footballers, from Wikidata (CC0). League games only."""
    if _st: return _st
    base = os.path.join(wiki.CACHE, 'stints', ''); v = lambda b, k: b[k]['value'] if k in b else None
    lab = {v(b, 'club').split('/')[-1]: v(b, 'label') for b in json.load(open(base + 'club_labels.json'))['results']['bindings']}
    pl = {}
    for f in glob.glob(base + 'meta_*.json'):
        for b in json.load(open(f))['results']['bindings']: pl[v(b, 'player').split('/')[-1]] = {'n': v(b, 'label'), 'b': (v(b, 'birth') or '')[:4], 'p': v(b, 'positions') or '', 'c': v(b, 'countries') or ''}
    raw = []
    for f in glob.glob(base + 'stints_*.json'): raw += json.load(open(f))['results']['bindings']
    _st.update(lab=lab, pl=pl, raw=raw); return _st
def stboard(r, names):
    """For clubs whose article has no player table: the well known players in Wikidata who have league games there."""
    ids = {'boca-juniors': 'Q170703', 'corinthians': 'Q35933', 'palmeiras': 'Q80964', 'river-plate': 'Q15799', 'saint-etienne': 'Q19521', 'sevilla': 'Q10329', 'torino': 'Q2768'}; g = lambda b, k: b[k]['value'] if k in b else None; m = {}; S = stints()
    if r['id'] not in ids: return None
    for b in S['raw']:
        p = S['pl'].get(g(b, 'player').split('/')[-1]); a = g(b, 'apps') or g(b, 'matches'); f = (g(b, 'start') or '')[:4]; e = (g(b, 'end') or '')[:4]
        if not p or not a or not f.isdigit() or g(b, 'club').split('/')[-1] != ids[r['id']] or (p['b'].isdigit() and int(f) - int(p['b']) < 15): continue
        z = m.setdefault(p['n'], {}); z[f] = (int(float(g(b, 'goals') or 0)), int(float(a)), int(e) if e.isdigit() else 0)
    rows = [row(n, int(min(z)), 0 if n in names else max(x[2] for x in z.values()) or None, None, None, [sum(x[0] for x in z.values()), sum(x[1] for x in z.values())]) for n, z in m.items() if n and not re.match(r'Q\d', n) and sum(x[1] for x in z.values()) >= 15 and all(x[1] <= 60 * ((x[2] or 2026) - int(f) + 1) for f, x in z.items())]
    return {'id': 'players', 'n': 'Famous players', 'part': 1, 'cols': [C('g', 'Goals', 'goals'), C('ap', 'Appearances', 'appearances')], 'rows': sorted(rows, key=lambda x: -x['v'][0])} if len(rows) >= 12 else None
def club(r):
    text = wt(r['wiki']); i = re.search(r'\n==+[^=\n]*(current squad|first.team squad|players|squad)[^=\n]*==+', text, re.I); part = text[i.start():] if i else text
    j = re.search(r'\n==+[^=\n]*(out on loan|on loan|reserve|youth|academy|women|former|under|B team|retired|castilla)[^=\n]*==+', part[40:], re.I); sq = squad(part[:j.start() + 40] if j else part, r'(?:fs|football squad) player')
    names = {p['n'] for p in sq}; boards = [b for b in (clubplayers(r, names) or stboard(r, names), tmboard(r, names)) if b]
    return dict(boards=boards, squad=sq[:40], honours=honours(text), bosses=coaches(r['id']), bossTitle='Managers', src=['Wikipedia', 'Transfermarkt open dataset'])

# ------------------------------------------------------------------ nations
_in = {}
ALIAS = {'Türkiye': 'Turkey', 'Republic of Ireland': 'Republic of Ireland'}
def intl():
    if not _in: _in['r'] = list(csv.DictReader(open(os.path.join(RAW, 'intl_results.csv'), encoding='utf8'))); _in['g'] = list(csv.DictReader(open(os.path.join(RAW, 'intl_goals.csv'), encoding='utf8')))
    return _in
def nation(r):
    text = wt(r['wiki']); nm = ALIAS.get(r['name'], r['name']); sq = squad(text.split('Recent call-ups')[0] if 'Recent call-ups' in text else text, r'nat fs g? ?player'); names = {p['n'] for p in sq}
    G = [g for g in intl()['r'] if nm in (g['home_team'], g['away_team']) and g['home_score'] not in ('', 'NA')]; opp = collections.Counter(); w = d = l = 0; big = None; wc = collections.defaultdict(list); wcrec = [0, 0, 0]
    for g in G:
        h = g['home_team'] == nm; a, b = int(g['home_score' if h else 'away_score']), int(g['away_score' if h else 'home_score']); o = g['away_team' if h else 'home_team']; opp[o] += 1; w += a > b; d += a == b; l += a < b
        if not big or a - b > big[0]: big = (a - b, a, b, o, g['date'][:4])
        if g['tournament'] == 'FIFA World Cup': wc[g['date'][:4]].append((g['date'], a, b, o)); wcrec[0 if a > b else 1 if a == b else 2] += 1
    ws = collections.Counter(g['scorer'] for g in intl()['g'] if g['team'] == nm and g['own_goal'] == 'FALSE' and any(g['date'] == x[0] for x in wc.get(g['date'][:4], [])))
    boards = []; pages = [t for t in PLAN.get(r['id'], []) if 'records' in t]; tabs = []
    for t in pages:
        h = wiki.html(t, fetch=False)
        if h: tabs += T.tables(h)
    if not tabs: tabs = wtabs(text)
    for want, bid, title, key in ((r'caps|apps', 'caps', 'Most caps', 'caps'), (r'goals', 'goals', 'Top scorers', 'goals')):
        best = None
        for head, hd, rows in tabs:
            cn, cc, cg = T.col(hd, r'^(player|name)'), T.col(hd, r'^caps|^app|matches'), T.col(hd, r'^goals', no='per|avg')
            k = cc if bid == 'caps' else cg
            if cn is None or k is None or len(rows) < 5 or re.search(r'world cup|tournament|single|captain|qualif|euro|cup|clean|coach|goalkeep|hat', head, re.I): continue
            cy = T.col(hd, r'career|years|period|span|first|debut|from', no='ref'); ce = T.col(hd, r'^to$|last|latest'); out = []
            for x in rows:
                if len(x) <= max(cn, k): continue
                n = T.name(x[cn]); v = T.num(x[k]); f, la, now = T.years((x[cy] if cy is not None and cy < len(x) else '') + (' - ' + x[ce] if ce is not None and ce < len(x) else ''))
                o2 = T.num(x[cg if bid == 'caps' else cc]) if (cg if bid == 'caps' else cc) is not None and (cg if bid == 'caps' else cc) < len(x) else None
                if n and isinstance(v, int) and 0 < v < 260 and not re.search(r'\d', n): out.append(row(n, f, 0 if now or n in names else la, None, None, [v, o2] if isinstance(o2, int) else [v]))
            if len(out) >= 5 and all(a['v'][0] >= b['v'][0] for a, b in zip(out, out[1:])) and (not best or len(out) > len(best)): best = out
        if best:
            two = all(len(x['v']) == 2 for x in best)
            if not two:
                for x in best: x['v'] = x['v'][:1]
            cs = [C('caps', 'Caps', 'caps'), C('goals', 'Goals', 'goals')]
            if bid == 'goals': cs.reverse()
            boards.append({'id': bid, 'n': title, 'cols': cs if two else cs[:1], 'rows': best[:40]})
    if len(ws) >= 6: boards.append({'id': 'wcg', 'n': 'World Cup scorers', 'cols': [C('wg', 'World Cup goals', 'World Cup goals')], 'rows': [row(n, None, None, None, None, [c]) for n, c in ws.most_common(24)]})
    if sq and any(p.get('caps') for p in sq): boards.append({'id': 'current', 'n': 'Current squad', 'cols': [C('caps', 'Caps', 'caps'), C('goals', 'Goals', 'goals')], 'rows': [row(p['n'], None, 0, p['p'], None, [p['caps'], p['g']]) for p in sorted(sq, key=lambda p: -(p.get('caps') or 0)) if 'caps' in p]})
    if opp: boards.append({'id': 'opp', 'n': 'Most common opponents', 'what': 1, 'cols': [C('m', 'Matches', 'matches')], 'rows': [row({'Turkey': 'Türkiye'}.get(o, o), None, None, None, None, [c]) for o, c in opp.most_common(20)]})
    return dict(boards=boards, squad=sq[:40], honours=honours(text), bosses=coaches(r['id']), bossTitle='Managers', record=dict(p=len(G), w=w, d=d, l=l, first=[G[0]['date'], G[0]['home_team'], G[0]['away_team'], G[0]['home_score'], G[0]['away_score']] if G else None, big=list(big[1:]) if big else None, wc=sorted(wc), wcrec=wcrec), src=['Wikipedia', 'International football results dataset (CC0)'])
def wtabs(text):
    """Tables straight from wikitext, for pages where only the source was fetched."""
    out = []
    for m in re.finditer(r'\n\{\|(.*?)\n\|\}', text, re.S):
        head = re.findall(r'\n==+\s*(.*?)\s*==+', text[:m.start()])[-1:] or ['']; rows = [[]]
        for r in re.split(r'\n\|-+[^\n]*', re.sub(r'<ref[^>]*/>|<ref.*?</ref>', '', m.group(1), flags=re.S)):
            cells = re.split(r'\n[|!]\+?|\|\||!!', '\n' + r)[1:]
            cells = [delink_keep(c) for c in cells]
            if len(cells) > 1: rows.append(cells)
        rows = rows[1:]
        if len(rows) > 4 and re.match(r'\W*(#|no\.?|rank|pos\.?)?$', rows[0][0], re.I): rows = [r if len(r) != len(rows[0]) - 1 or re.match(r'\W*\d+\W*$', r[0]) else [''] + r for r in rows]   # a shared rank leaves the first cell out
        if len(rows) > 4: out.append((T.clean(head[0]), rows[0], rows[1:]))
    return out
def delink_keep(c):
    c = re.sub(r'^\s*(?:[a-z-]+\s*=\s*"?[^|"\[\]]*"?\s*)+\|(?!\|)', '', c); c = re.sub(r'\{\{(?:sortname|sort name)\|([^|}]+)\|([^|}]+)[^}]*\}\}', r'\1 \2', c, flags=re.I); c = re.sub(r'\{\{(?:nts|sort|ntsh|nowrap|small|dts)\|(?:[^{}|]*\|)?([^{}|]*)\}\}', r'\1', c, flags=re.I)
    c = re.sub(r'\{\{[^{}]*\}\}', '', c); c = re.sub(r'\[\[(?:[^|\]]*\|)?([^\]]*)\]\]', r'\1', c); return T.clean(re.sub(r"'{2,}|<[^>]+>", '', c))

# ------------------------------------------------------------------ tennis
SLAMS = [('Australian Open', "Australian Open men's", "Australian Open women's"), ('French Open', "French Open men's", "French Open women's"), ('Wimbledon', "Wimbledon gentlemen's", "Wimbledon ladies'"), ('US Open', "US Open men's", "US Open women's")]
_sl = {}
def slamfinals():
    """Every singles final at the four majors: event, year, champion, runner-up, score."""
    if _sl: return _sl['f']
    out = []
    for ev, *pages in SLAMS:
        for g, p in enumerate(pages):
            h = wiki.html('List of %s singles champions' % p, fetch=False); seen = set()
            for head, hd, rows in T.tables(h or ''):
                cy, cw, cl, cs = T.col(hd, r'^year'), T.col(hd, r'^champions?$|^winner|champion(?!ship)', no='country|nation'), T.col(hd, r'runner|finalist', no='country|nation'), T.col(hd, r'score')
                if None in (cy, cw, cl, cs) or len(rows) < 4: continue
                for x in rows:
                    if len(x) <= max(cy, cw, cl, cs): continue
                    y = re.match(r'(1[89]\d\d|20\d\d)', x[cy]); w, l = T.name(x[cw]), T.name(x[cl])
                    if y and w and l and not re.search(r'\d|no comp|not held|cancel|war', w + l, re.I) and (x[cy], w) not in seen: seen.add((x[cy], w)); out.append(dict(e=ev, g='mw'[g], y=int(y.group(1)), w=w, l=l, s=T.clean(x[cs])))
    _sl['f'] = out; return out
def tennis(r):
    F = slamfinals(); n = r['name']; same = lambda a: a == n or a.replace('-', ' ') == n or (n == 'Chris Evert' and a.startswith('Chris Evert')) or (n == 'Margaret Court' and re.match(r'Margaret (Smith|Court)', a)) or (n == 'Billie Jean King' and a.startswith('Billie Jean'))
    won = [f for f in F if same(f['w'])]; lost = [f for f in F if same(f['l'])]; ev = collections.Counter(f['e'] for f in won); op = collections.Counter([f['l'] for f in won] + [f['w'] for f in lost])
    return dict(kind='person', honours=[{'n': e, 'y': sorted(f['y'] for f in won if f['e'] == e)} for e, _, _ in SLAMS if ev[e]], finals=[dict(e=f['e'], y=f['y'], r='Won' if f in won else 'Lost', o=f['l'] if f in won else f['w'], s=f['s']) for f in sorted(won + lost, key=lambda f: (f['y'], [s[0] for s in SLAMS].index(f['e'])))],
        person={'Major singles titles': len(won), 'Major singles finals': len(won) + len(lost)}, boards=[{'id': 'rivals', 'n': 'Opponents in major finals', 'cols': [C('m', 'Finals', 'major finals')], 'rows': [row(a, None, None, None, None, [c]) for a, c in op.most_common(20)]}], src=['Wikipedia'])
def pages(r, pat):
    for t in PLAN.get(r['id'], []):
        if re.search(pat, t):
            for x in T.tables(wiki.html(t, fetch=False) or ''): yield t, x
def once(rows, k):
    """Two players can share a name. Keep the one with more games, so a question never has two right answers."""
    m = {}
    for x in sorted(rows, key=lambda x: -(x['v'][k] or 0)): m.setdefault(x['n'], x)
    return list(m.values())
def good(n): return n and 4 < len(n) < 34 and not re.search(r'\d|total|player', n, re.I)
def cricket(r):
    boards = []; caps = {}
    for pat, i, nm in ((r'Test cricketers', 'test', 'Test matches'), (r'ODI cricketers', 'odi', 'One-day internationals')):
        got = []
        for t, (head, hd, rows) in pages(r, pat):
            cn, cm = T.col(hd, r'\bName$'), T.col(hd, r'\bMat(ches)?$'); cr, cw = T.col(hd, r'\bRuns\b', no='bowl'), T.col(hd, r'\bWkts?\b|wickets'); a, b, c = T.col(hd, r'\bFirst( Test| ODI)?$'), T.col(hd, r'\bLast( Test| ODI)?$'), T.col(hd, r'\bCareer$')
            if None in (cn, cm, cr, cw) or (a is None and c is None): continue
            for x in rows:
                if len(x) <= max(cn, cm, cr, cw): continue
                n, m = T.name(x[cn]), T.num(x[cm]); f, l, now = T.years(x[a] + ' - ' + x[b] if a is not None and b is not None else x[c if c is not None else a])
                if good(n) and f and isinstance(m, int) and m: got.append(row(n, f, 0 if now else l, None, None, [T.num(x[cr]) or 0, T.num(x[cw]) or 0, m]))
        got = once(got, 2); keep = {id(x) for k, q in ((0, 110), (1, 60), (2, 60)) for x in sorted(got, key=lambda x: -x['v'][k])[:q]}
        if len(got) > 40: boards.append({'id': i, 'n': nm, 'cols': [C('runs', 'Runs', 'runs'), C('wk', 'Wickets', 'wickets'), C('m', 'Matches', 'matches')], 'rows': sorted([x for x in got if id(x) in keep], key=lambda x: -x['v'][0])})
    for t, (head, hd, rows) in pages(r, r'captains'):
        cn, cy = T.col(hd, r'\b(Name|Player)$'), T.col(hd, r'\b(Year|Season)s?(\(s\))?$')
        if caps or cn is None or cy is None or not re.search(r'test', head + ' '.join(hd), re.I) or len(rows) < 40: continue
        for x in rows:
            f, l, _ = T.years(x[cy]) if len(x) > cy else (None, None, None); n = T.name(x[cn]) if len(x) > cn else ''
            if good(n) and f: caps.setdefault(n, []).append([f, l or f])
    return dict(boards=boards, squad=[], honours=honours(wt(r['wiki'])), captains=[dict(n=n, **runs(y)) for n, y in sorted(caps.items(), key=lambda z: min(z[1])) if len(y) > 1], src=['Wikipedia'])
def rugby(r):
    text = wt(r['wiki']); full = None; top = {}; K = {'caps': ('Caps', 'caps'), 'pts': ('Points', 'points'), 'tr': ('Tries', 'tries')}
    for t, (head, hd, rows) in pages(r, r'union players'):
        cn, cc = T.col(hd, r'\bName$'), T.col(hd, r'\bcaps$'); cp, ct = T.col(hd, r'Test;? points$', r'\bPoints$', no='total'), T.col(hd, r'\bTries$'); cy = T.col(hd, r'debut$|debut date|date of debut', no='opposition')
        if cn is None or cc is None or len(rows) < 300: continue
        use = [(k, c) for k, c in (('caps', cc), ('pts', cp), ('tr', ct)) if c is not None]; got = []
        for x in rows:
            if len(x) <= max(c for _, c in use): continue
            n, v = T.name(x[cn]), [T.num(x[c]) for _, c in use]; ys = T.years(x[cy] if cy is not None else '')[0]
            if good(n) and isinstance(v[0], int) and 0 < v[0] < 200: got.append(row(n, ys, None, None, None, [v[0]] + [z if isinstance(z, int) else 0 for z in v[1:]], d=1 if ys else None))
        got = once(got, 0); keep = {id(x) for k in range(len(use)) for x in sorted(got, key=lambda x: -x['v'][k])[:150 if k == 0 else 50]}
        full = {'id': 'players', 'n': 'Test players', 'cols': [C(k, *K[k]) for k, _ in use], 'rows': sorted([x for x in got if id(x) in keep], key=lambda x: -x['v'][0])}
    for head, hd, rows in [(h, [z.strip('| ') for z in d], q) for h, d, q in wtabs(text)] + [x for _, x in pages(r, r'records')]:
        lab = head + ' ' + hd[0]; cn = T.col(hd, r'\b(Player|Name)$')
        if cn is None or re.search(r'match(?!es as)|captain|single|season|young|old|margin|hat|uncapped|starts', lab, re.I) or not 8 <= len(rows) <= 40 or T.col(hd, r'venue|oppos|opponent|score$') is not None: continue
        for k, a, b in (('caps', r'caps|appearances', r'\b(caps|mat|matches|apps)$'), ('pts', r'points', r'\b(points|pts)$'), ('tr', r'tries', r'\btries$')):
            c = T.col(hd, b)
            if k in top or c is None or not re.search(a, lab, re.I): continue
            cy, cp = T.col(hd, r'years|career|span|period', no='per game'), T.col(hd, r'\bpos(ition)?\.?$'); out = []
            for x in rows:
                n = T.name(x[cn]) if len(x) > max(cn, c) else ''; v = T.num(x[c]) if n else None; f, l, now = T.years(x[cy] if cy is not None and n else '')
                if good(n) and isinstance(v, int): out.append(row(n, f, 0 if now else l, x[cp].split('/')[0].strip().capitalize() if cp is not None and len(x) > cp else None, None, [v]))
            if len(out) >= 8 and all(p['v'][0] >= q['v'][0] for p, q in zip(out, out[1:])): top[k] = {'id': 'top-' + k, 'n': 'Most ' + K[k][1], 'cols': [C(k, *K[k])], 'rows': out}
    have = {c['k'] for c in full['cols']} if full else set()
    if full:                                                        # the short tables know when a career ended and the position; the long list does not
        info = {x['n']: x for b in top.values() for x in b['rows']}
        for x in full['rows']:
            y = info.get(x['n'])
            if y and y['f'] and x['f'] and abs(y['f'] - x['f']) < 2: x.update({k: y[k] for k in ('f', 't', 'p') if k in y}); x.pop('d', None)
    return dict(boards=([full] if full else []) + [b for k, b in top.items() if k not in have], squad=[], honours=honours(text), src=['Wikipedia'])
