#!/bin/bash
# Prove automatiche dell'app: per ogni test/e2e*.js riparte un banco pulito (Firestore finto in memoria) e lancia la prova.
# Uso: bash tools/prove.sh            → tutte
#      bash tools/prove.sh e2e03 e2e08 → solo quelle che iniziano così
cd "$(dirname "$0")/.." || exit 1
python3 build.py > /dev/null || { echo "build non riuscito"; exit 1; }
[ -f test/push-cert.pem ] || openssl req -x509 -newkey rsa:2048 -nodes -keyout test/push-key.pem -out test/push-cert.pem -days 365 -subj "/CN=localhost" 2>/dev/null
[ -d node_modules/web-push ] || npm install --no-save --no-audit --no-fund web-push@3.6.7 > /dev/null 2>&1
mkdir -p /tmp/prove
elenco=$(ls test/e2e*.js | sort)
if [ $# -gt 0 ]; then elenco=$(for p in "$@"; do ls test/${p}*.js 2>/dev/null; done); fi
ok=0; ko=0; falliti=""
for f in $elenco; do
  n=$(basename "$f" .js)
  pkill -f "test/banc[o].js" 2>/dev/null; sleep 0.5
  (NODE_TLS_REJECT_UNAUTHORIZED=0 node -r ./test/finto-firebase.js test/banco.js > "/tmp/prove/banco_$n.log" 2>&1 &)
  for i in $(seq 1 40); do curl -s -o /dev/null localhost:8899/__store && break; sleep 0.25; done
  if timeout 180 node "$f" > "/tmp/prove/$n.log" 2>&1; then ok=$((ok+1)); echo "OK      $n";
  else ko=$((ko+1)); falliti="$falliti $n"; echo "FALLITO $n"; grep -m5 "^FAIL\|Error" "/tmp/prove/$n.log" | cut -c1-200 | sed 's/^/        /'; fi
done
pkill -f "test/banc[o].js" 2>/dev/null
echo "----"; echo "$ok superate, $ko fallite${falliti:+:$falliti}  (dettagli in /tmp/prove/)"
[ $ko -eq 0 ]
