#!/bin/bash
# Alle regressietests één voor één (niet parallel: scheelt geheugen). Uitvoer: per test de laatste regels + fouten.
cd "$(dirname "$0")/.."
for t in 22 29 35 36 38 39 40 41 42 44 45 46 47 48 49; do
  echo "=== playtest$t"
  timeout 420 node scripts/playtest$t.cjs 2>&1 | tail -4 | cut -c1-400
  echo "exit=$?"
done
for s in playthrough langshots hudshot coastshot; do
  echo "=== $s"
  timeout 600 node scripts/$s.cjs 2>&1 | grep -E "errors|klantenVoorOpen|nav|cur" | tail -4 | cut -c1-400
done
