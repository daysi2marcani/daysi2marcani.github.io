// ======= Utilidades =======
const $ = (sel, root=document) => root.querySelector(sel);
const $$ = (sel, root=document) => Array.from(root.querySelectorAll(sel));
const money = n => `Bs ${n.toFixed(2)}`;
function toast(msg){
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('show');
  setTimeout(()=>t.classList.remove('show'),1800);
}
const store = {
  get(k, v){ try{ return JSON.parse(localStorage.getItem(k)) ?? v }catch{ return v } },
  set(k, v){ localStorage.setItem(k, JSON.stringify(v)) },
  del(k){ localStorage.removeItem(k) }
}

// ======= Datos del Menú =======
const PRODUCTS = [
  {id:'c1', name:'Espresso', cat:'Café', desc:'Corto y potente', price:8, img:'img/espresso.jpg'},
  {id:'c2', name:'Americano', cat:'Café', desc:'Suave y largo', price:10, img:'img/americano.jpeg'},
  {id:'c3', name:'Capuchino', cat:'Café', desc:'Espuma cremosa', price:14, img:'img/capuchino.jpg'},
  {id:'c4', name:'Latte Vainilla', cat:'Café', desc:'Dulce y sedoso', price:16, img:'img/latte_vainilla.jpeg'},
  {id:'f1', name:'Frappé Mocha', cat:'Frías', desc:'Frío y chocolatoso', price:18, img:'img/frappe_mocha.jpg'},
  {id:'f2', name:'Té Helado Limón', cat:'Frías', desc:'Refrescante', price:9, img:'img/te_helado_limon.jpg'},
  {id:'p1', name:'Cheesecake Maracuyá', cat:'Postres', desc:'Ácido y dulce', price:17, img:'img/cheesecake_maracuya.avif'},
  {id:'p2', name:'Brownie Nuez', cat:'Postres', desc:'Fudge casero', price:12, img:'img/brownie_nuez.jpg'},
  {id:'s1', name:'Sándwich Jamón & Queso', cat:'Snacks', desc:'Tostado', price:13, img:'img/sandwich_jqy.jpg'},
  {id:'s2', name:'Croissant Mantequilla', cat:'Snacks', desc:'Hojaldre', price:9, img:'img/croissant_mantequilla.jpg'}
];

// ======= Estado (por usuario) =======
let currentUser = store.get('cafe_user', null); 
function cartKey(){ return 'cart_' + (currentUser?.u || 'guest'); }
function getCart(){ return store.get(cartKey(), []); }
function setCart(items){ store.set(cartKey(), items); renderCart(); }

// ======= Renderizado del menú =======
const grid = $('#grid');
function card(p){
  const el = document.createElement('article');
  el.className='card'; el.setAttribute('role','listitem');
  el.innerHTML = `
    <div class="thumb"><img src="${p.img}" alt="${p.name}" /></div>
    <h3>${p.name}</h3>
    <p class="muted">${p.cat} · ${p.desc}</p>
    <div class="row">
      <div class="price">${money(p.price)}</div>
      <button class="btn add" data-id="${p.id}">Agregar</button>
    </div>
    <div class="row" style="justify-content: flex-start; padding: 0 14px 14px;">
      <button class="btn commentBtn" data-id="${p.id}">Comentarios</button>
    </div>`;
  return el;
}

function renderMenu(){
  const q = $('#search').value.trim().toLowerCase();
  const cat = $('#category').value;
  const list = PRODUCTS.filter(p =>
    (!cat || p.cat === cat) && (!q || (p.name+" "+p.desc).toLowerCase().includes(q))
  );
  grid.innerHTML = '';
  if(!list.length){
    const d = document.createElement('div'); d.className='empty'; d.textContent='No hay resultados con esos filtros.'; grid.append(d); return;
  }
  list.forEach(p => grid.append(card(p)));
}

// ======= Carrito =======
function renderCart(){
  const items = getCart();
  const wrap = $('#cartList'); wrap.innerHTML='';
  const totalQty = items.reduce((sum,it)=>sum + it.qty, 0);
  const cartCountEl = $('#cartCount');
  if(totalQty > 0){
    cartCountEl.textContent = totalQty;
    cartCountEl.style.display = 'inline-block';
  } else {
    cartCountEl.style.display = 'none';
  }
  if(!items.length){ wrap.innerHTML = '<div class="empty">Tu carrito está vacío.</div>'; }
  
  // Eliminado subtotal
  // let subtotal = 0;
  let total = 0;
  
  items.forEach(it=>{
    total += it.price * it.qty;
    const row = document.createElement('div'); row.className='cart-item';
    row.innerHTML = `
      <div style="width:48px;height:48px;border-radius:10px;background:#23232a;display:grid;place-items:center;font-size:12px">🍰</div>
      <div>
        <div style="font-weight:600">${it.name}</div>
        <div class="muted" style="font-size:12px">${money(it.price)} · ${it.cat}</div>
      </div>
      <div class="qty">
        <button class="dec" data-id="${it.id}">–</button>
        <span>${it.qty}</span>
        <button class="inc" data-id="${it.id}">+</button>
        <button class="rem" data-id="${it.id}" title="Quitar" style="margin-left:6px">✕</button>
      </div>`;
    wrap.append(row);
  })
  
  // Ya no mostramos subtotal
  // $('#subTotal').textContent = money(subtotal);
  $('#grandTotal').textContent = money(total);
  $('#ckTotal').textContent = money(total);
}

function addToCart(id){
  const p = PRODUCTS.find(x=>x.id===id); if(!p) return;
  const items = getCart();
  const it = items.find(x=>x.id===id);
  if(it) it.qty++; else items.push({id:p.id,name:p.name,cat:p.cat,price:p.price,qty:1});
  setCart(items); toast(`${p.name} agregado al carrito.`);
}
function changeQty(id, delta){
  const items = getCart();
  const it = items.find(x=>x.id===id);
  if(!it) return; it.qty += delta; if(it.qty<=0) items.splice(items.indexOf(it),1);
  setCart(items);
}
function removeItem(id){ setCart(getCart().filter(x=>x.id!==id)); }
function clearCart(){ setCart([]); toast('Carrito vaciado.'); }

// ======= Comentarios =======
let currentProductId = null;
function openComments(id){ currentProductId = id; renderComments(id); openModal('#commentModal'); }
function renderComments(id){
  const comments = store.get('comments_'+id, []);
  const list = $('#commentList');
  list.innerHTML = comments.length
    ? comments.map(c=>`<div style="border-bottom:1px solid #2a2a2f;padding:6px 0 6px 0 14px;">${c}</div>`).join('')
    : '<p class="muted" style="padding:0 14px;">No hay comentarios aún.</p>';
}

// ======= Login / Registro =======
function setGreeting(){ $('#greeting').textContent = currentUser ? 'Hola, '+currentUser.u : 'Invitado'; }
function saveUser(u){ currentUser = {u}; store.set('cafe_user', currentUser); setGreeting(); $('#loginBtn').style.display='none'; $('#logoutBtn').style.display='inline-flex'; }
function logout(){ currentUser = null; store.del('cafe_user'); setGreeting(); $('#loginBtn').style.display='inline-flex'; $('#logoutBtn').style.display='none'; toast('Sesión cerrada.'); }

function openModal(id){ const m=$(id); m.classList.add('show'); m.setAttribute('aria-hidden','false'); }
function closeModal(id){ const m=$(id); m.classList.remove('show'); m.setAttribute('aria-hidden','true'); }

function register(u,p){
  const users = store.get('cafe_users', {});
  if(users[u]) return {ok:false,msg:'Usuario ya existe'};
  users[u] = {p}; store.set('cafe_users', users); return {ok:true};
}
function login(u,p){
  const users = store.get('cafe_users', {});
  if(!users[u]) return {ok:false,msg:'No existe. Regístrate.'};
  if(users[u].p !== p) return {ok:false,msg:'Contraseña incorrecta'};
  return {ok:true};
}

// ======= Checkout =======
function placeOrder(){
  const total = $('#grandTotal').textContent;
  const name = $('#ckName').value.trim();
  const phone = $('#ckPhone').value.trim();
  const addr = $('#ckAddr').value.trim();
  if(!getCart().length) return toast('Tu carrito está vacío.');
  if(!name || !phone || !addr) return toast('Completa tus datos para continuar.');
  const orderId = 'AND-'+Math.random().toString(36).slice(2,8).toUpperCase();
  if(currentUser){
    const key = 'orders_'+currentUser.u;
    const list = store.get(key, []);
    list.push({id:orderId, total: total, when: new Date().toISOString(), items: getCart()});
    store.set(key, list);
  }
  clearCart(); closeModal('#checkoutModal'); toast('Pedido confirmado: '+orderId);
}

// ======= Eventos =======
function wire(){
  $('#search').addEventListener('input', renderMenu);
  $('#category').addEventListener('change', renderMenu);
  $('#clearFilters').addEventListener('click', ()=>{ $('#search').value=''; $('#category').value=''; renderMenu(); })

  grid.addEventListener('click', e=>{
    const btn = e.target.closest('.add');
    if(btn) addToCart(btn.dataset.id);
    const cb = e.target.closest('.commentBtn');
    if(cb) openComments(cb.dataset.id);
  })

  $('#cartBtn').addEventListener('click', ()=> $('#drawer').classList.add('open'))
  $('#closeCart').addEventListener('click', ()=> $('#drawer').classList.remove('open'))

  $('#cartList').addEventListener('click', e=>{
    const id = e.target.dataset.id;
    if(e.target.classList.contains('inc')) changeQty(id, +1);
    if(e.target.classList.contains('dec')) changeQty(id, -1);
    if(e.target.classList.contains('rem')) removeItem(id);
  })

  $('#clearCartBtn').addEventListener('click', clearCart)

  $('#loginBtn').addEventListener('click', ()=>{
    $('#userField').value = '';
    $('#passField').value = '';
    openModal('#loginModal');
  })
  $('#closeLogin').addEventListener('click', ()=> closeModal('#loginModal'))
  $('#doRegister').addEventListener('click', ()=>{
    const u = $('#userField').value.trim();
    const p = $('#passField').value;
    if(!u || !p) return toast('Completa usuario y contraseña.');
    const r = register(u,p);
    if(!r.ok) return toast(r.msg);
    saveUser(u);
    closeModal('#loginModal');
    toast('Registro exitoso.');
    renderCart();
  })
  $('#doLogin').addEventListener('click', ()=>{
    const u = $('#userField').value.trim();
    const p = $('#passField').value;
    if(!u || !p) return toast('Completa usuario y contraseña.');
    const r = login(u,p);
    if(!r.ok) return toast(r.msg);
    saveUser(u);
    closeModal('#loginModal');
    toast('Bienvenido, '+u+'!');
    renderCart();
  })
  $('#logoutBtn').addEventListener('click', logout)

  $('#checkoutBtn').addEventListener('click', ()=>{
    if(!currentUser){
      toast('Debes iniciar sesión para continuar.');
      openModal('#loginModal');
      return;
    }
    openModal('#checkoutModal');
  })
  $('#closeCheckout').addEventListener('click', ()=> closeModal('#checkoutModal'))
  $('#placeOrder').addEventListener('click', placeOrder)

  $('#closeComment').addEventListener('click', ()=> closeModal('#commentModal'))
  $('#addCommentBtn').addEventListener('click', ()=>{
    const txt = $('#newComment').value.trim();
    if(!txt) return toast('Comentario vacío.');
    const key = 'comments_'+currentProductId;
    const list = store.get(key, []);
    list.push(txt);
    store.set(key, list);
    $('#newComment').value = '';
    renderComments(currentProductId);
  })

  document.addEventListener('keydown', (e)=>{
    if(e.key==='Escape'){
      $('#drawer').classList.remove('open');
      $$('.modal').forEach(m=>m.classList.remove('show'));
    }
  })
}

// ======= Inicio =======
function init(){
  $('#year').textContent = new Date().getFullYear();
  setGreeting();
  if(currentUser){
    $('#loginBtn').style.display='none';
    $('#logoutBtn').style.display='inline-flex';
  }
  renderMenu();
  renderCart();
  wire();
}
init();
