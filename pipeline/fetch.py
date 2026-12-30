"""Downloads every page the build needs into pipeline/.cache. Safe to stop and rerun."""
import json, os, wiki
R = wiki.registry()
print('main articles'); wiki.wikitext([r['wiki'] for r in R])
nba = [r for r in R if r['league'] == 'nba']
wiki.wikitext(['Template:%s roster' % r['wiki'] for r in nba])

LISTS = [l.split('|')[0].strip() for l in open(os.path.join(wiki.HERE, 'lists.txt'), encoding='utf8') if l.strip() and l[0] != '#']
want = []
for r in R:
    T, L = r['wiki'], r['league']
    if L == 'football-clubs':
        c = [['List of %s players' % T, 'List of %s players (100+ appearances)' % T], ['%s records and statistics' % T, 'List of %s records and statistics' % T, 'List of %s records' % T],
             ['List of %s managers' % T, 'List of %s head coaches' % T]]
    elif L == 'nba': c = [['List of %s head coaches' % T]]
    elif L == 'nfl': c = [['List of %s head coaches' % T]]
    elif L == 'mlb': c = [['List of %s managers' % T.replace(' (baseball)', '')]]
    elif L == 'football-nations': c = [['%s records and statistics' % T, 'List of %s records and statistics' % T], ['List of %s managers' % T]]
    elif L == 'cricket': N = r['name']; c = [['List of %s Test cricketers' % N], ['List of %s One Day International cricketers' % N, 'List of %s ODI cricketers' % N], ['List of %s national cricket team records' % N, 'List of %s cricket team records' % N], ['List of %s national cricket captains' % N]]
    elif L == 'rugby': N = r['name']; c = [['List of %s national rugby union team records' % N, '%s national rugby union team records' % N, 'List of %s national rugby union records' % N, 'List of %s rugby union team records' % N], ['List of %s national rugby union players' % N]]
    else: c = []
    want += [(r['id'], g) for g in c]
ok = wiki.exists([t for _, g in want for t in g] + LISTS)
print('missing lists:', [t for t in LISTS if t not in ok])
plan, pages = {}, [t for t in LISTS if t in ok]
for tid, g in want:
    hit = next((t for t in g if t in ok), None)
    if hit: plan.setdefault(tid, []).append(hit); pages.append(hit)
json.dump(plan, open(os.path.join(wiki.CACHE, 'plan.json'), 'w'), indent=1)
print('pages to have:', len(pages), flush=True)
for i, t in enumerate(pages):
    new = not os.path.exists(wiki.path('html', t)); wiki.html(t)
    if new and i % 10 == 0: print(i, '/', len(pages), t, flush=True)
print('DONE')
