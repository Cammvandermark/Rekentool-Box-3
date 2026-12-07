#!/bin/sh
# Draait de tests van de formele beoordeling op de opdrachtregel met
# JavaScriptCore (standaard aanwezig op macOS). Gebruik: sh tests/formele-beoordeling-jsc.sh
set -e
cd "$(dirname "$0")/.."
JSC=/System/Library/Frameworks/JavaScriptCore.framework/Versions/Current/Helpers/jsc
M=formele-beoordeling-nieuw
SHIM=$(mktemp)
echo 'var window = this;' > "$SHIM"
"$JSC" "$SHIM" \
  $M/kern/datum.js $M/kern/uitkomsten.js $M/bronnen/bronnen.js $M/kern/feiten.js $M/kern/besluiten.js $M/kern/motor.js $M/kern/owr.js \
  $M/regels/algemeen.js $M/regels/document.js $M/regels/eerdere-procedure.js $M/regels/aanslagstatus.js $M/regels/blok-2017-2020.js $M/regels/blok-2021-2022.js $M/regels/blok-2023-2025.js $M/regels/blok-2026.js \
  $M/2017/jaar.js $M/2018/jaar.js $M/2019/jaar.js $M/2020/jaar.js $M/2021/jaar.js $M/2022/jaar.js \
  $M/2023/jaar.js $M/2024/jaar.js $M/2025/jaar.js $M/2026/jaar.js \
  $M/ui/vragen.js tests/formele-beoordeling-casussen.js tests/formele-beoordeling.js
rm -f "$SHIM"
