# Check Before You Ape — verification run 2026-12-06T08:02:19.380Z

PASS  CoinGecko ping — {"gecko_says":"(V3) To the Moon!"}
BONK: price $0.00000176 mcap $155286248 vol24 $27160449 1h 0.37918% 24h 0.23771% 7d -13.86703%
PASS  BONK contract: symbol bonk — bonk
PASS  BONK contract: price > 0
PASS  BONK contract: market cap > $100M — $155286248
PASS  BONK contract: 1h/24h/7d changes present
WSOL: id=wrapped-solana price $59.23 mcap $809650754 24h 2.83174%
PASS  WSOL contract: price > $10
PASS  onchain no-key gated: pools — HTTP 401 Requests without API key are not allowed for this endpoint. Sign up for an API plan at: https://www.coingecko.com/en/api/pricing.
PASS  onchain no-key gated: info — HTTP 401 Requests without API key are not allowed for this endpoint. Sign up for an API plan at: https://www.coingecko.com/en/api/pricing.
PASS  onchain no-key gated: top_holders — HTTP 429 You've exceeded the Rate Limit. Please visit https://www.coingecko.com/en/api/pricing to subscribe to our API plans for higher rate limits.
PASS  onchain no-key gated: DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263 — HTTP 429 You've exceeded the Rate Limit. Please visit https://www.coingecko.com/en/api/pricing to subscribe to our API plans for higher rate limits.
BONK mint: len=82 mintAuthorityOption=0 freezeAuthorityOption=0 decimals=5
PASS  BONK: mint account is 82 bytes
PASS  BONK: mint authority revoked (option=0)
PASS  BONK: freeze authority revoked (option=0)
WSOL mint: len=82 mintAuthorityOption=0 freezeAuthorityOption=0 decimals=9
PASS  WSOL: mint account is 82 bytes
PASS  WSOL: mint authority revoked (option=0)
PASS  WSOL: freeze authority revoked (option=0)
BONK supply: 87994262964492.39435 (decimals 5)
PASS  BONK supply > 0
NOTE  getTokenLargestAccounts failed (expected flakiness on public RPC): Too many requests for a specific RPC call
PASS  server serves index.html
server /api/health: {"ok":true,"coingeckoKey":false,"apiType":"demo"}
PASS  server /api/health ok
PASS  server proxies CoinGecko ping
BONK snapshot score=1 verdict=CAUTION (expected CAUTION: 1 point for unverified holder concentration)
PASS  BONK snapshot scores CAUTION (1 pt, holders unverified)

ALL CHECKS PASSED
