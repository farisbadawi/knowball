#!/bin/bash
# Bulk downloads from official and open data feeds into .cache/raw. Reruns skip what is already there.
cd "$(dirname "$0")"; mkdir -p .cache/raw; cd .cache/raw
get(){ [ -s "$1" ] || echo "$2 $1"; }
R=https://records.nhl.com/site/api; M=https://statsapi.mlb.com/api/v1; V=https://github.com/nflverse/nflverse-data/releases/download
B=https://raw.githubusercontent.com/cbwinslow/baseballdatabank/master/core
{
 get nhl_fr.json "$R/franchise-detail"; get nhl_tot.json "$R/franchise-totals"; get nhl_team.json "$R/franchise-team-totals"
 for f in $(seq 1 40); do
  get nhl_sk_$f.json "$R/skater-career-scoring-regular-season?cayenneExp=franchiseId=$f&sort=points&dir=DESC&limit=160"
  get nhl_go_$f.json "$R/goalie-career-stats?cayenneExp=franchiseId=$f%20and%20gameTypeId=2&sort=wins&dir=DESC&limit=25"
  get nhl_co_$f.json "$R/coach-franchise-records?cayenneExp=franchiseId=$f"
  get nhl_se_$f.json "$R/franchise-season-results?cayenneExp=franchiseId=$f"
 done
 for t in ANA BOS BUF CAR CBJ CGY CHI COL DAL DET EDM FLA LAK MIN MTL NJD NSH NYI NYR OTT PHI PIT SEA SJS STL TBL TOR UTA VAN VGK WPG WSH; do get nhl_ros_$t.json "https://api-web.nhle.com/v1/roster/$t/current"; done
 get mlb_teams.json "$M/teams?sportId=1&season=2026"
 for t in 108 109 110 111 112 113 114 115 116 117 118 119 120 121 133 134 135 136 137 138 139 140 141 142 143 144 145 146 147 158; do
  get mlb_ros_$t.json "$M/teams/$t/roster/40Man?hydrate=person"
  for g in hitting pitching; do get mlb_${g}_$t.json "$M/stats?stats=career&group=$g&teamId=$t&sportId=1&playerPool=ALL&limit=400"; done
 done
 for f in Batting Pitching People Teams TeamsFranchises Managers AwardsPlayers HallOfFame SeriesPost Parks; do get lah_$f.csv "$B/$f.csv"; done
 get nfl_draft.csv "$V/draft_picks/draft_picks.csv"; get nfl_ros.csv "$V/rosters/roster_2026.csv"; get nfl_games.csv https://raw.githubusercontent.com/nflverse/nfldata/master/data/games.csv
 for y in $(seq 1999 2026); do get nfl_st_$y.csv "$V/stats_player/stats_player_regpost_$y.csv"; done
 get intl_results.csv https://raw.githubusercontent.com/martj42/international_results/master/results.csv
 get intl_goals.csv https://raw.githubusercontent.com/martj42/international_results/master/goalscorers.csv
 get intl_shoot.csv https://raw.githubusercontent.com/martj42/international_results/master/shootouts.csv
 for f in players clubs competitions appearances; do get tm_$f.csv.gz https://pub-e682421888d945d684bcae8890b0ec20.r2.dev/data/$f.csv.gz; done
 get f1db.zip https://github.com/f1db/f1db/releases/download/v2026.23.0/f1db-json-single.zip
} | xargs -P 8 -L 1 sh -c 'curl -sS -L -g -f -m 100 --retry 2 -A sports-quiz-build/1.0 -o "$1" "$0" || echo "failed $1"'
echo SOURCES DONE; ls | wc -l
# Second pass: weekly NFL lines (credits traded players to the right team) and recent MLB seasons by club.
M=https://statsapi.mlb.com/api/v1; V=https://github.com/nflverse/nflverse-data/releases/download
{
 for y in $(seq 1999 2026); do get nfl_wk_$y.csv.gz "$V/stats_player/stats_player_week_$y.csv.gz"; done
 for t in 108 109 110 111 112 113 114 115 116 117 118 119 120 121 133 134 135 136 137 138 139 140 141 142 143 144 145 146 147 158; do
  get mlb_h_$t.json "$M/stats?stats=career&group=hitting&teamId=$t&sportId=1&playerPool=ALL&sortStat=gamesPlayed&order=desc&limit=260"
  get mlb_p_$t.json "$M/stats?stats=career&group=pitching&teamId=$t&sportId=1&playerPool=ALL&sortStat=strikeOuts&order=desc&limit=160"
  for y in 2022 2023 2024 2025 2026; do get mlb_y${y}_$t.json "$M/teams/$t/roster/fullSeason?season=$y"; done
 done
} | xargs -P 10 -L 1 sh -c 'curl -sS -L -g -f -m 60 --retry 2 -A sports-quiz-build/1.0 -o "$1" "$0" || echo "failed $1"'
echo SECOND DONE
