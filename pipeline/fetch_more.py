"""The rest of what Wikipedia has on each team: its history article, records, coaches, captains, drafts, and an article for every season. Safe to stop and rerun."""
import json, os, re, sys, wiki
P = os.path.join(wiki.CACHE, 'more_pages.json'); SP = os.path.join(wiki.CACHE, 'season_pages.json')
FIRST = ['houston-rockets', 'buffalo-bills']
KINDS = [('history', r'^(?:The )?[Hh]istory of (?!.*(?:rugby union matches|kit|logo|uniform|crest))'), ('records', r'records|statistics|accomplishments|achievements'), ('bosses', r'^List of .*(?:managers|head coaches|coaches|team principals)|^List of .* national .*(?:managers|coaches)'),
         ('captains', r'^List of .*captains'), ('draft', r'draft'), ('qbs', r'starting quarterbacks'), ('seasons', r'^List of .* seasons$'), ('europe', r' in (?:European|international|continental) (?:football|competition)|in European competition|at the (?:FIFA|Rugby|Cricket) World Cup|at the (?:UEFA European Championship|Copa Am[eé]rica|Africa Cup of Nations|AFC Asian Cup)'),
         ('players', r'^List of .* players|all-time roster|^List of .*internationals|Hall of Fame|retired numbers'), ('awards', r'award|Player of the (?:Year|Season)'), ('rivalry', r'rivalry|derby|El Cl[aá]sico'), ('career', r'career statistics|career achievements')]
def kind(t):
    if re.search(r'women|ladies|femen|youth|academy|reserve|under-|B team|season$|broadcast|radio|announcer|owner|executive|stadium|minor league|affiliat|cheerlead', t, re.I): return None
    return next((k for k, p in KINDS if re.search(p, t)), None)
def names(r):
    w = r['wiki']; bare = re.sub(r' (?:F\.?C\.?|A\.?F\.?C\.?|C\.?F\.?|S\.?C\.?|\(.*\))$', '', w); return {w, 'the ' + w, bare, 'the ' + bare, r['name']}
def guess(r):
    out = []
    for n in sorted(names(r)):
        out += ['History of ' + n, 'List of %s records and statistics' % n, 'List of %s records' % n, '%s records' % n, 'List of %s seasons' % n, 'List of %s players' % n]
        if r['league'] in ('nba', 'nfl', 'mlb', 'nhl'): out += ['List of %s head coaches' % n, 'List of %s managers' % n, '%s all-time roster' % n, 'List of %s first-round draft picks' % n, '%s draft history' % n, 'List of %s draft picks' % n, 'List of %s captains' % n, 'List of %s starting quarterbacks' % n, '%s accomplishments and records' % n, '%s statistical leaders' % n, 'List of %s award winners' % n, 'List of %s team records' % n]
        elif r['league'] in ('football-clubs', 'football-nations', 'cricket', 'rugby', 'f1'): out += ['List of %s managers' % n, 'List of %s captains' % n, 'List of %s head coaches' % n, 'List of %s records' % n, '%s in European football' % n, '%s records and statistics' % n, 'List of %s international footballers' % n, '%s at the FIFA World Cup' % n, '%s at the Rugby World Cup' % n, '%s at the Cricket World Cup' % n]
        elif r['league'] == 'tennis': out += ['%s career statistics' % n]
    return out
def links(r):
    """Titles the article itself links to that are about this team."""
    p = wiki.path('wt', r['wiki']); t = open(p, encoding='utf8').read() if os.path.exists(p) else ''; core = re.sub(r' (?:F\.?C\.?|national .*|\(.*\))$', '', r['wiki']).lower(); last = r['name'].lower(); out = []
    for m in re.finditer(r'\[\[([^\]|#]+)|\{\{\s*(?:[Mm]ain|[Ss]ee also|[Ff]urther|[Mm]ain article)\s*\|([^{}]+)\}\}', t):
        for x in ([m[1]] if m[1] else m[2].split('|')):
            x = x.split('#')[0].strip()
            if '=' not in x and (core in x.lower() or last in x.lower()) and kind(x): out.append(x)
    return out
if __name__ == '__main__':
    R = sorted(wiki.registry(), key=lambda r: FIRST.index(r['id']) if r['id'] in FIRST else 9); have = json.load(open(P)) if os.path.exists(P) else {}
    if 'find' in sys.argv:
        want = {r['id']: list(dict.fromkeys(links(r) + guess(r))) for r in R}; ok = wiki.exists([t for l in want.values() for t in l])
        for r in R:
            seen, l = set(), []
            for t in want[r['id']]:
                to = ok.get(t)
                if not to or to in seen or to == r['wiki'] or not kind(to): continue
                seen.add(to); l.append([kind(to), to])
            have[r['id']] = l
        json.dump(have, open(P, 'w'), ensure_ascii=False); print('FOUND', sum(map(len, have.values())), flush=True)
    if 'seasons' in sys.argv:
        from fetch_seasons import members
        S = json.load(open(SP))
        for r in R:
            if r['league'] not in ('nhl', 'mlb') or S.get(r['id']): continue
            S[r['id']] = [t for t in members(r['wiki'] + ' seasons') if re.search(r'\d{4}.*season$', t)]; json.dump(S, open(SP, 'w'), ensure_ascii=False); print(r['id'], len(S[r['id']]), flush=True)
    if 'get' in sys.argv:
        for r in R[:2]: wiki.wikitext([t for k, t in have[r['id']]])
        wiki.wikitext([t for r in R[2:] for k, t in have[r['id']]]); print('GOT LISTS', flush=True)
        S = json.load(open(SP)); lg = {r['id']: r['league'] for r in R}
        for r in R[:2]: wiki.wikitext(S.get(r['id'], []))
        for want in ('nba', 'nfl', 'nhl', 'mlb'): wiki.wikitext([t for i, l in S.items() if lg.get(i) == want for t in l]); print('GOT', want, flush=True)
        print('DONE')
