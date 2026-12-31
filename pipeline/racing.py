"""Formula 1: cars, engines, old team names, wins, poles, team-mates and firsts for each team and driver, from f1db (CC BY 4.0). books.py adds them to the team file.
A list can carry its own questions: ask (about the answer, {k} is the row's label), val (about the number, {a} is the name) and top (who or what comes first)."""
import collections, re
import us
SRC = 'f1db'
OUT = ('DNQ', 'DNPQ', 'DNP', 'EX', 'DNS')
def nth(n): return '%d%s' % (n, 'th' if 10 < n % 100 < 14 else {1: 'st', 2: 'nd', 3: 'rd'}.get(n % 10, 'th'))
def lists(r):
    F = us.f1base(); j = F['j']; ids = us.F1C.get(r['id']); me = r['id']; T = r['name']; nm = lambda i: F['d'][i]['name']; cn = lambda i: F['c'][i]['name']; gp = lambda ra: F['gp'][ra['grandPrixId']]['fullName']; label = lambda ra: '%d %s' % (ra['year'], gp(ra)); twice = collections.Counter((ra['year'], ra['grandPrixId']) for ra in j['races'])
    ch = {c['id']: c['fullName'] for c in j['chassis']}; en = {e['id']: re.sub(r' S$', ' supercharged', re.sub(r' T$', ' turbo', re.sub(r' T H$', ' turbo hybrid', e['fullName']))) for e in j['engines']}; out = []; the = 'the ' + T if r['id'] in ('f1-racing-bulls',) else T
    def put(id, t, kind, rows, most=60, **k):
        rows = [x for x in rows if x.get('a')]
        if kind == 'year': rows = rows[::-1]
        if len({x['a'] for x in rows}) >= 4 and len(rows) >= 5: out.append(dict(id=id, t=t, kind=kind, rows=rows[-most:] if kind == 'year' else rows[:most], src=SRC, **k))
    def rank(id, t, u, c, **k):
        put(id, t, 'rank', [dict(a=a, v=v) for a, v in sorted(c.items(), key=lambda z: (-z[1], z[0])) if v], most=24, u=u, **k)
    races = [ra for ra in j['races'] if ra.get('raceResults') and twice[ra['year'], ra['grandPrixId']] == 1]
    own = lambda x: x['constructorId'] in ids if ids else x['driverId'] == me
    # ---- the car, the engine and the drivers, year by year
    cars, eng, mates, names = {}, {}, {}, {}
    old = {}
    if ids:
        for c in F['c'][ids[0]].get('chronology') or []: old[c['constructorId'], c['yearFrom']] = c['yearTo'] or 2026
    for s in j['seasons']:
        y = s['year']; line = lambda c, y=y: c['constructorId'] in ids or any(k[0] == c['constructorId'] and k[1] <= y <= v for k, v in old.items())
        load = lambda e: sum(len(d['rounds']) for c in e['constructors'] if ids and c['constructorId'] in ids for d in c['drivers']); works = max(s['entrants'], key=load)     # the factory team, not the private owners of its cars
        for e in s['entrants']:
            for c in e['constructors']:
                ds = [d for d in c['drivers'] if d['rounds']]
                if (line(c) if ids else any(d['driverId'] == me for d in ds)):
                    here = not ids or c['constructorId'] in ids
                    if here and (not ids or e is works):
                        cars.setdefault(y, []).extend(z for z in (ch.get(x['chassisId']) for x in c['chassis']) if z and z not in cars.get(y, [])); eng.setdefault(y, []).extend(z for z in (en.get(x['engineId']) for x in c['engines']) if z and z not in eng.get(y, []))
                    names.setdefault(y, collections.Counter())[cn(c['constructorId'])] += sum(len(d['rounds']) for d in ds if ids or d['driverId'] == me)
                    for d in ds:
                        if ids or d['driverId'] != me: mates.setdefault(y, collections.Counter())[nm(d['driverId'])] += len(d['rounds'])
    top = lambda c: ', '.join(n for n, _ in c.most_common(4)); ys = sorted(cars, reverse=True)
    put('cars', 'The cars', 'year', [dict(k=str(y), a=cars[y][-1] if len(cars[y]) < 2 else cars[y][0], x=[z for z in (('Also raced', ', '.join(cars[y][1:4])) if len(cars[y]) > 1 else None, ('Engine', eng[y][0]) if eng.get(y) else None, ('Drivers', top(mates[y])) if ids and mates.get(y) else None) if z]) for y in ys if cars[y]], most=80, ask=f'Which car did {the} race in {{k}}?', how=f'Name the car {the} raced each season.', head=['Year', 'Car'], tp='Cars')
    if ids:
        ny = sorted(names, reverse=True); run = max(cars)
        while run - 1 in cars: run -= 1
        was = [y for y in ny if y < run and y not in cars]; then = [y for y in ny if y > max(cars)]
        if was: put('before', 'What the team was called before', 'year', [dict(k=str(y), a=names[y].most_common(1)[0][0], x=[('Drivers', top(mates[y]))] if mates.get(y) else []) for y in was], ask=f'The team that is now {the} raced under another name in {{k}}. Which one?', how=f'Name what the {T} team was called each season.', head=['Year', 'Team'], tp='History')
        if then: put('after', 'What the team was called later', 'year', [dict(k=str(y), a=names[y].most_common(1)[0][0], x=[('Drivers', top(mates[y]))] if mates.get(y) else []) for y in then], ask=f'The old {T} team was sold and renamed. What was it called in {{k}}?', how=f'Name what the old {T} team was called each season.', head=['Year', 'Team'], tp='History')
        # with fewer than four old names the drivers still make a list
        if was: put('beforedrivers', 'Drivers before the name changed', 'year', [dict(k=str(y), a=mates[y].most_common(1)[0][0], x=[('Team name', names[y].most_common(1)[0][0]), ('Drivers', top(mates[y]))]) for y in was if mates.get(y) and mates[y].most_common(2)[0][1] > (mates[y].most_common(2)[1][1] if len(mates[y]) > 1 else 0)], ask=f'Who started the most races in {{k}} for the team that became {T}?', how=f'Name the driver who started most races each season, before the team was called {T}.', head=['Year', 'Most races'], tp='History')
    else:
        put('teams', 'Team each season', 'year', [dict(k=str(y), a=names[y].most_common(1)[0][0], x=[('Car', cars[y][0])] if cars.get(y) else []) for y in sorted(names, reverse=True)], ask=f'Which team did {T} drive for in {{k}}?', how=f'Name the team {T} drove for each season.', head=['Year', 'Team'], tp='Cars')
    # ---- race by race
    win, pole, winat, podat, poleat, beat, qb, stage, seen = [], [], *[collections.Counter() for _ in range(5)], {}, 0
    far, together, pts = [], collections.Counter(), collections.defaultdict(collections.Counter); now = not ids and max(cars or [0]) == max(s['year'] for s in j['seasons'])
    for ra in races:
        rr = [x for x in ra['raceResults'] if x['positionText'] not in OUT]; mine = [x for x in rr if own(x)]
        if not mine: continue
        seen += 1; g = gp(ra); L = label(ra); w = next((x for x in rr if x['positionNumber'] == 1), None); s2 = next((x for x in rr if x['positionNumber'] == 2), None)
        if ids is None:
            x = mine[0]; p = x['positionNumber']; stage.setdefault('First race', L); mate = [m for m in rr if m['constructorId'] == x['constructorId'] and m['driverId'] != me]
            for n in (50, 100, 150, 200, 250, 300, 350, 400):
                if seen == n: stage['Race number %d' % n] = L
            if x['points']: stage.setdefault('First points', L)
            if p and p <= 3: stage.setdefault('First podium', L)
            if x['polePosition']: stage.setdefault('First pole position', L)
            if x['fastestLap']: stage.setdefault('First fastest lap', L)
            if p == 1: stage.setdefault('First win', L); stage['Latest win' if now else 'Last win'] = L
            for m in mate:
                a, b = x['positionNumber'] or 99, m['positionNumber'] or 99
                if a < b: beat[nm(m['driverId'])] += 1
                a, b = x['qualificationPositionNumber'] or 99, m['qualificationPositionNumber'] or 99
                if a < b: qb[nm(m['driverId'])] += 1
            if p and p <= 3:
                for m in rr:
                    if m['driverId'] != me and m['positionNumber'] and m['positionNumber'] <= 3: together[nm(m['driverId'])] += 1
        for x in mine:
            d = nm(x['driverId']); p = x['positionNumber']; pts[ra['year']][d] += x['points'] or 0
            if p == 1:
                win.append((ra, x, s2)); winat[g] += 1
                if (x['gridPositionNumber'] or 0) > 5: far.append((x['gridPositionNumber'], L, d, s2))
            if p and p <= 3: podat[g] += 1
            if x['polePosition']: pole.append((ra, x, w)); poleat[g] += 1
    if ids:
        # decade by decade, joined up where one decade has too few winners to make a question
        def spans(l):
            out, box = [], []
            for a in range(2020, 1940, -10):
                box += [z for z in l[::-1] if a <= z[0]['year'] < a + 10]
                if len({z[1]['driverId'] for z in box}) >= 4 and len(box) >= 8: out.append(box); box = []
            if box and out: out[-1] += box
            return out
        when = lambda b: (lambda a, z: f'{a} to {z}' if a != z else str(a))(b[-1][0]['year'], b[0][0]['year'])
        for b in spans(win): put('wins%d' % b[0][0]['year'], 'Wins, ' + when(b), 'book', [dict(k=label(ra), a=nm(x['driverId']), x=[z for z in (('Started', nth(x['gridPositionNumber'])) if x['gridPositionNumber'] else None, ('Second', nm(s['driverId'])) if s else None) if z]) for ra, x, s in b], most=150, ask=f'Who won the {{k}} for {the}?', how=f'Name the driver who won each of these for {the}.', head=['Race', 'Winner'], tp='Records')
        for b in spans(pole): put('poles%d' % b[0][0]['year'], 'Pole positions, ' + when(b), 'book', [dict(k=label(ra), a=nm(x['driverId']), x=[('Race won by', nm(w['driverId']))] if w else []) for ra, x, w in b], most=150, ask=f'Who took pole position at the {{k}} for {the}?', how=f'Name the driver who started first in each of these for {the}.', head=['Race', 'On pole'], tp='Records')
        put('best', 'Top points scorer each season', 'year', [dict(k=str(y), a=c[0][0], x=[('Points in grands prix', '%g' % c[0][1])] + ([('Next', '%s, %g' % c[1])] if len(c) > 1 else [])) for y in sorted(pts, reverse=True) for c in [pts[y].most_common(2)] if c[0][1] > (c[1][1] if len(c) > 1 else 0)], most=80, ask=f'Who scored the most points for {the} in {{k}}?', how=f'Name the driver who scored most points for {the} each season.', head=['Year', 'Driver'], tp='Records')
        if far: put('back', 'Wins from sixth on the grid or lower', 'book', [dict(k=L, a=d, x=[('Started', nth(n))]) for n, L, d, s in sorted(far, key=lambda z: -z[0])], most=30, fig=['Started', f'{{a}} won the {{k}} for {the}. Where did that race start from on the grid?'], how=f'Name the driver who came through to win each race for {the}.', head=['Race', 'Winner'], tp='Records')
    else:
        put('second', 'Who finished second', 'book', [dict(k=label(ra), a=nm(s['driverId']), x=[('Started', nth(x['gridPositionNumber']))] if x['gridPositionNumber'] else []) for ra, x, s in win if s][::-1], most=70, ask=f'{T} won the {{k}}. Who finished second?', how=f'Name the driver who finished second each time {T} won.', head=['Race', 'Second'], tp='Records')
        lose = [(ra, w, p) for ra in races for w in [next((x for x in ra['raceResults'] if x['positionNumber'] == 1), None)] for p in [next((x['positionNumber'] for x in ra['raceResults'] if x['driverId'] == me and x['positionNumber'] in (2, 3)), None)] if w and p and w['driverId'] != me]
        put('podiums', f'Who won when {T} came second or third', 'book', [dict(k=label(ra), a=nm(w['driverId']), x=[(T, nth(p))]) for ra, w, p in lose][::-1], most=70, ask=f'{T} was on the podium at the {{k}}, but who won?', how=f'Name the winner of each race where {T} came second or third.', head=['Race', 'Winner'], tp='Records')
        order = ['First race', 'First points', 'First podium', 'First pole position', 'First fastest lap', 'First win']; put('firsts', 'Firsts and landmarks', 'book', [dict(k=k, a=stage[k]) for k in order + [k for k in stage if k not in order] if k in stage], ask=f'{T}: {{k}}. Which race was it?', how=f'Name the race for each landmark. {T} is the driver.', head=['Landmark', 'Race'], tp='Records')
        put('mates', 'Team-mate each season', 'year', [dict(k=str(y), a=mates[y].most_common(1)[0][0], x=[('Races', str(mates[y].most_common(1)[0][1]))]) for y in sorted(mates, reverse=True)], ask=f'Who was the main team-mate of {T} in {{k}}?', how=f'Name the driver in the other car each season.', head=['Year', 'Team-mate'], tp='Cars')
        rank('share', f'On the podium with {T} most often', 'shared podiums', together, val=f'How many times did {T} and {{a}} stand on the same podium?', top=f'Who has shared the most podiums with {T}?', how=f'Name the drivers who shared the podium with {T} most often.', head=['', 'Driver'], tp='Records')
        rank('ahead', 'Team-mates beaten in races', 'races', beat, val=f'In how many grands prix did {T} finish ahead of team-mate {{a}}?', top=f'Which team-mate did {T} finish ahead of most often?', how=f'Name the team-mates {T} finished ahead of.', head=['', 'Team-mate'], tp='Records')
        rank('quali', 'Team-mates beaten in qualifying', 'times', qb, val=f'How many times did {T} qualify ahead of team-mate {{a}}?', top=f'Which team-mate did {T} out-qualify most often?', how=f'Name the team-mates {T} qualified ahead of.', head=['', 'Team-mate'], tp='Records')
    rank('winat', 'Best grands prix, by wins', 'wins', winat, val=f'How many times did {the} win the {{a}}?', top=f'Which grand prix did {the} win most often?', how=f'Name the grands prix {the} won most often. The first word is enough.', head=['', 'Grand prix'], tp='Records') if ids else None
    rank('podat', 'Best grands prix, by podiums', 'podiums', podat, val=f'How many podiums does {the} have at the {{a}}?', top=f'At which grand prix does {the} have the most podiums?', how=f'Name the grands prix with the most {T} podiums. The first word is enough.', head=['', 'Grand prix'], tp='Records')
    rank('poleat', 'Pole positions by grand prix', 'pole positions', poleat, val=f'How many pole positions does {the} have at the {{a}}?', top=f'At which grand prix does {the} have the most pole positions?', how=f'Name the grands prix with the most {T} pole positions. The first word is enough.', head=['', 'Grand prix'], tp='Records')
    return out
if __name__ == '__main__':
    import wiki, sys
    for r in wiki.registry():
        if r['league'] == 'f1':
            l = lists(r); print(r['id'], len(l), sum(len(x['rows']) for x in l), {x['id']: len(x['rows']) for x in l})
            if r['id'] in sys.argv: [print('  ', x['t'], x['rows'][:3], x.get('ask'), x.get('top')) for x in l]
