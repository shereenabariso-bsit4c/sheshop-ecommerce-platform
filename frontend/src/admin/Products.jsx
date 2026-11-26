import React, { useMemo, useState } from 'react';
import { Plus, Pencil, Trash2, Search, PackageOpen, LoaderCircle } from 'lucide-react';
import { PanelTitle, Blank, Dialog, ConfirmDelete, Field } from './ui';
import { categoryName, getCategoryId, peso } from './api';

const initial = { name:'', description:'', price:'', stock:'0', categoryId:'' };
function formFrom(p) { return p ? {name:p.name||'',description:p.description||'',price:String(p.price??''),stock:String(p.stock??0),categoryId:String(getCategoryId(p)??'')} : {...initial}; }
export default function Products({ products, categories, mutate }) {
  const [search,setSearch]=useState(''); const [cat,setCat]=useState('');
  const [editing,setEditing]=useState(null); const [form,setForm]=useState(initial);
  const [deleteTarget,setDeleteTarget]=useState(null); const [busy,setBusy]=useState(false); const [error,setError]=useState('');
  const filtered = useMemo(()=>products.filter(p=>`${p.name} ${categoryName(p,categories)} ${p.description||''}`.toLowerCase().includes(search.toLowerCase()) && (!cat || String(getCategoryId(p))===cat)),[products,categories,search,cat]);
  const open = p => { setEditing(p||'new');setForm(formFrom(p));setError(''); };
  const close = () => { if (!busy) {setEditing(null);setDeleteTarget(null);setError('');} };
  const save = async event => {
    event.preventDefault(); setError('');
    if(!/^(?=.*[1-9])\d{1,8}(\.\d{1,2})?$/.test(form.price.trim())){setError('Enter a positive price with up to two decimal places.');return;}
    const stock=Number(form.stock);
    if(!Number.isSafeInteger(stock)||stock<0){setError('Stock must be a whole number of zero or more.');return;}
    setBusy(true);
    try{ const body={name:form.name.trim(),description:form.description.trim(),price:form.price.trim(),stock,...(form.categoryId?{categoryId:Number(form.categoryId)}:{})};
      await mutate(editing==='new'?'POST':'PATCH',editing==='new'?'/products':`/products/${editing.id}`,body,editing==='new'?'Product created successfully.':'Product updated successfully.');
      setEditing(null);
    } catch(err){setError(err.message);} finally{setBusy(false);}
  };
  const remove=async()=>{setBusy(true);setError('');try{await mutate('DELETE',`/products/${deleteTarget.id}`,undefined,'Product deleted.');setDeleteTarget(null);}catch(err){setError(err.message);}finally{setBusy(false);}};
  return <div className="sa-screen"><PanelTitle eyebrow="INVENTORY MANAGEMENT" title="Products" sub="Manage live catalog listings, stock, and prices." action={<button className="sa-btn sa-btn-primary" onClick={()=>open(null)}><Plus size={16}/> Add product</button>}/>
    <div className="sa-surface"><div className="sa-toolbar"><label className="sa-filter-search"><Search size={17}/><input aria-label="Search products" value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search products..."/></label><select aria-label="Filter by category" value={cat} onChange={e=>setCat(e.target.value)}><option value="">All categories</option>{categories.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select><span className="sa-count">{filtered.length} products</span></div>
      {filtered.length ? <div className="sa-table-scroll"><table className="sa-table"><thead><tr><th>Product</th><th>Category</th><th className="sa-right">Price</th><th className="sa-right">Stock</th><th className="sa-right">Actions</th></tr></thead><tbody>{filtered.map(p=><tr key={p.id}><td><strong>{p.name}</strong><small>Product #{p.id}</small></td><td>{categoryName(p,categories)}</td><td className="sa-right"><strong>{peso(p.price)}</strong></td><td className="sa-right"><span className={Number(p.stock)===0?'sa-text-red':Number(p.stock)<=5?'sa-text-orange':''}>{p.stock} available</span></td><td className="sa-right"><div className="sa-actions"><button className="sa-mini-btn" title={`Edit ${p.name}`} onClick={()=>open(p)}><Pencil size={16}/></button><button className="sa-mini-btn sa-delete-btn" title={`Delete ${p.name}`} onClick={()=>{setDeleteTarget(p);setError('');}}><Trash2 size={16}/></button></div></td></tr>)}</tbody></table></div> : <Blank title="No matching products">Try changing your filters or add a new item.</Blank>}
    </div>
    {editing && <Dialog title={editing==='new'?'Add new product':'Edit product'} description="Prices and stock are saved to your MySQL product catalog." onClose={close}><form className="sa-form" onSubmit={save}>
      <Field label="Product name"><input required maxLength={150} value={form.name} onChange={e=>setForm(f=>({...f,name:e.target.value}))} placeholder="Product name"/></Field>
      <Field label="Description"><textarea rows={3} value={form.description} onChange={e=>setForm(f=>({...f,description:e.target.value}))} placeholder="Optional details"/></Field>
      <div className="sa-form-row"><Field label="Price (PHP)"><input required inputMode="decimal" value={form.price} onChange={e=>setForm(f=>({...f,price:e.target.value}))} placeholder="499.00"/></Field><Field label="Stock"><input type="number" min="0" step="1" required value={form.stock} onChange={e=>setForm(f=>({...f,stock:e.target.value}))}/></Field></div>
      <Field label="Category"><select value={form.categoryId} onChange={e=>setForm(f=>({...f,categoryId:e.target.value}))}><option value="">No category</option>{categories.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></Field>
      {error && <div className="sa-alert" role="alert">{error}</div>}
      <div className="sa-form-actions"><button type="button" className="sa-btn sa-btn-light" onClick={close} disabled={busy}>Cancel</button><button type="submit" className="sa-btn sa-btn-primary" disabled={busy}>{busy?<LoaderCircle size={15} className="sa-spin"/>:<PackageOpen size={15}/>} {editing==='new'?'Create product':'Save changes'}</button></div>
    </form></Dialog>}
    {deleteTarget && <ConfirmDelete name={deleteTarget.name} warning={<>{error || 'Products referenced by past orders may be protected by database foreign keys.'}</>} onClose={close} onConfirm={remove} busy={busy}/>}
  </div>;
}
