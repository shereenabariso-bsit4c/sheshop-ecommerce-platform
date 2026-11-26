import React, { useMemo, useState } from 'react';
import { LoaderCircle, Pencil, Plus, Search, Trash2, Users } from 'lucide-react';
import { PanelTitle, Blank, Dialog, ConfirmDelete, Field, Pill } from './ui';
import { when } from './api';

const initial={name:'',email:'',password:''};
export default function Customers({ users, orders, adminId, mutate }) {
  const [query,setQuery]=useState('');const [editing,setEditing]=useState(null);const [form,setForm]=useState(initial);
  const [removing,setRemoving]=useState(null);const [busy,setBusy]=useState(false);const [error,setError]=useState('');
  const filtered=useMemo(()=>users.filter(u=>`${u.id} ${u.name} ${u.email} ${u.role}`.toLowerCase().includes(query.toLowerCase())),[users,query]);
  const open=u=>{setEditing(u||'new');setForm({name:u?.name||'',email:u?.email||'',password:''});setError('');};
  const close=()=>{if(!busy){setEditing(null);setRemoving(null);setError('');setForm(initial);}};
  const save=async e=>{e.preventDefault();setError('');setBusy(true);try{const body=editing==='new'?{name:form.name.trim(),email:form.email.trim(),password:form.password}:{name:form.name.trim(),email:form.email.trim()};await mutate(editing==='new'?'POST':'PATCH',editing==='new'?'/users':`/users/${editing.id}`,body,editing==='new'?'Customer account created.':'Account details saved.');setEditing(null);setForm(initial);}catch(err){setError(err.message);}finally{setBusy(false);}};
  const remove=async()=>{setBusy(true);setError('');try{await mutate('DELETE',`/users/${removing.id}`,undefined,'Customer account deleted.');setRemoving(null);}catch(err){setError(err.message);}finally{setBusy(false);}};
  return <div className="sa-screen"><PanelTitle eyebrow="ACCOUNT MANAGEMENT" title="Customers" sub="View your registered users and manage customer account details." action={<button className="sa-btn sa-btn-primary" onClick={()=>open(null)}><Plus size={16}/> Add customer</button>}/>
    <div className="sa-surface"><div className="sa-toolbar"><label className="sa-filter-search"><Search size={16}/><input aria-label="Search users" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search customers..."/></label><span className="sa-count">{filtered.length} accounts</span></div>
      {filtered.length ? <div className="sa-table-scroll"><table className="sa-table"><thead><tr><th>Account</th><th>Email</th><th>Role</th><th>Joined</th><th className="sa-right">Actions</th></tr></thead><tbody>{filtered.map(u=><tr key={u.id}><td><div className="sa-user-name"><span className="sa-avatar">{String(u.name||'?').slice(0,1).toUpperCase()}</span><span><strong>{u.name}</strong><small>Account #{u.id}</small></span></div></td><td>{u.email}</td><td><Pill value={u.role}/></td><td>{when(u.createdAt||u.created_at)}</td><td className="sa-right"><div className="sa-actions"><button title={`Edit ${u.name}`} className="sa-mini-btn" onClick={()=>open(u)}><Pencil size={16}/></button><button title={`Delete ${u.name}`} className="sa-mini-btn sa-delete-btn" disabled={u.role==='admin'||Number(u.id)===Number(adminId)} onClick={()=>{setRemoving(u);setError('');}}><Trash2 size={16}/></button></div></td></tr>)}</tbody></table></div> : <Blank title="No matching accounts">Try a different name or email.</Blank>}
    </div>
    <div className="sa-info-note sa-below"><Users size={17}/> Account roles cannot be modified through this screen. Admin accounts cannot be deleted here. Passwords are never displayed.</div>
    {editing && <Dialog title={editing==='new'?'Create customer account':'Edit account'} onClose={close} description={editing==='new'?'Create a customer login for your store.':'Update the name and email only. Roles and passwords are protected.'}>
      <form className="sa-form" onSubmit={save}><Field label="Full name"><input value={form.name} required maxLength={100} onChange={e=>setForm(f=>({...f,name:e.target.value}))}/></Field><Field label="Email address"><input type="email" value={form.email} required maxLength={150} onChange={e=>setForm(f=>({...f,email:e.target.value}))}/></Field>
      {editing==='new'&&<Field label="Initial password" hint="8–72 characters. The password is sent only to the backend and is not saved in the admin UI."><input type="password" autoComplete="new-password" value={form.password} minLength={8} maxLength={72} required onChange={e=>setForm(f=>({...f,password:e.target.value}))}/></Field>}
      {error&&<div className="sa-alert">{error}</div>}
      <div className="sa-form-actions"><button type="button" className="sa-btn sa-btn-light" disabled={busy} onClick={close}>Cancel</button><button className="sa-btn sa-btn-primary" disabled={busy}>{busy?<LoaderCircle size={16} className="sa-spin"/>:editing==='new'?'Create customer':'Save changes'}</button></div>
      </form></Dialog>}
    {removing&&<ConfirmDelete name={removing.name} warning={error || (orders.some(o=>Number(o.userId)===Number(removing.id))?'This account has orders. MySQL may prevent its deletion to protect purchase history.':'Customer cart items and reset tokens may be deleted by cascading foreign keys.')} onClose={close} onConfirm={remove} busy={busy}/>}
  </div>;
}
