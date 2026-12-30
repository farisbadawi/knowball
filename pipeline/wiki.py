"""Cached, rate limited Wikipedia access. Anonymous limit is 10 requests a minute."""
import json, os, re, sys, time, urllib.parse, urllib.request, urllib.error
HERE = os.path.dirname(os.path.abspath(__file__))
CACHE = os.path.join(HERE, '.cache')
API = 'https://en.wikipedia.org/w/api.php?'
UA = 'sports-quiz-build/1.0'
_last = [0.0]

def call(params):
    params = dict(params, format='json', formatversion='2', maxlag='5')
    for attempt in range(8):
        wait = 6.3 - (time.time() - _last[0])
        if wait > 0: time.sleep(wait)
        _last[0] = time.time()
        try:
            req = urllib.request.Request(API + urllib.parse.urlencode(params), headers={'User-Agent': UA})
            with urllib.request.urlopen(req, timeout=60) as r:
                out = json.load(r)
            if out.get('error', {}).get('code') == 'maxlag': time.sleep(8); continue
            return out
        except urllib.error.HTTPError as e:
            time.sleep(int(e.headers.get('retry-after') or 15) + 1)
        except Exception as e:
            print('retry', e, file=sys.stderr); time.sleep(6)
    raise RuntimeError('gave up: %s' % params)

def slug(t): return re.sub(r'[^\w.-]+', '_', t)
def path(kind, t): return os.path.join(CACHE, kind, slug(t) + ('.html' if kind == 'html' else '.txt'))

def html(title, fetch=True):
    p = path('html', title)
    if os.path.exists(p): return open(p, encoding='utf8').read()
    if not fetch: return None
    out = call({'action': 'parse', 'page': title, 'prop': 'text', 'redirects': 1, 'disableeditsection': 1, 'disabletoc': 1})
    text = out.get('parse', {}).get('text', '')
    os.makedirs(os.path.dirname(p), exist_ok=True); open(p, 'w', encoding='utf8').write(text)
    return text

def wikitext(titles):
    """Fetch many pages, 20 at a time. Returns {asked title: text}. Missing pages give ''."""
    out, todo = {}, []
    for t in titles:
        p = path('wt', t)
        if os.path.exists(p): out[t] = open(p, encoding='utf8').read()
        else: todo.append(t)
    os.makedirs(os.path.join(CACHE, 'wt'), exist_ok=True)
    for i in range(0, len(todo), 20):
        batch = todo[i:i+20]; got = {}; alias = {t: t for t in batch}; cont = {}
        while True:
            r = call({'action': 'query', 'prop': 'revisions', 'rvprop': 'content', 'rvslots': 'main', 'redirects': 1, 'titles': '|'.join(batch), **cont})
            q = r.get('query', {})
            for m in q.get('normalized', []) + q.get('redirects', []):
                for a, b in list(alias.items()):
                    if b == m['from']: alias[a] = m['to']
            for pg in q.get('pages', []):
                if pg.get('revisions'): got[pg['title']] = pg['revisions'][0]['slots']['main']['content']
            if 'continue' in r: cont = r['continue']
            else: break
        for t in batch:
            out[t] = got.get(alias[t], '')
            open(path('wt', t), 'w', encoding='utf8').write(out[t])
        print('wikitext', i + len(batch), '/', len(todo), flush=True)
    return out

def exists(titles):
    """Which of these titles exist? Cached. Returns the set."""
    p = os.path.join(CACHE, 'exists.json'); os.makedirs(CACHE, exist_ok=True)
    known = json.load(open(p)) if os.path.exists(p) else {}
    todo = [t for t in titles if t not in known]
    for i in range(0, len(todo), 50):
        batch = todo[i:i+50]; alias = {t: t for t in batch}
        q = call({'action': 'query', 'redirects': 1, 'titles': '|'.join(batch)}).get('query', {})
        for m in q.get('normalized', []) + q.get('redirects', []):
            for a, b in list(alias.items()):
                if b == m['from']: alias[a] = m['to']
        ok = {pg['title'] for pg in q.get('pages', []) if not pg.get('missing')}
        for t in batch: known[t] = alias[t] if alias[t] in ok else ''
        json.dump(known, open(p, 'w'))
    return {t: known[t] for t in titles if known.get(t)}

def registry():
    rows, group = [], None
    for line in open(os.path.join(HERE, 'registry.txt'), encoding='utf8'):
        line = line.rstrip('\n')
        if line.startswith('@'):
            path_, name = line[1:].split('|'); league, sub = path_.split('/'); group = (league, sub, name)
        elif line and not line.startswith('#'):
            k = line.split('|')
            rows.append(dict(id=k[0], name=k[1], short=k[2], wiki=k[3], city=k[4], country=k[5], kit=k[6:12], league=group[0], group=group[1], groupName=group[2]))
    return rows
