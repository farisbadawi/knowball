"""Turn Wikipedia tables and wikitext into clean rows and sentences."""
import re, html as H, unicodedata
from lxml import html as LH
import mwparserfromhell as mw

def clean(s):
    s = H.unescape(s or '').replace('\xa0', ' ').replace('\u200b', '').replace('\ufeff', '').replace('\xad', '')
    s = re.sub(r'\[(?:\d+|[a-z]{1,2}|note \d+|nb \d+|N \d+|citation needed|[A-Z])\]', '', s, flags=re.I)
    s = re.sub(r'(?<=\w)\s*[\u2013\u2012\u2212]\s*(?=\d)', '-', s)
    s = re.sub(r'(?<=\d)\s*\u2013\s*(?=(present|now))', '-', s)
    s = re.sub(r'\s+[\u2013\u2014]\s+|\u2014', ', ', s); s = re.sub(r'[\u2013\u2012\u2212]', '-', s)
    return re.sub(r'\s+([,.;:)])', r'\1', re.sub(r'\s+', ' ', s)).strip()

BAD = "//style|//sup|//sub|//*[contains(@style,'display:none')]|//*[contains(@style,'display: none')]|//span[contains(@class,'sortkey')]|//*[contains(@class,'mw-empty-elt')]|//*[contains(@class,'navbar')]"
def doc(text):
    d = LH.fromstring('<div>' + (text or '<p/>') + '</div>')
    for e in d.xpath(BAD):
        if e.getparent() is not None: e.drop_tree()
    for br in d.xpath('//br'): br.tail = ' ; ' + (br.tail or '')
    return d

def grid(t):
    """Expand row and column spans. Returns a list of rows of text."""
    out, hang = [], {}
    for tr in t.xpath('./tbody/tr|./tr|./thead/tr'):
        row, c = [], 0
        for td in tr.xpath('./td|./th'):
            while (hang.get(c) or [0])[0] > 0: row.append(hang[c][1]); hang[c][0] -= 1; c += 1
            txt = clean(td.text_content()).strip(' ;')
            num = lambda a: int(re.sub(r'\D', '', td.get(a) or '1') or 1)
            rs, cs = num('rowspan'), min(num('colspan'), 30)
            for _ in range(cs):
                row.append(txt)
                if rs > 1: hang[c] = [rs - 1, txt]
                c += 1
        while (hang.get(c) or [0])[0] > 0: row.append(hang[c][1]); hang[c][0] -= 1; c += 1
        if row: out.append(row)
    return out

def tables(text, cls='wikitable'):
    """All data tables on a page as (heading, header row, body rows)."""
    d, res = doc(text), []
    for t in d.xpath("//table[contains(@class,'%s') or contains(@class,'sortable')]" % cls):
        g = grid(t)
        if len(g) < 2: continue
        hs = t.xpath("preceding::*[self::h2 or self::h3 or self::h4][1]"); cap = t.xpath('./caption')
        head = clean((cap[0].text_content() + ' ' if cap else '') + (hs[0].text_content() if hs else ''))
        # Two row headers are merged into one.
        n = 1
        trs = t.xpath('./tbody/tr|./tr|./thead/tr')
        if len(trs) > 2 and len(trs[1].xpath('./th')) >= 2 and not trs[1].xpath('./td'): n = 2
        w = len(g[0]); hd = [' '.join(dict.fromkeys(g[r][i] for r in range(n) if i < len(g[r]))) for i in range(w)]
        res.append((head, hd, [r for r in g[n:] if len(r) > 1]))
    return res

def col(hd, *pats, no=None):
    for p in pats:
        for i, h in enumerate(hd):
            if re.search(p, h, re.I) and not (no and re.search(no, h, re.I)): return i
    return None

def num(s):
    m = re.search(r'-?\d[\d,]*\.?\d*', (s or '').replace(' ', ''))
    if not m: return None
    v = m.group().replace(',', ''); return float(v) if '.' in v else int(v)

def key(s):
    """Plain lower case letters, for matching names between sources."""
    return re.sub(r'[^a-z0-9]', '', ''.join(c for c in unicodedata.normalize('NFD', s or '') if not unicodedata.combining(c)).lower())
def name(s):
    s = re.sub(r'\s*\([^)]*$', '', s)
    s = re.sub(r'\([^)]*\)', '', s or ''); s = re.sub(r'[*†‡§^#~+♦•¤€◊]+|\d+$', '', s)
    return clean(s).strip(' ;,.*')

def years(s):
    """First and last year in a text like 1999-2007, 2012. Open ended spells return now=True."""
    s = s or ''; ys = []
    for m in re.finditer(r'(1[89]\d\d|20\d\d)(?:\s*[-/]\s*(\d{2})(?![\d]|\s*[A-Z][a-z]|\s*[-/.]\d))?', s):
        a = int(m.group(1)); ys.append(a)
        if m.group(2):
            b = a // 100 * 100 + int(m.group(2)); ys.append(b if b >= a else b + 100)
    now = bool(re.search(r'present|current|ongoing|incumbent|^active|- active|now\b|-\s*$', s.strip(), re.I))
    return (min(ys) if ys else None, None if now else (max(ys) if ys else None), now)

def plain(wt):
    """Wikitext to readable paragraphs grouped under their headings."""
    wt = re.sub(r'<!--.*?-->', '', wt, flags=re.S); wt = re.sub(r'<ref[^>/]*/>', '', wt); wt = re.sub(r'<ref.*?</ref>', '', wt, flags=re.S)
    wt = re.sub(r'\{\|.*?\n\|\}', '', wt, flags=re.S); wt = re.sub(r'\[\[(?:File|Image):(?:[^\[\]]|\[\[[^\]]*\]\])*\]\]', '', wt, flags=re.I)
    wt = re.sub(r'<(gallery|timeline|math)[^>]*>.*?</\1>', '', wt, flags=re.S)
    wt = re.sub(r'\{\{(?:convert|cvt)\|([\d,.]+)\|([a-z ]+)[^{}]*\}\}', r'\1 \2', wt)
    wt = re.sub(r'\{\{(?:nowrap|nobr|lang\|[a-z-]+|transl(?:iteration)?\|[a-z-]+|small|abbr|nbsp|em|sic)\|([^{}|]*)[^{}]*\}\}', r'\1', wt, flags=re.I)
    wt = re.sub(r'\{\{(?:snd|spnd|spaced ndash|snds)\}\}', ', ', wt, flags=re.I); wt = re.sub(r'\{\{(?:ndash|endash)\}\}', '-', wt, flags=re.I); wt = re.sub(r'\{\{nbsp\}\}', ' ', wt, flags=re.I)
    for _ in range(6):
        wt = re.sub(r'\{\{\s*(?:efn|sfn|refn|cn|citation needed|fact|r|rp|clarify|when|who|by whom|which|as of|update after|dubious|better|further|main|see also|flagicon|harv\w*|anchor|full|page needed|cite|notetag|efn-\w+|ref label|failed|verify|cref2?|undue|primary|according to whom|disputed|dead link|webarchive|ill|better source needed|main article|for|about|not a typo|visible anchor|not verified in body|inflation-fn|inflation/fn|em dash|zwsp|wj|shy)\b[^{}]*\}\}', '', wt, flags=re.I)
        wt = re.sub(r'\{\{[^{}]*\}\}', '\x00', wt)
    sec, res, top = '', [], ''
    for line in wt.split('\n'):
        m = re.match(r'^(=+)\s*(.*?)\s*=+\s*$', line)
        if m:
            h = clean(re.sub("'{2,}|\x00|<[^>]+>", '', m.group(2))); top = h if len(m.group(1)) == 2 else top; sec = (len(m.group(1)), h, top); continue
        if not line.strip() or line[0] in '*#:;|!{}': continue
        broken = '\x00' in re.sub(r'\x00+(?=[\s.,]*$)', '', line)
        t = clean(re.sub(r'<[^>]+>', '', mw.parse(line.replace('\x00', '')).strip_code()))
        t = re.sub(r'\(\s*[;,]*\s*\)', '', t); t = clean(t)
        if len(t) > 60: res.append((sec, t, broken))
    return res
def sentences(p): return [s.strip() for s in re.split(r'(?<=[a-z0-9)"\'\]][.!?])\s+(?=[A-Z"\'])', p) if s.strip()]
