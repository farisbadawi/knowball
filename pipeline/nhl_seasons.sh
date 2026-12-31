#!/bin/bash
# Every NHL season of every club, from the league's own site: games, then player totals for the season (2) and the playoffs (3).
cd "$(dirname "$0")"; mkdir -p .cache/nhl; W=https://api-web.nhle.com/v1
python3 - <<'PY' | xargs -P 6 -L 1 sh -c '[ -s ".cache/nhl/$1" ] || curl -sS -L -f -m 60 --retry 5 --retry-delay 3 -A sports-quiz-build/1.0 -o ".cache/nhl/$1" "$0" || echo "failed $1"'
import json
W='https://api-web.nhle.com/v1'
for t in json.load(open('.cache/raw/nhl_team.json'))['data']:
    if t['gameTypeId'] != 2: continue
    for y in range(t['firstSeasonId'] // 10000, (t['lastSeasonId'] or 20262027) // 10000 + 1):
        if y == 2004: continue
        s = '%d%d' % (y, y + 1); print(f"{W}/club-schedule-season/{t['triCode']}/{s} g_{t['triCode']}_{s}.json")
        for k in (2, 3): print(f"{W}/club-stats/{t['triCode']}/{s}/{k} p{k}_{t['triCode']}_{s}.json")
PY
echo NHL DONE
