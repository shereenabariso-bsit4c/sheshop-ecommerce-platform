import React from 'react';
import { ArrowRight, Boxes, Layers, PackageCheck, ShoppingBasket, Users, Wallet, AlertCircle } from 'lucide-react';
import { PanelTitle, Pill, Blank } from './ui';
import { categoryName, peso, when } from './api';

export default function Dashboard({ products, categories, orders, users, navigate, error }) {
  const customers = users.filter(u => u.role === 'customer');
  const completedOrders = orders.filter(o => o.status === 'completed');
  const completedRevenue = completedOrders.reduce((sum, o) => sum + Number(o.totalAmount || 0), 0);
  const lowStock = products.filter(p => Number(p.stock) <= 5).sort((a,b) => Number(a.stock) - Number(b.stock));
  const recentOrders = [...orders].sort((a,b) => Number(b.id)-Number(a.id)).slice(0,6);
  const cards = [
    {title:'Total products',value:products.length,icon:Boxes,view:'products',note:'Live catalog'},
    {title:'Customers',value:customers.length,icon:Users,view:'customers',note:'Customer accounts'},
    {title:'Total orders',value:orders.length,icon:ShoppingBasket,view:'orders',note:'All order statuses'},
    {title:'Completed orders value',value:peso(completedRevenue),icon:Wallet,view:'orders',note:'Not proof of payment received'},
  ];
  return <div className="sa-screen"><PanelTitle eyebrow="YOUR STORE AT A GLANCE" title="Dashboard overview" sub="Live information from your NestJS API and MySQL database."/>
    {error && <div className="sa-alert">Some dashboard data could not be loaded: {error}</div>}
    <div className="sa-stat-grid">{cards.map(card => <button className="sa-stat" key={card.title} onClick={()=>navigate(card.view)}><span className="sa-stat-label">{card.title}</span><span className="sa-stat-icon"><card.icon size={21}/></span><strong>{card.value}</strong><small>{card.note}</small></button>)}</div>
    <div className="sa-dashboard-grid"><section className="sa-surface"><header className="sa-surface-header"><div><h3>Recent orders</h3><p>Latest purchases and their progress</p></div><button className="sa-text-btn" onClick={()=>navigate('orders')}>View orders <ArrowRight size={15}/></button></header>
      {recentOrders.length ? <div className="sa-table-scroll"><table className="sa-table"><thead><tr><th>Order</th><th>Customer</th><th>Status</th><th className="sa-right">Total</th></tr></thead><tbody>{recentOrders.map(o=><tr key={o.id}><td><strong>#{o.id}</strong><small>{when(o.createdAt || o.created_at)}</small></td><td>Customer #{o.userId}</td><td><Pill value={o.status}/></td><td className="sa-right"><strong>{peso(o.totalAmount)}</strong></td></tr>)}</tbody></table></div> : <Blank title="No orders yet">Purchases will appear here as customers checkout.</Blank>}
    </section><section className="sa-surface"><header className="sa-surface-header"><div><h3>Inventory watch</h3><p>Products with 5 units or fewer</p></div><button className="sa-text-btn" onClick={()=>navigate('products')}>Inventory <ArrowRight size={15}/></button></header>
      {lowStock.length ? <div className="sa-stock-list">{lowStock.slice(0,7).map(p => <div className="sa-stock-row" key={p.id}><span className="sa-stock-icon"><PackageCheck size={17}/></span><div><strong>{p.name}</strong><small>{categoryName(p,categories)}</small></div><span className={Number(p.stock) === 0 ? 'sa-stock-bad' : 'sa-stock-low'}>{Number(p.stock)===0?'Out of stock':`${p.stock} left`}</span></div>)}</div> : <div className="sa-healthy"><Layers size={20}/> No products currently below the low-stock threshold.</div>}
      <footer className="sa-stat-footer"><AlertCircle size={14}/> Inventory reflects the latest successful API load.</footer>
    </section></div>
    <div className="sa-bottom-summary"><div><Layers size={20}/><span><b>{categories.length} categories</b><small>Organized product sections</small></span></div><button className="sa-btn sa-btn-outline" onClick={()=>navigate('categories')}>Manage categories <ArrowRight size={15}/></button></div>
  </div>;
}
