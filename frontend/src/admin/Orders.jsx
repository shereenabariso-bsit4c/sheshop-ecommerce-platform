import React, { useMemo, useState } from 'react';
import { Eye, LoaderCircle, Search, ShoppingBag } from 'lucide-react';
import { PanelTitle, Blank, Dialog, Field, Pill } from './ui';
import { peso, prettyStatus, when } from './api';

const statuses = ['pending','processing','completed','cancelled'];
export default function Orders({ orders, customers, mutate }) {
  const [search,setSearch]=useState('');const [status,setStatus]=useState('');const [selected,setSelected]=useState(null);const [nextStatus,setNextStatus]=useState('pending');const [busy,setBusy]=useState(false);const [error,setError]=useState('');
  const matches=useMemo(()=>orders.filter(o=>{const name=customers.find(u=>Number(u.id)===Number(o.userId));return (!status||o.status===status) && (`${o.id} ${o.userId} ${name?.name||''} ${name?.email||''}`.toLowerCase().includes(search.toLowerCase()));}),[orders,customers,search,status]);
  const view=o=>{setSelected(o);setNextStatus(o.status||'pending');setError('');};
  const save=async()=>{if(!selected||nextStatus===selected.status){setSelected(null);return;}setBusy(true);setError('');try{await mutate('PATCH',`/orders/${selected.id}`,{status:nextStatus},'Order status updated.');setSelected(null);}catch(err){setError(err.message);}finally{setBusy(false);}};
  const customerOf=id=>customers.find(u=>Number(u.id)===Number(id));
  return <div className="sa-screen"><PanelTitle eyebrow="ORDER MANAGEMENT" title="Customer orders" sub="Monitor checkout orders and update fulfillment status. Prices are calculated by the shopping backend."/>
    <div className="sa-surface"><div className="sa-toolbar"><label className="sa-filter-search"><Search size={16}/><input aria-label="Search orders" value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search order or customer..."/></label><select value={status} onChange={e=>setStatus(e.target.value)} aria-label="Filter order status"><option value="">All statuses</option>{statuses.map(s=><option key={s} value={s}>{prettyStatus(s)}</option>)}</select><span className="sa-count">{matches.length} orders</span></div>
      {matches.length ? <div className="sa-table-scroll"><table className="sa-table"><thead><tr><th>Order</th><th>Customer</th><th>Date</th><th>Status</th><th className="sa-right">Total</th><th className="sa-right">Manage</th></tr></thead><tbody>{[...matches].sort((a,b)=>Number(b.id)-Number(a.id)).map(o=><tr key={o.id}><td><strong>#{o.id}</strong></td><td><strong>{customerOf(o.userId)?.name||`Customer #${o.userId}`}</strong><small>{customerOf(o.userId)?.email||`User ID ${o.userId}`}</small></td><td>{when(o.createdAt||o.created_at)}</td><td><Pill value={o.status}/></td><td className="sa-right"><strong>{peso(o.totalAmount)}</strong></td><td className="sa-right"><button className="sa-mini-btn" aria-label={`Manage order ${o.id}`} onClick={()=>view(o)}><Eye size={17}/></button></td></tr>)}</tbody></table></div> : <Blank title="No orders found">Your checkout orders will appear here.</Blank>}
    </div>
    {selected && <Dialog title={`Order #${selected.id}`} description={`Placed ${when(selected.createdAt||selected.created_at)} · Customer #${selected.userId}`} onClose={()=>{if(!busy)setSelected(null);}}>
      <div className="sa-order-summary"><div><span>Customer</span><strong>{customerOf(selected.userId)?.name||`Customer #${selected.userId}`}</strong></div><div><span>Order total</span><strong>{peso(selected.totalAmount)}</strong></div><div><span>Current status</span><Pill value={selected.status}/></div></div>
      {Array.isArray(selected.items) && selected.items.length>0 ? <div className="sa-order-items"><h4>Purchased items</h4>{selected.items.map((item,i)=><div className="sa-order-item" key={item.id||i}><div><strong>{item.productName||`Product #${item.productId}`}</strong><small>Qty {item.quantity} × {peso(item.unitPrice)}</small></div><b>{peso(Number(item.unitPrice)*Number(item.quantity))}</b></div>)}</div> : <div className="sa-info-note"><ShoppingBag size={17}/> The legacy <code>GET /orders</code> route does not currently return line items. The optional backend patch in this package enables them for checkout orders.</div>}
      <Field label="Update order status"><select value={nextStatus} onChange={e=>setNextStatus(e.target.value)}>{statuses.map(s=><option key={s} value={s}>{prettyStatus(s)}</option>)}</select></Field>
      {nextStatus==='cancelled' && selected.status!=='cancelled' && <div className="sa-warning">This legacy status update does not automatically restore inventory. Confirm stock manually if an order is cancelled.</div>}
      {error&&<div className="sa-alert" role="alert">{error}</div>}
      <div className="sa-form-actions"><button className="sa-btn sa-btn-light" type="button" disabled={busy} onClick={()=>setSelected(null)}>Close</button><button className="sa-btn sa-btn-primary" disabled={busy||nextStatus===selected.status} onClick={save}>{busy?<LoaderCircle size={16} className="sa-spin"/>:'Save status'}</button></div>
    </Dialog>}
  </div>;
}
