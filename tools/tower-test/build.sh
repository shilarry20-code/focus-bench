#!/bin/sh
# The private test page: the game without the app around it, asking general questions.   sh tools/tower-test/build.sh <folder>
set -e; R=$(cd "$(dirname "$0")/../.." && pwd); D=$1; python3 "$R/tools/tower-pack.py"
mkdir -p "$D/assets/tower"; cp -r "$R/assets/tower/." "$D/assets/tower/"; rm -rf "$D/assets/tower/people" "$D/assets/tower/street"
cp "$R"/js/gmtow*.js "$R/tools/tower-test/questions.js" "$D/"; rm -f "$D/gmtowapp.js"
sed -e 's#src="js/#src="#g' -e 's#<script src="gmtowrules.js"></script>#&<script src="questions.js"></script>#' -e 's#<title>Tower</title>#<title>Tower rough version</title>\n<meta name="claude:search" content="A playable test of Tower, a study game about stacking paper floors into a tower with a crane. You answer a question, pick a floor by its weight, then drop it as it swings, keeping the tower balanced. Story mode travels the world; Climb, Skyline and Battle are quick modes. Similar to an arcade stacking game.">#' "$R/tower.html" > "$D/index.html"
