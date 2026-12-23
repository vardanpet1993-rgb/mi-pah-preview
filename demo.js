// Browser-only test environment. Never sends requests or contact information to a backend.
(() => {
  const base = new URL('./', document.currentScript.src);
  const catalog = fetch(new URL('catalog.json', base)).then(r => r.json());
  const storageKey = 'mi-pah-pages-demo-v1';
  let state = { signedIn: false, cart: [], orders: [] };
  const syncState = () => { try { state = JSON.parse(localStorage.getItem(storageKey) || 'null') || state; } catch {} state.catalogEdits ??= {}; };
  syncState();
  window.addEventListener('storage', event=>{if(event.key===storageKey)syncState();});
  const occasions = [
    ['Սեկրետ Սանտա', 'Secret Santa', 'Тайный Санта'],
    ['Ծնունդ', 'Birthday', 'День рождения'],
    ['Հարսանիք', 'Wedding', 'Свадьба'],
    ['Սեր', 'Love', 'Любовь'],
    ['Շնորհակալություն', 'Gratitude', 'Благодарность'],
    ['Գործնական', 'Business', 'Деловые'],
    ['Այլ առիթներ', 'Other occasions', 'Другие поводы']
  ].map((names,id) => ({id,names}));
  state.catalogEdits ??= {};
  async function currentCatalog() {
    const snapshot = await catalog;
    syncState();
    const gifts = new Map(snapshot.map(gift => [gift.id,{...gift,archived:false,stock_quantity:gift.stock_quantity===undefined?(gift.id===0?1:gift.id===30?0:5):gift.stock_quantity}]));
    for (const gift of Object.values(state.catalogEdits)) gifts.set(gift.id,{...gifts.get(gift.id),...gift,archived:gift.archived??false,stock_quantity:gift.stock_quantity===undefined?(gifts.get(gift.id)?.stock_quantity??0):gift.stock_quantity});
    return [...gifts.values()].sort((a,b) => a.id-b.id);
  }
  const save = () => { try { localStorage.setItem(storageKey, JSON.stringify(state)); } catch {} };
  const session = { user: { id: 'demo-user', email: 'demo@example.test' }, access_token: 'demo-only' };
  const listeners = new Set();
  const notify = event => listeners.forEach(fn => fn(event, state.signedIn ? session : null));
  const login = async () => { state.signedIn = true; save(); notify('SIGNED_IN'); return {data:{session}, error:null}; };
  const logout = async () => { state.signedIn = false; save(); notify('SIGNED_OUT'); return {error:null}; };
  const ok = data => ({data, error:null});
  window.supabase = {
    createClient: () => ({
      auth: {
        getSession: async () => ok({session: state.signedIn ? session : null}),
        onAuthStateChange: fn => { listeners.add(fn); return {data:{subscription:{unsubscribe:()=>listeners.delete(fn)}}}; },
        signInWithPassword: login, signUp: login, signOut: logout,
        resetPasswordForEmail: async () => ok({}), updateUser: async () => ok({user:session.user})
      },
      from: table => ({
        select: () => ({order: () => table === 'cart_items' ? Promise.resolve(ok(state.cart)) : {limit: async n => ok(state.orders.slice(0,n))}}),
        update: change => ({eq: async (_,id) => { const item = state.cart.find(row=>row.gift_id===id); if(item) item.quantity=change.quantity; save(); return ok(null); }}),
        delete: () => ({eq: async (_,id) => { state.cart=state.cart.filter(row=>row.gift_id!==id); save(); return ok(null); }})
      }),
      rpc: async (_, {p_gift}) => { const gift=(await currentCatalog()).find(row=>row.id===p_gift); const item=state.cart.find(row=>row.gift_id===p_gift); const quantity=Math.min(99,(item?.quantity??0)+1);if(!gift||gift.archived||(gift.stock_quantity!==null&&gift.stock_quantity<quantity))return {error:{code:'out_of_stock'}};if(item)item.quantity=quantity;else state.cart.push({gift_id:p_gift,quantity});save();return ok(null); }
    })
  };
  const originalFetch = window.fetch.bind(window);
  const json = (data,status=200) => new Response(JSON.stringify(data), {status,headers:{'Content-Type':'application/json'}});
  async function createOrder(payload, checkout) {
    if (state.orders.some(order => order.id === payload.id)) return json({id:payload.id},201);
    const gifts = await currentCatalog();
    const selected = checkout ? state.cart : payload.bundle ? payload.bundle.giftIds.map(gift_id=>({gift_id,quantity:payload.bundle.recipients.length})) : payload.giftId === null ? [] : [{gift_id:payload.giftId,quantity:1}];
    if (selected.some(({gift_id,quantity})=>{const gift=gifts.find(row=>row.id===gift_id);return !gift||gift.archived||(gift.stock_quantity!==null&&gift.stock_quantity<quantity);}))return json({error:'out_of_stock'},409);
    const items = selected.map(({gift_id,quantity})=>({gift_id,quantity,unit_price_amd:gifts.find(gift=>gift.id===gift_id)?.price_amd||0}));
    const order = {id:payload.id,gift_id:payload.giftId??null,amount_amd:items.length?items.reduce((sum,item)=>sum+item.quantity*item.unit_price_amd,0):null,status:'pending',created_at:new Date().toISOString(),confirmed_at:null,items};
    state.orders.unshift(order);
    if(checkout) state.cart=[];
    save(); return json({id:payload.id},201);
  }
  window.fetch = async (input, options={}) => {
    const url = new URL(typeof input === 'string' ? input : input.url||input, location.href);
    const method = options.method || 'GET';
    if (url.origin !== location.origin || !url.pathname.startsWith('/api/')) return originalFetch(input,options);
    syncState();
    if (url.pathname === '/api/auth-config') return json({url:'https://demo.invalid',key:'demo-only'});
    if (url.pathname === '/api/orders') return method === 'GET' ? json((await currentCatalog()).filter(gift=>!gift.archived)) : createOrder(JSON.parse(options.body),false);
    if (url.pathname === '/api/checkout') return state.signedIn ? createOrder(JSON.parse(options.body),true) : json({error:'auth'},401);
    if (url.pathname === '/api/admin/orders') {
      if (!state.signedIn) return json({error:'access'},401);
      if (url.searchParams.get('view') === 'catalog') {
        const gifts = await currentCatalog();
        if (method === 'GET') return json({gifts,occasions});
        if (!['POST','PATCH'].includes(method)) return json({error:'method'},405);
        const {id,names,price_amd,category_id,recipient,image_url,stock_quantity=0} = JSON.parse(options.body);
        if (!Array.isArray(names) || names.length !== 3 || names.some(name=>typeof name!=='string'||!name.trim()||name.length>120)
          || !Number.isInteger(price_amd) || price_amd<1 || price_amd>2147483647
          || !occasions.some(item=>item.id===category_id) || ![0,1,2].includes(recipient)
          || typeof image_url!=='string' || image_url.length>2048 || (method==='POST'&&stock_quantity!==null&&(!Number.isInteger(stock_quantity)||stock_quantity<0||stock_quantity>2147483647))) return json({error:'invalid_gift'},400);
        let image = null;
        if (image_url.trim()) {
          try { const parsed=new URL(image_url.trim()); if(parsed.protocol!=='https:'||parsed.username||parsed.password) throw new Error(); image=parsed.href; }
          catch { return json({error:'invalid_image'},400); }
        }
        const previous = method==='PATCH' ? gifts.find(gift=>gift.id===id) : null;
        if (method==='PATCH' && !previous) return json({error:'not_found'},404);
        const gift = {...previous,id:previous?.id ?? Math.max(999999,...gifts.map(item=>item.id))+1,icon:previous?.icon??'🎁',names:names.map(name=>name.trim()),price_amd,category_id,recipient,image_url:image,archived:previous?.archived??false,stock_quantity:previous?previous.stock_quantity:stock_quantity};
        state.catalogEdits[gift.id]=gift; save(); return json({gift},method==='POST'?201:200);
      }
      if(url.searchParams.get('view')==='inventory'){
        if(method!=='PATCH')return json({error:'method'},405);
        const {id,stock_quantity,expected_stock,archived}=JSON.parse(options.body);
        const gift=(await currentCatalog()).find(row=>row.id===id);if(!gift)return json({error:'stale'},409);
        if(typeof archived==='boolean'&&stock_quantity===undefined)gift.archived=archived;
        else if(archived===undefined&&(stock_quantity===null||Number.isInteger(stock_quantity)&&stock_quantity>=0&&stock_quantity<=2147483647)){
          if(gift.stock_quantity!==expected_stock)return json({error:'stale'},409);gift.stock_quantity=stock_quantity;
        }else return json({error:'invalid_stock'},400);
        state.catalogEdits[id]=gift;save();return json({gift});
      }
      if (method === 'PATCH') {
        const {id,from,to} = JSON.parse(options.body);
        const gifts=await currentCatalog();
        const order = state.orders.find(item=>item.id===id && item.status===from);
        if(!order) return json({error:'stale'},409);
        const transitions={pending:['confirmed','cancelled'],confirmed:['preparing','completed','cancelled'],preparing:['completed','cancelled'],completed:[],cancelled:[]};
        if(!transitions[from]?.includes(to))return json({error:'transition'},400);
        if(from==='pending'&&to==='confirmed'){
          const items=order.items||[];
          if(items.some(item=>{const gift=gifts.find(g=>g.id===item.gift_id);return !gift||(gift.stock_quantity!==null&&gift.stock_quantity<item.quantity);}))return json({error:'out_of_stock'},409);
          order.deductions=[];
          for(const item of items){const gift=gifts.find(g=>g.id===item.gift_id);if(gift.stock_quantity!==null){gift.stock_quantity-=item.quantity;state.catalogEdits[gift.id]=gift;order.deductions.push({gift_id:gift.id,quantity:item.quantity});}}
        }else if(to==='cancelled'&&['confirmed','preparing'].includes(from)){
          for(const item of order.deductions||[]){const gift=gifts.find(g=>g.id===item.gift_id);if(gift?.stock_quantity!==null&&gift){gift.stock_quantity+=item.quantity;state.catalogEdits[gift.id]=gift;}}
          order.deductions=[];
        }
        order.status=to; if(to==='confirmed') order.confirmed_at=new Date().toISOString(); save(); return json({order});
      }
      const p=url.searchParams;
      if(p.get('view')==='summary') return json({counts:Object.fromEntries(['pending','confirmed','preparing','completed','cancelled'].map(status=>[status,state.orders.filter(item=>item.status===status).length]))});
      if(p.has('id')) { const order=state.orders.find(item=>item.id===p.get('id')); return order?json({order,items:order.items,contact:{name:'Test customer',phone:'000000000',note:'Demo only'}}):json({error:'not_found'},404); }
      let orders = state.orders.filter(item=>(!p.get('status')||item.status===p.get('status'))&&(!p.get('q')||item.id.startsWith(p.get('q')))&&(!p.get('from')||item.created_at.slice(0,10)>=p.get('from'))&&(!p.get('until')||item.created_at.slice(0,10)<=p.get('until')));
      if(p.get('sort')==='oldest') orders.reverse(); if(p.get('sort')==='amount') orders.sort((a,b)=>(b.amount_amd||0)-(a.amount_amd||0));
      const offset=25*Number(p.get('page')||0); return json({orders:orders.slice(offset,offset+25),next:orders.length>offset+25});
    }
    return json({error:'demo_route'},404);
  };
  // Fixed fictional credentials keep the preview from requesting real passwords.
  document.addEventListener('DOMContentLoaded', () => {
    for (const input of document.querySelectorAll('input[type=email],input[type=password]')) {
      input.value = input.type==='email'?'demo@example.test':'demo-preview'; input.readOnly=true;
    }
  });
})();
