import React, { useState } from 'react';
import { Layers, LoaderCircle, Pencil, Plus, Trash2 } from 'lucide-react';
import { PanelTitle, Blank, Dialog, ConfirmDelete, Field } from './ui';

export default function Categories({ categories, products, mutate }) {
  const [editing,setEditing]=useState(null);const [form,setForm]=useState({name:'',description:''});
  const [removing,setRemoving]=useState(null);const [busy,setBusy]=useState(false);const [error,setError]=useState('');
  const open=c=>{setEditing(c||'new');setForm({name:c?.name||'',description:c?.description||''});setError('');};
  const close=()=>{if(!busy){setEditing(null);setRemoving(null);setError('');}};
  const save=async e=>{e.preventDefault();setBusy(true);setError('');try{await mutate(editing==='new'?'POST':'PATCH',editing==='new'?'/categories':`/categories/${editing.id}`,{name:form.name.trim(),description:form.description.trim()},editing==='new'?'Category created.':'Category updated.');setEditing(null);}catch(err){setError(err.message);}finally{setBusy(false);}};
  const remove=async()=>{setBusy(true);setError('');try{await mutate('DELETE',`/categories/${removing.id}`,undefined,'Category deleted.');setRemoving(null);}catch(err){setError(err.message);}finally{setBusy(false);}};
  const count=id=>products.filter(p=>Number(p.category?.id??p.categoryId)===Number(id)).length;
  return <div className="sa-screen"><PanelTitle eyebrow="PRODUCT ORGANIZATION" title="Categories" sub="Organize the collections visible in your storefront." action={<button className="sa-btn sa-btn-primary" onClick={()=>open(null)}><Plus size={16}/> New category</button>}/>
  <div className="sa-category-grid">{categories.map(c=><article className="sa-category-card" key={c.id}><div className="sa-cat-top"><div className="sa-cat-symbol"><Layers size={24}/></div><span className="sa-light-id">#{c.id}</span></div><h3>{c.name}</h3><p>{c.description||'Product collection'}</p><div className="sa-cat-bottom"><span>{count(c.id)} products</span><div className="sa-actions"><button className="sa-mini-btn" title={`Edit ${c.name}`} onClick={()=>open(c)}><Pencil size={16}/></button><button className="sa-mini-btn sa-delete-btn" title={`Delete ${c.name}`} onClick={()=>{setRemoving(c);setError('');}}><Trash2 size={16}/></button></div></div></article>)}{!categories.length && <Blank title="No categories">Create a collection to organize your products.</Blank>}</div>
  {editing && <Dialog title={editing==='new'?'Create category':'Edit category'} onClose={close} description="Changes appear in the customer storefront after the catalog refreshes."><form className="sa-form" onSubmit={save}><Field label="Category name"><input required maxLength={100} value={form.name} onChange={e=>setForm(f=>({...f,name:e.target.value}))}/></Field><Field label="Description"><textarea rows={3} value={form.description} onChange={e=>setForm(f=>({...f,description:e.target.value}))}/></Field>{error && <div className="sa-alert">{error}</div>}<div className="sa-form-actions"><button type="button" onClick={close} className="sa-btn sa-btn-light">Cancel</button><button className="sa-btn sa-btn-primary" disabled={busy}>{busy?<LoaderCircle size={16} className="sa-spin"/>:'Save category'}</button></div></form></Dialog>}
  {removing && <ConfirmDelete name={removing.name} warning={error||`${count(removing.id)} products are linked to this category. MySQL prevents deleting referenced categories.`} onClose={close} onConfirm={remove} busy={busy}/>}
  </div>;
}
