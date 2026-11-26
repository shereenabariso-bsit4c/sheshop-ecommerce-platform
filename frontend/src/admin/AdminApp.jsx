import React, { useCallback, useEffect, useState } from 'react';
import { ArrowUpRight, Boxes, LayoutDashboard, Layers, LogOut, Menu, RefreshCw, ShieldCheck, ShoppingBasket, Users, X } from 'lucide-react';
import { apiRequest, getApiBase } from './api';
import Login from './Login';
import Dashboard from './Dashboard';
import Products from './Products';
import Categories from './Categories';
import Orders from './Orders';
import Customers from './Customers';
import { Spinner, Toast } from './ui';
import './admin.css';

const nav = [
  {id:'overview',label:'Overview',icon:LayoutDashboard},
  {id:'products',label:'Products',icon:Boxes},
  {id:'categories',label:'Categories',icon:Layers},
  {id:'orders',label:'Orders',icon:ShoppingBasket},
  {id:'customers',label:'Customers',icon:Users},
];
const emptyData = () => ({products:[],categories:[],orders:[],users:[]});

export default function AdminApp(){
  const [session,setSession]=useState(null); // Memory only; never localStorage or sessionStorage
  const [screen,setScreen]=useState('overview');
  const [mobileOpen,setMobileOpen]=useState(false);
  const [data,setData]=useState(emptyData);
  const [busy,setBusy]=useState(false);
  const [loadError,setLoadError]=useState('');
  const [reload,setReload]=useState(0);
  const [toast,setToast]=useState(null);

  const notify = useCallback((text,type='success')=>setToast({text,type}),[]);
  useEffect(()=>{ if(!toast) return; const t=window.setTimeout(()=>setToast(null),4300);return()=>window.clearTimeout(t);},[toast]);
  const signOut=useCallback(()=>{setSession(null);setScreen('overview');setData(emptyData());setLoadError('');setToast(null);setMobileOpen(false);},[]);
  const refresh=()=>setReload(x=>x+1);
  useEffect(()=>{
    if(!session?.token) return;
    const controller=new AbortController();
    let active=true;
    setBusy(true);setLoadError('');
    Promise.allSettled([
      apiRequest('/products',{token:session.token,signal:controller.signal}),
      apiRequest('/categories',{token:session.token,signal:controller.signal}),
      apiRequest('/orders',{token:session.token,signal:controller.signal}),
      apiRequest('/users',{token:session.token,signal:controller.signal}),
    ]).then(results=>{
      if(!active) return;
      if(results.some(r=>r.status==='rejected'&&(r.reason?.status===401||r.reason?.status===403))){
        signOut();notify('Your admin session is expired or no longer authorized. Sign in again.','error');return;
      }
      const fields=['products','categories','orders','users'];
      const next={};const failures=[];
      results.forEach((result,i)=>{
        next[fields[i]]=result.status==='fulfilled'&&Array.isArray(result.value)?result.value:[];
        if(result.status==='rejected') failures.push(`${fields[i]}: ${result.reason?.message||'unavailable'}`);
      });
      setData(next);
      if(failures.length) setLoadError(failures.join(' · '));
    }).finally(()=>{if(active)setBusy(false);});
    return()=>{active=false;controller.abort();};
  },[session?.token,reload,notify,signOut]);
  const mutate=async(method,path,body,successMessage)=>{
    if(!session?.token) throw new Error('Please sign in again.');
    try{
      const result=await apiRequest(path,{method,body,token:session.token});
      notify(successMessage || 'Changes saved.');refresh();return result;
    } catch(error){
      if(error.status===401||error.status===403){
        signOut();notify('Your admin session is not authorized. Sign in again.','error');
      }else{notify(error.message,'error');}
      throw error;
    }
  };
  const navigate=id=>{setScreen(id);setMobileOpen(false);};
  if(!session) return <div className="sa"><Login onLogin={value=>{setSession(value);setScreen('overview');setReload(n=>n+1);}}/><Toast data={toast} onClose={()=>setToast(null)}/></div>;

  const props={...data,mutate};
  return <div className="sa sa-shell">
    <div className={`sa-mobile-shade ${mobileOpen?'sa-mobile-shade-show':''}`} onClick={()=>setMobileOpen(false)} aria-hidden="true"/>
    <aside className={`sa-sidebar ${mobileOpen?'sa-sidebar-show':''}`}>
      <a href="/admin" className="sa-brand">she<span>shop</span><b>.</b><small>ADMIN</small></a>
      <div className="sa-side-label">MANAGEMENT</div>
      <nav aria-label="Admin sections" className="sa-nav">{nav.map(item=><button key={item.id} aria-current={screen===item.id?'page':undefined} className={`sa-nav-item ${screen===item.id?'sa-nav-active':''}`} onClick={()=>navigate(item.id)}><item.icon size={19}/><span>{item.label}</span></button>)}</nav>
      <div className="sa-side-bottom"><div className="sa-side-help"><ShieldCheck size={19}/><div><b>Admin protected</b><small>Role-verified NestJS session</small></div></div><button className="sa-nav-item sa-signout" onClick={signOut}><LogOut size={18}/> Sign out</button></div>
    </aside>
    <div className="sa-main"><header className="sa-topbar"><div className="sa-top-left"><button className="sa-menu" title="Toggle menu" aria-label="Toggle navigation" onClick={()=>setMobileOpen(x=>!x)}>{mobileOpen?<X size={21}/>:<Menu size={21}/>}</button><span className="sa-location">SheShop <b>/</b> {nav.find(n=>n.id===screen)?.label}</span></div><div className="sa-top-right"><span className="sa-api-dot" title={getApiBase()}/> <span className="sa-api-label">Live NestJS API</span><button className="sa-icon-button" aria-label="Refresh data" title="Refresh data" disabled={busy} onClick={refresh}><RefreshCw size={18} className={busy?'sa-spin':''}/></button><div className="sa-admin-badge"><span>{(session.account.name||'A').slice(0,1).toUpperCase()}</span><div><b>{session.account.name||'Administrator'}</b><small>Administrator</small></div></div></div></header>
      <div className="sa-content">
        {busy&&<div className="sa-refreshing"><RefreshCw className="sa-spin" size={15}/> Syncing live data…</div>}
        {!busy&&loadError&&<div className="sa-alert" role="alert">Some live data could not be loaded. {loadError} <button className="sa-text-btn" onClick={refresh}>Retry</button></div>}
        {screen==='overview'&&<Dashboard {...data} navigate={navigate}/>} 
        {screen==='products'&&<Products {...props}/>} 
        {screen==='categories'&&<Categories {...props}/>} 
        {screen==='orders'&&<Orders orders={data.orders} customers={data.users} mutate={mutate}/>} 
        {screen==='customers'&&<Customers users={data.users} orders={data.orders} adminId={session.account.id} mutate={mutate}/>} 
        <footer className="sa-page-footer"><span>SheShop Admin Portal</span><a href="/" target="_blank" rel="noreferrer">Visit storefront <ArrowUpRight size={14}/></a></footer>
      </div>
    </div>
    <Toast data={toast} onClose={()=>setToast(null)}/>
  </div>;
}
