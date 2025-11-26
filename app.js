// keys
const LS_LISTINGS = 'market_listings_v1';
const LS_USER = 'market_user_v1';
const LS_CART = 'market_cart_v1';

// DOM
const grid = document.getElementById('grid');
const searchInput = document.getElementById('search');
const catFilter = document.getElementById('catFilter');
const minPrice = document.getElementById('minPrice');
const maxPrice = document.getElementById('maxPrice');
const sortSelect = document.getElementById('sort');
const resultsInfo = document.getElementById('resultsInfo');

const authPanel = document.getElementById('authPanel');
const authModal = document.getElementById('authModal');
const authForm = document.getElementById('authForm');
const btnOpenAuth = document.getElementById('btnOpenAuth');
const btnCloseAuth = document.getElementById('btnCloseAuth');

const addModal = document.getElementById('addModal');
const addForm = document.getElementById('addForm');
const btnOpenAdd = document.getElementById('btnOpenAdd');
const btnCancelAdd = document.getElementById('btnCancelAdd');
const previewImages = document.getElementById('previewImages');
const adImagesInput = document.getElementById('adImages');

const detailsModal = document.getElementById('detailsModal');
const detailsContent = document.getElementById('detailsContent');
const closeDetails = document.getElementById('closeDetails');

const cartItemsEl = document.getElementById('cartItems');
const cartTotalEl = document.getElementById('cartTotal');
const cartCountEl = document.getElementById('cartCount');
const btnOpenCart = document.getElementById('btnOpenCart');
const btnClearCart = document.getElementById('btnClearCart');

// state
let listings = JSON.parse(localStorage.getItem(LS_LISTINGS) || '[]');
let user = JSON.parse(localStorage.getItem(LS_USER) || 'null');
let cart = JSON.parse(localStorage.getItem(LS_CART) || '[]');
let editingId = null;
let tempFiles = [];

// helpers
function saveListings(){ localStorage.setItem(LS_LISTINGS, JSON.stringify(listings)); }
function saveUser(){ localStorage.setItem(LS_USER, JSON.stringify(user)); }
function saveCart(){ localStorage.setItem(LS_CART, JSON.stringify(cart)); }
function uid(){ return Date.now().toString(36) + Math.random().toString(36).slice(2,8); }
function esc(s){ if(s==null) return ''; return String(s).replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]); }

// --- Auth UI ---
btnOpenAuth.onclick = () => { authModal.classList.remove('hidden'); if(user){ document.getElementById('userName').value = user.name || ''; document.getElementById('userPhone').value = user.phone || ''; document.getElementById('userEmail').value = user.email || ''; } }
document.getElementById('btnCloseAuth').onclick = ()=> authModal.classList.add('hidden');

authForm.onsubmit = (e)=>{
  e.preventDefault();
  const name = document.getElementById('userName').value.trim();
  const phone = document.getElementById('userPhone').value.trim();
  const email = document.getElementById('userEmail').value.trim();
  if(!name || !phone) return alert('الاسم ورقم الهاتف مطلوبان');
  user = { id: user?.id || uid(), name, phone, email };
  saveUser();
  renderAuthPanel();
  authModal.classList.add('hidden');
};

// render auth panel
function renderAuthPanel(){
  if(!user){
    authPanel.innerHTML = `<div>أنت زائر. سجّل كبائع لعرض إعلاناتك.</div><button id="startAuth" class="btn btn-primary full">التسجيل كبائع</button>`;
    document.getElementById('startAuth').onclick = ()=> authModal.classList.remove('hidden');
    return;
  }
  authPanel.innerHTML = `<div><strong>${esc(user.name)}</strong></div><div class="muted">${esc(user.phone)}</div>
    <div style="margin-top:8px"><button id="logoutBtn" class="btn btn-outline">تسجيل الخروج</button></div>`;
  document.getElementById('logoutBtn').onclick = ()=> { if(!confirm('تسجيل الخروج؟')) return; user=null; saveUser(); renderAuthPanel(); renderListings(); renderMyListings(); };
}

// --- Add/Edit modal ---
btnOpenAdd.onclick = ()=> { if(!user) return alert('سجل كبائع أولاً'); openAddModal(); };
function openAddModal(listing=null){
  tempFiles=[]; previewImages.innerHTML=''; addModal.classList.remove('hidden');
  if(listing){
    editingId = listing.id;
    document.getElementById('adTitle').value = listing.title || '';
    document.getElementById('adBrand').value = listing.brand || '';
    document.getElementById('adCategory').value = listing.category || '';
    document.getElementById('adModel').value = listing.model || '';
    document.getElementById('adYear').value = listing.year || '';
    document.getElementById('adPrice').value = listing.price || '';
    document.getElementById('adPhone').value = listing.phone || user.phone || '';
    document.getElementById('adImgUrl').value = listing.imgUrl || '';
    document.getElementById('adDescription').value = listing.description || '';
    (listing.images||[]).forEach(src=> addPreviewFromSrc(src));
  } else {
    editingId = null; addForm.reset(); document.getElementById('adPhone').value = user?.phone || '';
  }
}
btnCancelAdd.onclick = ()=> { addModal.classList.add('hidden'); tempFiles=[]; previewImages.innerHTML=''; editingId=null; };

// image preview helpers
function createThumb(src, removable=true, onRemove=null){
  const wrap = document.createElement('div'); wrap.className='img-thumb';
  const img = document.createElement('img'); img.src = src;
  const btn = document.createElement('button'); btn.className='thumb-remove'; btn.textContent='حذف';
  wrap.appendChild(img);
  if(removable){ wrap.appendChild(btn); btn.onclick = ()=> { wrap.remove(); if(onRemove) onRemove(src); } }
  return wrap;
}
function addPreviewFromSrc(src){ previewImages.appendChild(createThumb(src,true, s=>{ tempFiles = tempFiles.filter(x=>x!==s); })) }

// read files
adImagesInput.onchange = (e)=>{
  const files = Array.from(e.target.files||[]);
  files.forEach(file=>{
    if(!file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = ev => { tempFiles.push(ev.target.result); addPreviewFromSrc(ev.target.result); }
    reader.readAsDataURL(file);
  });
  adImagesInput.value = '';
};

// save listing
addForm.onsubmit = e=>{
  e.preventDefault();
  if(!user) return alert('يجب تسجيل حساب بائع');
  const data = {
    title: document.getElementById('adTitle').value.trim(),
    brand: document.getElementById('adBrand').value.trim(),
    category: document.getElementById('adCategory').value.trim(),
    model: document.getElementById('adModel').value.trim(),
    year: document.getElementById('adYear').value.trim(),
    price: Number(document.getElementById('adPrice').value) || 0,
    phone: document.getElementById('adPhone').value.trim() || user.phone,
    description: document.getElementById('adDescription').value.trim(),
    imgUrl: document.getElementById('adImgUrl').value.trim(),
  };
  if(editingId){
    const idx = listings.findIndex(l=>l.id===editingId); if(idx===-1) return alert('الإعلان غير موجود');
    if(listings[idx].sellerId !== user.id) return alert('ليس لديك صلاحية تعديل هذا الإعلان');
    listings[idx] = { ...listings[idx], ...data, images: [...(listings[idx].images||[]), ...tempFiles] };
  } else {
    const newL = { id: uid(), sellerId: user.id, sellerName: user.name, createdAt: new Date().toISOString(), images:[...tempFiles], ...data };
    if(newL.images.length===0 && newL.imgUrl) newL.images.push(newL.imgUrl);
    listings.unshift(newL);
  }
  saveListings(); addModal.classList.add('hidden'); tempFiles=[]; previewImages.innerHTML=''; editingId=null; renderListings(); renderMyListings(); fillCategoryFilter();
};

// --- render listings ---
function renderListings(){
  const q = searchInput.value.trim().toLowerCase();
  const cat = catFilter.value;
  const minP = Number(minPrice.value) || 0;
  const maxP = Number(maxPrice.value) || Infinity;
  let result = listings.filter(l=>{
    if(q){
      const txt = (l.title + ' ' + l.brand + ' ' + l.model + ' ' + l.description).toLowerCase();
      if(!txt.includes(q)) return false;
    }
    if(cat && l.category !== cat) return false;
    if(l.price < minP || l.price > maxP) return false;
    return true;
  });
  const sortVal = sortSelect.value;
  if(sortVal === 'price_asc') result.sort((a,b)=>a.price-b.price);
  else if(sortVal === 'price_desc') result.sort((a,b)=>b.price-a.price);
  else result.sort((a,b)=> new Date(b.createdAt) - new Date(a.createdAt));

  grid.innerHTML = result.map(l=>{
    const img = (l.images && l.images[0]) ? l.images[0] : (l.imgUrl||'');
    return `<div class="card" data-id="${l.id}">
      <img src="${esc(img)}" onerror="this.src='placeholder.png'">
      <div class="card-body">
        <div class="card-title">${esc(l.title)}</div>
        <div class="card-meta">${esc(l.brand)} • ${esc(l.model)} • ${esc(l.year||'')}</div>
        <div class="card-meta">السعر: ${esc(String(l.price))}</div>
        <div class="card-meta">البائع: ${esc(l.sellerName||'غير معروف')}</div>
        <div class="card-actions">
          <button class="btn btn-outline" data-action="view" data-id="${l.id}">تفاصيل</button>
          ${user && l.sellerId === user.id ? `<button class="btn" data-action="edit" data-id="${l.id}">تعديل</button>
          <button class="btn btn-outline" data-action="delete" data-id="${l.id}">حذف</button>` : `<button class="btn btn-primary" data-action="contact" data-id="${l.id}">اتصل بالبائع</button>`}
        </div>
      </div></div>`;
  }).join('');
  document.querySelectorAll('[data-action="view"]').forEach(b=>b.onclick=()=> openDetails(b.dataset.id));
  document.querySelectorAll('[data-action="edit"]').forEach(b=>b.onclick=()=> { const l = listings.find(x=>x.id===b.dataset.id); openAddModal(l); });
  document.querySelectorAll('[data-action="delete"]').forEach(b=>b.onclick=()=>{
    if(!confirm('حذف الإعلان؟')) return; const id=b.dataset.id; listings=listings.filter(x=>x.id!==id); saveListings(); renderListings(); renderMyListings(); fillCategoryFilter();
  });
  document.querySelectorAll('[data-action="contact"]').forEach(b=>b.onclick=()=> {
    const l = listings.find(x=>x.id===b.dataset.id); if(!l) return alert(`اتصل بالبائع: ${l.phone || 'غير متوفر'}`);
  });

  resultsInfo.textContent = `${result.length} نتيجة`;
  document.getElementById('noResults').classList.toggle('hidden', result.length>0);
}

// --- details ---
function openDetails(id){
  const l = listings.find(x=>x.id===id); if(!l) return;
  let left = `<div>`;
  if(l.images && l.images.length>0){
    l.images.forEach((src,idx)=> left += `<div style="margin-bottom:10px;position:relative"><img src="${esc(src)}" class="details-img"><div style="position:absolute;left:8px;top:8px">${(user && user.id===l.sellerId) ? `<button class="btn btn-outline del-img" data-idx="${idx}" data-id="${l.id}">حذف صورة</button>` : ''}</div></div>`);
  } else left += `<img src="${esc(l.imgUrl||'placeholder.png')}" class="details-img">`;
  left += `</div>`;
  const right = `<div><h3>${esc(l.title)}</h3><div class="muted">${esc(l.brand)} • ${esc(l.model)} • ${esc(l.year||'')}</div><p style="margin-top:12px">${esc(l.description||'')}</p><p style="font-weight:700;margin-top:8px">السعر: ${esc(String(l.price||'---'))}</p><p class="muted">البائع: ${esc(l.sellerName||'غير معروف')}</p><p class="muted">الهاتف: ${esc(l.phone||'غير متوفر')}</p></div>`;
  detailsContent.innerHTML = `<div class="details-grid">${left}${right}</div><div style="margin-top:12px"><button id="closeDetailsBtn" class="btn btn-outline">إغلاق</button></div>`;
  detailsModal.classList.remove('hidden');

  detailsContent.querySelectorAll('.del-img').forEach(btn=> btn.onclick=()=>{
    const idx = Number(btn.dataset.idx); const id = btn.dataset.id; const li = listings.find(x=>x.id===id); if(!li) return;
    if(!user || user.id !== li.sellerId) return alert('غير مسموح'); if(!confirm('حذف هذه الصورة؟')) return;
    li.images.splice(idx,1); saveListings(); openDetails(id);
  });
  document.getElementById('closeDetailsBtn').onclick = ()=> detailsModal.classList.add('hidden');
}
closeDetails.onclick = ()=> detailsModal.classList.add('hidden');

// --- cart ---
function addToCart(id, qty=1){
  const existing = cart.find(x=>x.id===id);
  if(existing) existing.qty += qty; else cart.push({ id, qty });
  saveCart(); renderCart();
}
function renderCart(){
  cartItemsEl.innerHTML = cart.map(item=>{
    const l = listings.find(x=>x.id===item.id); if(!l) return '';
    return `<div class="cart-item"><img src="${esc((l.images&&l.images[0])?l.images[0]:l.imgUrl||'placeholder.png')}"><div style="flex:1"><div>${esc(l.title)}</div><div class="muted">${esc(l.sellerName)}</div></div><div>${item.qty} × ${esc(String(l.price))}</div><div><button class="btn btn-outline remove" data-id="${item.id}">حذف</button></div></div>`;
  }).join('');
  cartItemsEl.querySelectorAll('.remove').forEach(b=>b.onclick=()=>{ cart = cart.filter(x=>x.id!==b.dataset.id); saveCart(); renderCart(); });
  const total = cart.reduce((s,i)=>{ const l=listings.find(x=>x.id===i.id); return s + (l? l.price * i.qty : 0); },0);
  cartTotalEl.textContent = total; cartCountEl.textContent = cart.reduce((s,i)=>s+i.qty,0);
}
btnClearCart.onclick = ()=> { if(confirm('تفريغ السلة؟')){ cart=[]; saveCart(); renderCart(); } }
btnOpenCart.onclick = ()=> { alert('اضغط على السلة في الجزء الأيمن لعرضها.'); }

// --- my listings ---
const myListingsEl = document.getElementById('myListings');
function renderMyListings(){
  if(!user){ myListingsEl.innerHTML = '<div class="muted">سجل كبائع لعرض إعلاناتك هنا.</div>'; return; }
  const mine = listings.filter(l=>l.sellerId===user.id);
  if(mine.length===0){ myListingsEl.innerHTML = '<div class="muted">ليس لديك إعلانات بعد.</div>'; return; }
  myListingsEl.innerHTML = mine.map(l=>`<div class="manager-item"><div><strong>${esc(l.title)}</strong><div class="muted">${esc(l.brand)} • ${esc(l.model)}</div></div><div style="display:flex;gap:6px"><button class="btn edit" data-id="${l.id}">تعديل</button><button class="btn btn-outline del" data-id="${l.id}">حذف</button></div></div>`).join('');
  myListingsEl.querySelectorAll('.edit').forEach(b=>b.onclick=()=> { const l=listings.find(x=>x.id===b.dataset.id); openAddModal(l); });
  myListingsEl.querySelectorAll('.del').forEach(b=>b.onclick=()=> { if(!confirm('حذف الإعلان؟')) return; listings=listings.filter(x=>x.id!==b.dataset.id); saveListings(); renderListings(); renderMyListings(); fillCategoryFilter(); });
}

// --- filters helpers ---
function fillCategoryFilter(){ const cats = Array.from(new Set(listings.map(l=>l.category).filter(Boolean))); catFilter.innerHTML = `<option value="">كل التصنيفات</option>` + cats.map(c=>`<option value="${esc(c)}">${esc(c)}</option>`).join(''); }

// bind filters
searchInput.oninput = renderListings;
catFilter.onchange = renderListings;
minPrice.oninput = renderListings;
maxPrice.oninput = renderListings;
sortSelect.onchange = renderListings;
document.getElementById('btnClearFilters').onclick = ()=> { searchInput.value=''; catFilter.value=''; minPrice.value=''; maxPrice.value=''; sortSelect.value='new'; renderListings(); }

// init demo data
if(listings.length===0){
  listings = [
    { id: uid(), sellerId:'demo1', sellerName:'محمد', title:'تويوتا كورولا 2019', brand:'تويوتا', category:'سيدان', model:'كورولا', year:'2019', price:75000, phone:'0500000001', description:'بحالة ممتازة', images:['https://picsum.photos/seed/car1/800/600'] },
    { id: uid(), sellerId:'demo2', sellerName:'أحمد', title:'مرسيدس C200 2018', brand:'مرسيدس', category:'فاخرة', model:'C200', year:'2018', price:220000, phone:'0500000002', description:'داخلية جلد', images:['https://picsum.photos/seed/car2/800/600'] }
  ]; saveListings();
}

// startup
renderAuthPanel(); renderListings(); renderMyListings(); fillCategoryFilter(); renderCart();
