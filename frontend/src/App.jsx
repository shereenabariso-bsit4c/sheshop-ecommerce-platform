import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft, ArrowRight, CheckCircle2, Heart, Minus, Plus, Search,
  ShoppingBag, ShoppingCart, Trash2, UserRound, Package, Server, Sparkles,
  LogOut, LockKeyhole, RefreshCw, Mail, X, ShieldCheck, Clock3, LoaderCircle, Check,
} from 'lucide-react';

// Development API. Vite runs at :5173; NestJS runs at :3000.
const API = import.meta.env.VITE_API_URL || 'http://localhost:3000';
const money = n => new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP' }).format(Number(n || 0));
const allCategories = ['All', 'Bags', 'Dresses', 'Tops', 'Bottoms', 'Footwear', 'Accessories', 'Jewelry', 'Outerwear', 'Activewear', 'Sleepwear'];
const emojis = { Bags: '👜', Dresses: '👗', Tops: '👚', Bottoms: '👖', Footwear: '👟', Accessories: '🕶️', Jewelry: '📿', Outerwear: '🧥', Activewear: '🏃', Sleepwear: '👕' };
const emptyCart = () => ({ items: [], itemCount: 0, totalAmount: '0.00' });

function normalizeProduct(p, categories = {}) {
  const category = typeof p.category === 'string' ? p.category : (p.category?.name || categories[p.categoryId ?? p.category_id] || 'Products');
  return {
    id: Number(p.id), name: String(p.name), price: Number(p.price),
    stock: Number(p.stock ?? 0), category, emoji: emojis[category] || '🛍️',
    tint: ['rose', 'mauve', 'cream', 'blue', 'sand', 'peach'][Number(p.id) % 6],
  };
}

async function api(path, { method = 'GET', token, body } = {}) {
  let response;
  try {
    response = await fetch(`${API}${path}`, {
      method,
      headers: {
        ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
  } catch {
    throw new Error('Cannot reach NestJS. Check port 3000 and CORS.');
  }
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    const message = Array.isArray(data?.message) ? data.message.join(', ') : data?.message;
    const error = new Error(message || `API request failed (${response.status})`);
    error.status = response.status;
    throw error;
  }
  return data;
}

function readJwt(token) {
  // Reading claims is only for display. The NestJS server verifies the signature.
  try {
    const part = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    const payload = JSON.parse(atob(part.padEnd(Math.ceil(part.length / 4) * 4, '=')));
    return payload;
  } catch { return null; }
}

export default function App() {
  const [page, setPage] = useState('shop');
  const [products, setProducts] = useState([]);
  const [catalogError, setCatalogError] = useState('');
  const [catalogLoading, setCatalogLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [liked, setLiked] = useState({});
  const [jwt, setJwt] = useState(''); // MEMORY ONLY. Refresh/browser close signs out.
  const [customer, setCustomer] = useState(null);
  const [cart, setCart] = useState(emptyCart);
  const [cartBusy, setCartBusy] = useState(false);
  const [authMode, setAuthMode] = useState('login');
  const [authForm, setAuthForm] = useState({ name: '', email: '', password: '' });
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState('');
  const [toast, setToast] = useState('');
  const [orders, setOrders] = useState([]);
  const [ordersBusy, setOrdersBusy] = useState(false);
  const [ordersError, setOrdersError] = useState('');
  const [checkoutBusy, setCheckoutBusy] = useState(false);
  const [checkoutModal, setCheckoutModal] = useState(''); // '' | 'confirm' | 'success'
  const [checkoutError, setCheckoutError] = useState('');
  const [checkoutOrder, setCheckoutOrder] = useState(null);
  const checkoutDialogRef = useRef(null);
  const [forgotEmail, setForgotEmail] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [resetForm, setResetForm] = useState({ newPassword: '', confirmPassword: '' });
  const [authInfo, setAuthInfo] = useState('');

  function notify(message) {
    setToast(message);
    // Only UI feedback; credentials and tokens are never logged.
    window.setTimeout(() => setToast(''), 3200);
  }

  async function loadProducts() {
    setCatalogLoading(true);
    setCatalogError('');
    try {
      const [list, categoryList] = await Promise.all([
        api('/products'),
        api('/categories').catch(() => []),
      ]);
      if (!Array.isArray(list)) throw new Error('GET /products did not return an array');
      const byId = Object.fromEntries(Array.isArray(categoryList) ? categoryList.map(c => [c.id, c.name]) : []);
      setProducts(list.map(p => normalizeProduct(p, byId)));
      setCategory('All');
      notify(`Loaded ${list.length} live products`);
    } catch (error) {
      setCatalogError(error.message);
    } finally {
      setCatalogLoading(false);
    }
  }

  useEffect(() => { loadProducts(); }, []);

  // Tokens from email links live in the URL fragment, never in an HTTP request URL.
  // Remove the fragment immediately, then keep the reset token in React memory only.
  useEffect(() => {
    const handleResetLink = () => {
      const fragment = window.location.hash;
      if (!fragment.startsWith('#reset-password?')) return;
      const params = new URLSearchParams(fragment.split('?')[1] || '');
      const token = params.get('token') || '';
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
      setJwt(''); setCustomer(null); setCart(emptyCart()); setOrders([]);
      setAuthForm({ name: '', email: '', password: '' });
      setAuthError(''); setAuthInfo('');
      setResetToken(token);
      setAuthMode('reset');
      setPage('account');
      if (!/^[a-f0-9]{64}$/.test(token)) setAuthError('This password reset link is invalid. Request a new link.');
    };
    handleResetLink();
    window.addEventListener('hashchange', handleResetLink);
    return () => window.removeEventListener('hashchange', handleResetLink);
  }, []);

  useEffect(() => {
    if (!checkoutModal) return;
    const previouslyFocused = document.activeElement;
    const oldOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const node = checkoutDialogRef.current;
    node?.querySelector('button:not([disabled])')?.focus();
    const keyHandler = (event) => {
      if (event.key === 'Escape' && !checkoutBusy) setCheckoutModal('');
      if (event.key !== 'Tab' || !checkoutDialogRef.current) return;
      const buttons = [...checkoutDialogRef.current.querySelectorAll('button:not([disabled])')];
      if (!buttons.length) return;
      const first = buttons[0];
      const last = buttons[buttons.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    };
    document.addEventListener('keydown', keyHandler);
    return () => {
      document.removeEventListener('keydown', keyHandler);
      document.body.style.overflow = oldOverflow;
      if (previouslyFocused && document.contains(previouslyFocused)) previouslyFocused.focus();
    };
  }, [checkoutModal, checkoutBusy]);


  function signOut(message = 'Signed out. Local session cleared.') {
    setJwt('');
    setCustomer(null);
    setCart(emptyCart());
    setOrders([]);
    setCheckoutModal('');
    setCheckoutOrder(null);
    setAuthForm(f => ({ ...f, password: '' }));
    setPage('account');
    notify(message);
  }

  function handleApiError(error) {
    if (error?.status === 401) signOut('Session expired. Please sign in again.');
    else notify(error.message || 'Something went wrong');
  }

  async function loadCart(token) {
    const result = await api('/cart', { token });
    setCart(result);
    return result;
  }

  async function signIn(email, password) {
    const response = await api('/auth/login', { method: 'POST', body: { email, password } });
    if (typeof response?.access_token !== 'string') throw new Error('Login returned no JWT');
    const payload = readJwt(response.access_token);
    if (!payload || payload.role !== 'customer' || !Number.isInteger(Number(payload.sub))) {
      throw new Error('This storefront requires a customer account');
    }
    // The cart API also verifies this token server-side.
    const actualCart = await api('/cart', { token: response.access_token });
    setJwt(response.access_token);
    setCustomer({ id: Number(payload.sub), email: String(payload.email || email) });
    setCart(actualCart);
    setOrders([]);
    setAuthForm({ name: '', email: '', password: '' });
    setAuthError('');
    setAuthInfo('');
    setPage('shop');
    notify('Signed in. Your MySQL cart is ready.');
  }

  async function submitAuth(event) {
    event.preventDefault();
    if (authBusy) return;
    setAuthBusy(true);
    setAuthError('');
    const { name, email, password } = authForm;
    try {
      if (authMode === 'register') {
        await api('/users', { method: 'POST', body: { name, email, password } });
      }
      await signIn(email, password);
    } catch (error) {
      setJwt('');
      setCustomer(null);
      setCart(emptyCart());
      setAuthError(error.message);
      // Do not keep a password in React state after a failed attempt either.
      setAuthForm(f => ({ ...f, password: '' }));
    } finally { setAuthBusy(false); }
  }

  function showForgotPassword() {
    setForgotEmail(authForm.email || '');
    setAuthError('');
    setAuthInfo('');
    setAuthMode('forgot');
    setAuthForm(f => ({ ...f, password: '' }));
  }

  async function requestReset(event) {
    event.preventDefault();
    if (authBusy) return;
    setAuthBusy(true); setAuthError(''); setAuthInfo('');
    try {
      const data = await api('/auth/forgot-password', {
        method: 'POST', body: { email: forgotEmail.trim() },
      });
      setAuthInfo(data?.message || 'If this account exists, a local reset link has been prepared in the NestJS terminal.');
      setAuthMode('forgot-sent');
    } catch (error) { setAuthError(error.message); }
    finally { setAuthBusy(false); }
  }

  async function submitReset(event) {
    event.preventDefault();
    if (authBusy) return;
    setAuthError(''); setAuthInfo('');
    if (resetForm.newPassword !== resetForm.confirmPassword) {
      setAuthError('Passwords do not match.'); return;
    }
    if (resetForm.newPassword.length < 8) {
      setAuthError('Use at least 8 characters for the new password.'); return;
    }
    if (!/^[a-f0-9]{64}$/.test(resetToken)) {
      setAuthError('Reset link is missing or invalid. Request a new one.'); return;
    }
    setAuthBusy(true);
    try {
      await api('/auth/reset-password', {
        method: 'POST', body: { token: resetToken, newPassword: resetForm.newPassword },
      });
      setResetToken('');
      setResetForm({ newPassword: '', confirmPassword: '' });
      setAuthMode('login');
      setAuthInfo('Password changed successfully. Sign in with your new password.');
    } catch (error) { setAuthError(error.message); }
    finally { setAuthBusy(false); }
  }

  async function changeCart(request) {
    if (!jwt) { setPage('account'); notify('Sign in to use your shopping cart.'); return; }
    if (cartBusy) return;
    setCartBusy(true);
    try {
      const result = await request();
      setCart(result);
    } catch (error) { handleApiError(error); }
    finally { setCartBusy(false); }
  }

  async function add(product) {
    if (product.stock <= 0) { notify('This product is out of stock'); return; }
    if (!jwt) { setPage('account'); notify('Please sign in before adding to cart.'); return; }
    await changeCart(() => api('/cart/items', {
      method: 'POST', token: jwt,
      body: { productId: product.id, quantity: 1 },
    }));
  }

  async function adjust(item, delta) {
    const next = item.quantity + delta;
    if (next < 1 || next > item.stock) return;
    await changeCart(() => api(`/cart/items/${item.cartItemId}`, {
      method: 'PATCH', token: jwt, body: { quantity: next },
    }));
  }

  async function remove(item) {
    await changeCart(() => api(`/cart/items/${item.cartItemId}`, {
      method: 'DELETE', token: jwt,
    }));
  }

  async function loadMyOrders(token) {
    setOrdersBusy(true);
    setOrdersError('');
    try {
      const response = await api('/my-orders', { token });
      if (!Array.isArray(response)) throw new Error('My Orders API returned an unexpected result');
      setOrders(response);
      return response;
    } catch (error) {
      if (error.status !== 401) setOrdersError(error.message);
      handleApiError(error);
      return [];
    } finally {
      setOrdersBusy(false);
    }
  }

  function openCheckout() {
    if (!jwt || checkoutBusy || cartBusy || !items.length) return;
    setCheckoutError('');
    setCheckoutOrder(null);
    setCheckoutModal('confirm');
  }

  async function checkoutCart(event) {
    event.preventDefault();
    if (!jwt || checkoutBusy || cartBusy || !items.length) return;
    setCheckoutBusy(true);
    setCheckoutError('');
    try {
      const order = await api('/orders/checkout', { method: 'POST', token: jwt });
      setCheckoutOrder(order);
      setCart(emptyCart());
      setCheckoutModal('success');
      // Product stock and order history are refreshed from the actual NestJS API.
      // The order has already succeeded even if a later refresh fails.
      await Promise.allSettled([loadMyOrders(jwt), loadProducts()]);
    } catch (error) {
      if (error?.status === 401) handleApiError(error);
      else setCheckoutError(error.message || 'Checkout could not be completed.');
    } finally {
      setCheckoutBusy(false);
    }
  }

  function navigate(id) {
    setPage(id);
    if (id === 'cart' && jwt) loadCart(jwt).catch(handleApiError);
    if (id === 'orders' && jwt) loadMyOrders(jwt);
  }

  const items = useMemo(() => (cart.items || []).map(row => {
    const product = products.find(p => p.id === Number(row.productId));
    return {
      id: Number(row.productId), cartItemId: Number(row.cartItemId),
      name: row.productName, quantity: Number(row.quantity),
      price: Number(row.unitPrice), subtotal: Number(row.subtotal),
      stock: Number(row.availableStock), category: product?.category || 'Products',
      emoji: product?.emoji || '🛍️', tint: product?.tint || 'rose',
    };
  }), [cart, products]);
  const count = Number(cart.itemCount || 0);
  const total = Number(cart.totalAmount || 0);
  // Customer-friendly live catalog search: match product names or category labels.
  // Products originate from GET /products, with no Product ID field in the UI.
  const query = search.trim().toLocaleLowerCase();
  const visible = products.filter(p =>
    (category === 'All' || p.category === category) &&
    (!query || `${p.name} ${p.category}`.toLocaleLowerCase().includes(query))
  );
  const nav = [['shop', 'Shop', ShoppingBag], ['cart', `My Cart${count ? ` (${count})` : ''}`, ShoppingCart], ['orders', 'My Orders', Package], ['account', 'My Account', UserRound]];

  return <div className="shell">
    <div className="announcement"><Sparkles size={13}/> SHESHOP · YOUR STYLE, YOUR STORY · LIVE STORE <Sparkles size={13}/></div>
    <header className="site-header"><div className="header-inner">
      <button className="brand" onClick={() => navigate('shop')}>she<span>shop</span><i>.</i></button>
      <nav className="main-nav">{nav.map(([id, title, Icon]) => <button key={id} className={page === id ? 'active' : ''} onClick={() => navigate(id)}><Icon size={17}/><span>{title}</span></button>)}</nav>
      <button className="cart-header" onClick={() => navigate('cart')} aria-label="Open shopping cart"><ShoppingBag size={19}/><span>{count}</span></button>
    </div></header>
    <main className="container">
      {page === 'shop' && <>
        <section className="hero"><div className="hero-copy"><div className="eyebrow">YOUR STYLE. YOUR STORY.</div><h1>Find your <em>everyday</em> lovely.</h1><p>Discover little things you'll love wearing, carrying, and making your own.</p><button className="dark-button" onClick={() => document.getElementById('catalog')?.scrollIntoView({ behavior: 'smooth' })}>Shop the collection <ArrowRight size={16}/></button></div><div className="hero-art"><div className="hero-blob"/><span className="hero-emoji">👜</span><div className="hero-sticker">New season<br/><strong>new favorites</strong></div></div></section>
        <section className="catalog" id="catalog"><div className="section-header"><div><div className="eyebrow muted">CURATED FOR YOU</div><h2>Explore the collection</h2><p>Products and prices come directly from your MySQL database.</p></div><button className="api-button" onClick={loadProducts} disabled={catalogLoading}><RefreshCw size={16}/>{catalogLoading ? 'Loading...' : 'Refresh live products'}</button></div>
          <div className={`source-tag ${catalogError ? 'source-offline' : ''}`} role="status" aria-live="polite">{catalogLoading ? <><LoaderCircle size={13} className="spin"/> Loading live products from NestJS...</> : catalogError ? <>● CONNECTION UNAVAILABLE — CHECK NESTJS</> : <>● CONNECTED — {products.length} PRODUCTS FROM MYSQL</>}</div>
          {catalogError && <div className="status-error">{catalogError}. Start NestJS on port 3000, then refresh.</div>}
          <div className="controls">
            <div className="search" role="search">
              <Search size={18} aria-hidden="true"/>
              <input
                type="search"
                aria-label="Search products by name or category"
                value={search}
                onChange={event => setSearch(event.target.value)}
                placeholder="Search products or categories..."
                autoComplete="off"
              />
            </div>
            <div className="cat-scroll">{allCategories.map(c => <button key={c} className={category === c ? 'selected' : ''} onClick={() => setCategory(c)}>{c}</button>)}</div>
          </div>

          {catalogLoading && !products.length && <div className="product-grid" aria-label="Loading product catalog" role="status">{[0,1,2,3].map(i => <div className="product-skeleton" key={i}><div className="skeleton-art"/><div className="skeleton-caption"/><div className="skeleton-caption short"/></div>)}</div>}
          <div className="product-grid">{visible.map(p => <article className="product-card" key={p.id}><div className={`product-art tint-${p.tint}`}><span className="product-emoji">{p.emoji}</span><button className={`like ${liked[p.id] ? 'is-liked' : ''}`} onClick={() => setLiked(l => ({ ...l, [p.id]: !l[p.id] }))} aria-label="Favorite"><Heart size={17} fill={liked[p.id] ? 'currentColor' : 'none'}/></button><span className="pill">{p.stock > 0 ? `${p.stock} in stock` : 'Sold out'}</span></div><div className="product-info"><div className="product-category">{p.category}</div><h3>{p.name}</h3><div className="product-bottom"><strong>{money(p.price)}</strong><button disabled={p.stock <= 0 || cartBusy} onClick={() => add(p)} aria-label={`Add ${p.name} to cart`}><Plus size={18}/></button></div></div></article>)}</div>
          {!catalogLoading && !visible.length && <div className="empty">{catalogError ? 'Catalog unavailable.' : 'No products match this search.'}</div>}
        </section>
      </>}
      {page === 'cart' && <section className="interior"><button className="back-link" onClick={() => navigate('shop')}><ArrowLeft size={16}/> Continue shopping</button><div className="page-title"><div className="eyebrow muted">YOUR PICKS</div><h1>My Shopping Cart</h1><p>{jwt ? 'This cart is saved in MySQL under your signed-in account.' : 'Sign in to keep your cart associated with your account.'}</p></div>
        {!jwt ? <div className="empty-state"><LockKeyhole size={36}/><h2>Sign in to start shopping</h2><p>Your purchases will belong to your customer account.</p><button className="dark-button" onClick={() => navigate('account')}>Sign in <ArrowRight size={16}/></button></div> : items.length ? <div className="cart-layout"><div className="cart-list">{items.map(p => <div key={p.cartItemId} className="cart-row"><div className={`cart-thumb tint-${p.tint}`}>{p.emoji}</div><div className="cart-details"><div className="product-category">{p.category}</div><h3>{p.name}</h3><div className="price-small">{money(p.price)} each</div><button className="remove" disabled={cartBusy} onClick={() => remove(p)}><Trash2 size={14}/> Remove</button></div><div className="cart-end"><strong>{money(p.subtotal)}</strong><div className="quantity"><button onClick={() => adjust(p, -1)} disabled={cartBusy || p.quantity <= 1} aria-label="Decrease"><Minus size={14}/></button><span>{p.quantity}</span><button onClick={() => adjust(p, 1)} disabled={cartBusy || p.quantity >= p.stock} aria-label="Increase"><Plus size={14}/></button></div></div></div>)}</div><aside className="summary"><h3>Cart summary</h3>{cartBusy && <p className="cart-sync" role="status"><LoaderCircle className="spin" size={14}/> Saving cart to MySQL...</p>}<div className="summary-line"><span>Items ({count})</span><strong>{money(total)}</strong></div><div className="summary-line"><span>Shipping</span><span>Not calculated</span></div><hr/><div className="summary-line big"><span>Subtotal</span><strong>{money(total)}</strong></div><p>Checkout creates a pending order, saves your product selections, deducts available stock, and clears your cart. No payment is collected.</p><button className="dark-button full" onClick={openCheckout} disabled={cartBusy || checkoutBusy || items.some(p => p.quantity > p.stock)}>Review & place order <ArrowRight size={16}/></button></aside></div> : <div className="empty-state"><ShoppingBag size={38}/><h2>Your cart is empty</h2><p>Add a product from the live collection.</p><button className="dark-button" onClick={() => navigate('shop')}>Browse products <ArrowRight size={16}/></button></div>}
      </section>}
      {page === 'orders' && <section className="interior">
        <div className="page-title"><div className="eyebrow muted">YOUR PURCHASES</div><h1>My Orders</h1><p>Orders and purchased items are loaded from MySQL for your authenticated account.</p></div>
        {!jwt ? <div className="empty-state"><LockKeyhole size={38}/><h2>Sign in to see your orders</h2><p>We only show orders belonging to the signed-in customer.</p><button className="dark-button" onClick={() => navigate('account')}>Sign in <ArrowRight size={16}/></button></div>
          : <>
            <button className="api-button" disabled={ordersBusy} onClick={() => loadMyOrders(jwt)}><RefreshCw size={16}/>{ordersBusy ? 'Loading...' : 'Refresh orders'}</button>
            {ordersError && <div className="status-error">{ordersError}</div>}
            {ordersBusy && !orders.length && <p>Loading your orders...</p>}
            {!ordersBusy && !orders.length && !ordersError && <div className="empty-state"><Package size={38}/><h2>No orders yet</h2><p>Add products to your cart and place your first order.</p><button className="dark-button" onClick={() => navigate('shop')}>Browse products <ArrowRight size={16}/></button></div>}
            {orders.map(order => <article className="order-preview" key={order.id}>
              <div className="order-head"><div><strong>Order #{order.id}</strong><small>Status: {order.status}</small></div><span className="demo-pill">{order.status}</span></div>
              {order.items?.length ? order.items.map(item => <div className="order-line" key={item.id}><span>{item.productName} × {item.quantity}</span><strong>{money(item.subtotal)}</strong></div>) : <div className="order-line"><span>Legacy order — no product lines recorded</span></div>}
              <div className="order-total"><span>Total</span><strong>{money(order.totalAmount)}</strong></div>
            </article>)}
          </>}
      </section>}
      {page === 'account' && <section className="interior"><div className="page-title"><div className="eyebrow muted">HELLO THERE</div><h1>My Account</h1><p>Secure customer access through your live NestJS API. Passwords and JWTs are not stored in the browser.</p></div>
        {customer ? <div className="account-card"><div className="account-icon"><UserRound size={32}/></div><h2>Welcome back!</h2><p>Signed in as <strong>{customer.email}</strong></p><div className="account-endpoints"><div><span>Customer ID</span><code>{customer.id}</code></div><div><span>Cart items</span><code>{count}</code></div><div><span>Session</span><code>Current tab only</code></div></div><button className="dark-button" onClick={() => signOut()}><LogOut size={16}/> Sign out</button></div>
        : <div className="account-card auth-card"><div className="account-icon">{authMode === 'forgot' || authMode === 'forgot-sent' ? <Mail size={28}/> : <LockKeyhole size={28}/>}</div>
          <h2>{authMode === 'login' ? 'Sign in to SheShop' : authMode === 'register' ? 'Create your account' : authMode === 'forgot' ? 'Forgot your password?' : authMode === 'forgot-sent' ? 'Check your NestJS terminal' : 'Set a new password'}</h2>
          <p>{authMode === 'forgot' ? 'For local development, enter your account email. The reset link will appear privately in your NestJS terminal.' : authMode === 'forgot-sent' ? 'For privacy, we show the same confirmation whether the email is registered or not.' : authMode === 'reset' ? 'Choose a new password to regain access to your SheShop account.' : 'Your shopping cart and orders are linked to your own account.'}</p>
          {(authMode === 'login' || authMode === 'register') && <><div className="auth-toggle"><button type="button" className={authMode === 'login' ? 'selected' : ''} onClick={() => { setAuthMode('login'); setAuthError(''); setAuthInfo(''); }}>Sign in</button><button type="button" className={authMode === 'register' ? 'selected' : ''} onClick={() => { setAuthMode('register'); setAuthError(''); setAuthInfo(''); }}>Sign up</button></div>
            <form className="auth-form" onSubmit={submitAuth}>
              {authMode === 'register' && <label>Full name<input required maxLength={100} value={authForm.name} onChange={e => setAuthForm(f => ({ ...f, name: e.target.value }))} placeholder="Your name" autoComplete="name"/></label>}
              <label>Email<input required type="email" value={authForm.email} onChange={e => setAuthForm(f => ({ ...f, email: e.target.value }))} placeholder="your@email.com" autoComplete="email"/></label>
              <label>Password<input required type="password" value={authForm.password} onChange={e => setAuthForm(f => ({ ...f, password: e.target.value }))} placeholder="Your password" autoComplete={authMode === 'register' ? 'new-password' : 'current-password'}/></label>
              {authMode === 'login' && <div className="auth-form-options"><button className="inline-link" type="button" onClick={showForgotPassword}>Forgot password?</button></div>}
              {authError && <div className="status-error" role="alert">{authError}</div>}
              {authInfo && <div className="status-success" role="status"><CheckCircle2 size={17}/>{authInfo}</div>}
              <button className="dark-button full" disabled={authBusy} type="submit">{authBusy ? 'Please wait...' : authMode === 'register' ? 'Create account & sign in' : 'Sign in'} <ArrowRight size={16}/></button>
            </form></>}
          {authMode === 'forgot' && <form className="auth-form" onSubmit={requestReset}>
            <label>Email address<input required autoFocus type="email" maxLength={150} autoComplete="email" value={forgotEmail} onChange={e => setForgotEmail(e.target.value)} placeholder="you@example.com"/></label>
            {authError && <div className="status-error" role="alert">{authError}</div>}
            <button className="dark-button full" disabled={authBusy} type="submit">{authBusy ? 'Sending...' : 'Generate local reset link'} <Mail size={16}/></button>
            <button className="inline-link auth-back" type="button" onClick={() => { setAuthMode('login'); setAuthError(''); }}>Back to sign in</button>
          </form>}
          {authMode === 'forgot-sent' && <div className="auth-form"><div className="status-success" role="status"><CheckCircle2 size={17}/>{authInfo || 'If this email is registered, check your local NestJS terminal for the link.'}</div><p className="auth-help">Reset links expire after 15 minutes and work once. Never share terminal reset links.</p><button className="dark-button full" type="button" onClick={() => { setAuthMode('login'); setAuthError(''); setAuthInfo(''); }}>Back to sign in <ArrowRight size={16}/></button><button type="button" className="inline-link auth-back" onClick={() => { setAuthMode('forgot'); setAuthInfo(''); }}>Try another email</button></div>}
          {authMode === 'reset' && <form className="auth-form" onSubmit={submitReset}>
            <label>New password<input type="password" required minLength={8} maxLength={72} autoComplete="new-password" value={resetForm.newPassword} onChange={e => setResetForm(f => ({ ...f, newPassword: e.target.value }))} placeholder="At least 8 characters"/></label>
            <label>Confirm new password<input type="password" required minLength={8} maxLength={72} autoComplete="new-password" value={resetForm.confirmPassword} onChange={e => setResetForm(f => ({ ...f, confirmPassword: e.target.value }))} placeholder="Repeat your new password"/></label>
            {authError && <div className="status-error" role="alert">{authError}</div>}
            <button className="dark-button full" disabled={authBusy || !/^[a-f0-9]{64}$/.test(resetToken)} type="submit">{authBusy ? 'Updating password...' : 'Update password'} <ShieldCheck size={16}/></button>
            <button className="inline-link auth-back" type="button" onClick={showForgotPassword}>Request another reset link</button>
          </form>}
        </div>}
      </section>}
    </main>
    <footer><div className="footer-inner"><div className="brand foot-brand">she<span>shop</span><i>.</i></div><div>Live products, authenticated cart and MySQL orders. <span>Demo ordering only · no payment processing</span></div></div></footer>
    {checkoutModal && <div className="checkout-backdrop" onMouseDown={event => { if (event.target === event.currentTarget && !checkoutBusy) setCheckoutModal(''); }}>
      <section className="checkout-dialog" ref={checkoutDialogRef} role="dialog" aria-modal="true" aria-labelledby="checkout-dialog-title" aria-describedby="checkout-dialog-description">
        <button type="button" className="checkout-close" aria-label="Close confirmation" onClick={() => setCheckoutModal('')} disabled={checkoutBusy}><X size={19}/></button>
        {checkoutModal === 'confirm' ? <>
          <div className="checkout-icon"><ShoppingBag size={25}/></div>
          <div className="eyebrow muted">LAST STEP</div>
          <h2 id="checkout-dialog-title">Confirm your order</h2>
          <p id="checkout-dialog-description" className="checkout-description">Please review your selected products before placing your order.</p>
          <div className="checkout-lines" aria-label="Items in your order">
            {items.map(item => <div className="checkout-line" key={item.cartItemId}><span className={`checkout-emoji tint-${item.tint}`}>{item.emoji}</span><span className="checkout-line-name"><strong>{item.name}</strong><small>{item.quantity} × {money(item.price)}</small></span><strong>{money(item.subtotal)}</strong></div>)}
          </div>
          <div className="checkout-amount"><span>Order subtotal</span><strong>{money(total)}</strong></div>
          <p className="checkout-note"><ShieldCheck size={15}/> Prices and available stock are checked again by NestJS at checkout. This creates a pending order; no payment is collected.</p>
          {checkoutError && <div className="status-error" role="alert">{checkoutError}</div>}
          <form className="checkout-actions" onSubmit={checkoutCart}>
            <button type="button" className="checkout-secondary" disabled={checkoutBusy} onClick={() => setCheckoutModal('')}>Continue shopping</button>
            <button type="submit" className="dark-button" disabled={checkoutBusy}>{checkoutBusy ? <><LoaderCircle className="spin" size={16}/> Placing order...</> : <>Confirm & place order <ArrowRight size={16}/></>}</button>
          </form>
        </> : <>
          <div className="checkout-icon success"><Check size={27}/></div>
          <div className="eyebrow muted">ORDER PLACED</div>
          <h2 id="checkout-dialog-title">Thank you for shopping!</h2>
          <p id="checkout-dialog-description" className="checkout-description">Your order has been saved in MySQL through the live SheShop backend.</p>
          <div className="checkout-receipt"><div><span>Order number</span><strong>#{checkoutOrder?.id}</strong></div><div><span>Status</span><strong className="pending-label">Pending</strong></div><div><span>Order total</span><strong>{money(checkoutOrder?.totalAmount)}</strong></div></div>
          <p className="checkout-note"><Clock3 size={15}/> Your order is pending. This is not a payment confirmation.</p>
          <div className="checkout-actions"><button type="button" className="checkout-secondary" onClick={() => { setCheckoutModal(''); navigate('shop'); }}>Keep shopping</button><button type="button" className="dark-button" onClick={() => { setCheckoutModal(''); navigate('orders'); }}>View My Orders <ArrowRight size={16}/></button></div>
        </>}
      </section>
    </div>}

    {toast && <div className="toast"><CheckCircle2 size={17}/>{toast}</div>}
  </div>;
}
