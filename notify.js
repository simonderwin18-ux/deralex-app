window.addEventListener('load', function () {
  const NKEY = 'deralex_notif_v1';
  let nstate = JSON.parse(localStorage.getItem(NKEY)) || {
    seenUsers: null,
    seenOrders: null,
    seenMsgKeys: null,
    orderStatus: {},
    soundOn: true
  };
  function saveN() { localStorage.setItem(NKEY, JSON.stringify(nstate)); }

  // 1) Son + Vibre
  let audioCtx = null;
  function playBeep() {
    try {
      if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      const o = audioCtx.createOscillator();
      const g = audioCtx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(880, audioCtx.currentTime);
      o.frequency.setValueAtTime(1150, audioCtx.currentTime + 0.15);
      g.gain.setValueAtTime(0.25, audioCtx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.45);
      o.connect(g); g.connect(audioCtx.destination);
      o.start(); o.stop(audioCtx.currentTime + 0.45);
    } catch (e) {}
  }

  function sendNotify(title, body) {
    if (navigator.vibrate) navigator.vibrate([200, 100, 200]);
    if (nstate.soundOn) playBeep();
    if (typeof toast === 'function') toast(title + ' — ' + body);
    if ('Notification' in window && Notification.permission === 'granted') {
      try {
        const n = new Notification(title, {
          body: body,
          icon: 'https://placehold.co/192x192/0b1d33/d4a359.png?text=D',
          badge: 'https://placehold.co/192x192/0b1d33/d4a359.png?text=D',
          vibrate: [200, 100, 200]
        });
        n.onclick = function () {
          window.focus();
          if (typeof showTab === 'function') showTab('admin');
          n.close();
        };
      } catch (e) {}
    }
  }

  // Bouton pou aktive notifikasyon
  function injectNotifButton() {
    if (document.getElementById('notifBtnBox')) return;
    const box = document.createElement('div');
    box.id = 'notifBtnBox';
    box.style.cssText = 'position:fixed;bottom:76px;right:10px;z-index:900';
    box.innerHTML = `<button id="btnReqNotif" style="background:#0b1d33;color:#fff;border:2px solid #d4a359;border-radius:20px;padding:8px 12px;font-size:11px;font-weight:bold;box-shadow:0 2px 8px rgba(0,0,0,.3)">🔔 Aktive Notifikasyon</button>`;
    document.body.appendChild(box);
    document.getElementById('btnReqNotif').onclick = function () {
      playBeep();
      if ('Notification' in window) {
        Notification.requestPermission().then(p => {
          if (p === 'granted') {
            box.style.display = 'none';
            toast('Notifikasyon aktive!');
            sendNotify('DERALEX', 'Notifikasyon ou pare! W ap resevwa alèt.');
          } else {
            toast('Pèmisyon notifikasyon refize.');
          }
        });
      } else {
        toast('Navigatè sa a pa sipòte notifikasyon.');
      }
    };
    if ('Notification' in window && Notification.permission === 'granted') {
      box.style.display = 'none';
    }
  }

  // 2) Koute kliyan yo
  if (typeof rtdb !== 'undefined') {
    rtdb.ref('users').on('value', snap => {
      const users = snap.val() ? Object.values(snap.val()) : [];
      if (nstate.seenUsers === null) {
        nstate.seenUsers = users.map(u => String(u.id));
        saveN();
      } else {
        users.forEach(u => {
          const sid = String(u.id);
          if (!nstate.seenUsers.includes(sid)) {
            nstate.seenUsers.push(sid);
            saveN();
            sendNotify('👤 Nouvo Kliyan', (u.name || 'Kliyan') + ' — ' + (u.phone || '') + ' (' + (u.zone || '') + ')');
          }
        });
      }
      renderAdminUsers(users);
    });

    // 3) Koute kòmand yo
    rtdb.ref('orders').on('value', snap => {
      const orders = snap.val() ? Object.values(snap.val()) : [];
      if (nstate.seenOrders === null) {
        nstate.seenOrders = orders.map(o => String(o.id));
        orders.forEach(o => { nstate.orderStatus[String(o.id)] = o.status; });
        saveN();
      } else {
        orders.forEach(o => {
          const sid = String(o.id);
          if (!nstate.seenOrders.includes(sid)) {
            nstate.seenOrders.push(sid);
            nstate.orderStatus[sid] = o.status;
            saveN();
            sendNotify('🛍️ Nouvo Kòmand #' + sid.slice(-4), (o.name || '') + ' — ' + Number(o.total || 0).toLocaleString() + ' HTG (' + (o.zone || '') + ')');
          } else {
            const prev = nstate.orderStatus[sid];
            if (prev && o.status && prev !== o.status) {
              nstate.orderStatus[sid] = o.status;
              saveN();
              const u = local.loggedUser;
              if (u && (String(o.userId) === String(u.id) || o.phone === u.phone)) {
                sendNotify('📦 Kòmand #' + sid.slice(-4), 'Nouvo estati: ' + o.status);
              } else {
                sendNotify('📦 Kòmand #' + sid.slice(-4), 'Estati chanje: ' + o.status);
              }
            }
          }
        });
      }
    });

    // 4) Koute chat
    rtdb.ref('messages').limitToLast(15).on('value', snap => {
      const keys = [];
      const msgs = [];
      snap.forEach(ch => { keys.push(ch.key); msgs.push(ch.val()); });
      if (nstate.seenMsgKeys === null) {
        nstate.seenMsgKeys = keys;
        saveN();
      } else {
        keys.forEach((k, i) => {
          if (!nstate.seenMsgKeys.includes(k)) {
            nstate.seenMsgKeys.push(k);
            saveN();
            const m = msgs[i] || {};
            if (m.from === 'me') sendNotify('💬 Nouvo Mesaj Kliyan', m.text || '');
            else if (m.from === 'admin') sendNotify('💬 Mesaj Admin', m.text || '');
          }
        });
      }
    });
  }

  // 5) Lis Kliyan yo nan Admin
  function renderAdminUsers(users) {
    const adminTab = document.getElementById('tab-admin');
    if (!adminTab) return;
    let box = document.getElementById('adminUsersBox');
    if (!box) {
      box = document.createElement('div');
      box.id = 'adminUsersBox';
      box.style.marginTop = '14px';
      const ref = document.getElementById('adminOrders');
      if (ref && ref.parentNode) {
        ref.parentNode.insertBefore(box, ref.nextSibling);
      } else {
        adminTab.appendChild(box);
      }
    }
    const list = (users || []).slice().sort((a, b) => Number(b.id) - Number(a.id));
    box.innerHTML = `
      <div class="sec-title"><h3>👥 Kliyan ki Kreye Kont (${list.length})</h3></div>
      ${list.length ? list.map(u => `
        <div class="box" style="padding:10px">
          <strong>${u.name || 'Kliyan'}</strong>
          <div style="font-size:12px;color:#555">📞 ${u.phone || '-'} ${u.email ? '| ✉️ ' + u.email : ''}</div>
          <div style="font-size:12px;color:#555">📍 ${u.zone || '-'} — ${u.addr || ''}</div>
          <div style="font-size:11px;color:#888">Kreye: ${u.date || '-'}</div>
        </div>
      `).join('') : '<div class="box">Poko gen kliyan.</div>'}
    `;
  }

  injectNotifButton();
});
