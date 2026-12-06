# Check Before You Ape — pre-swap token check for newcomers

**Track:** Long Tail: Consumer Apps with CoinGecko Data (Superteam Earn / CoinGecko API Hackathon, 1–15 Dec 2026)
**Lens:** could someone new to crypto use it without help?

## What it does

Paste a Solana token address, press **CHECK**, get a verdict in plain words:

- **✓ SAFE TO LOOK** — no obvious red flag found in the data we could check
- **⚠ CAUTION** — 1–2 yellow flags, or something important could not be verified
- **⛔ HIGH RISK** — 3+ red flags; for a newcomer, the safest move is to skip

Each verdict comes with 3–5 bullet reasons a newcomer can understand (🔴 red flag / 🟡 caution / 🟢 good sign), plus the numbers behind it, each with a one-line plain-language explanation of what the number means. No jargon without an explanation.

What is checked:

| Check | What it means for a newcomer |
|---|---|
| Liquidity & top pools | Can you sell without the price crashing? |
| Pool age | Is this brand new with no track record? |
| Mint authority | Can someone print new tokens out of thin air? |
| Freeze authority | Can someone freeze your tokens so you can't sell? |
| Top 10 holder share | Can a few wallets crash the price by selling? |
| Price change 1h / 24h / 7d | Is it already crashing? |
| Sell pressure (24h buys vs sells) | Are sellers outnumbering buyers right now? |

Language toggle **EN / ID** (English default). Wallet connect is optional and read-only — we never ask for a signature or a transaction.

## CoinGecko API role (core to the product)

CoinGecko data is the core of every verdict — nothing is invented:

- `GET /onchain/networks/solana/tokens/{address}/pools` — top pools, DEX, liquidity in USD, pool creation date, 24h buy/sell transactions
- `GET /onchain/networks/solana/tokens/{address}/info` — token name / symbol
- `GET /onchain/networks/solana/tokens/{address}/top_holders` — holder concentration (top 10 share)
- `GET /onchain/simple/networks/solana/token_price/{address}` — price, market cap, 24h volume/change
- `GET /coins/solana/contract/{address}` — keyless fallback: price, market cap, volume, 1h/24h/7d change, supply

**Important finding (verified 6 Dec 2026):** CoinGecko's `/onchain/*` endpoints now return **401 without an API key** — even on the public API. The app handles this honestly: without a key it uses the keyless contract endpoint + Solana RPC directly, and clearly labels pool/holder fields it could not check ("needs CoinGecko API key"). With a key (below) the full onchain data unlocks. The verdict rules score "could not verify" as a caution point instead of pretending the data is fine.

Data: [CoinGecko API](https://www.coingecko.com/en/api). Attribution is shown in the app footer and in the Sources panel of every result.

## Solana use

- **Onchain data throughout:** SPL mint account parsed directly from Solana RPC (`getAccountInfo`) to read mint authority and freeze authority — this is not available from CoinGecko, it comes from the chain itself. Plus `getTokenSupply` and `getTokenLargestAccounts` for supply and holder concentration.
- **Wallet connect (read-only):** Phantom / Solflare / any `window.solana` wallet via the standard wallet-adapter provider interface. Connect shows the address and SOL balance (`getBalance`). No signing, no transactions, ever. Connecting is optional.

## How to run locally

No build step, no dependencies to install (Node only needed for the optional server).

**Option A — just open it:**

```bash
open index.html   # or double-click it in your file manager
```

**Option B — recommended, with the CoinGecko proxy (keeps your key server-side):**

```bash
node server.js
# → http://localhost:8080

# With a CoinGecko API key (Analyst/Demo or Pro — claim by 12 Dec 2026):
COINGECKO_API_KEY=your_key_here COINGECKO_API_TYPE=demo node server.js
# COINGECKO_API_TYPE=pro for a Pro key (pro-api.coingecko.com)
```

**Option C — key in the browser (demo only):**

```bash
cp config.example.js config.js
# edit config.js, set apiKey + type ('demo' or 'pro')
# config.js is gitignored — never commit a real key
```

Then open the app and press CHECK (it auto-checks BONK on load).

## Example tokens to try

| Token | Address |
|---|---|
| **BONK** (default) | `DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263` |
| **Wrapped SOL** | `So11111111111111111111111111111111111111112` |
| **USDC** | `EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v` |

## Verified live data (6 Dec 2026, ~07:58 UTC)

See `TEST-LOG.md` for the full log. Highlights, all fetched live from this VM:

- **BONK** — price $0.00000177, market cap $155.5M, 24h volume $27.2M, 1h +0.72%, 24h +0.32%, 7d −14.13%; mint authority **revoked**, freeze authority **revoked** (Solana RPC, mint account parsed byte-by-byte); supply 87,994,262,969,492.39.
- **Wrapped SOL** — price $59.07–59.11, market cap ~$35.0B, 24h +2.45%, 24h volume ~$6.5B.
- **Onchain endpoints without a key:** HTTP 401 `Requests without API key are not allowed for this endpoint` — verified for pools, info, top_holders, token_price, and `/onchain/networks`.
- **Solana RPC `getTokenLargestAccounts`:** intermittently HTTP 429 (rate-limited) on the public RPC — the app retries once and labels the field unavailable instead of failing the whole check.

Scoring the verified BONK snapshot gives **CAUTION** (1 point: holder concentration could not be verified — mint/freeze revoked and large market cap are green, but the unverified holder share is a yellow flag) — exactly the behaviour the UI shows.

## Design

Newcomer-first: one huge input, one button, one big verdict. Dark charcoal + amber, fierce/clean look, **no purple**. Every metric has a plain-language "what this means" line.

## What is NOT in this build (honest gaps)

- No CoinGecko API key was available at build time (Analyst claim form is due 12 Dec, needs the Superteam Earn profile) — so full onchain pool/holder data is **not yet verified live with a key**. The code paths for it are written and the 401 handling is verified; they need one run with a real key before submission.
- `getTokenLargestAccounts` on the public Solana RPC is rate-limit flaky; a dedicated RPC or the CoinGecko top_holders endpoint (with key) is the fix.
- No demo video yet (max 3 min, required for submission) and no GitHub repo / Superteam submission — local build only, per task scope.
- This is not financial advice. A "safe to look" verdict means no obvious red flag was found, not that the price will go up.

## Files

- `index.html` — UI (one input, one button, big verdict, EN/ID toggle)
- `styles.css` — dark + amber theme, no purple
- `app.js` — all logic: CoinGecko + Solana RPC, scoring, wallet connect, i18n
- `sample-data.js` — labelled cached BONK snapshot, shown only if every live call fails
- `config.example.js` — copy to `config.js` for a browser-side key (gitignored)
- `server.js` — Node static server + `/api/coingecko` proxy (key stays server-side)
- `TEST-LOG.md` — verification log with real numbers
