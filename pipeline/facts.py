"""Founding dates, venues, capacities and map positions from Wikidata (CC0)."""
import json, os, time, urllib.parse, urllib.request, wiki
OUT = os.path.join(wiki.CACHE, 'wikidata.json')
R = [r for r in wiki.registry() if r['league'] not in ('f1', 'tennis')]
got = json.load(open(OUT)) if os.path.exists(OUT) else {}
todo = [r for r in R if r['id'] not in got]
def q(s):
    req = urllib.request.Request('https://query.wikidata.org/sparql?format=json&query=' + urllib.parse.quote(s), headers={'User-Agent': wiki.UA})
    for _ in range(5):
        try: return json.load(urllib.request.urlopen(req, timeout=90))['results']['bindings']
        except Exception as e: print('wait', e); time.sleep(20)
    return []
ex = wiki.exists([r['wiki'] for r in todo])
for i in range(0, len(todo), 40):
    b = todo[i:i+40]; by = {}
    for r in b: by.setdefault(ex.get(r['wiki'], r['wiki']), []).append(r['id'])
    vals = ' '.join('"%s"@en' % t.replace('"', '') for t in by)
    rows = q('''SELECT ?t ?i ?in ?nick ?v ?vl ?cap ?co ?op ?end WHERE { VALUES ?t { %s } ?a schema:about ?i ; schema:isPartOf <https://en.wikipedia.org/> ; schema:name ?t .
      OPTIONAL { ?i wdt:P571 ?in } OPTIONAL { ?i wdt:P1449 ?nick FILTER(lang(?nick)="en") }
      OPTIONAL { ?i p:P115 ?s . ?s ps:P115 ?v . ?s wikibase:rank ?rk FILTER(?rk != wikibase:DeprecatedRank) OPTIONAL { ?s pq:P582 ?end } ?v rdfs:label ?vl FILTER(lang(?vl)="en") OPTIONAL { ?v wdt:P1083 ?cap } OPTIONAL { ?v wdt:P625 ?co } OPTIONAL { ?v wdt:P1619 ?op } } }''' % vals)
    for x in rows:
        for tid in by.get(x['t']['value'], []):
            e = got.setdefault(tid, {'q': x['i']['value'].split('/')[-1], 'founded': [], 'nick': [], 'venues': {}})
            g = lambda k: x[k]['value'] if k in x else None
            if g('in') and g('in')[:4] not in e['founded']: e['founded'].append(g('in')[:4])
            if g('nick') and g('nick') not in e['nick']: e['nick'].append(g('nick'))
            if g('vl') and not g('end'): e['venues'][g('vl')] = {'cap': g('cap'), 'co': g('co'), 'op': (g('op') or '')[:4]}
    for r in b: got.setdefault(r['id'], None)
    json.dump(got, open(OUT, 'w'), indent=0); print(i + len(b), '/', len(todo), len(rows), flush=True); time.sleep(3)
print({k: v for k, v in got.items() if k in ('arsenal', 'boston-celtics')}); print('none', [k for k, v in got.items() if not v or not v['venues']])
