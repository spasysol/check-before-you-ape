/* Copy this file to config.js and fill in your key to unlock CoinGecko onchain
 * endpoints (pools, top holders, token price). Without a key the app still works
 * via CoinGecko keyless endpoints + Solana RPC — see README.
 * NEVER commit config.js with a real key. It is gitignored.
 * type: 'demo' for a CoinGecko Demo/Analyst key (api.coingecko.com,
 * header x-cg-demo-api-key), 'pro' for a Pro key (pro-api.coingecko.com,
 * header x-cg-pro-api-key).
 * Preferred: run `node server.js` with COINGECKO_API_KEY set instead — the key
 * then stays on the server and is never shipped to the browser. */
window.CG_CONFIG = {
  apiKey: '',
  type: 'demo'
};
