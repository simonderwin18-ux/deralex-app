window.addEventListener('load', function () {
  const SB_URL = 'https://uygmmuwubyrvkvsqhuwy.supabase.co';
  const SB_KEY = 'sb_publishable_kCA0li5A6VTvtIyFnZM2Uw_Y3cOecp8';
  const SB_BUCKET = 'Deralex';
  let selectedVideoFile = null;

  // 1) Estil pou foto pa koupe + video + foto an gwo
  const st = document.createElement('style');
  st.textContent = `
    .card img,.flash-card img{object-fit:contain!important;background:#f8f9fa}
    #detailContent img{object-fit:contain!important;background:#f4f5f7;height:auto!important;max-height:400px!important;width:100%;cursor:zoom-in}
    #imgFullOverlay{position:fixed;inset:0;background:rgba(0,0,0,.92);z-index:9999;display:none;align-items:center;justify-content:center;padding:10px}
    #imgFullOverlay img{max-width:100%;max-height:100%;object-fit:contain;border-radius:8px}
    .vid-box{margin:10px 0;border-radius:10px;overflow:hidden;background:#000}
    .vid-box video{width:100%;max-height:280px;display:block}
  `;
  document.head.appendChild(st);

  const ov = document.createElement('div');
  ov.id = 'imgFullOverlay';
  ov.innerHTML = '<img id="imgFullSrc" src="">';
  ov.onclick = () => ov.style.display = 'none';
  document.body.appendChild(ov);

  window.openFullImg = function (src) {
    document.getElementById('imgFullSrc').src = src;
    document.getElementById('imgFullOverlay').style.display = 'flex';
  };

  // 2) Ajoute chan videyo nan fom Admin lan
  const btnAdd = document.querySelector('#tab-admin button[onclick="addProduct()"]');
  if (btnAdd && !document.getElementById('pVideoFile')) {
    const div = document.createElement('div');
    div.innerHTML = `
      <label style="font-size:13px;font-weight:bold;display:block;margin-bottom:4px">🎬 Chwazi Videyo Pwodwi (Opsyonel):</label>
      <input class="input" type="file" id="pVideoFile" accept="video/*" onchange="handleProductVideo(event)">
      <div id="pVideoPreview" style="margin-bottom:6px;font-size:12px;color:#0b1d33"></div>
      <div id="pUploadStatus" style="margin-bottom:8px;font-size:12px;font-weight:bold;color:#b8862d"></div>
    `;
    btnAdd.parentNode.insertBefore(div, btnAdd);
  }

  window.handleProductVideo = function (e) {
    const f = e.target.files[0];
    if (!f) return;
    if (f.size > 45 * 1024 * 1024) {
      toast('Videyo a twop gwo (max ~45 MB).');
      e.target.value = '';
      return;
    }
    selectedVideoFile = f;
    document.getElementById('pVideoPreview').innerHTML =
      'Videyo pare: <b>' + f.name + '</b> (' + (f.size / 1048576).toFixed(1) + ' MB)';
  };

  async function uploadVideo(file) {
    const ext = (file.name.split('.').pop() || 'mp4').toLowerCase();
    const fname = 'vid_' + Date.now() + '.' + ext;
    const url = SB_URL + '/storage/v1/object/' + SB_BUCKET + '/videos/' + fname;
    let res = await fetch(url, {
      method: 'POST',
      headers: {
        'apikey': SB_KEY,
        'Authorization': 'Bearer ' + SB_KEY,
        'Content-Type': file.type || 'video/mp4',
        'x-upsert': 'true'
      },
      body: file
    });
    if (!res.ok) throw new Error(await res.text());
    return SB_URL + '/storage/v1/object/public/' + SB_BUCKET + '/videos/' + fname;
  }

  // 3) Ranplase addProduct pou l monte videyo a
  window.addProduct = async function () {
    const name = document.getElementById('pName').value.trim();
    const price = parseFloat(document.getElementById('pPrice').value);
    const oldPrice = parseFloat(document.getElementById('pOldPrice').value) || price;
    const cat = document.getElementById('pCat').value;
    const sizes = document.getElementById('pSizes').value.trim() || 'Unique';
    const colors = document.getElementById('pColors').value.trim() || 'Standard';
    const stock = parseInt(document.getElementById('pStock').value) || 10;
    const urlImg = document.getElementById('pImg').value.trim();
    const img = (typeof newProductImg !== 'undefined' && newProductImg) || urlImg;

    if (!name || isNaN(price)) return toast('Antre non ak pri.');
    if (!img) return toast('Chwazi yon foto pou pwodwi a.');

    const stEl = document.getElementById('pUploadStatus');
    let videoUrl = '';
    try {
      if (selectedVideoFile) {
        stEl.textContent = 'Ap monte videyo a... tann kek segond...';
        videoUrl = await uploadVideo(selectedVideoFile);
        stEl.textContent = 'Videyo monte byen!';
      }
    } catch (err) {
      stEl.textContent = 'Erè videyo: ' + err.message;
      alert('Erè videyo: ' + err.message);
      return;
    }

    const np = {
      id: Date.now(), name, price, oldPrice, cat, sizes, colors, stock,
      img, video: videoUrl, rating: 5.0, reviews: 0, sold: 0
    };
    db.products.push(np);
    local.products = db.products;
    saveLocal();
    try { rtdb.ref('products/' + np.id).set(np); } catch (e) {}

    ['pName','pPrice','pOldPrice','pSizes','pColors','pStock','pImg','pImgFile'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.value = '';
    });
    const pv = document.getElementById('pImgPreview');
    if (pv) pv.innerHTML = '';
    const vf = document.getElementById('pVideoFile');
    if (vf) vf.value = '';
    const vp = document.getElementById('pVideoPreview');
    if (vp) vp.innerHTML = '';
    if (stEl) stEl.textContent = '';
    newProductImg = '';
    selectedVideoFile = null;

    toast('Pwodwi a ak videyo a monte!');
    renderProducts();
    renderFlash();
    renderAdminStock();
  };

  // 4) Ajoute video ak foto an gwo nan paj detay la
  const origDetail = window.openDetail;
  window.openDetail = function (id) {
    origDetail(id);
    const p = db.products.find(x => String(x.id) === String(id));
    if (!p) return;
    const box = document.querySelector('#detailContent .box');
    if (!box) return;
    const img = box.querySelector('img');
    if (img) {
      img.style.cursor = 'zoom-in';
      img.onclick = function () { window.openFullImg(this.src); };
      const old = box.querySelector('.vid-box');
      if (old) old.remove();
      if (p.video) {
        const vd = document.createElement('div');
        vd.className = 'vid-box';
        vd.innerHTML =
          '<div style="font-size:12px;color:#fff;background:#0b1d33;padding:4px 8px">🎬 Videyo Pwodwi a</div>' +
          '<video controls playsinline preload="metadata" src="' + p.video + '"></video>';
        img.parentNode.insertBefore(vd, img.nextSibling);
      }
    }
  };
});
