/* Check Before You Ape — consumer pre-swap check.
 * Data sources (all live, nothing invented):
 *  CoinGecko API (core): onchain pools / info / top_holders / token_price
 *    — these endpoints REQUIRE an API key as of Dec 2026 (401 without one).
 *    With a key (config.js or server proxy via COINGECKO_API_KEY) they are used.
 *    Without a key the app falls back to CoinGecko keyless endpoints:
 *    /coins/solana/contract/{address} (price, market cap, volume, 1h/24h/7d change)
 *  Solana RPC (public mainnet-beta): getAccountInfo (mint/freeze authority),
 *    getTokenSupply, getTokenLargestAccounts, getBalance (wallet, read-only).
 *  If every live call fails, a clearly-labelled cached sample is shown.
 */
(function () {
  'use strict';

  var SOLANA_RPC = 'https://api.mainnet-beta.solana.com';
  var CG_PUBLIC = 'https://api.coingecko.com/api/v3';
  var $ = function (id) { return document.getElementById(id); };

  /* ---------------- i18n: English default, Indonesian toggle ---------------- */
  var I18N = {
    en: {
      heroTitle: 'Before you swap, check the token.',
      heroSub: 'Paste a Solana token address. We check liquidity, who controls the token, who holds most of it, and how the price moved — then tell you in plain words.',
      walletLine: 'Wallet not connected. Connecting is optional and read-only — we never ask you to sign or send anything.',
      inputLabel: 'Solana token address',
      tryLabel: 'Try:',
      disclaimer: 'This is not financial advice. A “safe to look” verdict does not mean the price will go up — it only means we found no obvious red flag in the data above. Always do your own research.',
      mPrice: 'Price & market', mPricePlain: 'Price is what one token costs right now. Market cap is price × all tokens in circulation — a rough size of the project.',
      mLiquidity: 'Liquidity & pools', mLiquidityPlain: 'Liquidity is the money sitting in trading pools. Low liquidity means your swap can move the price a lot, and you may not be able to sell easily.',
      mControl: 'Who controls the token?', mControlPlain: 'Mint authority = someone can create new tokens out of thin air. Freeze authority = someone can freeze your tokens so you cannot move them. Both should ideally be switched off (“revoked”).',
      mHolders: 'Who holds it?', mHoldersPlain: 'If a few wallets hold most of the supply, they can crash the price by selling. We show the share of the top 10 holders when the data is available.',
      mPressure: 'Recent moves & sell pressure', mPressurePlain: 'Sell pressure is estimated from buy/sell trades in the last 24h when CoinGecko onchain data is available. Without an API key we estimate it from the price change and trading volume instead — and we say so.',
      mSources: 'Sources', mSourcesPlain: 'Every number above comes from one of these sources — nothing is invented.',
      howTitle: 'How the verdict works',
      how1: 'HIGH RISK — 3 or more red flags (e.g. mint authority still on, top 10 hold over half the supply, tiny liquidity).',
      how2: 'CAUTION — 1–2 yellow flags, or we could not verify something important.',
      how3: 'SAFE TO LOOK — no red flag found in the data we could check. Still not a promise the price goes up.',
      howNote: 'CoinGecko onchain endpoints (pools, top holders) require an API key as of Dec 2026 — without a key the app uses CoinGecko’s keyless contract endpoint + Solana RPC directly, and clearly labels anything it could not check. Add a key (see README) to unlock full pool and holder data.',
      checking: 'Checking… asking CoinGecko and Solana…',
      invalid: 'That does not look like a Solana token address. It should be 32–44 letters/numbers (base58, no 0, O, I or l).',
      liveOk: 'Live data — checked just now.',
      sample: 'SAMPLE DATA — live check failed, showing a cached example. Do not trade on this.',
      onchainLocked: 'CoinGecko onchain data needs an API key — pool/holder details below come from Solana RPC instead.',
      walletConnected: 'Wallet connected (read-only)',
      walletMissing: 'No Solana wallet found in this browser. Install Phantom or Solflare to connect — it is optional.',
      walletBalance: 'SOL balance'
    },
    id: {
      heroTitle: 'Sebelum swap, cek dulu tokennya.',
      heroSub: 'Tempel alamat token Solana. Kami cek likuiditas, siapa yang mengendalikan token, siapa pemegang terbesarnya, dan bagaimana harga bergerak — lalu dijelaskan dengan bahasa sederhana.',
      walletLine: 'Wallet belum terhubung. Menghubungkan wallet itu opsional dan hanya baca saja — kami tidak pernah meminta kamu menandatangani atau mengirim apa pun.',
      inputLabel: 'Alamat token Solana',
      tryLabel: 'Coba:',
      disclaimer: 'Ini bukan saran keuangan. “Aman untuk dilihat” bukan berarti harga akan naik — hanya berarti kami tidak menemukan tanda bahaya yang jelas dari data di atas. Selalu riset sendiri.',
      mPrice: 'Harga & pasar', mPricePlain: 'Harga adalah biaya satu token saat ini. Market cap adalah harga × semua token yang beredar — gambaran kasar ukuran proyek.',
      mLiquidity: 'Likuiditas & pool', mLiquidityPlain: 'Likuiditas adalah uang yang ada di pool perdagangan. Likuiditas rendah berarti swap kamu bisa menggerakkan harga jauh, dan kamu mungkin sulit menjual.',
      mControl: 'Siapa yang mengendalikan token?', mControlPlain: 'Mint authority = seseorang bisa mencetak token baru dari nol. Freeze authority = seseorang bisa membekukan tokenmu sehingga tidak bisa dipindah. Idealnya keduanya sudah dimatikan (“revoked”).',
      mHolders: 'Siapa pemegangnya?', mHoldersPlain: 'Kalau sedikit wallet memegang sebagian besar pasokan, mereka bisa menjatuhkan harga dengan menjual. Kami tampilkan bagian 10 pemegang terbesar kalau datanya tersedia.',
      mPressure: 'Pergerakan & tekanan jual', mPressurePlain: 'Tekanan jual diperkirakan dari transaksi beli/jual 24 jam terakhir bila data onchain CoinGecko tersedia. Tanpa API key kami memperkirakannya dari perubahan harga dan volume — dan kami katakan begitu.',
      mSources: 'Sumber', mSourcesPlain: 'Setiap angka di atas berasal dari salah satu sumber ini — tidak ada yang dikarang.',
      howTitle: 'Cara kerja verdict',
      how1: 'HIGH RISK (RISIKO TINGGI) — 3 atau lebih tanda bahaya (mis. mint authority masih aktif, 10 pemegang teratas menguasai lebih dari setengah pasokan, likuiditas sangat kecil).',
      how2: 'CAUTION (HATI-HATI) — 1–2 tanda kuning, atau ada hal penting yang tidak bisa kami verifikasi.',
      how3: 'SAFE TO LOOK (AMAN DILIHAT) — tidak ada tanda bahaya dari data yang bisa kami cek. Tetap bukan janji harga akan naik.',
      howNote: 'Endpoint onchain CoinGecko (pool, pemegang teratas) butuh API key sejak Des 2026 — tanpa key, aplikasi memakai endpoint contract CoinGecko yang gratis + Solana RPC langsung, dan menandai jelas apa pun yang tidak bisa dicek. Tambahkan key (lihat README) untuk membuka data pool dan holder lengkap.',
      checking: 'Mengecek… bertanya ke CoinGecko dan Solana…',
      invalid: 'Itu bukan alamat token Solana. Harusnya 32–44 huruf/angka (base58, tanpa 0, O, I atau l).',
      liveOk: 'Data live — baru saja dicek.',
      sample: 'DATA CONTOH — pengecekan live gagal, menampilkan contoh yang tersimpan. Jangan trading berdasarkan ini.',
      onchainLocked: 'Data onchain CoinGecko butuh API key — detail pool/holder di bawah berasal dari Solana RPC.',
      walletConnected: 'Wallet terhubung (hanya baca)',
      walletMissing: 'Tidak ada wallet Solana di browser ini. Pasang Phantom atau Solflare untuk terhubung — ini opsional.',
      walletBalance: 'Saldo SOL'
    }
  };
  var lang = 'en';
  function t(key) { return (I18N[lang] && I18N[lang][key]) || I18N.en[key] || key; }
  function applyLang() {
    document.querySelectorAll('[data-i18n]').forEach(function (el) {
      var k = el.getAttribute('data-i18n');
      if (I18N[lang][k]) el.textContent = I18N[lang][k];
    });
    document.documentElement.lang = lang;
    $('langToggle').textContent = lang === 'en' ? 'ID / EN' : 'EN / ID';
  }

  /* ---------------- helpers ---------------- */
  function fmtUsd(n) {
    if (n == null || isNaN(n)) return '—';
    if (Math.abs(n) >= 1e9) return '$' + (n / 1e9).toFixed(2) + 'B';
    if (Math.abs(n) >= 1e6) return '$' + (n / 1e6).toFixed(2) + 'M';
    if (Math.abs(n) >= 1e3) return '$' + (n / 1e3).toFixed(2) + 'K';
    if (Math.abs(n) >= 1) return '$' + n.toFixed(2);
    return '$' + n.toPrecision(3);
  }
  function fmtPct(n) {
    if (n == null || isNaN(n)) return '—';
    return (n >= 0 ? '+' : '') + n.toFixed(2) + '%';
  }
  function fmtNum(n) {
    if (n == null || isNaN(n)) return '—';
    return Number(n).toLocaleString('en-US');
  }
  function timeAgo(iso) {
    if (!iso) return '—';
    var s = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
    if (s < 3600) return Math.floor(s / 60) + ' min ago';
    if (s < 86400) return Math.floor(s / 3600) + ' h ago';
    return Math.floor(s / 86400) + ' days ago';
  }
  function isValidAddress(a) {
    return /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(a || '');
  }
  function shortAddr(a) { return a ? a.slice(0, 4) + '…' + a.slice(-4) : '—'; }

  /* Base58 encode (for mint/freeze authority pubkeys) — no dependency. */
  var B58 = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
  function bs58Encode(bytes) {
    var digits = [0];
    for (var i = 0; i < bytes.length; i++) {
      var carry = bytes[i];
      for (var j = 0; j < digits.length; j++) { carry += digits[j] << 8; digits[j] = carry % 58; carry = (carry / 58) | 0; }
      while (carry > 0) { digits.push(carry % 58); carry = (carry / 58) | 0; }
    }
    var out = '';
    for (var k = 0; k < bytes.length && bytes[k] === 0; k++) out += '1';
    for (var m = digits.length - 1; m >= 0; m--) out += B58[digits[m]];
    return out;
  }

  /* ---------------- CoinGecko access ----------------
   * Priority: (1) same-origin server proxy /api/coingecko (server.js, uses
   * COINGECKO_API_KEY env) — detected once; (2) window.CG_CONFIG.apiKey from
   * config.js (demo or pro); (3) public api.coingecko.com with no key.
   * Onchain endpoints return 401 without a key — that is handled, not hidden. */
  var proxyOk = null;
  function cgConfig() {
    var c = window.CG_CONFIG || {};
    return { apiKey: c.apiKey || '', type: c.type || 'demo' };
  }
  async function detectProxy() {
    if (proxyOk !== null) return proxyOk;
    proxyOk = false;
    if (window.location.protocol === 'file:') return false;
    try {
      var r = await fetch('/api/health', { signal: AbortSignal.timeout(1500) });
      proxyOk = r.ok;
    } catch (e) { proxyOk = false; }
    return proxyOk;
  }
  async function cgFetch(path) {
    var cfg = cgConfig();
    var useProxy = await detectProxy();
    var url, headers = { 'Accept': 'application/json' };
    if (useProxy) {
      url = '/api/coingecko' + path;
    } else if (cfg.apiKey) {
      url = (cfg.type === 'pro' ? 'https://pro-api.coingecko.com/api/v3' : CG_PUBLIC) + path;
      headers[cfg.type === 'pro' ? 'x-cg-pro-api-key' : 'x-cg-demo-api-key'] = cfg.apiKey;
    } else {
      url = CG_PUBLIC + path;
    }
    var res = await fetch(url, { headers: headers, signal: AbortSignal.timeout(15000) });
    var body = await res.json().catch(function () { return {}; });
    if (!res.ok) {
      var err = new Error('CoinGecko ' + res.status);
      err.status = res.status; err.body = body;
      throw err;
    }
    return body;
  }

  /* ---------------- Solana RPC ---------------- */
  async function solRpc(method, params, retries) {
    var lastErr;
    for (var attempt = 0; attempt <= (retries || 0); attempt++) {
      try {
        var res = await fetch(SOLANA_RPC, {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: method, params: params }),
          signal: AbortSignal.timeout(15000)
        });
        var body = await res.json();
        if (body.error) throw new Error('Solana RPC: ' + body.error.message);
        return body.result;
      } catch (e) {
        lastErr = e;
        if (attempt < (retries || 0)) await new Promise(function (r) { setTimeout(r, 2500); });
      }
    }
    throw lastErr;
  }

  /* Parse SPL mint account (82 bytes): mintAuthority @0-35, freezeAuthority @46-81. */
  function parseMint(base64data) {
    var bin = atob(base64data);
    var bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    if (bytes.length < 82) return null;
    var mintOpt = bytes[0] | (bytes[1] << 8) | (bytes[2] << 16) | (bytes[3] << 24);
    var freezeOpt = bytes[46] | (bytes[47] << 8) | (bytes[48] << 16) | (bytes[49] << 24);
    return {
      mintAuthority: mintOpt ? bs58Encode(bytes.slice(4, 36)) : null,
      freezeAuthority: freezeOpt ? bs58Encode(bytes.slice(50, 82)) : null,
      decimals: bytes[44]
    };
  }

  /* ---------------- verdict scoring (transparent rules) ---------------- */
  function scoreToken(d) {
    var reasons = []; var score = 0;
    var en = lang === 'en';
    function add(points, text) { score += points; reasons.push({ points: points, text: text }); }

    if (d.mintAuthority) add(2, en ? 'Mint authority is still ON — someone can create new tokens at any time. That can dilute your holding to almost nothing.'
      : 'Mint authority masih AKTIF — seseorang bisa mencetak token baru kapan saja. Itu bisa mengencerkan tokenmu sampai hampir tidak berharga.');
    else if (d.mintChecked) add(0, en ? 'Mint authority is switched off (revoked) — no one can print new tokens.'
      : 'Mint authority sudah dimatikan (revoked) — tidak ada yang bisa mencetak token baru.');
    else add(1, en ? 'We could not check mint authority — treat this as unverified.'
      : 'Kami tidak bisa mengecek mint authority — anggap ini belum terverifikasi.');

    if (d.freezeAuthority) add(2, en ? 'Freeze authority is still ON — someone can freeze your tokens so you cannot sell or move them.'
      : 'Freeze authority masih AKTIF — seseorang bisa membekukan tokenmu sehingga kamu tidak bisa menjual atau memindahkannya.');
    else if (d.mintChecked) add(0, en ? 'Freeze authority is switched off — no one can freeze your tokens.'
      : 'Freeze authority sudah dimatikan — tidak ada yang bisa membekukan tokenmu.');

    if (d.top10Share != null) {
      if (d.top10Share > 50) add(2, en ? 'Top 10 holders own ' + d.top10Share.toFixed(1) + '% of all tokens — a few wallets can crash the price by selling.'
        : '10 pemegang terbesar menguasai ' + d.top10Share.toFixed(1) + '% dari semua token — sedikit wallet bisa menjatuhkan harga dengan menjual.');
      else if (d.top10Share > 30) add(1, en ? 'Top 10 holders own ' + d.top10Share.toFixed(1) + '% — quite concentrated, watch for big sells.'
        : '10 pemegang terbesar menguasai ' + d.top10Share.toFixed(1) + '% — cukup terkonsentrasi, waspada penjualan besar.');
      else add(0, en ? 'Top 10 holders own ' + d.top10Share.toFixed(1) + '% — reasonably spread out.'
        : '10 pemegang terbesar menguasai ' + d.top10Share.toFixed(1) + '% — cukup tersebar.');
    } else {
      add(1, en ? 'Holder concentration could not be checked (data unavailable) — we cannot rule out a few big wallets.'
        : 'Konsentrasi pemegang tidak bisa dicek (data tidak tersedia) — kami tidak bisa memastikan tidak ada wallet besar.');
    }

    if (d.liquidityUsd != null) {
      if (d.liquidityUsd < 10000) add(2, en ? 'Liquidity is only ' + fmtUsd(d.liquidityUsd) + ' — very thin. You may not be able to sell, or the price may swing wildly.'
        : 'Likuiditas hanya ' + fmtUsd(d.liquidityUsd) + ' — sangat tipis. Kamu mungkin sulit menjual, atau harga bisa bergerak liar.');
      else if (d.liquidityUsd < 100000) add(1, en ? 'Liquidity is ' + fmtUsd(d.liquidityUsd) + ' — low. Expect big price swings on larger swaps.'
        : 'Likuiditas ' + fmtUsd(d.liquidityUsd) + ' — rendah. Siap-siap harga bergerak besar saat swap besar.');
      else add(0, en ? 'Liquidity is ' + fmtUsd(d.liquidityUsd) + ' — enough for normal-sized swaps.'
        : 'Likuiditas ' + fmtUsd(d.liquidityUsd) + ' — cukup untuk swap ukuran normal.');
    } else if (d.marketCap != null && d.marketCap < 100000) {
      add(2, en ? 'Market cap is only ' + fmtUsd(d.marketCap) + ' — a very small token, high risk of big losses.'
        : 'Market cap hanya ' + fmtUsd(d.marketCap) + ' — token sangat kecil, risiko kerugian besar tinggi.');
    } else if (d.marketCap != null) {
      add(0, en ? 'Market cap is ' + fmtUsd(d.marketCap) + ' — a real-sized market, not a micro token.'
        : 'Market cap ' + fmtUsd(d.marketCap) + ' — ukuran pasar yang nyata, bukan token mikro.');
    } else {
      add(1, en ? 'No market / liquidity data found — this token may be brand new or not listed anywhere yet.'
        : 'Tidak ditemukan data pasar / likuiditas — token ini mungkin sangat baru atau belum terdaftar di mana pun.');
    }

    if (d.chg24h != null && d.chg24h <= -30) add(1, en ? 'Price fell ' + Math.abs(d.chg24h).toFixed(1) + '% in the last 24 hours — heavy selling is happening.'
      : 'Harga turun ' + Math.abs(d.chg24h).toFixed(1) + '% dalam 24 jam terakhir — penjualan besar sedang terjadi.');
    else if (d.chg24h != null && d.chg24h <= -15) add(1, en ? 'Price fell ' + Math.abs(d.chg24h).toFixed(1) + '% in the last 24 hours — momentum is down.'
      : 'Harga turun ' + Math.abs(d.chg24h).toFixed(1) + '% dalam 24 jam terakhir — momentum sedang turun.');

    if (d.poolAgeDays != null && d.poolAgeDays < 7) add(1, en ? 'The main pool is only ' + d.poolAgeDays.toFixed(1) + ' days old — very new, no track record yet.'
      : 'Pool utamanya baru ' + d.poolAgeDays.toFixed(1) + ' hari — sangat baru, belum ada rekam jejak.');
    if (d.sellPressure === 'high') add(1, en ? 'Sell pressure in the last 24h is high — sellers outnumber buyers in recent trades.'
      : 'Tekanan jual 24 jam terakhir tinggi — penjual lebih banyak dari pembeli dalam transaksi terakhir.');

    var verdict = score >= 3 ? 'high' : (score >= 1 ? 'caution' : 'safe');
    return { score: score, reasons: reasons, verdict: verdict };
  }

  /* ---------------- render ---------------- */
  function dl(el, rows) {
    el.innerHTML = rows.map(function (r) {
      return '<dt>' + r[0] + '</dt><dd>' + r[1] + '</dd>';
    }).join('');
  }
  function render(d, meta) {
    var verdictBox = $('verdictBox');
    verdictBox.className = 'verdict ' + d.verdict;
    var labels = {
      safe: { en: '✓ SAFE TO LOOK', id: '✓ AMAN DILIHAT' },
      caution: { en: '⚠ CAUTION', id: '⚠ HATI-HATI' },
      high: { en: '⛔ HIGH RISK', id: '⛔ RISIKO TINGGI' }
    };
    $('verdictLabel').textContent = labels[d.verdict][lang] || labels[d.verdict].en;
    $('verdictWhy').textContent = d.verdict === 'safe'
      ? (lang === 'en' ? 'No obvious red flag in the data we could check. Still do your own research before swapping.'
        : 'Tidak ada tanda bahaya yang jelas dari data yang bisa kami cek. Tetap riset sendiri sebelum swap.')
      : d.verdict === 'caution'
        ? (lang === 'en' ? 'Something here needs a second look before you swap any real money.'
          : 'Ada hal di sini yang perlu dicek ulang sebelum kamu swap dengan uang asli.')
        : (lang === 'en' ? 'Several red flags. For a newcomer, the safest move is to skip this token.'
          : 'Beberapa tanda bahaya. Untuk pemula, langkah paling aman adalah melewatkan token ini.');
    $('reasonsList').innerHTML = d.reasons.map(function (r) {
      return '<li>' + (r.points >= 2 ? '🔴 ' : r.points === 1 ? '🟡 ' : '🟢 ') + r.text + '</li>';
    }).join('');

    dl($('priceList'), [
      ['Token', (d.name || '—') + ' <small>(' + (d.symbol || '?').toUpperCase() + ')</small>'],
      ['Price', fmtUsd(d.priceUsd) + (d.priceUsd != null ? ' <small>USD</small>' : '')],
      ['Market cap', fmtUsd(d.marketCap)],
      ['24h volume', fmtUsd(d.vol24h)],
      ['Change 1h / 24h / 7d', fmtPct(d.chg1h) + ' / ' + fmtPct(d.chg24h) + ' / ' + fmtPct(d.chg7d)],
      ['Total supply', fmtNum(d.totalSupply)]
    ]);
    dl($('poolList'), [
      ['Top pool', d.topPool ? d.topPool + ' <small>(' + (d.topDex || '') + ')</small>' : '—'],
      ['Pool liquidity', d.liquidityUsd != null ? fmtUsd(d.liquidityUsd) : '— <small>(needs CoinGecko API key)</small>'],
      ['Pool age', d.poolAgeDays != null ? d.poolAgeDays.toFixed(1) + ' days' : '— <small>(needs CoinGecko API key)</small>'],
      ['Pools found', d.poolCount != null ? String(d.poolCount) : '— <small>(needs CoinGecko API key)</small>']
    ]);
    dl($('controlList'), [
      ['Mint authority', d.mintChecked ? (d.mintAuthority ? '⚠ STILL ON — ' + shortAddr(d.mintAuthority) : '✓ Revoked (off)') : '— <small>could not check</small>'],
      ['Freeze authority', d.mintChecked ? (d.freezeAuthority ? '⚠ STILL ON — ' + shortAddr(d.freezeAuthority) : '✓ Revoked (off)') : '— <small>could not check</small>'],
      ['Decimals', d.decimals != null ? String(d.decimals) : '—']
    ]);
    dl($('holderList'), [
      ['Top 10 share', d.top10Share != null ? d.top10Share.toFixed(1) + '% <small>of supply</small>' : '— <small>(unavailable — RPC rate-limited or needs API key)</small>'],
      ['Largest holder', d.largestHolder ? shortAddr(d.largestHolder.address) + ' — ' + d.largestHolder.pct.toFixed(2) + '%' : '—'],
      ['Holders counted', d.holderCount != null ? String(d.holderCount) : '—']
    ]);
    dl($('pressureList'), [
      ['Sell pressure (24h)', d.sellPressure ? d.sellPressure.toUpperCase() + ' <small>' + (d.sellPressureNote || '') + '</small>' : '—'],
      ['Buys / sells (24h)', d.buys24h != null ? d.buys24h + ' buys / ' + d.sells24h + ' sells' : '— <small>(needs CoinGecko API key)</small>'],
      ['Price change 24h', fmtPct(d.chg24h)]
    ]);
    dl($('sourceList'), [
      ['CoinGecko API', meta.cgMode],
      ['Solana RPC', meta.solMode],
      ['Checked at', new Date().toLocaleString()],
      ['Token', '<small>' + d.address + '</small>']
    ]);
    $('result').hidden = false;
  }

  /* ---------------- main check ---------------- */
  async function checkToken(address) {
    var status = $('statusLine');
    status.className = 'status'; status.textContent = t('checking');
    $('sampleBanner').hidden = true;
    $('result').hidden = true;
    var d = { address: address, mintChecked: false, sellPressure: null };
    var meta = { cgMode: 'public api.coingecko.com (no key)', solMode: 'api.mainnet-beta.solana.com' };
    var onchainLocked = false;

    // 1) CoinGecko onchain — full detail, only with an API key.
    try {
      var pools = await cgFetch('/onchain/networks/solana/tokens/' + address + '/pools?page=1');
      var list = (pools && pools.data) || [];
      d.poolCount = list.length;
      if (list.length) {
        var top = list[0];
        d.topPool = (top.attributes && top.attributes.name) || (top.id || '');
        d.topDex = (top.relationships && top.relationships.dex && top.relationships.dex.data && top.relationships.dex.data.id) || '';
        var liq = top.attributes && top.attributes.reserve_in_usd;
        d.liquidityUsd = liq != null ? Number(liq) : null;
        var created = top.attributes && top.attributes.pool_created_at;
        if (created) d.poolAgeDays = (Date.now() - new Date(created).getTime()) / 86400000;
        var tx = top.attributes && top.attributes.transactions && top.attributes.transactions.h24;
        if (tx) {
          d.buys24h = tx.buys; d.sells24h = tx.sells;
          var total = (tx.buys || 0) + (tx.sells || 0);
          if (total > 0) {
            var sellShare = tx.sells / total;
            d.sellPressure = sellShare > 0.6 ? 'high' : sellShare > 0.5 ? 'moderate' : 'low';
            d.sellPressureNote = 'from ' + total + ' trades, CoinGecko onchain';
          }
        }
        // Price from the top pool if contract endpoint has nothing.
        if (top.attributes && top.attributes.base_token_price_usd) d.priceUsd = Number(top.attributes.base_token_price_usd);
      }
      try {
        var info = await cgFetch('/onchain/networks/solana/tokens/' + address + '/info');
        var attrs = (info && info.data && info.data.attributes) || {};
        if (attrs.name) d.name = attrs.name;
        if (attrs.symbol) d.symbol = attrs.symbol;
      } catch (e) { /* info is optional */ }
      try {
        var holders = await cgFetch('/onchain/networks/solana/tokens/' + address + '/top_holders');
        var h = (holders && holders.data && holders.data.attributes && holders.data.attributes.top_holders) || [];
        if (h.length) {
          d.holderCount = h.length;
          d.top10Share = h.slice(0, 10).reduce(function (s, x) { return s + Number(x.percentage || 0); }, 0);
          d.largestHolder = { address: h[0].address, pct: Number(h[0].percentage || 0) };
        }
      } catch (e) { /* holders optional */ }
      try {
        var px = await cgFetch('/onchain/simple/networks/solana/token_price/' + address + '?include_24hr_vol=true&include_24hr_price_change=true&include_market_cap=true');
        var row = px && px[address.toLowerCase()];
        if (row) {
          if (row.usd != null) d.priceUsd = row.usd;
          if (row.usd_market_cap != null) d.marketCap = row.usd_market_cap;
          if (row.usd_24h_vol != null) d.vol24h = row.usd_24h_vol;
          if (row.usd_24h_change != null) d.chg24h = row.usd_24h_change;
        }
      } catch (e) { /* price optional */ }
      meta.cgMode = 'CoinGecko onchain API (with API key)';
    } catch (e) {
      if (e && e.status === 401) onchainLocked = true;
      // Without a key, onchain is unavailable — fall through to keyless endpoints.
    }

    // 2) CoinGecko keyless contract endpoint — works without a key.
    try {
      var c = await cgFetch('/coins/solana/contract/' + address);
      d.name = d.name || c.name; d.symbol = d.symbol || c.symbol;
      var md = c.market_data || {};
      if (md.current_price && md.current_price.usd != null) d.priceUsd = md.current_price.usd;
      if (md.market_cap && md.market_cap.usd != null) d.marketCap = md.market_cap.usd;
      if (md.total_volume && md.total_volume.usd != null) d.vol24h = md.total_volume.usd;
      if (md.price_change_percentage_1h_in_currency) d.chg1h = md.price_change_percentage_1h_in_currency.usd;
      if (md.price_change_percentage_24h_in_currency) d.chg24h = md.price_change_percentage_24h_in_currency.usd;
      if (md.price_change_percentage_7d_in_currency) d.chg7d = md.price_change_percentage_7d_in_currency.usd;
      if (md.total_supply != null) d.totalSupply = md.total_supply;
      meta.cgMode += ' + /coins/solana/contract (keyless)';
    } catch (e) {
      // Unknown / unlisted token: no CoinGecko contract page. Keep going with Solana RPC.
      if (d.priceUsd == null && d.marketCap == null && d.poolCount == null) {
        // Nothing at all from CoinGecko — still try Solana RPC below; if that fails too, sample fallback.
      }
    }

    // 3) Solana RPC — mint/freeze authority + supply + largest accounts (real onchain).
    try {
      var acc = await solRpc('getAccountInfo', [address, { encoding: 'base64' }], 1);
      if (acc && acc.value && acc.value.data) {
        var mint = parseMint(acc.value.data[0]);
        if (mint) {
          d.mintChecked = true; d.mintAuthority = mint.mintAuthority;
          d.freezeAuthority = mint.freezeAuthority; d.decimals = mint.decimals;
        }
      }
    } catch (e) { /* mint check failed — scored as unverified */ }
    try {
      var sup = await solRpc('getTokenSupply', [address], 1);
      if (sup && sup.value) { d.totalSupply = d.totalSupply || sup.value.uiAmount; if (d.decimals == null) d.decimals = sup.value.decimals; }
    } catch (e) { /* supply optional */ }
    if (d.top10Share == null) {
      try {
        var largest = await solRpc('getTokenLargestAccounts', [address], 1);
        var accounts = (largest && largest.value) || [];
        if (accounts.length && d.totalSupply) {
          d.holderCount = accounts.length;
          var top10 = accounts.slice(0, 10);
          d.top10Share = top10.reduce(function (s, a) { return s + Number(a.uiAmount || 0); }, 0) / Number(d.totalSupply) * 100;
          d.largestHolder = { address: accounts[0].address, pct: Number(accounts[0].uiAmount || 0) / Number(d.totalSupply) * 100 };
        }
      } catch (e) { /* public RPC often 429s this call — labelled unavailable in UI */ }
    }

    // Sell-pressure estimate when onchain trades are unavailable.
    if (!d.sellPressure && d.chg24h != null) {
      d.sellPressure = d.chg24h <= -10 ? 'high' : d.chg24h <= -3 ? 'moderate' : 'low';
      d.sellPressureNote = 'estimated from price change (no onchain trade data)';
    }

    // 4) Nothing live at all? Show the labelled cached sample.
    var anyLive = d.mintChecked || d.priceUsd != null || d.marketCap != null || d.poolCount != null;
    if (!anyLive) {
      var s = window.SAMPLE_TOKEN || null;
      if (s) {
        var banner = $('sampleBanner');
        banner.hidden = false; banner.textContent = t('sample');
        var scored = scoreToken(s.data);
        render(Object.assign({}, s.data, scored, { address: address }), { cgMode: 'SAMPLE (cached ' + s.asOf + ')', solMode: 'SAMPLE (cached)' });
        status.className = 'status err';
        status.textContent = lang === 'en' ? 'Live check failed (network / rate limit). Showing the cached example instead.' : 'Pengecekan live gagal (jaringan / rate limit). Menampilkan contoh tersimpan.';
        return;
      }
      throw new Error('live-failed');
    }

    var scored = scoreToken(d);
    render(Object.assign({}, d, scored), meta);
    status.textContent = t('liveOk') + (onchainLocked ? ' ' + t('onchainLocked') : '');
  }

  /* ---------------- wallet connect (read-only) ---------------- */
  async function connectWallet() {
    var btn = $('walletBtn'), line = $('walletLine');
    var provider = (window.solana && window.solana.isPhantom) ? window.solana
      : (window.solflare && window.solflare.isSolflare) ? window.solflare
      : (window.solana || null);
    if (!provider) { line.textContent = t('walletMissing'); return; }
    try {
      var resp = await provider.connect({ onlyIfTrusted: false });
      var pubkey = resp.publicKey.toString();
      btn.textContent = shortAddr(pubkey);
      var bal = '—';
      try {
        var r = await solRpc('getBalance', [pubkey], 0);
        bal = (Number(r.value) / 1e9).toFixed(4) + ' SOL';
      } catch (e) { /* balance optional */ }
      line.textContent = t('walletConnected') + ': ' + shortAddr(pubkey) + ' · ' + t('walletBalance') + ': ' + bal + ' · ' + (lang === 'en' ? 'We never asked for a signature.' : 'Kami tidak meminta tanda tangan.');
    } catch (e) {
      line.textContent = lang === 'en' ? 'Wallet connection was cancelled.' : 'Koneksi wallet dibatalkan.';
    }
  }

  /* ---------------- wire up ---------------- */
  document.addEventListener('DOMContentLoaded', function () {
    applyLang();
    $('langToggle').addEventListener('click', function () {
      lang = lang === 'en' ? 'id' : 'en'; applyLang();
    });
    $('walletBtn').addEventListener('click', connectWallet);
    document.querySelectorAll('.chip').forEach(function (chip) {
      chip.addEventListener('click', function () {
        $('tokenInput').value = chip.getAttribute('data-token');
        $('checkBtn').click();
      });
    });
    $('checkBtn').addEventListener('click', async function () {
      var addr = $('tokenInput').value.trim();
      if (!isValidAddress(addr)) {
        $('statusLine').className = 'status err';
        $('statusLine').textContent = t('invalid');
        return;
      }
      var btn = $('checkBtn'); btn.disabled = true;
      try { await checkToken(addr); }
      catch (e) {
        $('statusLine').className = 'status err';
        $('statusLine').textContent = lang === 'en'
          ? 'Check failed — CoinGecko or Solana did not answer. Please try again in a minute.'
          : 'Pengecekan gagal — CoinGecko atau Solana tidak menjawab. Coba lagi sebentar lagi.';
      } finally { btn.disabled = false; }
    });
    $('tokenInput').addEventListener('keydown', function (e) {
      if (e.key === 'Enter') $('checkBtn').click();
    });
    // Auto-check the example token on load so the page is never empty.
    $('checkBtn').click();
  });
})();
