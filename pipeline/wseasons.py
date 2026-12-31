"""What Wikipedia's season articles add to the results: who scored, who played, squad numbers, cups nobody else lists. Text under CC BY-SA 4.0."""
import collections, datetime, functools, json, os, re, wiki, tables as T
from clubnames import disp
P = os.path.join(wiki.CACHE, 'season_pages.json')
MON = {m: i + 1 for i, m in enumerate('jan feb mar apr may jun jul aug sep oct nov dec'.split())}
D1 = '\u2013\u2014\u2212-'
FIFA = dict(x.split(':') for x in 'ENG:England|SCO:Scotland|WAL:Wales|NIR:Northern Ireland|IRL:Republic of Ireland|FRA:France|GER:Germany|FRG:West Germany|GDR:East Germany|ITA:Italy|ESP:Spain|POR:Portugal|NED:Netherlands|BEL:Belgium|SUI:Switzerland|AUT:Austria|HUN:Hungary|TCH:Czechoslovakia|CZE:Czech Republic|SVK:Slovakia|YUG:Yugoslavia|URS:Soviet Union|RUS:Russia|UKR:Ukraine|POL:Poland|SWE:Sweden|NOR:Norway|DEN:Denmark|FIN:Finland|GRE:Greece|TUR:Turkey|CRO:Croatia|SRB:Serbia|ROU:Romania|BUL:Bulgaria|BRA:Brazil|ARG:Argentina|URU:Uruguay|CHI:Chile|PAR:Paraguay|PER:Peru|COL:Colombia|ECU:Ecuador|BOL:Bolivia|VEN:Venezuela|MEX:Mexico|USA:United States|CAN:Canada|CRC:Costa Rica|HON:Honduras|JAM:Jamaica|PAN:Panama|HAI:Haiti|CUW:Curaçao|EGY:Egypt|GHA:Ghana|NGA:Nigeria|NGR:Nigeria|CMR:Cameroon|CIV:Ivory Coast|SEN:Senegal|MAR:Morocco|ALG:Algeria|TUN:Tunisia|ZAM:Zambia|RSA:South Africa|MLI:Mali|SUD:Sudan|GUI:Guinea|LBY:Libya|LBA:Libya|ETH:Ethiopia|UGA:Uganda|BFA:Burkina Faso|COD:DR Congo|ZAI:Zaïre|JPN:Japan|KOR:South Korea|PRK:North Korea|AUS:Australia|KSA:Saudi Arabia|IRN:Iran|IRQ:Iraq|KUW:Kuwait|UAE:United Arab Emirates|QAT:Qatar|CHN:China|JOR:Jordan|ISR:Israel|NZL:New Zealand'.split('|'))
def codes(t):
    t = re.sub(r'\{\{\s*score link\s*\|[^|{}]*\|([^|{}]*)[^{}]*\}\}', r'\1', t, flags=re.I)
    return re.sub(r'\{\{\s*(?:fb|fb-rt|fb-big|football|fbu|fbw|nft|flagteam)\s*\|([^{}]*)\}\}', lambda m: next((FIFA.get(x.strip(), x.strip()) for x in m[1].split('|') if x.strip() in FIFA or x.strip() in FIFA.values()), ''), t, flags=re.I)
def plain(t):
    """Wikitext to simple text. A link becomes the title of its article, without the bracketed part, so "Shaw" is "Paul Shaw"."""
    t = re.sub(r'<!--.*?-->|<ref[^>/]*/>|<ref.*?</ref>|\{\{(?:efn|refn|sfn|cite|flag ?icon|flagdeco|fbaicon|flagu?|refbegin|0|n/a|small caps)\b[^{}]*\}\}', ' ', t, flags=re.S | re.I)
    t = codes(t); t = re.sub(r'\[\[(?:File|Image):[^\]]*\]\]', '', t)
    def lk(m):
        a, _, b = m[1].partition('|'); a = re.sub(r'\s*\([^)]*\)|#.*|,? (?:Jr|Sr)\.?$|, born.*', '', a).replace('_', ' ').strip(); b = b or a
        return a if len(a.split()) < 5 and not re.search(r'\d{4}|season|league|cup|\bfinal\b', a, re.I) and T.key(b.split()[-1] if b.split() else '')[:4] in T.key(a) else b
    t = re.sub(r'\[\[([^\[\]]*)\]\]', lk, t); t = re.sub(r'\[https?:\S+\s?([^\]]*)\]', r'\1', t)
    t = re.sub(r"\{\{(?:sortname|sort name|sortn)\|([^|{}]*)\|([^|{}]*)[^{}]*\}\}", r'\1 \2', t, flags=re.I)
    for _ in range(6):
        n = re.sub(r'\{\{\s*(?:nts|ntsh|abbr|tooltip|nowrap|center|small|smaller|big|nobold|nobr|bg|won|sort|dts|hs|s|color|font color|fontcolor|party color cell|align|left|right|b|i|strong|tableabbr)\s*\|((?:[^{}|]*\|)*?)([^{}|]*)(\|[^{}]*)?\}\}', lambda m: m[1].split('|')[0] or m[2], t, flags=re.I)
        n = re.sub(r"\{\{(?!\s*(?:goal|pengoal|pen|og|start date|dts|date|sent off|yel|sentoff|subon|suboff|goals)\b)[^{}]*\}\}", '', n, flags=re.I)
        if n == t: break
        t = n
    return t
txt = lambda c: T.clean(re.sub(r"'{2,}|<br\s*/?>|<[^>]+>|\{\{[^{}]*\}\}|&nbsp;", ' ', c)).strip()
def grids(t):
    """Every table as (heading path, rows), with spanning cells copied into each place they cover."""
    out = []; pos = 0
    for m in re.finditer(r'\{\|((?:(?!\{\||\n\|\}).)*?)\n\s*\|\}', t, re.S):
        heads = re.findall(r'\n(=+)\s*(.*?)\s*=+\s*(?=\n)', t[:m.start()]); path = []
        for d, h in heads:
            while path and path[-1][0] >= len(d): path.pop()
            path.append((len(d), txt(h)))
        rows, span = [], {}; cap = re.search(r'\n\|\+([^\n]*)', m[1])
        for raw in re.split(r'\n\s*\|-+[^\n]*', '\n' + m[1].partition('\n')[2]):
            cells = []
            for line in re.split(r'\n(?=\s*[|!])', raw):
                line = line.strip()
                if not line or line[0] not in '|!' or line.startswith('|+'): continue
                for c in re.split(r'\|\||!!', line[1:]) if line[0] == '|' else re.split(r'\|\||!!', line[1:]):
                    a, s, b = c.partition('|'); at = a if s and '=' in a and '[' not in a else ''; cells.append((b if at or s and not a.strip() else c, int((re.search(r'colspan\s*=\s*"?\s*(\d+)', at) or [0, 1])[1]), int((re.search(r'rowspan\s*=\s*"?\s*(\d+)', at) or [0, 1])[1]), line[0] == '!'))
            if not cells: continue
            row, k = [], 0
            for v, cs, rs, h in cells:
                while k in span and span[k][1] > 0: row.append(span[k][0]); span[k][1] -= 1; k += 1
                for _ in range(min(cs, 30)):
                    row.append(v)
                    if rs > 1: span[k] = [v, rs - 1]
                    k += 1
            while k in span and span[k][1] > 0: row.append(span[k][0]); span[k][1] -= 1; k += 1
            rows.append(([c.strip() for c in row], all(h for *_, h in cells)))
        if len(rows) > 2: out.append(([p[1] for p in path], txt(cap[1]) if cap else '', rows))
    return out

COMPS = [(r'premier league|premiership$', 'Premier League'), (r'champions league|european cup$|european champion', 'Champions League'), (r"cup winners|winners'? cup", "Cup Winners' Cup"), (r'europa league|uefa cup|inter-?cities|fairs', 'UEFA Cup'), (r'conference league', 'Conference League'), (r'\bfa cup', 'FA Cup'), (r'league cup|efl cup|carling|worthington|carabao|coca-cola|milk cup|littlewoods|rumbelows|capital one', 'League Cup'), (r'community shield|charity shield', 'Community Shield'),
    (r'super ?cup|supercopa|supercoppa|supertaça|trophée des', 'Super Cup'), (r'copa del rey|copa del general|copa de s\.e', 'Copa del Rey'), (r'coppa italia', 'Coppa Italia'), (r'dfb-?pokal|tschammer', 'DFB-Pokal'), (r'coupe de la ligue', 'Coupe de la Ligue'), (r'coupe de france', 'Coupe de France'), (r'scottish cup', 'Scottish Cup'), (r'knvb', 'KNVB Cup'), (r'taça de portugal', 'Taça de Portugal'), (r'taça da liga', 'Taça da Liga'), (r'turkish cup|türkiye kupas', 'Turkish Cup'), (r'greek (football )?cup', 'Greek Cup'),
    (r'libertadores', 'Copa Libertadores'), (r'sudamericana', 'Copa Sudamericana'), (r'copa do brasil', 'Copa do Brasil'), (r'intercontinental|toyota cup', 'Intercontinental Cup'), (r'club world', 'Club World Cup'), (r'recopa', 'Recopa Sudamericana'), (r'full members|simod|zenith|anglo-|texaco|watney|mitropa|latin cup|football league trophy|associate members', 'Other cups'), (r'^(la liga|serie a|bundesliga|ligue 1|division 1|eredivisie|primeira|first division|league$|primera|süper|1\.lig|football league|second division|brasileir|division one|scottish (premier|first)|third division|championship|the league|liga)|premier division|league matches|league results|serie b|division two', 'League')]
def comp(s):
    s = s.lower()
    if re.search(r'friendl|pre-?season|tour\b|testimonial|youth|reserve|women', s): return 'no'
    for r, n in COMPS:
        if re.search(r, s): return n
SAME = {'UEFA Cup': {'UEFA Cup', 'Europa League', 'Europa League qualifying'}, 'Champions League': {'Champions League', 'European Cup', 'Champions League qualifying'}, 'Super Cup': {'Supercopa de España', 'Supercoppa Italiana', 'UEFA Super Cup', 'DFL-Supercup', 'Supertaça', 'Trophée des Champions', 'Johan Cruyff Shield', 'Super Cup'}}
def date(s, y=None):
    d = _date(s, y)
    try: return d and datetime.date.fromisoformat(d).isoformat()
    except ValueError: return None      # a slip in the article, such as 29 February in the wrong year
def _date(s, y=None):
    m = re.search(r'(?:start date|dts|date)\s*\|(?:format=\w+\|)?(?:df=\w+\|)?\s*(\d{4})\s*\|\s*(\d+)\s*\|\s*(\d+)', s, re.I)
    if m: return '%s-%02d-%02d' % (m[1], int(m[2]), int(m[3]))
    m = re.search(r'(\d{4})-(\d\d)-(\d\d)', s)
    if m: return m[0]
    m = re.search(r'(\d{1,2})(?:st|nd|rd|th)?\.? +([A-Z][a-z]{2})[a-z]*\.?,? *(\d{4})?', s) or re.search(r'([A-Z][a-z]{2})[a-z]*\.? +(\d{1,2})(?:st|nd|rd|th)?,? *(\d{4})?', s)
    if m:
        a, b = (m[1], m[2]) if m[1].isdigit() else (m[2], m[1]); k = MON.get(b.lower())
        if k and (m[3] or y): return '%d-%02d-%02d' % (int(m[3]) if m[3] else y + (k < 7), k, int(a))
    m = re.search(r'\b(\d{1,2})[/.](\d{1,2})[/.](\d{4})', s)
    if m and int(m[2]) < 13: return '%s-%02d-%02d' % (m[3], int(m[2]), int(m[1]))
def score(s):
    m = re.search(r'(?<!\d)(\d{1,2})\s*[:%s]\s*(\d{1,2})(?!\d)' % D1, txt(s)); return (int(m[1]), int(m[2])) if m else None
def scorers(s, big=False):
    """[(minute, name, kind)] from "Henry {{goal|23||67|pen.}}" or "Henry 23', 67' (pen.)" or "Henry (2), Pires". Minute 0 means it is not known."""
    out = []; s = re.sub(r"'''?", '', s)
    if re.search(r'\{\{\s*(?:goal|pengoal|goals)', s, re.I):
        for part in re.split(r'<br\s*/?>|\n\*?|(?<=\}\})\s*(?:,|;|\s)(?=\s*[A-ZÀ-Þ])', s):
            n = txt(re.sub(r'\{\{.*', '', part, flags=re.S)); n = re.sub(r'^[*•\s]+|\s*[:,(]*\s*$', '', n)
            if not n or len(n) > 34: continue
            for g in re.finditer(r'\{\{\s*(goals?|pengoal)\s*\|?([^{}]*)\}\}', part, re.I):
                a = [v.strip() for v in g[2].split('|')]; k = 0; got = False
                for j in range(0, max(1, len(a)), 2):
                    m = re.match(r"(\d+)", a[j]); note = (a[j + 1] if j + 1 < len(a) else '') + a[j] * (not m)
                    if not a[j] and not note: continue
                    out.append((int(m[1]) if m else 0, n, 2 if re.search(r'o\.? ?g', note, re.I) else 1 if re.search(r'pen|\bp\b', note, re.I) or g[1].lower() == 'pengoal' else 0)); got = True
                if not got: out.append((0, n, 0))
        return out
    s = txt(re.sub(r'<br\s*/?>|\n\*?', ', ', s))
    s = re.sub(r"(\d+)\+\d+", r'\1', s)
    for m in re.finditer(r"([^\d,;()'’]*[A-Za-zÀ-ž][^\d,;()]*?)\s*((?:[,(]?\s*\d+\s*['’′]?\s*(?:\((?:pen|p|o\.?g|og)[^)]*\)|\bpens?\b\.?|o\.?g\.?)?\s*\)?\s*,?\s*(?:and|&)?\s*)+|\((?:pen|p|o\.?g|og)[^)]*\)|(?=[,;]|$))", s):
        n = re.sub(r'^(?:and|&)\s+|^[\s.:]+|[\s.:]+$', '', m[1]).strip(); r = m[2] or ''
        if not n or len(n) > 34 or re.search(r'report|unknown|own goal|penalt|goal|^o\.?g|^pen', n, re.I): continue
        nums = re.findall(r"(\d+)\s*(['’′]?)\s*(\(?(?:pen|p\b|o\.?g)[^,)]*\)?)?", r); kind = lambda x: 2 if re.search(r'o\.?g', x, re.I) else 1 if re.search(r'pen|\bp\b', x, re.I) else 0
        if not nums: out.append((0, n, kind(r)))
        elif len(nums) == 1 and not nums[0][1] and int(nums[0][0]) < 8 and '(' in r: out += [(0, n, kind(nums[0][2]))] * int(nums[0][0])
        else: out += [(int(a), n, kind(c)) for a, _, c in nums]
    return out
num = lambda s: 0 if re.match(r'\s*[\u2212\u2013-]\s*\d', s) else (lambda m:   # goals let in are written as a minus
     (int(m[1]) + int(m[2] or m[3] or 0)) if m else 0 if re.fullmatch(r'\W*', s) else None)(re.match(r'\W*(\d{1,3})\s*(?:\+\s*(\d{1,2})|\((\d{1,2})\))?\W*$', s))
POS = {'GK': 'Goalkeeper', 'DF': 'Defender', 'MF': 'Midfielder', 'FW': 'Forward', 'G': 'Goalkeeper', 'D': 'Defender', 'M': 'Midfielder', 'F': 'Forward', 'CB': 'Defender', 'LB': 'Defender', 'RB': 'Defender', 'FB': 'Defender', 'HB': 'Midfielder', 'CM': 'Midfielder', 'DM': 'Midfielder', 'AM': 'Midfielder', 'LM': 'Midfielder', 'RM': 'Midfielder', 'ST': 'Forward', 'CF': 'Forward', 'LW': 'Forward', 'RW': 'Forward', 'SS': 'Forward', 'LH': 'Midfielder', 'RH': 'Midfielder', 'CH': 'Defender', 'OL': 'Forward', 'OR': 'Forward', 'IL': 'Forward', 'IR': 'Forward', 'IF': 'Forward', 'OF': 'Forward', 'W': 'Forward', 'WB': 'Defender'}
def pos(s):
    s = txt(s).upper(); m = re.match(r'[A-Z]{1,2}\b', s)
    if m and m[0] in POS: return POS[m[0]]
    for a, b in (('GOAL', 'Goalkeeper'), ('DEFEN', 'Defender'), ('BACK', 'Defender'), ('MIDF', 'Midfielder'), ('FORW', 'Forward'), ('STRIK', 'Forward'), ('WING', 'Forward')):
        if a in s: return b
    return ''
def isname(s): return bool(s) and 2 < len(s) < 34 and not re.search(r'\d|total|player|own goal|^(goalkeepers?|defenders?|midfielders?|forwards?|strikers?|name|sources?|last updated|coach|manager)\b', s, re.I) and bool(re.search(r'[A-Za-zÀ-ž]{2}', s))
def players(gs):
    """Appearances and goals by competition: {name: (position, number, {competition: [apps, goals]})} from the fullest table on the page."""
    best = {}; goals = {}
    for path, cap, rows in gs:
        where = ' '.join(path[-2:] + [cap])
        if re.search(r'transfer|loan|reserve|youth|academy|under-|women|staff|disciplin|clean sheet|pre-?season|friendl|standing|league table|contract', where, re.I): continue
        h = 0
        while h < len(rows) and h < 4 and (rows[h][1] or h == 0): h += 1
        w = max(len(r[0]) for r in rows); head = []
        for k in range(w):
            c = []
            for r, _ in rows[:h]:
                v = txt(r[k]) if k < len(r) else ''
                if v and v not in c: c.append(v)
            head.append(' '.join(c))
        nm = next((k for k, x in enumerate(head) if re.search(r'^(player|name|squad)|player|\bname\b', x, re.I)), None)
        if nm is None or len(rows) - h < 6: continue
        pk = next((k for k, x in enumerate(head) if re.match(r'pos', x, re.I)), None); nk = next((k for k, x in enumerate(head) if re.match(r'(no\.?|#|n\W?|squad (no|number).*|number)\s*$', x, re.I)), None); cols = []; only = []
        for k, x in enumerate(head):
            if k in (nm, pk, nk): continue
            a = re.search(r'\b(apps?|appearances|pld|played|games|matches|starts?|gp|p)\b\.?', x, re.I); g = re.search(r'\b(goals?|gls|g|scored)\b\.?', x, re.I); c = 'Total' if re.search(r'\btotals?\b|all comp|overall|career', x, re.I) else comp(x)
            if re.search(r'min|sub|yellow|red|assist|card|conceded|against|per|ratio|average|started|bench', x, re.I) and not re.search(r'start', x, re.I): continue
            if a and g and not c: continue
            if (a or g) and c != 'no': cols.append((k, c or 'League' if not c and re.search('league', x, re.I) else c or '', 0 if a and not g else 1))
            elif c and c != 'no' and re.search(r'scor|goal', where, re.I): only.append((k, c))
        if sum(1 for c in cols if c[2] == 0) and sum(1 for c in cols if c[2] == 1):
            blank = [c for c in cols if not c[1]]
            if blank and len(cols) == 2: cc = comp(where); cols = [(k, 'Total' if not cc or cc == 'no' else cc, z) for k, _, z in cols]
            got = {}
            for r, hd in rows[h:]:
                if len(r) <= nm: continue
                n = re.sub(r'\s*\(.*?\)|[*†‡^#§¤]+', '', txt(r[nm])).strip(' ,.')
                if not isname(n) or n in got: continue
                d = {}
                for k, c, z in cols:
                    v = num(txt(r[k])) if c and k < len(r) else None
                    if v is not None and v < 90: d.setdefault(c, [0, 0])[z] += v
                if any(v[0] or v[1] for v in d.values()): got[n] = (pos(r[pk]) if pk is not None and pk < len(r) else '', int(re.sub(r'\D', '', txt(r[nk])) or 0) if nk is not None and nk < len(r) and len(re.sub(r'\D', '', txt(r[nk]))) < 3 else 0, d)
            if len(got) >= 9 and sum(len(v[2]) for v in got.values()) > sum(len(v[2]) for v in best.values()): best = got
        elif len(only) >= 2:
            for r, hd in rows[h:]:
                n = re.sub(r'\s*\(.*?\)|[*†‡^#§¤]+', '', txt(r[nm])).strip(' ,.') if len(r) > nm else ''
                if isname(n):
                    d = {c: num(txt(r[k])) for k, c in only if k < len(r)}
                    if any(d.values()): goals.setdefault(n, (pos(r[pk]) if pk is not None and pk < len(r) else '', d))
    return best, goals
def boxes(t, y, me):
    """Games written as match boxes or as rows of a results table."""
    out = []; heads = [(m.start(), len(m[1]), txt(m[2])) for m in re.finditer(r'\n(=+)\s*(.*?)\s*=+\s*(?=\n)', t)]
    def path(p):
        st = []
        for q, d, h in heads:
            if q > p: break
            while st and st[-1][0] >= d: st.pop()
            st.append((d, h))
        return [h for _, h in st]
    def add(p, dt, rnd, a, b, sc, g1, g2, att, pen, venue, extra=''):
        pa = path(p); c = next((c for c in (comp(x) for x in [rnd, extra] + pa[::-1]) if c), None)
        if c == 'no' or re.search(r'friendl|pre-?season', ' '.join(pa + [rnd]), re.I) or not dt or not sc: return
        out.append(dict(date=dt, rnd=rnd if comp(rnd) is None and len(rnd) < 40 else '', a=a, b=b, sc=sc, g1=g1, g2=g2, att=att, pen=pen, comp=c, venue=venue, path=pa))
    for m in re.finditer(r'\{\{\s*(?:football ?box(?: collapsible)?|footballbox[ _]collapsible|foot ?ball ?box ?small)\s*\n?\|', t, re.I):
        i, d = m.end(), 2
        while i < len(t) and d > 0:
            if t.startswith('{{', i): d += 2; i += 2
            elif t.startswith('}}', i): d -= 2; i += 2
            else: i += 1
        f = {}; body = re.split(r'\|(?=\s*[\w ]+\s*=)', t[m.end() - 1:i - 2])
        for x in body:
            k, s, v = x.partition('=')
            if s: f[k.strip().lower()] = v.strip()
        pen = score(f.get('penaltyscore', '')); add(m.start(), date(f.get('date', ''), y), txt(f.get('round', '')), txt(f.get('team1', '')), txt(f.get('team2', '')), score(f.get('score', '')), scorers(f.get('goals1', '')), scorers(f.get('goals2', '')), int(re.sub(r'\D', '', txt(f.get('attendance', ''))[:9]) or 0), pen, txt(f.get('stadium', '')))
    return out, path
def tablegames(gs, y):
    out = []
    for path, cap, rows in gs:
        where = ' '.join(path[-3:] + [cap])
        if re.search(r'friendl|pre-?season|reserve|youth|women|tour\b', where, re.I): continue
        head = [txt(c) for c in rows[0][0]]; f = lambda r: next((k for k, x in enumerate(head) if re.search(r, x, re.I)), None)
        cd, co, cr, cv, cs, cn, ca = f(r'^date'), f(r'opponent|opposition'), f(r'^result|^score|f\W+a$'), f(r'venue|ground|h ?/ ?a|^h$|stadium|location'), f(r'scorer|goals'), f(r'round|stage|matchday'), f(r'attend|crowd|gate')
        if None in (cd, co, cr): continue
        cc = f(r'competition|tournament')
        for r, hd in rows[1:]:
            if hd or len(r) <= max(cd, co, cr): continue
            dt, sc = date(r[cd], y), score(r[cr]); g = lambda k: txt(r[k]) if k is not None and k < len(r) else ''
            if not dt or not sc: continue
            c = comp(g(cc)) if cc is not None and comp(g(cc)) else next((c for c in (comp(x) for x in [cap] + path[::-1]) if c), None)
            if c == 'no': continue
            v = g(cv); hm = re.match(r'(h|home)\b', v, re.I) or re.search(r'\(H\)', g(co)); aw = re.match(r'(a|away)\b', v, re.I) or re.search(r'\(A\)', g(co)); L = re.match(r'\s*l', g(cr), re.I); W = re.match(r'\s*w', g(cr), re.I)
            if L and sc[0] > sc[1] or W and sc[0] < sc[1]: sc = sc[::-1]
            out.append(dict(date=dt, rnd=g(cn) if len(g(cn)) < 40 else '', opp=re.sub(r'\s*\([HANhan]\)\s*$', '', g(co)), at=0 if hm else 1 if aw else None, sc=sc, s=scorers(r[cs]) if cs is not None and cs < len(r) else [], att=int(re.sub(r'\D', '', g(ca)[:8]) or 0), comp=c))
    return out

def efs(raw):
    """The {{Efs player}} squad lists: number, name, position, then appearances and goals for each competition in turn."""
    m = re.search(r'\{\{\s*(?:Efs|Extended football squad) start([^{}]*)\}\}', raw, re.I)
    if not m: return {}
    cs = [comp(txt(c)) or 'Other games' for c in plain(m[1]).split('|')[1:] if c.strip() and '=' not in c]; got = {}
    for m in re.finditer(r'\{\{\s*(?:Efs|Extended football squad) player\s*\|((?:[^{}]|\{\{[^{}]*\}\})*)\}\}', raw, re.I):
        kv, v = {}, []
        for x in re.split(r'\|(?![^\[]*\]\])', m[1]):
            k, e, w = x.partition('=')
            if e and re.fullmatch(r'\s*\w+\s*', k): kv[k.strip().lower()] = w
            else: v.append(num(txt(plain(x))))
        n = re.sub(r'\s*\(.*?\)|[*\u2020\u2021^#]+', '', txt(plain(kv.get('name', '')))).strip()
        if not isname(n): continue
        d = {c: [v[2 * k] or 0, v[2 * k + 1] or 0] for k, c in enumerate(cs) if c != 'no' and 2 * k + 1 < len(v)}; nn = re.sub(r'\D', '', kv.get('no', ''))
        if any(a or b for a, b in d.values()): got[n] = (pos(kv.get('pos', '')), int(nn) if 0 < len(nn) < 3 else 0, d)
    return got if len(got) > 8 else {}
def squad(raw):
    """Plain squad lists: number, position and name only."""
    out = {}
    for m in re.finditer(r'\{\{\s*(?:fs|football squad) player\s*\|((?:[^{}]|\{\{[^{}]*\}\})*)\}\}', raw, re.I):
        kv = dict((k.strip().lower(), w) for k, e, w in (x.partition('=') for x in re.split(r'\|(?![^\[]*\]\])', m[1])) if e); n = re.sub(r'\s*\(.*?\)', '', txt(plain(kv.get('name', '')))).strip(); nn = re.sub(r'\D', '', kv.get('no', ''))
        if isname(n) and n not in out: out[n] = (pos(kv.get('pos', '')), int(nn) if 0 < len(nn) < 3 else 0)
    return out
def boss(raw):
    m = re.search(r'\n\s*\|\s*(?:manager|head ?coach|coach|mgrtitle1|manager1)\s*=\s*([^\n]*)', raw, re.I)
    if not m: return []
    out = []
    for x in re.split(r'<br\s*/?>|\{\{(?:ubl|plainlist|unbulleted list)\|?|\*|\band\b|,(?![^\[]*\]\])', plain(m[1])):
        n = re.sub(r'\s*\(.*?(?:\)|$)|\bcaretaker\b|\binterim\b.*|\d.*', '', txt(x), flags=re.I).strip(' :.')
        if isname(n) and 1 < len(n.split()) < 5 and n not in out: out.append(n)
    return out[:3]

# ------------------------------------------------------------------ line-ups in finals
CODE = {'GK': (0, 0, 'Goalkeeper'), 'SW': (1, 0, 'Sweeper'), 'CB': (1, 0, 'Centre-back'), 'LCB': (1, -.3, 'Centre-back'), 'RCB': (1, .3, 'Centre-back'), 'DF': (1, 0, 'Defender'), 'FB': (1, 0, 'Full-back'), 'LB': (1, -1, 'Left-back'), 'RB': (1, 1, 'Right-back'), 'LWB': (1, -1, 'Left wing-back'), 'RWB': (1, 1, 'Right wing-back'), 'WB': (1, 0, 'Wing-back'),
    'DM': (2, 0, 'Defensive midfielder'), 'CDM': (2, 0, 'Defensive midfielder'), 'CM': (3, 0, 'Central midfielder'), 'MF': (3, 0, 'Midfielder'), 'HB': (3, 0, 'Half-back'), 'CH': (3, 0, 'Centre-half'), 'RH': (3, 1, 'Right half'), 'LH': (3, -1, 'Left half'), 'RCM': (3, .3, 'Central midfielder'), 'LCM': (3, -.3, 'Central midfielder'), 'RM': (3, 1, 'Right midfielder'), 'LM': (3, -1, 'Left midfielder'), 'AM': (4, 0, 'Attacking midfielder'), 'CAM': (4, 0, 'Attacking midfielder'), 'OM': (4, 0, 'Attacking midfielder'),
    'RW': (5, 1, 'Right winger'), 'LW': (5, -1, 'Left winger'), 'OR': (6, 1, 'Outside right'), 'OL': (6, -1, 'Outside left'), 'IR': (6, .5, 'Inside right'), 'IL': (6, -.5, 'Inside left'), 'IF': (6, 0, 'Inside forward'), 'SS': (6, 0, 'Second striker'), 'CF': (6, 0, 'Centre-forward'), 'ST': (6, 0, 'Striker'), 'FW': (6, 0, 'Forward'), 'LF': (6, -.5, 'Left forward'), 'RF': (6, .5, 'Right forward')}
def lines(men):
    """Eleven (code, ...) rows in the order they stood, with the shape."""
    n = collections.Counter(CODE[m[0]][0] for m in men); half = not any(m[0] in ('RH', 'LH') for m in men) and any(m[0] == 'CH' for m in men)
    def band(m):
        b = CODE[m[0]][0]
        if m[0] == 'CH' and half: return 1
        if b == 5: return 4 if n[4] else 6 if n[6] < 3 and n[3] + n[2] <= 3 else 3
        return b
    if n[0] != 1: return None, men
    rows = collections.defaultdict(list)
    for m in men: rows[band(m)].append(m)
    if len(rows[2]) and len(rows) > 5: rows[3] = rows.pop(2) + rows[3]
    out = [sorted(rows[k], key=lambda m: CODE[m[0]][1]) for k in sorted(rows) if rows[k]]
    return ''.join(str(len(l)) for l in out[1:]), [m for l in out for m in l]
ROW = re.compile(r"^\s*\|\s*(?:[a-z]+=[^|]*\|)?\s*'*([A-Z]{2,3})'*\s*\|\|\s*(?:[a-z]+=[^|]*\|)?\s*'*\s*(\d*)[^|]*\|\|(.*)$")
def lineups(x):
    """The two line-ups in a match article: [{men, cap, subs, m}]."""
    teams, cur = [], None; mode = ''
    for ln in plain(re.sub(r'\{\{\s*subon[^{}]*\}\}', ' @ON@ ', re.sub(r'\[\[Captain \([^\]]*\]\]|\{\{captain\}\}|\{\{\s*c\s*\}\}', '@C@', x, flags=re.I), flags=re.I)).split('\n'):
        m = ROW.match(ln.replace('! ', '| ', 1) if ln.startswith('!') else ln)
        if m and m[1] in CODE:
            n = re.sub(r'\s*\(.*?\)|@\w+@|\s*\(?\bc\b\)?\s*$', '', txt(m[3].split('||')[0])).strip(' .,*'); capt = '@C@' in m[3] or re.search(r"\('*c'*\)", m[3])
            if not isname(n): continue
            if m[1] == 'GK' and (cur is None or len(cur['men']) >= 11 and mode != 'subs'): cur = dict(men=[], cap=None, subs=[], m=''); teams.append(cur); mode = ''
            if cur is None: continue
            if len(cur['men']) < 11 and mode != 'subs':
                cur['men'].append((m[1], n, int(m[2] or 0)))
                if capt: cur['cap'] = n
            elif '@ON@' in ln: cur['subs'].append((m[1], n, int(m[2] or 0)))
            continue
        if cur is None: continue
        if re.search(r'substitut', ln, re.I): mode = 'subs'
        elif re.search(r'\b(manager|head coach|coach|trainer)', ln, re.I): mode = 'boss'; rest = txt(re.sub(r'(?i).*?(managers?|coach|trainers?)\W*', '', ln, count=1)); cur['m'] = cur['m'] or (rest if isname(rest) else '')
        elif mode == 'boss' and ln.startswith('|') and not ln.startswith(('|-', '|}')):
            n = txt(ln.rpartition('|')[2])
            if isname(n) and not cur['m']: cur['m'] = n
        if ln.startswith('{|') and mode in ('subs', 'boss') and len(cur['men']) >= 11: mode = 'next'
        if mode in ('next',): mode = 'end'
    return [t for t in teams if len(t['men']) == 11 and len({m[1] for m in t['men']}) == 11]
@functools.lru_cache(None)
def finals():
    """{date: [(team a, team b, line-up a, line-up b, goals a, goals b, attendance)]} for every final whose article gives both sides."""
    out = collections.defaultdict(list)
    for t in pages().get('finals', []):
        p = wiki.path('wt', t)
        if not os.path.exists(p): continue
        x = open(p, encoding='utf8').read(); y = yearof(t) if re.search(r'\d{4}', t) else None; L = lineups(x)
        if y is None: continue
        bx, _ = boxes(plain('\n==Final==\n' + x), y - 1, '')
        if not bx and len(L) >= 2:        # the match box is kept on another page, so read the summary at the top
            f = dict((k.strip().lower(), v.strip()) for k, e, v in (q.partition('=') for q in re.split(r'\n\s*\|(?=\s*\w+\s*=)', plain(x[:6000]))) if e); d = date(f.get('date', ''), y); a, b = (re.match(r'\D*(\d+)', txt(f.get(k, ''))) for k in ('team1score', 'team2score'))
            if d and a and b: bx = [dict(date=d, a=txt(f.get('team1', '')), b=txt(f.get('team2', '')), g1=[], g2=[], att=0, sc=(int(a[1]), int(b[1])))]
        if len(bx) > 1 and len(L) != 2 * len(bx): L = []      # not clear which line-up belongs to which game
        for k, b in enumerate(bx):
            l = L[2 * k:2 * k + 2]
            if len(l) < 2 and not b['g1'] + b['g2']: continue
            out[b['date']].append((b['a'], b['b'], *(l if len(l) == 2 else (None, None)), b['g1'], b['g2'], b['att'], b['sc']))
    return out
near = lambda d, k: (datetime.date.fromisoformat(d) + datetime.timedelta(k)).isoformat()
def same(a, b): a, b = T.key(a), T.key(b); return bool(a and b) and (a == b or len(a) > 3 and a in b or len(b) > 3 and b in a)
class People:
    """Match a name in an article to somebody already in the season, by full name or by a surname only one of them has."""
    def __init__(p, s, extra=()):
        p.s, p.full, p.last, p.info = s, {}, collections.defaultdict(set), dict(extra)
        for k, i in s._p.items(): p.add(s.p[i][0], i)
        for n in p.info: p.add(n, None)
    def add(p, n, i):
        k = T.key(n)
        if p.full.get(k) is None: p.full[k] = (n, i)
        p.last[T.key(n.split()[-1])].add(k)
    def canon(p, n):
        k = T.key(n)
        if k in p.full: return p.full[k][0]
        w = n.replace('.', ' ').split(); l = p.last.get(T.key(w[-1]), set()) if w else set()
        if len(w) > 1: l = {q for q in l if T.key(p.full[q][0])[:1] == T.key(w[0])[:1]}
        return p.full[next(iter(l))][0] if len(l) == 1 else n
    def __call__(p, n, pos='', no=0):
        n = p.canon(n); k = T.key(n); hit = p.full.get(k); inf = p.info.get(n, ('', 0))
        if hit and hit[1] is not None:
            q = p.s.p[hit[1]]; q[1] = q[1] or pos or inf[0]; q[2] = q[2] or no or inf[1]; return hit[1]
        i = p.s.who('w:' + k, n, pos or inf[0], no or inf[1]); p.full[k] = (n, i); p.last[T.key(n.split()[-1])].add(k); return i
def put(g, **x):
    if len(g) < 8: g.append({})
    for k, v in x.items():
        if v not in (None, '', []) and k not in g[7]: g[7][k] = v
def goalsfor(P, l, n):
    """Our goals as the file stores them, only when every goal is accounted for."""
    return [[m, name if k == 2 else P(name), -1, k] for m, name, k in l] if l and len(l) == n else None
theirs = lambda l, n: [[m, name, k] if k else [m, name] for m, name, k in l] if l and len(l) == n else None
def attach(n, S):
    """Line-ups, scorers and coaches for the finals this side played."""
    F = finals(); done = 0
    for s in S.values():
        P = None
        for g in s.g:
            if len(g) > 7 and g[7].get('l') or not isinstance(g[5], int): continue
            for d in (g[0], near(g[0], 1), near(g[0], -1)):
                hit = next((f for f in F.get(d, ()) if same(f[0], n) and same(f[1], s.o[g[3]]) or same(f[1], n) and same(f[0], s.o[g[3]])), None)
                if hit: break
            if not hit: continue
            P = P or People(s); k = 0 if same(hit[0], n) and same(hit[1], s.o[g[3]]) else 1; L = hit[2 + k]; mine, his = hit[4 + k], hit[5 - k]
            if L:
                f, men = lines(L['men'])
                if all(m[2] for m in men) and len({m[2] for m in men}) < 11: men = [(a, b, 0) for a, b, _ in men]
                put(g, l=[P(b, CODE[a][2], 0) for a, b, c in men], f=f, k=P(L['cap']) if L['cap'] else None, b=[P(b, CODE[a][2]) for a, b, c in L['subs']], m=L['m']); done += 1
            put(g, s=goalsfor(P, mine, g[5]), t=theirs(his, g[6]), a=hit[6] or None)
    return done
LG = {'Brazil': 'Brasileirão', 'Argentina': 'Argentine Primera División', 'United States': 'Major League Soccer', 'Canada': 'Major League Soccer', 'Saudi Arabia': 'Saudi Pro League', 'Egypt': 'Egyptian Premier League', 'Serbia': 'Serbian SuperLiga', 'Mexico': 'Liga MX', 'Turkey': 'Süper Lig', 'Greece': 'Super League Greece', 'Scotland': 'Scottish Premiership', 'England': 'Premier League', 'Spain': 'La Liga', 'Italy': 'Serie A', 'Germany': 'Bundesliga', 'France': 'Ligue 1', 'Netherlands': 'Eredivisie', 'Portugal': 'Primeira Liga', 'Belgium': 'Belgian Pro League'}
def club(r, S):
    """Merge one club's season articles into the seasons already built. What the results data has always wins; the articles fill the gaps."""
    import games_fb as fb
    from seasons import Season
    n = r['name']; ps = {}; stats = collections.Counter()
    for t in pages().get(r['id'], []):
        m = re.search(r'(\d{4})', t); p = wiki.path('wt', t)
        if m and os.path.exists(p) and not re.search(r'women|reserve|youth|\bB\b|academy|under-', t, re.I): ps.setdefault(int(m[1]), t)
    for y, t in ps.items():
        raw = open(wiki.path('wt', t), encoding='utf8').read(); x = plain('\n' + raw); gs = grids(x)
        men, only = players(gs); e = efs(raw)
        if sum(len(v[2]) for v in e.values()) > sum(len(v[2]) for v in men.values()): men = e
        sq = squad(raw); info = {k: (v[0], v[1]) for k, v in men.items()}
        for k, v in sq.items(): info.setdefault(k, v)
        bx, _ = boxes(x, y, n); G = []
        for b in bx:
            k = 0 if same(fb.disp(b['a']), n) or same(b['a'], n) else 1 if same(fb.disp(b['b']), n) or same(b['b'], n) else None
            if k is None: continue
            G.append(dict(date=b['date'], comp=b['comp'], rnd=b['rnd'], opp=fb.disp(b['b'] if k == 0 else b['a']), at=2 if re.fullmatch(r'final', b['rnd'], re.I) else k, us=b['sc'][k], them=b['sc'][1 - k], s=b['g1'] if k == 0 else b['g2'], t=b['g2'] if k == 0 else b['g1'], a=b['att'], p='%d-%d' % (b['pen'] if k == 0 else b['pen'][::-1]) if b['pen'] else None))
        for g in tablegames(gs, y): G.append(dict(date=g['date'], comp=g['comp'], rnd=g['rnd'], opp=fb.disp(g['opp']), at=g['at'], us=g['sc'][0], them=g['sc'][1], s=g['s'], t=[], a=g['att'], p=None, tb=1))
        s = S.get(y)
        if s is None:
            if len(G) < 10: continue
            s = S[y] = Season(y, fb.label('', y, n)); stats['new seasons'] += 1
        P = People(s, info); had = {c for c in s.c if any(s.c[g[1]] == c for g in s.g)}; lg = next((c for c in s.c if fb.league(c)), None); land = LG.get(fb.country(n)); byd = collections.defaultdict(list)
        for g in s.g: byd[g[0]].append(g)
        used = set(); add = []
        for g in G:
            hit = None
            for k in (0, 1, -1, 2, -2):
                hit = next((h for h in byd.get(near(g['date'], k), ()) if id(h) not in used and ({h[5], h[6]} == {g['us'], g['them']}) and (same(s.o[h[3]], g['opp']) or k == 0)), None)
                if hit: break
            if hit:
                used.add(id(hit)); flip = hit[5] != g['us']; mine, his = (g['t'], g['s']) if flip and not g.get('tb') else (g['s'], g['t'])
                if not flip or not g.get('tb'): put(hit, s=goalsfor(P, mine, hit[5]), t=theirs(his, hit[6]))
                elif g.get('tb'): put(hit, s=goalsfor(P, mine, hit[5]))
                put(hit, a=g['a'] if 200 < g['a'] < 210000 else None); stats['scorers'] += bool(hit[7].get('s')); continue
            add.append(g)
        for g in add:
            c = g['comp']
            if not c or c == 'Other cups' or g['at'] is None and c in ('League', 'Premier League'): continue
            if c == 'League' or c == land:
                if lg or not land or fb.country(n) in ('England', 'Scotland') and y < 1992: continue
                c = land
            elif c in ('Premier League',): continue
            grp = SAME.get(c, {c})
            if grp & had: continue
            if c == 'Champions League' and y < 1992: c = 'European Cup'
            if c == 'UEFA Cup' and not 1970 < y < 2009: c = 'Europa League' if y > 2008 else 'Inter-Cities Fairs Cup'
            if any(s.c[h[1]] == c and h[0] == g['date'] for h in s.g): continue
            s.game(g['date'], c, g['rnd'], g['opp'], 2 if g['at'] is None else g['at'], g['us'], g['them'], s=goalsfor(P, g['s'], g['us']), t=theirs(g['t'], g['them']), a=g['a'] if 200 < g['a'] < 210000 else None, p=g['p']); stats['new games'] += 1
        if men and not s.st:
            lg = next((c for c in s.c if fb.league(c)), None) or land or 'League'; T_ = {}
            for k, (ps_, no, d) in men.items():
                i = P(k, ps_, no); rest = [0, 0]
                for c, v in d.items():
                    if c == 'Total': continue
                    rest = [a + b for a, b in zip(rest, v)]; c = lg if c in ('League', 'Premier League') and lg else 'European Cup' if c == 'Champions League' and y < 1992 else 'Europa League' if c == 'UEFA Cup' and y > 2008 else 'Inter-Cities Fairs Cup' if c == 'UEFA Cup' and y < 1971 else 'Other games' if c == 'Other cups' else c
                    if v[0] or v[1]: q = T_.setdefault(c, {}).setdefault(i, [0, 0]); q[0] += v[0]; q[1] += v[1]
                if 'Total' in d:
                    left = [a - b for a, b in zip(d['Total'], rest)]
                    if min(left) >= 0 and left[0] > 0: T_.setdefault('All games' if not any(rest) else 'Other games', {})[i] = left
            # Eleven men play each game, so the appearances must add up. A table that only covers part of a competition is worse than none.
            n_ = collections.Counter(s.c[g[1]] for g in s.g); full = lambda c: sum(v[0] for v in T_[c].values()) >= 10.4 * n_[c]
            if n_[lg] and lg in T_ and full(lg) or 'All games' in T_ and sum(v[0] for v in T_['All games'].values()) >= 10.4 * len(s.g):
                T_ = {c: q for c, q in T_.items() if c in ('Other games', 'All games') or full(c)}
                for c, q in T_.items(): s.st[s.at(s.c, c)] = q
                s.part = 'All games' not in T_ and any(c not in T_ and c.replace(' qualifying', '') not in T_ for c in n_); stats['player tables'] += 1; stats['partial'] += s.part
            else: stats['tables dropped'] += 1
        elif sq and not s.st and len(sq) > 13:
            for k, v in sq.items(): P(k, *v)
        ms = boss(raw)
        if ms: s.wm = ms
    stats['finals'] = attach(n, S); return stats
@functools.lru_cache(None)
def pages(): return json.load(open(P, encoding='utf8')) if os.path.exists(P) else {}
SPOT = {'PG': 'Point guard', 'SG': 'Shooting guard', 'G': 'Guard', 'SF': 'Small forward', 'PF': 'Power forward', 'F': 'Forward', 'C': 'Center'}
def famous(tid):
    """Where each player stands on the team's all-time list, so that the best known come first."""
    f = os.path.join(wiki.HERE, '..', 'public', 'data', 't', tid + '.json')
    if not os.path.exists(f): return {}
    b = next((b for b in json.load(open(f, encoding='utf8'))['boards'] if b['id'] == 'players'), None); return {T.key(x['n']): i for i, x in enumerate(b['rows'])} if b else {}
def roster(x):
    """[(name, position, shirt number)] from the roster box on an NBA season page."""
    out = {}
    for m in re.finditer(r'\{\{\s*player[0-9]?\s*\|((?:[^{}]|\{\{[^{}]*\}\})*)\}\}', x, re.I):
        d = {a.strip().lower(): txt(b) for q in m[1].split('|') if '=' in q for a, b in [q.split('=', 1)]}; nm = re.sub(r'\s+', ' ', (d.get('first', '') + ' ' + d.get('last', '')).strip()); no = d.get('num', '')
        if len(nm) < 5 or ' ' not in nm or re.search(r'[\d\[\]<>=]', nm): continue
        out.setdefault(T.key(nm), (nm, SPOT.get(re.split(r'[/\-, ]', d.get('pos', '').upper())[0], ''), int(no) if re.fullmatch(r'[1-9]\d?', no) else 0))
    return list(out.values())
def nba(r, S):
    """Player numbers before the box scores begin. Articles give either season totals or averages per game, and the two are never converted into each other."""
    n = collections.Counter(); known = famous(r['id'])
    for t in pages().get(r['id'], []):
        y, p = yearof(t), wiki.path('wt', t); s = S.get(y)
        if s is None or not os.path.exists(p): continue
        if not s.st and not s.x.get('r'):
            ro = roster(open(p, encoding='utf8').read())
            if len(ro) >= 8: s.x['r'] = list(dict.fromkeys(s.who(T.key(a), a, b, c) for a, b, c in sorted(ro, key=lambda z: known.get(T.key(z[0]), 999)))); n['rosters'] += 1
        if s.st: continue
        got = {}
        for path, cap, rows in grids(plain('\n' + open(p, encoding='utf8').read())):
            h = next((k for k, (r_, _) in enumerate(rows[:4]) if any(re.fullmatch(r'PPG|PTS|Points|Pts\.?|P/G', txt(c), re.I) for c in r_)), None)
            if h is None: continue
            hd = [re.sub(r'\W', '', txt(c)).upper() for c in rows[h][0]]; f = lambda *w: next((hd.index(x) for x in w if x in hd), None)
            nm, gp = f('PLAYER', 'NAME', 'PLAYERS'), f('GP', 'G', 'GAMES', 'GAMESPLAYED'); avg = f('PPG', 'PG'); tot = f('PTS', 'POINTS', 'TOTALPOINTS')
            if nm is None or gp is None: continue
            c = 'Playoffs' if re.search(r'playoff|post-?season|finals', ' '.join(path[-2:] + [cap] + [txt(x) for q in rows[:h] for x in q[0]]), re.I) else 'Regular season'; T_ = {}
            cols = [f('RPG', 'REBG'), f('APG', 'ASTG')] if avg is not None else [f('REB', 'TRB', 'REBOUNDS', 'TOTALREBOUNDS'), f('AST', 'ASSISTS')]
            val = lambda q, k: (lambda m: float(m[0].replace(',', '')) if m else None)(re.search(r'\d[\d,]*\.?\d*|\.\d+', txt(q[k]))) if k is not None and k < len(q) else None
            for q, _ in rows[h + 1:]:
                who = re.sub(r'\s*\(.*?\)|[*\u2020\u2021^#+]+', '', txt(q[nm])).strip(' ,.') if len(q) > max(nm, gp) else ''
                if ',' in who: who = ' '.join(x.strip() for x in who.split(',')[::-1])
                g, a = val(q, gp), val(q, avg if avg is not None else tot)
                if not isname(who) or len(who.split()) < 2 or not g or g > 110 or a is None: continue
                extra = [val(q, k) for k in cols]; T_[who] = [int(g)] + ([None] * 6 + [round(a, 1)] + [None if v is None else round(v, 1) for v in extra] if avg is not None else [int(a)] + [None if v is None else int(v) for v in extra])
            if len(T_) >= 7 and c not in got: got[c] = (T_, avg is not None)
        for c, (T_, av) in got.items():
            gs = [g for g in s.g if (s.c[g[1]] == 'Playoffs') == (c == 'Playoffs') and isinstance(g[5], int)]; team = sum(g[5] for g in gs); mine = sum((v[7] * v[0] if av else v[1]) for v in T_.values())
            if not team or not .93 < mine / team < 1.04: n['dropped'] += 1; continue      # the players' points must add up to the team's
            cc = next((x for x in s.c if (x == 'Playoffs') == (c == 'Playoffs')), c); q = s.st.setdefault(s.at(s.c, cc), {}); n['tables'] += 1
            for who, v in T_.items(): q[s.who('w:' + T.key(who), who)] = v
            if av: s.rate = True
    return n
def read(t):
    p = wiki.path('wt', t); return plain('\n' + open(p, encoding='utf8').read()) if os.path.exists(p) else ''
def yearof(t): m = re.search(r'(\d{4})', t); return int(m[1])
if __name__ == '__main__':
    import sys
    for t in sys.argv[1:]:
        x = read(t); y = yearof(t); gs = grids(x); b, g = players(gs); bx, _ = boxes(x, y, ''); tg = tablegames(gs, y); print('##', t, len(x), 'tables', len(gs), 'players', len(b), 'scorers', len(g), 'boxes', len(bx), 'rows', len(tg)); print('  ', list(b.items())[:3], list(g.items())[:2]); print('  ', [(q['date'], q['comp'], q['a'], q['sc'], q['b'], q['g1'][:3], q['g2'][:2], q['rnd']) for q in bx[:2]], [(q['date'], q['comp'], q['opp'], q['sc'], q['at'], q['s'][:3]) for q in tg[:2]])
