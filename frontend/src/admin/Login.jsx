import React, { useState } from 'react';
import { ArrowRight, Eye, EyeOff, LockKeyhole, ShieldCheck, LoaderCircle } from 'lucide-react';
import { apiRequest, jwtClaims } from './api';

export default function Login({ onLogin }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const submit = async event => {
    event.preventDefault();
    if (busy) return;
    setBusy(true); setError('');
    try {
      const result = await apiRequest('/auth/login', { method: 'POST', body: { email: email.trim(), password } });
      const token = result?.access_token;
      const claims = typeof token === 'string' ? jwtClaims(token) : null;
      const id = Number(claims?.sub);
      if (!token || !Number.isSafeInteger(id) || id < 1) throw new Error('The login response did not contain a valid account token.');
      // Server-side verified user lookup — client-side JWT decoding is NOT authorization.
      const account = await apiRequest(`/users/${id}`, { token });
      if (account?.role !== 'admin' || Number(account.id) !== id) throw new Error('This is not an administrator account. Please use the customer storefront.');
      setPassword('');
      onLogin({ token, account });
    } catch (err) { setError(err.message || 'Login unsuccessful.'); setPassword(''); }
    finally { setBusy(false); }
  };
  return <main className="sa-login-page"><div className="sa-login-layout">
    <aside className="sa-login-aside"><div className="sa-brand sa-brand-light">she<span>shop</span><b>.</b> <small>ADMIN</small></div>
      <div><span className="sa-eyebrow">THE BACK OFFICE</span><h1>Everything your shop needs, in one place.</h1><p>Manage your inventory, customers, and orders with live data from your SheShop NestJS backend.</p></div>
      <div className="sa-login-footer"><ShieldCheck size={19}/> Protected administrator access</div>
    </aside>
    <section className="sa-login-main"><div className="sa-login-form-wrap"><div className="sa-login-symbol"><LockKeyhole size={24}/></div><span className="sa-eyebrow">WELCOME BACK</span><h2>Admin sign in</h2><p>Sign in using your existing SheShop administrator account.</p>
      <form onSubmit={submit} className="sa-form sa-login-form"><label className="sa-field"><span>Email address</span><input type="email" autoComplete="username" required value={email} onChange={e=>setEmail(e.target.value)} placeholder="Admin email" maxLength={150}/></label>
        <label className="sa-field"><span>Password</span><span className="sa-password-wrap"><input type={show ? 'text' : 'password'} autoComplete="current-password" required value={password} onChange={e=>setPassword(e.target.value)} placeholder="Enter password"/><button type="button" aria-label={show ? 'Hide password' : 'Show password'} onClick={()=>setShow(v=>!v)}>{show ? <EyeOff size={17}/> : <Eye size={17}/>}</button></span></label>
        {error && <div className="sa-alert" role="alert">{error}</div>}
        <button className="sa-btn sa-btn-primary sa-btn-wide" type="submit" disabled={busy}>{busy ? <><LoaderCircle className="sa-spin" size={17}/> Verifying…</> : <>Enter admin dashboard <ArrowRight size={17}/></>}</button>
      </form><a href="/" className="sa-return">← Return to customer shop</a><p className="sa-login-note">Sessions remain in browser memory only and end when this page is refreshed or closed.</p>
    </div></section>
  </div></main>;
}
