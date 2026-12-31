"""Season articles (squad numbers, scorers) and cup final articles (lineups) from Wikipedia. Safe to stop and rerun."""
import json, os, re, sys, wiki
P = os.path.join(wiki.CACHE, 'season_pages.json')
def members(cat):
    out, cont = [], {}
    while True:
        r = wiki.call({'action': 'query', 'list': 'categorymembers', 'cmtitle': 'Category:' + cat, 'cmlimit': '500', 'cmnamespace': '0', **cont})
        out += [x['title'] for x in r.get('query', {}).get('categorymembers', [])]
        if 'continue' not in r: return out
        cont = r['continue']
def finals():
    y = lambda f, a, b: [f % i for i in range(a, b + 1)]
    return (y('%d European Cup final', 1956, 1992) + y('%d UEFA Champions League final', 1993, 2026) + y("%d European Cup Winners' Cup final", 1961, 1994) + y("%d UEFA Cup Winners' Cup final", 1995, 1999) + y('%d UEFA Cup final', 1972, 2009)
        + y('%d UEFA Europa League final', 2010, 2026) + y('%d Inter-Cities Fairs Cup final', 1958, 1971) + y('%d FA Cup final', 1872, 2026) + y('%d Football League Cup final', 1961, 2016) + y('%d EFL Cup final', 2017, 2026) + y('%d Copa del Rey final', 1903, 2026)
        + y('%d Copa del Generalísimo final', 1939, 1976) + y('%d Coppa Italia final', 1922, 2026) + y('%d DFB-Pokal final', 1935, 2026) + y('%d Coupe de France final', 1918, 2026) + y('%d Scottish Cup final', 1874, 2026) + y('%d KNVB Cup final', 1899, 2026) + y('%d Taça de Portugal final', 1939, 2026)
        + y('%d Copa Libertadores finals', 1960, 2018) + y('%d Copa Libertadores final', 2019, 2026) + y('%d Intercontinental Cup', 1960, 2004) + y('%d FIFA Club World Cup final', 2005, 2025) + y('%d FIFA World Cup final', 1930, 2026) + y('UEFA Euro %d final', 1960, 2024) + ["1960 European Nations' Cup final", "1964 European Nations' Cup final"]
        + y('%d Copa América final', 1987, 2024) + y('%d Africa Cup of Nations final', 1957, 2026) + y('%d African Cup of Nations final', 1957, 2012) + y('%d AFC Asian Cup final', 1972, 2024) + y('%d CONCACAF Gold Cup final', 1991, 2025) + y('%d UEFA Nations League final', 2019, 2025) + y('%d Rugby World Cup final', 1987, 2023) + y('%d Cricket World Cup final', 1975, 2023)
        + ['Super Bowl %s' % roman(n) for n in range(1, 61) if n != 50] + ['Super Bowl 50'])
def roman(n):
    out = ''
    for v, c in ((50, 'L'), (40, 'XL'), (10, 'X'), (9, 'IX'), (5, 'V'), (4, 'IV'), (1, 'I')):
        while n >= v: out += c; n -= v
    return out
def rugby():
    """Match lists, every championship, every World Cup and the yearly internationals pages. Missing titles are dropped."""
    y = range; out = ['List of England national rugby union team matches', 'List of New Zealand rugby union test matches', 'List of South Africa rugby union test matches', 'List of Wales national rugby union team results', 'List of Australia national rugby union team test match results', 'List of Canada national rugby union team test matches', 'List of Japan national rugby union test matches']
    out += ['%d Home Nations Championship' % i for i in y(1883, 1940)] + ['%d\u2013%02d Home Nations Championship' % (i, i % 100 + 1) for i in y(1882, 1890)] + ['%d Five Nations Championship' % i for i in y(1910, 2000)] + ['%d Six Nations Championship' % i for i in y(2000, 2027)]
    out += ['%d Tri Nations Series' % i for i in y(1996, 2012)] + ['2020 Tri Nations Series'] + ['%d Rugby Championship' % i for i in y(2012, 2027)] + ['%d Nations Championship' % i for i in y(2026, 2027)] + ['2026 Nations Championship (rugby union)', 'Autumn Nations Cup']
    for i in y(1987, 2024, 4): out += ['%d Rugby World Cup' % i, '%d Rugby World Cup final' % i, '%d Rugby World Cup knockout stage' % i] + ['%d Rugby World Cup Pool %s' % (i, p) for p in list('ABCDE') + ['1', '2', '3', '4']] + ['%d Rugby World Cup squads' % i]
    for i in y(1996, 2027): out += ['%d %s %s' % (i, a, b) for a in ('mid-year', 'end-of-year', 'July', 'Autumn') for b in ('rugby union internationals', 'rugby union tests', 'rugby union internationals series')] + ['%d Autumn Nations Series' % i, '%d Summer Nations Series' % i]
    return out
if __name__ == '__main__':
    ALT = {'besiktas': 'Beşiktaş J.K.', 'boca-juniors': 'Club Atlético Boca Juniors', 'al-nassr': 'Al-Nassr FC'}      # categories that are not named after the article
    if 'rugby' in sys.argv:
        ok = wiki.exists(rugby()); json.dump(sorted(ok), open(os.path.join(wiki.CACHE, 'rugby_pages.json'), 'w'), ensure_ascii=False); print('rugby pages', len(ok)); wiki.wikitext(sorted(ok)); print('DONE'); sys.exit()
    have = json.load(open(P)) if os.path.exists(P) else {}
    for r in wiki.registry():
        if r['league'] not in ('football-clubs', 'nba', 'nfl') or have.get(r['id']): continue
        got = []
        for c in dict.fromkeys((ALT.get(r['id'], r['wiki']) + ' seasons', r['name'] + ' seasons', r['wiki'].split(' (')[0] + ' (football) seasons')):
            got = [t for t in members(c) if re.search(r'\d{4}.*season', t) and not re.search(r'Femen|Women|Ladies|reserve|under-|academy|Castilla|II ', t)]
            if len(got) > 3: break
        have[r['id']] = got; json.dump(have, open(P, 'w'), ensure_ascii=False); print(r['id'], len(got), flush=True)
    fin = wiki.exists([t for t in finals()]); print('finals', len(fin), flush=True); have['finals'] = sorted(fin); json.dump(have, open(P, 'w'), ensure_ascii=False)
    if 'list' in sys.argv: sys.exit()
    yr = lambda t: int(re.search(r'\d{4}', t)[0]); lg = {r['id']: r['league'] for r in wiki.registry()}
    first = have['finals'] + [t for i, l in have.items() if lg.get(i) == 'football-clubs' for t in l] + [t for i, l in have.items() if lg.get(i) == 'nba' for t in l if yr(t) < 1994]
    wiki.wikitext(first); print('DONE')
