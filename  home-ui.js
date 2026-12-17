window.addEventListener('load', function () {
  if (typeof rtdb === 'undefined') return;

  // ===== KONFIGIRASYON =====
  const CFG = {
    REF_BONUS: 100,
    COUPON_CODE: 'DERALEX10',
    COUPON_PCT: 10,
    COUPON_MAX: 500,
    COUPON_MIN: 1000,
    FREE_SHIP_MIN: 3500,
    WA_NUMBER: '50941552386'
  };

  let appliedCoupon = null;
  let useCredit = false;
  let submitting = false;
  let userRef = null;
  let currentSlide = 0;
  let slideTimer = null;

  const arr = v => !v ? [] : (Array.isArray(v) ? v : Object.values(v));
  const fmt = n => Number(n || 0).toLocaleString('fr-FR') + ' HTG';
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
  const safeToast = m => { if (typeof toast === 'function') toast(m); else alert(m); };

  const RKEY = 'deralex_rewards_v1';
  let rstate = JSON.parse(localStorage.getItem(RKEY) || 'null') || { points: 120, lastCheckin: '', streak: 3 };
  const saveR = () => localStorage.setItem(RKEY, JSON.stringify(rstate));

  const SKEY = 'deralex_notif_snooze_v1';

  // ===== 1) STIL =====
  const fontLink = document.createElement('link');
  fontLink.rel = 'stylesheet';
  fontLink.href = 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap';
  document.head.appendChild(fontLink);

  const st = document.createElement('style');
  st.textContent = `
    body{background:#F3F4F8 !important;font-family:Inter,system-ui,sans-serif !important}
    .header{background:#0B1B3A !important;border-radius:0 0 24px 24px !important;padding-bottom:14px !important}
    #notifBtnBox,#adminUsersBox{display:none !important}
    .dk-home{padding:0 12px 16px;color:#0B1B3A;font-family:Inter,system-ui,sans-serif}
    .dk-card{background:#fff;border-radius:16px;box-shadow:0 2px 10px rgba(11,27,58,.07);margin-bottom:12px}
    .dk-head{font-size:16px;font-weight:800;margin:16px 0 10px;display:flex;justify-content:space-between;align-items:center}
    .dk-head a{font-size:12px;color:#8A6416;text-decoration:none;font-weight:700}
    .dk-search{background:#fff;border-radius:14px;height:46px;display:flex;align-items:center;gap:8px;padding:0 8px 0 14px;margin-top:10px;box-shadow:0 2px 8px rgba(11,27,58,.06)}
    .dk-search input{border:none;outline:none;flex:1;font-size:14px;background:transparent;color:#0B1B3A}
    .dk-filt{background:#0B1B3A;color:#D9AE5F;font-size:12px;font-weight:700;padding:8px 10px;border-radius:8px;border:none}
    .dk-notif{padding:14px;border:1px solid #D9AE5F;display:flex;flex-direction:column;gap:10px;margin-top:12px}
    .dk-btn-gold{background:#D9AE5F;color:#0B1B3A;border:none;border-radius:12px;height:42px;font-size:14px;font-weight:800;padding:0 14px}
    .dk-btn-navy{background:#0B1B3A;color:#D9AE5F;border:none;border-radius:12px;height:44px;font-size:14px;font-weight:800;width:100%}
    .dk-btn-ghost{background:transparent;border:none;font-size:12px;color:#5B6472}
    .dk-switch{width:44px;height:26px;border-radius:13px;background:#B8BDC9;position:relative;display:inline-block;cursor:pointer;vertical-align:middle}
    .dk-switch.on{background:#D9AE5F}
    .dk-switch span{position:absolute;left:3px;top:3px;width:20px;height:20px;border-radius:10px;background:#fff;transition:.2s}
    .dk-switch.on span{left:21px}
    .dk-hero{border-radius:20px;background:#0B1B3A;padding:18px;color:#fff;position:relative;overflow:hidden;margin:12px 0 8px;min-height:165px;display:flex;flex-direction:column;justify-content:center}
    .dk-hero:after{content:'';position:absolute;right:-40px;top:-40px;width:160px;height:160px;border-radius:80px;background:#D9AE5F;opacity:.22}
    .dk-tag{background:#E53935;color:#fff;font-size:11px;font-weight:700;padding:4px 9px;border-radius:6px;display:inline-block;margin-bottom:8px;align-self:flex-start;position:relative}
    .dk-hero h2{font-size:24px;line-height:1.15;margin:0 0 12px;position:relative}
    .dk-hero h2 span{color:#D9AE5F}
    .dk-hero p{margin:0 0 10px;font-size:12px;color:#E2E8F0;position:relative}
    .dk-dots-nav{display:flex;justify-content:center;gap:6px;padding:6px 0 2px}
    .dk-dots-nav span{width:6px;height:6px;border-radius:3px;background:#B8BDC9;cursor:pointer}
    .dk-dots-nav span.on{width:20px;background:#0B1B3A}
    .dk-trust{display:grid;grid-template-columns:repeat(4,1fr);gap:2px;text-align:center;padding:12px 6px}
    .dk-trust div{font-size:11px;font-weight:600;display:flex;flex-direction:column;align-items:center;gap:5px;color:#0B1B3A}
    .dk-cats{display:grid;grid-template-columns:repeat(6,1fr);gap:6px;text-align:center;margin-bottom:12px}
    .dk-cat{background:#fff;border-radius:12px;padding:8px 2px;font-size:10px;font-weight:600;box-shadow:0 2px 6px rgba(11,27,58,.06);cursor:pointer}
    .dk-cat .cc{width:42px;height:42px;border-radius:12px;margin:0 auto 4px;display:flex;align-items:center;justify-content:center;background:#F3F4F8}
    .dk-timer{background:#0B1B3A;color:#D9AE5F;font-size:12px;font-weight:800;padding:4px 8px;border-radius:8px}
    .dk-flash-row{display:flex;gap:10px;overflow-x:auto;padding-bottom:6px}
    .dk-flash-card{min-width:145px;max-width:150px;background:#fff;border-radius:14px;padding:8px;box-shadow:0 2px 8px rgba(11,27,58,.06);position:relative;flex:none}
    .dk-flash-card img{width:100%;height:105px;object-fit:contain;background:#f8f9fa;border-radius:10px}
    .dk-badge{position:absolute;top:6px;left:6px;background:#E53935;color:#fff;font-size:11px;font-weight:800;padding:2px 6px;border-radius:6px;z-index:2}
    .dk-fav{position:absolute;top:6px;right:6px;background:rgba(255,255,255,.92);border:none;width:28px;height:28px;border-radius:50%;font-size:14px;z-index:2}
    .dk-prog{height:7px;background:#E9ECF3;border-radius:4px;margin-top:4px;overflow:hidden}
    .dk-prog div{height:7px;background:#E53935}
    .dk-ship{background:#FFF6E0;border:1px solid #D9AE5F;border-radius:14px;padding:12px;margin:10px 0 12px;font-size:13px;font-weight:600}
    .dk-ship-bar{height:8px;background:#fff;border-radius:4px;margin-top:8px;overflow:hidden}
    .dk-ship-bar div{height:8px;background:#0B1B3A;border-radius:4px}
    .dk-reward-dots{display:flex;justify-content:space-between;padding:4px 6px}
    .dk-rdot{width:30px;height:30px;border-radius:15px;background:#E9ECF3;display:flex;align-items:center;justify-content:center;font-size:12px;font-weight:700;color:#5B6472}
    .dk-rdot.on{background:#D9AE5F;color:#0B1B3A}
    .dk-coupon{background:#0B1B3A;color:#fff;border-radius:16px;padding:14px;display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:12px}
    .dk-coupon b{color:#D9AE5F;font-size:18px;letter-spacing:1px;display:block}
    .dk-steps{display:grid;grid-template-columns:repeat(4,1fr);gap:4px;margin:10px 0 6px}
    .dk-steps div{height:6px;border-radius:3px;background:#E9ECF3}
    .dk-steps div.on{background:#D9AE5F}
    .dk-wa{position:fixed;right:14px;bottom:82px;height:44px;padding:0 14px;border-radius:22px;border:none;background:#25D366;color:#fff;font-size:13px;font-weight:800;box-shadow:0 6px 16px rgba(0,0,0,.28);z-index:950}
    .card img,.flash-card img{object-fit:contain !important;background:#f8f9fa}
    #refBoxAccount .refcode{background:#0B1B3A;color:#D9AE5F;font-weight:800;padding:8px;border-radius:8px;text-align:center;margin:6px 0;letter-spacing:1px}
    .urgent-stock{background:#fee2e2;color:#991b1b;padding:5px 9px;border-radius:8px;font-size:12px;font-weight:bold;display:inline-block;margin:4px 0}
    .similar-grid{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:8px}
    .btn-wa{background:#25D366;color:#fff;border:none;padding:10px;border-radius:10px;width:100%;font-weight:bold;font-size:14px;margin-top:6px}
  `;
  document.head.appendChild(st);

  // ===== 2) RANPLASE PAJ AKÈY LA =====
  const acc = document.getElementById('tab-accueil');
  if (!acc) return;

  acc.innerHTML = `
    <div class="dk-home">
      <div class="dk-search">
        🔍 <input id="searchInput" placeholder="Chèche ròb, sak, soulye, telefòn..." oninput="renderProducts()">
        <button class="dk-filt" onclick="showTab('kategori')">Filt</button>
      </div>

      <div class="dk-card dk-notif" id="dkNotifCard">
        <div style="display:flex;gap:10px;align-items:center">
          <div style="width:42px;height:42px;border-radius:12px;background:#0B1B3A;color:#D9AE5F;display:flex;align-items:center;justify-content:center;font-size:20px">🔔</div>
          <div>
            <div style="font-size:14px;font-weight:800">Pa rate okenn bon deal</div>
            <div style="font-size:12px;color:#5B6472">Alèt pri ki bese, Flash Sale ak swivi kòmand ou</div>
          </div>
        </div>
        <div style="display:flex;gap:10px;align-items:center">
          <button class="dk-btn-gold" style="flex:1" onclick="dkAskNotif()">Aktive notifikasyon</button>
          <span style="display:flex;align-items:center;gap:6px;font-size:12px;color:#5B6472">
            Pita <span class="dk-switch" id="dkNotifSwitch" onclick="dkSnoozeNotif()"><span></span></span>
          </span>
        </div>
      </div>

      <div class="dk-hero" id="dkHero">
        <span class="dk-tag" id="dkHeroTag">VANT FLASH · AYITI</span>
        <h2 id="dkHeroTitle">Rabè jiska <span>40%</span><br>sou nouvo koleksyon</h2>
        <p id="dkHeroSub" style="display:none"></p>
        <button class="dk-btn-gold" style="align-self:flex-start" id="dkHeroBtn" onclick="showTab('kategori')">Achte kounye a</button>
      </div>
      <div class="dk-dots-nav" id="dkHeroDots">
        <span class="on" onclick="dkSlideTo(0)"></span>
        <span onclick="dkSlideTo(1)"></span>
        <span onclick="dkSlideTo(2)"></span>
      </div>

      <div class="dk-card dk-trust">
        <div><span style="font-size:20px">🚚</span>Livrezon rapid</div>
        <div><span style="font-size:20px">🛡️</span>Peman sekirize</div>
        <div><span style="font-size:20px">🔄</span>Retou fasil</div>
        <div><span style="font-size:20px">💬</span>Sipò WhatsApp</div>
      </div>

      <div class="dk-head">Kategori yo <a onclick="showTab('kategori')">Gade tout</a></div>
      <div class="dk-cats">
        <div class="dk-cat" onclick="filterCat('Rad')"><div class="cc">👕</div>Rad</div>
        <div class="dk-cat" onclick="filterCat('Sak')"><div class="cc">👜</div>Sak</div>
        <div class="dk-cat" onclick="filterCat('Soulye')"><div class="cc">👟</div>Soulye</div>
        <div class="dk-cat" onclick="filterCat('Bote')"><div class="cc">💄</div>Bote</div>
        <div class="dk-cat" onclick="filterCat('Telefòn')"><div class="cc">📱</div>Telefòn</div>
        <div class="dk-cat" onclick="filterCat('Elektwonik')"><div class="cc">🎧</div>Elektwonik</div>
      </div>

      <div class="dk-head"><span>⚡ Flash Sale</span><span class="dk-timer" id="dkTimer">00:00:00</span></div>
      <div class="dk-flash-row" id="flashSale"></div>

      <div class="dk-ship" id="dkShipBox">
        🚚 Ajoute 3 500 HTG pou livrezon GRATIS!
        <div class="dk-ship-bar"><div id="dkShipProg" style="width:30%"></div></div>
      </div>

      <div class="dk-head"><span>🎁 Rekonpans chak jou</span><span style="font-size:12px;color:#8A6416" id="dkPts">120 pwen</span></div>
      <div class="dk-card" style="padding:12px">
        <div class="dk-reward-dots" id="dkRewardDots"></div>
        <button class="dk-btn-navy" style="margin-top:10px" id="dkCheckBtn" onclick="dkCheckin()">Pran 10 pwen jodi a</button>
      </div>

      <div class="dk-coupon">
        <div>
          <div style="font-size:11px;color:#C9CFDC">Kòd premye kòmand</div>
          <b>DERALEX10</b>
          <div style="font-size:12px" id="dkHomeRefLine">10% rabè. Envite yon zanmi, nou de jwenn kredi.</div>
          <div style="font-size:12px;margin-top:4px;color:#D9AE5F" id="dkHomeRefCode"></div>
        </div>
        <button class="dk-btn-gold" onclick="dkHomeInvite()">Envite</button>
      </div>

      <div class="dk-head">Nouvo piblikasyon & Pwodwi Reyèl</div>
      <div class="grid" id="productGrid"></div>

      <div class="dk-head">Kòmand ou an kou</div>
      <div class="dk-card" style="padding:14px" id="dkOrderTrack"></div>

      <div class="dk-head">Kliyan nou yo di</div>
      <div class="dk-card" style="padding:14px" id="dkReviewsBox"></div>

      <div class="dk-head">Poukisa fè DERALEX konfyans?</div>
      <div class="dk-card" style="background:#0B1B3A;color:#fff;padding:16px">
        <div style="font-size:15px;font-weight:800;color:#D9AE5F;margin-bottom:8px">Poukisa fè DERALEX konfyans?</div>
        <div style="font-size:13px;line-height:1.6;display:flex;flex-direction:column;gap:4px">
          <span>✅ Kont verifye pa SMS/WhatsApp</span>
          <span>✅ Chak peman verifye pa yon moun anvan l apwouve</span>
          <span>✅ Done ou yo pwoteje, nou pa kenbe kat bank</span>
          <span>✅ Retou aksepte nan 7 jou</span>
        </div>
        <div style="font-size:12px;color:#C9CFDC;margin-top:10px">Tel: +509 4155 2386 · Pòtoprens, Ayiti</div>
      </div>
    </div>
    <button class="dk-wa" onclick="window.open('https://wa.me/${CFG.WA_NUMBER}?text=Bonjou%20DERALEX','_blank')">💬 WhatsApp</button>
  `;

  // ===== 3) NOTIFIKASYON =====
  window.dkAskNotif = function () {
    if ('Notification' in window) {
      Notification.requestPermission().then(p => {
        if (p === 'granted') {
          document.getElementById('dkNotifCard').style.display = 'none';
          dkNotify('DERALEX', 'Notifikasyon ou aktive! W ap resevwa alèt.');
        }
      });
    } else {
      safeToast('Navigatè a pa sipòte notifikasyon.');
    }
  };
  window.dkSnoozeNotif = function () {
    localStorage.setItem(SKEY, String(Date.now() + 24 * 3600 * 1000));
    document.getElementById('dkNotifCard').style.display = 'none';
  };
  if (('Notification' in window && Notification.permission === 'granted') || Number(localStorage.getItem(SKEY) || 0) > Date.now()) {
    const nc = document.getElementById('dkNotifCard');
    if (nc) nc.style.display = 'none';
  }

  function dkNotify(title, body) {
    try {
      if ('Notification' in window && Notification.permission === 'granted') {
        new Notification(title, { body: body });
      }
    } catch (e) {}
    safeToast(title + ' — ' + body);
  }

  // ===== 4) SLIDER HERO =====
  const slides = [
    { tag: 'VANT FLASH · AYITI', title: 'Rabè jiska <span>40%</span><br>sou nouvo koleksyon', btn: 'Achte kounye a', action: "showTab('kategori')" },
    { tag: 'LIVREZON GRATIS', title: 'Livrezon <span>GRATIS</span><br>pou kòmand 3 500 HTG+', btn: 'Gade pwodwi yo', action: "document.getElementById('productGrid').scrollIntoView({behavior:'smooth'})" },
    { tag: 'KÒD REFERANS', title: 'Envite yon zanmi<br>nou de jwenn <span>100 HTG</span>', btn: 'Pataje kòd mwen', action: "dkHomeInvite()" }
  ];
  window.dkSlideTo = function (i) {
    currentSlide = (i + slides.length) % slides.length;
    const s = slides[currentSlide];
    const tag = document.getElementById('dkHeroTag');
    const title = document.getElementById('dkHeroTitle');
    const btn = document.getElementById('dkHeroBtn');
    if (tag) tag.textContent = s.tag;
    if (title) title.innerHTML = s.title;
    if (btn) { btn.textContent = s.btn; btn.setAttribute('onclick', s.action); }
    document.querySelectorAll('#dkHeroDots span').forEach((d, idx) => d.classList.toggle('on', idx === currentSlide));
  };
  function autoSlide() {
    slideTimer = setInterval(() => window.dkSlideTo(currentSlide + 1), 5000);
  }
  autoSlide();

  // ===== 5) KONTE FLASH SALE =====
  function tickTimer() {
    const el = document.getElementById('dkTimer');
    if (!el) return;
    const now = new Date();
    const end = new Date(now);
    end.setHours(23, 59, 59, 999);
    let d = Math.max(0, Math.floor((end - now) / 1000));
    const h = String(Math.floor(d / 3600)).padStart(2, '0');
    const m = String(Math.floor((d % 3600) / 60)).padStart(2, '0');
    const s = String(d % 60).padStart(2, '0');
    el.textContent = `${h}:${m}:${s}`;
  }
  tickTimer();
  setInterval(tickTimer, 1000);

  // ===== 6) FAVORIS & RABÈ =====
  if (!local.favs) { local.favs = []; saveLocal(); }
  window.toggleFav = function (id, ev) {
    if (ev) ev.stopPropagation();
    id = String(id);
    if (local.favs.includes(id)) local.favs = local.favs.filter(x => x !== id);
    else local.favs.push(id);
    saveLocal();
    renderProducts();
    renderFlash();
  };
  function discountInfo(p) {
    const pr = Number(p.price || 0), old = Number(p.oldPrice || 0);
    if (old > pr && pr > 0) return { on: true, pct: Math.round(((old - pr) / old) * 100), old };
    return { on: false, pct: 0, old: pr };
  }

  // ===== 7) RENDER FLASH SALE =====
  window.renderFlash = function () {
    const el = document.getElementById('flashSale');
    if (!el) return;
    const list = [...db.products].sort((a, b) => Number(b.id) - Number(a.id)).filter(p => Number(p.stock) > 0).slice(0, 6);
    if (!list.length) {
      el.innerHTML = '<div style="font-size:12px;color:#777;padding:8px">Poko gen pwodwi an stòk.</div>';
      return;
    }
    el.innerHTML = list.map(p => {
      const d = discountInfo(p);
      const stock = Number(p.stock || 0);
      const pctStock = Math.min(100, Math.max(15, stock * 5));
      const isFav = (local.favs || []).includes(String(p.id));
      return `
        <div class="dk-flash-card" onclick="openDetail(${p.id})">
          ${d.on ? `<span class="dk-badge">-${d.pct}%</span>` : ''}
          <button class="dk-fav" onclick="toggleFav(${p.id}, event)">${isFav ? '❤️' : '🤍'}</button>
          <img src="${p.img}">
          <div style="font-size:12px;font-weight:700;margin:5px 0">${esc(p.name)}</div>
          <div><span style="color:#E53935;font-weight:800;font-size:13px">${fmt(p.price)}</span>
          ${d.on ? `<span style="font-size:11px;color:#888;text-decoration:line-through;margin-left:4px">${Number(d.old).toLocaleString()}</span>` : ''}</div>
          <div class="dk-prog"><div style="width:${pctStock}%"></div></div>
          <div style="font-size:10px;color:#666;margin-top:3px">Sèlman ${stock} rete</div>
        </div>`;
    }).join('');
  };

  // ===== 8) RENDER PWODWI =====
  window.renderProducts = function () {
    const q = (document.getElementById('searchInput')?.value || '').toLowerCase();
    const list = [...db.products]
      .sort((a, b) => Number(b.sold || 0) - Number(a.sold || 0) || Number(b.id) - Number(a.id))
      .filter(p => !q || p.name.toLowerCase().includes(q) || p.cat.toLowerCase().includes(q));
    const grid = document.getElementById('productGrid');
    if (!grid) return;
    if (!list.length) {
      grid.innerHTML = `<div class="box" style="grid-column:1/-1;text-align:center;padding:24px">
        <strong>Poko gen pwodwi nan magazen an</strong><br>
        <span style="font-size:12px;color:#666">Admin ap ajoute pwodwi reyèl yo nan Mòd Admin.</span>
      </div>`;
      return;
    }
    grid.innerHTML = list.map(p => {
      const d = discountInfo(p);
      const isFav = (local.favs || []).includes(String(p.id));
      const sold = Number(p.sold || 0), rev = Number(p.reviews || 0);
      return `
        <div class="card" style="position:relative">
          ${d.on ? `<span class="dk-badge">-${d.pct}%</span>` : ''}
          <button class="dk-fav" onclick="toggleFav(${p.id}, event)">${isFav ? '❤️' : '🤍'}</button>
          <img src="${p.img}" onclick="openDetail(${p.id})">
          <div class="card-body"><div>
            <div class="card-title" onclick="openDetail(${p.id})">${esc(p.name)}</div>
            <div class="card-price">${fmt(p.price)}</div>
            <div class="card-meta">⭐ ${p.rating || 4.8}${rev > 0 ? ` (${rev})` : ''}</div>
            ${sold > 0 ? `<div class="sold">🔥 ${sold} vann | Stòk: ${p.stock || 0}</div>` : `<div class="sold">Stòk: ${p.stock || 0}</div>`}
          </div></div>
          <button class="add-btn" onclick="quickAdd(${p.id})">+</button>
        </div>`;
    }).join('');
  };

  // ===== 9) BAR LIVREZON GRATIS =====
  function updateShip() {
    const sub = (local.cart || []).reduce((s, i) => s + Number(i.price || 0) * Number(i.qty || 0), 0);
    const goal = CFG.FREE_SHIP_MIN;
    const box = document.getElementById('dkShipBox');
    if (!box) return;
    if (sub >= goal) {
      box.innerHTML = '🎉 Bravo! Ou gen livrezon GRATIS sou kòmand sa a!';
    } else {
      const rest = goal - sub;
      const pct = Math.min(100, Math.round((sub / goal) * 100));
      box.innerHTML = `🚚 Ajoute <b>${fmt(rest)}</b> ankò pou livrezon GRATIS!<div class="dk-ship-bar"><div style="width:${pct}%"></div></div>`;
    }
  }

  // ===== 10) REKONPANS CHAK JOU =====
  function renderRewards() {
    const pts = document.getElementById('dkPts');
    const dots = document.getElementById('dkRewardDots');
    const btn = document.getElementById('dkCheckBtn');
    if (!pts || !dots || !btn) return;
    pts.textContent = rstate.points + ' pwen';
    const today = new Date().toISOString().slice(0, 10);
    const dayIdx = Math.min(6, Math.max(0, Math.floor(rstate.points / 10) % 7));
    dots.innerHTML = [0, 1, 2, 3, 4, 5, 6].map(i => `<div class="dk-rdot ${i <= dayIdx ? 'on' : ''}">${i + 1}</div>`).join('');
    if (rstate.lastCheckin === today) {
      btn.textContent = '✔ Ou pran pwen jodi a deja';
      btn.disabled = true;
    } else {
      btn.textContent = 'Pran 10 pwen jodi a';
      btn.disabled = false;
    }
  }
  window.dkCheckin = function () {
    const today = new Date().toISOString().slice(0, 10);
    if (rstate.lastCheckin === today) return;
    rstate.points += 10;
    rstate.lastCheckin = today;
    rstate.streak = (rstate.streak || 0) + 1;
    saveR();
    renderRewards();
    safeToast('+10 pwen! Total: ' + rstate.points + ' pwen');
  };

  // ===== 11) KÒD REFERANS & KIPON =====
  function genRefCode(name, phone, id, existingSet) {
    let prefix = String(name || 'DER').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/[^A-Z]/g, '');
    prefix = (prefix || 'DER').slice(0, 4);
    let digits = String(phone || '').replace(/\D/g, '').slice(-4);
    if (digits.length < 4) digits = String(id || Date.now()).replace(/\D/g, '').slice(-4).padStart(4, '0');
    let code = 'DER-' + prefix + digits;
    let tries = 0;
    while (existingSet.has(code) && tries < 30) {
      tries++;
      code = 'DER-' + prefix + digits + String(Math.floor(Math.random() * 90 + 10));
    }
    return code;
  }

  async function fetchAllUsers() {
    try {
      const snap = await rtdb.ref('users').once('value');
      return arr(snap.val());
    } catch (e) {
      return arr(db.users);
    }
  }

  async function fetchAllOrders() {
    try {
      const snap = await rtdb.ref('orders').once('value');
      return arr(snap.val());
    } catch (e) {
      return (db.orders || []).slice();
    }
  }

  function updateHomeRefBanner() {
    const line = document.getElementById('dkHomeRefLine');
    const codeEl = document.getElementById('dkHomeRefCode');
    if (!line || !codeEl) return;
    const u = local.loggedUser;
    if (u) {
      const code = u.referralCode || '';
      const credit = Number(u.credit || 0);
      line.textContent = `Kredi ou: ${fmt(credit)} · Pataje kòd ou, nou de jwenn ${fmt(CFG.REF_BONUS)}!`;
      codeEl.textContent = code ? `Kòd ou: ${code}` : '';
    } else {
      line.textContent = '10% rabè ak DERALEX10. Envite yon zanmi, nou de jwenn kredi.';
      codeEl.textContent = '';
    }
  }

  window.dkHomeInvite = function () {
    const u = local.loggedUser;
    const code = (u && u.referralCode) ? u.referralCode : CFG.COUPON_CODE;
    const txt = encodeURIComponent(`Bonjou! Vin achte sou DERALEX ak kòd ${code} pou rabè/kredi! Lyen: https://simonderwin18-ux.github.io/deralex-app/`);
    window.open('https://wa.me/?text=' + txt, '_blank');
  };

  window.copyRefCode = function (code) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(code).then(() => safeToast('Kòd kopye!')).catch(() => prompt('Kopye kòd la:', code));
    } else {
      prompt('Kopye kòd la:', code);
    }
  };
  window.shareRefCode = window.dkHomeInvite;

  // ===== 12) CHAN REFERANS NAN ENSKRIPSYON =====
  const regForm = document.getElementById('regForm');
  if (regForm && !document.getElementById('rgRef')) {
    const btn = regForm.querySelector('button');
    const inp = document.createElement('input');
    inp.className = 'input';
    inp.id = 'rgRef';
    inp.placeholder = 'Kòd Referans yon zanmi (Opsyonèl)';
    if (btn) regForm.insertBefore(inp, btn);
    else regForm.appendChild(inp);
  }

  window.doRegister = async function () {
    const name = document.getElementById('rgName').value.trim();
    const phone = document.getElementById('rgPhone').value.trim();
    const email = document.getElementById('rgEmail').value.trim();
    const zone = document.getElementById('rgZone').value;
    const addr = document.getElementById('rgAddr').value.trim();
    const pass = document.getElementById('rgPass').value.trim();
    const refInput = document.getElementById('rgRef');
    const refCode = refInput ? refInput.value.trim().toUpperCase() : '';

    if (!name || !phone || !pass) return safeToast('Ranpli non, telefòn ak modpas.');

    const regBtn = document.querySelector('#regForm button.btn-gold');
    if (regBtn) { regBtn.disabled = true; regBtn.textContent = 'Ap kreye kont...'; }

    try {
      const users = await fetchAllUsers();
      if (users.some(u => String(u.phone || '').trim() === phone)) {
        safeToast('Telefòn sa deja gen kont.');
        return;
      }

      const existingCodes = new Set(users.map(u => String(u.referralCode || '').toUpperCase()).filter(Boolean));
      let referrer = null;
      if (refCode) {
        referrer = users.find(u => String(u.referralCode || '').toUpperCase() === refCode) || null;
      }

      const u = {
        id: Date.now(),
        name, phone, email, zone, addr, pass,
        role: 'kliyan',
        referralCode: '',
        referredBy: referrer ? referrer.id : null,
        referredByName: referrer ? referrer.name : '',
        credit: 0,
        date: new Date().toLocaleDateString('fr-FR')
      };
      u.referralCode = genRefCode(name, phone, u.id, existingCodes);
      if (referrer) u.credit = CFG.REF_BONUS;

      await rtdb.ref('users/' + u.id).set(u);

      if (referrer) {
        await rtdb.ref('users/' + referrer.id + '/credit').transaction(cur => Number(cur || referrer.credit || 0) + CFG.REF_BONUS);
      }

      local.loggedUser = u;
      saveLocal();
      attachUserListener(u.id);
      if (typeof enterApp === 'function') enterApp();

      if (referrer) {
        setTimeout(() => safeToast('🎉 Kòd referans valab! Ou resevwa ' + fmt(CFG.REF_BONUS) + ' kredi.'), 400);
      }
    } catch (err) {
      safeToast('Erè: ' + err.message);
    } finally {
      if (regBtn) { regBtn.disabled = false; regBtn.textContent = 'KREYE KONT MWEN'; }
    }
  };

  // ===== 13) KONTE KLIYAN / KREDI =====
  function attachUserListener(uid) {
    if (userRef) { try { userRef.off(); } catch (e) {} userRef = null; }
    if (!uid) return;
    userRef = rtdb.ref('users/' + uid);
    userRef.on('value', snap => {
      const u = snap.val();
      if (!u || !local.loggedUser || String(local.loggedUser.id) !== String(uid)) return;
      local.loggedUser = Object.assign({}, local.loggedUser, u);
      saveLocal();
      updateHomeRefBanner();
      ensureAccountRefBox();
      updateAccountRefBox();
      if (!document.getElementById('tab-checkout').classList.contains('hidden')) updateCheckoutTotal();
    });
  }

  const origDoLogin = window.doLogin;
  window.doLogin = function () {
    if (typeof origDoLogin === 'function') origDoLogin();
    if (local.loggedUser) attachUserListener(local.loggedUser.id);
  };

  const origDoLogout = window.doLogout;
  window.doLogout = function () {
    if (userRef) { try { userRef.off(); } catch (e) {} userRef = null; }
    if (typeof origDoLogout === 'function') origDoLogout();
  };

  function ensureAccountRefBox() {
    const accTab = document.getElementById('tab-account');
    if (!accTab || document.getElementById('refBoxAccount')) return;
    const box = document.createElement('div');
    box.id = 'refBoxAccount';
    box.className = 'box';
    const userBox = document.getElementById('userBox');
    if (userBox && userBox.parentNode) userBox.parentNode.insertBefore(box, userBox.nextSibling);
    else accTab.insertBefore(box, accTab.children[1] || null);
    updateAccountRefBox();
  }

  function updateAccountRefBox() {
    const box = document.getElementById('refBoxAccount');
    const u = local.loggedUser;
    if (!box || !u) return;
    const code = u.referralCode || '';
    const credit = Number(u.credit || 0);
    box.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center">
        <strong>🎁 Kòd Referans Ou</strong>
        <span class="pill pill-green">Kredi: ${fmt(credit)}</span>
      </div>
      <div class="refcode">${esc(code || 'Ap prepare...')}</div>
      <p style="font-size:12px;color:#555;margin-bottom:6px">Pataje kòd sa a bay yon zanmi. Lè li kreye kont epi li antre l, nou de jwenn ${fmt(CFG.REF_BONUS)} kredi!</p>
      <div style="display:flex;gap:6px">
        <button class="btn-primary" style="padding:8px;font-size:12px" onclick="copyRefCode('${esc(code)}')">📋 Kopye</button>
        <button class="btn-wa" style="padding:8px;font-size:12px;margin-top:0" onclick="shareRefCode('${esc(code)}')">💬 Pataje WhatsApp</button>
      </div>
    `;
  }

  // ===== 14) KIPON & KREDI NAN CHECKOUT =====
  function ensureCheckoutExtras() {
    const co = document.getElementById('tab-checkout');
    if (!co || document.getElementById('coExtrasBox')) return;
    const box = document.createElement('div');
    box.id = 'coExtrasBox';
    box.className = 'box';
    box.innerHTML = `
      <strong>🎟️ Kòd Kipon / Rabè</strong>
      <div style="display:flex;gap:6px;margin-top:6px">
        <input class="input" id="coCoupon" placeholder="Egz: DERALEX10" style="margin:0;text-transform:uppercase">
        <button class="btn-gold" style="width:105px" onclick="applyCoupon()">APLIKE</button>
      </div>
      <div id="coCouponInfo" style="font-size:12px;color:#555;margin-top:6px">Itilize <b>DERALEX10</b> pou 10% rabè sou premye kòmand (min ${fmt(CFG.COUPON_MIN)}, max ${fmt(CFG.COUPON_MAX)}).</div>
      <div id="coCreditBox" style="margin-top:10px;padding-top:8px;border-top:1px solid #eee;display:none">
        <label style="display:flex;align-items:center;gap:8px;font-size:13px;font-weight:600">
          <input type="checkbox" id="coUseCredit" onchange="toggleUseCredit(this.checked)">
          <span id="coCreditLabel">Sèvi ak kredi mwen</span>
        </label>
      </div>
    `;
    const boxes = co.querySelectorAll('.box');
    if (boxes.length >= 2) co.insertBefore(box, boxes[1]);
    else co.appendChild(box);
  }

  window.applyCoupon = async function () {
    const info = document.getElementById('coCouponInfo');
    const code = (document.getElementById('coCoupon')?.value || '').trim().toUpperCase();
    appliedCoupon = null;
    if (!code) { info.textContent = 'Antre yon kòd kipon.'; info.style.color = '#991b1b'; updateCheckoutTotal(); return; }
    if (code !== CFG.COUPON_CODE) { info.textContent = 'Kòd kipon sa a pa bon.'; info.style.color = '#991b1b'; updateCheckoutTotal(); return; }
    const sub = (local.cart || []).reduce((s, i) => s + Number(i.price || 0) * Number(i.qty || 0), 0);
    if (sub < CFG.COUPON_MIN) { info.textContent = `Kòmand ou dwe rive omwen ${fmt(CFG.COUPON_MIN)}.`; info.style.color = '#991b1b'; updateCheckoutTotal(); return; }
    const u = local.loggedUser;
    if (!u) { info.textContent = 'Konekte anvan w aplike kipon.'; info.style.color = '#991b1b'; return; }
    const orders = await fetchAllOrders();
    const used = orders.some(o => String(o.userId) === String(u.id) && String(o.coupon || '').toUpperCase() === CFG.COUPON_CODE && !String(o.status || '').toLowerCase().startsWith('anile'));
    if (used) { info.textContent = 'Kòd DERALEX10 se pou premye kòmand sèlman. Ou deja itilize l.'; info.style.color = '#991b1b'; updateCheckoutTotal(); return; }
    const disc = Math.min(CFG.COUPON_MAX, Math.round(sub * CFG.COUPON_PCT / 100));
    appliedCoupon = { code: CFG.COUPON_CODE, discount: disc };
    info.textContent = `✅ Kòd ${CFG.COUPON_CODE} aplike! Rabè: -${fmt(disc)}`;
    info.style.color = '#166534';
    updateCheckoutTotal();
  };

  window.toggleUseCredit = function (checked) {
    useCredit = !!checked;
    updateCheckoutTotal();
  };

  window.updateCheckoutTotal = function () {
    ensureCheckoutExtras();
    const sub = (local.cart || []).reduce((s, i) => s + Number(i.price || 0) * Number(i.qty || 0), 0);
    const zone = document.getElementById('coZone')?.value || 'Pòtoprens';
    const del = Number(local.zoneFees?.[zone] || 200);

    if (appliedCoupon && sub < CFG.COUPON_MIN) {
      appliedCoupon = null;
      const info = document.getElementById('coCouponInfo');
      if (info) { info.textContent = 'Rabè a retire: kòmand ou anba ' + fmt(CFG.COUPON_MIN) + '.'; info.style.color = '#991b1b'; }
    } else if (appliedCoupon) {
      appliedCoupon.discount = Math.min(CFG.COUPON_MAX, Math.round(sub * CFG.COUPON_PCT / 100));
    }

    const couponDisc = appliedCoupon ? appliedCoupon.discount : 0;
    const afterCoupon = Math.max(0, sub - couponDisc);
    const creditAvail = Number(local.loggedUser?.credit || 0);
    const creditBox = document.getElementById('coCreditBox');
    const creditCb = document.getElementById('coUseCredit');
    const creditLabel = document.getElementById('coCreditLabel');

    if (creditBox && creditLabel && creditCb) {
      if (creditAvail > 0 && afterCoupon > 0) {
        creditBox.style.display = 'block';
        creditLabel.textContent = `Sèvi ak kredi mwen (${fmt(creditAvail)} disponib)`;
      } else {
        creditBox.style.display = 'none';
        useCredit = false;
        creditCb.checked = false;
      }
    }

    const creditUsed = (useCredit && creditAvail > 0) ? Math.min(creditAvail, afterCoupon) : 0;
    const total = Math.max(0, afterCoupon - creditUsed) + del;

    const setT = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
    setT('coSub', fmt(sub));
    setT('coDel', fmt(del));
    setT('coTotal', fmt(total));

    let rows = document.getElementById('coBreakdownRows');
    const subEl = document.getElementById('coSub');
    if (subEl && !rows) {
      rows = document.createElement('div');
      rows.id = 'coBreakdownRows';
      rows.style.cssText = 'font-size:13px;margin-top:6px;line-height:1.6';
      subEl.parentNode.appendChild(rows);
    }
    if (rows) {
      rows.innerHTML = `
        ${couponDisc > 0 ? `<div style="color:#166534">🎟️ Kipon ${esc(appliedCoupon.code)}: -${fmt(couponDisc)}</div>` : ''}
        ${creditUsed > 0 ? `<div style="color:#166534">💳 Kredi itilize: -${fmt(creditUsed)}</div>` : ''}
      `;
    }
  };

  // ===== 15) VOYE KÒMAND AK RABÈ + KREDI =====
  window.submitOrder = async function () {
    if (submitting) return;
    const name = document.getElementById('coName')?.value.trim();
    const phone = document.getElementById('coPhone')?.value.trim();
    const zone = document.getElementById('coZone')?.value;
    const address = document.getElementById('coAddress')?.value.trim();
    const txn = document.getElementById('coTxn')?.value.trim() || '';
    if (!name || !phone || !address) return safeToast('Ranpli non, telefòn ak adrès.');
    if (!local.cart || !local.cart.length) return safeToast('Panye ou vid.');

    const btn = document.querySelector('#tab-checkout button[onclick="submitOrder()"]');
    submitting = true;
    if (btn) { btn.disabled = true; btn.textContent = 'Ap voye kòmand...'; }

    try {
      const u = local.loggedUser;
      const items = local.cart.map(c => ({ id: c.id, name: c.name, price: Number(c.price), qty: Number(c.qty), size: c.size, color: c.color }));
      const subtotal = items.reduce((s, i) => s + i.price * i.qty, 0);
      const delivery = Number(local.zoneFees?.[zone] || 200);

      if (appliedCoupon) {
        if (subtotal < CFG.COUPON_MIN) {
          appliedCoupon = null;
          safeToast('Kòmand ou anba minimòm pou kipon an.');
        } else {
          const orders = await fetchAllOrders();
          const used = orders.some(o => String(o.userId) === String(u?.id) && String(o.coupon || '').toUpperCase() === CFG.COUPON_CODE && !String(o.status || '').toLowerCase().startsWith('anile'));
          if (used) { appliedCoupon = null; safeToast('Kipon DERALEX10 deja itilize.'); }
        }
      }

      const discount = appliedCoupon ? Math.min(CFG.COUPON_MAX, Math.round(subtotal * CFG.COUPON_PCT / 100)) : 0;
      const afterCoupon = Math.max(0, subtotal - discount);

      let creditAvail = Number(u?.credit || 0);
      if (u) {
        try {
          const snap = await rtdb.ref('users/' + u.id + '/credit').once('value');
          if (snap.exists()) creditAvail = Number(snap.val() || 0);
        } catch (e) {}
      }

      const creditUsed = (useCredit && creditAvail > 0) ? Math.min(creditAvail, afterCoupon) : 0;
      const total = Math.max(0, afterCoupon - creditUsed) + delivery;
      const now = Date.now();

      const o = {
        id: now,
        userId: u ? u.id : 0,
        name, phone, zone, address, items, subtotal, delivery,
        discount,
        coupon: appliedCoupon ? appliedCoupon.code : '',
        creditUsed,
        total,
        txn,
        proofImg: local.proofImg || '',
        status: txn ? 'Ap tann verifikasyon peman' : 'Ap tann peman',
        createdAt: now,
        expiresAt: now + 24 * 60 * 60 * 1000,
        date: new Date().toLocaleDateString('fr-FR'),
        timeline: ['Kòmand resevwa']
      };

      if (creditUsed > 0 && u) {
        await rtdb.ref('users/' + u.id + '/credit').transaction(cur => Math.max(0, Number(cur || 0) - creditUsed));
      }
      await rtdb.ref('orders/' + o.id).set(o);

      db.orders.push(o);
      local.orders = db.orders;
      local.cart = [];
      local.proofImg = '';
      appliedCoupon = null;
      useCredit = false;

      if (u) {
        u.credit = Math.max(0, creditAvail - creditUsed);
        local.loggedUser = u;
      }
      saveLocal();
      if (typeof updateBadge === 'function') updateBadge();

      const pp = document.getElementById('proofPreview'); if (pp) pp.innerHTML = '';
      const tx = document.getElementById('coTxn'); if (tx) tx.value = '';

      safeToast('Kòmand ou voye!');
      showTab('account');
    } catch (err) {
      safeToast('Erè: ' + err.message);
    } finally {
      submitting = false;
      if (btn) { btn.disabled = false; btn.textContent = 'VOYE KÒMAND LAN'; }
    }
  };

  // ===== 16) SWIV KÒMAND SOU AKÈY =====
  function renderHomeTrack() {
    const box = document.getElementById('dkOrderTrack');
    if (!box) return;
    const u = local.loggedUser;
    const list = (db.orders || []).filter(o => !u || String(o.userId) === String(u.id) || o.phone === u.phone).sort((a, b) => b.id - a.id);
    if (!list.length) {
      box.innerHTML = '<span style="font-size:12px;color:#666">Poko gen kòmand. Lè w pase yon kòmand, w ap swiv li isit la.</span>';
      return;
    }
    const o = list[0];
    const st = String(o.status || '');
    const step = st === 'Livre' ? 4 : st === 'An livrezon' ? 3 : (st === 'Peye' || st === 'Ap prepare') ? 2 : 1;
    box.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center">
        <strong>Kòmand #${String(o.id).slice(-4)}</strong>
        <span class="pill">${esc(st)}</span>
      </div>
      <div class="dk-steps">
        <div class="${step >= 1 ? 'on' : ''}"></div><div class="${step >= 2 ? 'on' : ''}"></div><div class="${step >= 3 ? 'on' : ''}"></div><div class="${step >= 4 ? 'on' : ''}"></div>
      </div>
      <div style="display:grid;grid-template-columns:repeat(4,1fr);font-size:10px;text-align:center;color:#555">
        <span>Peman</span><span>Konfime</span><span>Voye</span><span>Livre</span>
      </div>`;
  }

  // ===== 17) REVIZ / KLIYAN NOU YO DI =====
  function renderHomeReviews() {
    const box = document.getElementById('dkReviewsBox');
    if (!box) return;
    const revs = arr(db.reviews).slice(-2).reverse();
    if (!revs.length) {
      box.innerHTML = '<span style="font-size:12px;color:#666">Poko gen revi. Achte epi kite yon revi pou ede lòt kliyan yo!</span>';
      return;
    }
    box.innerHTML = revs.map(r => `
      <div style="border-bottom:1px solid #eee;padding:6px 0">
        <div style="display:flex;gap:8px;align-items:center">
          <div style="width:32px;height:32px;border-radius:50%;background:#0B1B3A;color:#D9AE5F;display:flex;align-items:center;justify-content:center;font-size:13px;font-weight:800">${esc((r.name || 'K')[0].toUpperCase())}</div>
          <div><strong style="font-size:13px">${esc(r.name || 'Kliyan')}</strong><br><span class="pill pill-green" style="font-size:10px;padding:2px 6px">Achte verifye</span></div>
        </div>
        <div style="font-size:13px;margin-top:6px">${esc(r.text || '')}</div>
      </div>
    `).join('');
  }

  // ===== 18) ENHANCE KÒMAND AK RABÈ =====
  function enhanceOrdersWithDiscounts() {
    const list = document.getElementById('ordersList');
    if (!list) return;
    list.querySelectorAll('.box').forEach(box => {
      if (box.dataset.enh) return;
      const m = (box.textContent || '').match(/Kòmand #(\d{4})/);
      if (!m) return;
      const o = (db.orders || []).find(x => String(x.id).slice(-4) === m[1]);
      if (!o) return;
      box.dataset.enh = '1';
      let parts = [];
      if (Number(o.discount || 0) > 0) parts.push(`🎟️ Kipon ${esc(o.coupon || '')}: -${fmt(o.discount)}`);
      if (Number(o.creditUsed || 0) > 0) parts.push(`💳 Kredi: -${fmt(o.creditUsed)}`);
      if (parts.length) {
        const div = document.createElement('div');
        div.style.cssText = 'font-size:12px;color:#166534;margin-top:3px';
        div.innerHTML = parts.join('<br>');
        box.appendChild(div);
      }
    });
  }

  // ===== 19) ADMIN: KLIYAN, KREDI & KÒD REFERANS =====
  function renderAdminRefUsers() {
    const tab = document.getElementById('tab-admin');
    if (!tab) return;
    const users = arr(db.users);
    let box = document.getElementById('adminRefUsersBox');
    if (!box) {
      box = document.createElement('div');
      box.id = 'adminRefUsersBox';
      box.style.marginTop = '12px';
      const anchor = document.getElementById('adminOrders');
      if (anchor && anchor.parentNode) anchor.parentNode.insertBefore(box, anchor);
      else tab.appendChild(box);
    }
    const list = users.slice().sort((a, b) => Number(b.id) - Number(a.id));
    box.innerHTML = `
      <div class="sec-title"><h3>👥 Kliyan, Kredi & Kòd Referans (${list.length})</h3></div>
      ${list.length ? list.map(u => `
        <div class="box" style="padding:10px">
          <div style="display:flex;justify-content:space-between">
            <strong>${esc(u.name || 'Kliyan')}</strong>
            <span class="pill pill-green">${fmt(u.credit || 0)}</span>
          </div>
          <div style="font-size:12px;color:#555">📞 ${esc(u.phone || '-')}</div>
          <div style="font-size:12px;color:#0b1d33">🎁 Kòd: <b>${esc(u.referralCode || '-')}</b>${u.referredByName ? ' | Envite pa: ' + esc(u.referredByName) : ''}</div>
          <div style="display:flex;gap:5px;margin-top:6px;flex-wrap:wrap">
            <button class="btn-gold" style="padding:5px;width:auto;font-size:11px" onclick="adminAdjustCredit('${esc(u.id)}', 100)">+100 HTG</button>
            <button class="btn-red" style="padding:5px;width:auto;font-size:11px" onclick="adminAdjustCredit('${esc(u.id)}', -100)">-100 HTG</button>
          </div>
        </div>
      `).join('') : '<div class="box">Poko gen kliyan.</div>'}
    `;
  }

  window.adminAdjustCredit = async function (uid, delta) {
    try {
      await rtdb.ref('users/' + uid + '/credit').transaction(cur => Math.max(0, Number(cur || 0) + Number(delta || 0)));
      safeToast('Kredi mete ajou!');
    } catch (e) {
      safeToast('Erè: ' + e.message);
    }
  };

  // ===== 20) DETAY PWODWI (STÒK IJANS, RABÈ, ACHTE KOUNYE A, WHATSAPP, SIMILÈ) =====
  const origOpenDetail = window.openDetail;
  window.openDetail = function (id) {
    if (typeof origOpenDetail === 'function') origOpenDetail(id);
    const p = db.products.find(x => String(x.id) === String(id));
    if (!p) return;
    const box = document.querySelector('#detailContent .box');
    if (!box) return;

    const stock = Number(p.stock || 0);
    if (stock > 0 && stock <= 5 && !box.querySelector('.urgent-stock')) {
      const u = document.createElement('div');
      u.className = 'urgent-stock';
      u.textContent = `🔥 Sèlman ${stock} rete nan stòk!`;
      box.insertBefore(u, box.children[2]);
    }

    const d = discountInfo(p);
    const priceEl = box.querySelector('div[style*="color:#ff3b30"]');
    if (d.on && priceEl && !priceEl.querySelector('.dk-det-old')) {
      priceEl.innerHTML += ` <span class="dk-det-old" style="font-size:13px;color:#999;text-decoration:line-through;font-weight:normal;margin-left:6px">${Number(d.old).toLocaleString()} HTG</span> <span class="dk-badge" style="position:static;display:inline-block">-${d.pct}%</span>`;
    }

    const addBtn = box.querySelector('button.btn-gold');
    if (addBtn && !document.getElementById('buyNowBtn')) {
      const buy = document.createElement('button');
      buy.id = 'buyNowBtn';
      buy.className = 'btn-primary';
      buy.style.marginTop = '6px';
      buy.textContent = 'ACHTE KOUNYE A →';
      buy.onclick = function () {
        if (typeof addDetailToCart === 'function') addDetailToCart();
        showTab('checkout');
      };
      addBtn.parentNode.insertBefore(buy, addBtn.nextSibling);

      const wa = document.createElement('button');
      wa.className = 'btn-wa';
      wa.textContent = '💬 Pataje sou WhatsApp';
      wa.onclick = function () {
        const txt = encodeURIComponent(`Gade pwodwi sa a sou DERALEX: ${p.name} — ${fmt(p.price)}. Lyen: https://simonderwin18-ux.github.io/deralex-app/`);
        window.open('https://wa.me/?text=' + txt, '_blank');
      };
      buy.parentNode.insertBefore(wa, buy.nextSibling);
    }

    if (!document.getElementById('similarBox')) {
      const sim = document.createElement('div');
      sim.id = 'similarBox';
      sim.className = 'box';
      const similar = db.products.filter(x => String(x.id) !== String(id) && x.cat === p.cat).slice(0, 4);
      if (similar.length) {
        sim.innerHTML = `<strong>Pwodwi ki sanble</strong><div class="similar-grid">` +
          similar.map(s => `
            <div class="card" onclick="openDetail(${s.id})">
              <img src="${s.img}">
              <div class="card-body"><div>
                <div class="card-title">${esc(s.name)}</div>
                <div class="card-price">${fmt(s.price)}</div>
              </div></div>
            </div>`).join('') + `</div>`;
        document.getElementById('detailContent').appendChild(sim);
      }
    }
  };

  // ===== 21) WRAPPERS =====
  const origRenderAccount = window.renderAccount;
  window.renderAccount = function () {
    if (typeof origRenderAccount === 'function') origRenderAccount();
    ensureAccountRefBox();
    updateAccountRefBox();
    enhanceOrdersWithDiscounts();
  };

  const origRenderAdmin = window.renderAdmin;
  window.renderAdmin = function () {
    if (typeof origRenderAdmin === 'function') origRenderAdmin();
    renderAdminRefUsers();
  };

  const origShowTab = window.showTab;
  window.showTab = function (t) {
    if (typeof origShowTab === 'function') origShowTab(t);
    if (t === 'checkout') { ensureCheckoutExtras(); updateCheckoutTotal(); }
    if (t === 'account') { ensureAccountRefBox(); updateAccountRefBox(); enhanceOrdersWithDiscounts(); }
    if (t === 'admin') { renderAdminRefUsers(); }
    if (t === 'accueil') { renderHomeTrack(); updateShip(); renderRewards(); updateHomeRefBanner(); renderHomeReviews(); }
  };

  const origUpdateBadge = window.updateBadge;
  window.updateBadge = function () {
    if (typeof origUpdateBadge === 'function') origUpdateBadge();
    updateShip();
  };

  // ===== 22) KOUTE FIREBASE =====
  rtdb.ref('users').on('value', snap => {
    const users = arr(snap.val());
    const existingCodes = new Set(users.map(u => String(u.referralCode || '').toUpperCase()).filter(Boolean));
    users.forEach(u => {
      if (!u.referralCode) {
        const code = genRefCode(u.name, u.phone, u.id, existingCodes);
        existingCodes.add(code);
        rtdb.ref('users/' + u.id + '/referralCode').set(code);
      }
      if (u.credit === undefined) rtdb.ref('users/' + u.id + '/credit').set(0);
      if (local.loggedUser && String(local.loggedUser.id) === String(u.id)) {
        local.loggedUser = Object.assign({}, local.loggedUser, u);
        saveLocal();
      }
    });
    updateHomeRefBanner();
    const adminTab = document.getElementById('tab-admin');
    if (adminTab && !adminTab.classList.contains('hidden')) renderAdminRefUsers();
  });

  rtdb.ref('orders').on('value', () => {
    renderHomeTrack();
    if (local.loggedUser && Number(local.loggedUser.credit || 0) >= 0) {
      if (!document.getElementById('tab-checkout').classList.contains('hidden')) updateCheckoutTotal();
    }
  });

  rtdb.ref('reviews').on('value', () => renderHomeReviews());

  // ===== 23) INISYALIZE =====
  if (local.loggedUser) attachUserListener(local.loggedUser.id);
  ensureAccountRefBox();
  ensureCheckoutExtras();
  renderRewards();
  renderFlash();
  renderProducts();
  updateShip();
  renderHomeTrack();
  renderHomeReviews();
  updateHomeRefBanner();
  updateCheckoutTotal();
});