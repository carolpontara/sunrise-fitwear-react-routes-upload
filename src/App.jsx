import React, { useEffect, useMemo, useState } from 'react'
import seed from './seed.json'
import { ADMIN_PIN, STORAGE_KEYS, PHONE_NUMBER, money, save, load, waCheckoutMessage } from './utils.js'
import { BrowserRouter as Router, Routes, Route, useParams, useNavigate, Link } from 'react-router-dom'

const defaultImg = '/logo.png'

function useProducts(){
  const [products, setProducts] = useState(() => load(STORAGE_KEYS.PRODUCTS, null) ?? seed)
  useEffect(()=>{ if(!load(STORAGE_KEYS.PRODUCTS, null)){ save(STORAGE_KEYS.PRODUCTS, seed) } },[])
  const persist = (arr)=>{ setProducts(arr); save(STORAGE_KEYS.PRODUCTS, arr) }
  const add = (p)=>{ const next=[...products,{...p,id:crypto.randomUUID()}]; persist(next) }
  const update = (id, patch)=>{ const next=products.map(p=>p.id===id?{...p,...patch}:p); persist(next) }
  const remove = (id)=>{ const next=products.filter(p=>p.id!==id); persist(next) }
  const reset = ()=>{ persist(seed) }
  return { products, add, update, remove, reset }
}

function useCart(){
  const [items, setItems] = useState(()=> load(STORAGE_KEYS.CART, []))
  const add = (entry)=>{
    const key = (x)=> [x.id,x.color,x.size].join('|')
    const idx = items.findIndex(i=> key(i)===key(entry))
    let next=[...items]
    if(idx>-1){ next[idx] = { ...next[idx], qty: next[idx].qty + entry.qty } }
    else next.push(entry)
    setItems(next); save(STORAGE_KEYS.CART,next)
  }
  const remove = (i)=>{ const next=items.filter((_,ix)=>ix!==i); setItems(next); save(STORAGE_KEYS.CART,next) }
  const clear = ()=>{ setItems([]); save(STORAGE_KEYS.CART, []) }
  const total = useMemo(()=> items.reduce((s,i)=> s + i.price*i.qty, 0),[items])
  return { items, add, remove, clear, total }
}

function Navbar({onSearch, cartCount}){
  const navigate = useNavigate()
  return (
    <div className="nav container">
      <Link className="brand" to="/">
        <img src="/logo.png" alt="logo"/>
        <div><span>Sunrise Fitwear</span></div>
      </Link>
      <div className="search">
        <svg width="16" height="16"><circle cx="7" cy="7" r="6" stroke="#bbb" fill="none"/><line x1="11.5" y1="11.5" x2="15" y2="15" stroke="#bbb"/></svg>
        <input placeholder="Buscar peça, modelo, cor..." onChange={e=>onSearch(e.target.value)}/>
      </div>
      <div style={{display:'flex',gap:8}}>
        <button className="btn secondary" onClick={()=>navigate('/')}>Catálogo</button>
        <button className="btn secondary" onClick={()=>navigate('/admin')}>Admin</button>
        <button className="btn cart-fab" onClick={()=>navigate('/carrinho')}>Carrinho ({cartCount})</button>
      </div>
    </div>
  )
}

function ProductCard({p, onAdd}){
  const [color,setColor]=useState(p.colors?.[0]||'')
  const [size,setSize]=useState(p.sizes?.[0]||'')
  const [qty,setQty]=useState(1)
  return (
    <div className="card">
      <Link className="img" to={`/produto/${p.id}`} style={{cursor:'pointer'}}>
        <img src={(p.images?.[0]) || p.image || defaultImg} alt={p.name}/>
      </Link>
      <div className="content">
        <div className="row" style={{justifyContent:'space-between', alignItems:'center'}}>
          <div style={{fontWeight:700}}>{p.name}</div>
          <div className="price">{money(p.price)}</div>
        </div>
        <div className="row">
          {p.badges?.map(b=><span key={b} className="badge">{b}</span>)}
        </div>
        <div className="row">
          {p.colors?.map(c=> <button key={c} className={'pill '+(c===color?'active':'')} onClick={()=>setColor(c)}>{c}</button>)}
        </div>
        <div className="row">
          {p.sizes?.map(s=> <button key={s} className={'pill '+(s===size?'active':'')} onClick={()=>setSize(s)}>{s}</button>)}
        </div>
        <div className="row" style={{alignItems:'center', justifyContent:'space-between', marginTop:4}}>
          <div>
            <label>Qtd</label><br/>
            <input type="number" min="1" value={qty} onChange={e=>setQty(parseInt(e.target.value||'1'))} style={{width:80}}/>
          </div>
          <button className="btn" onClick={()=> onAdd({ id:p.id, name:p.name, model:p.model, price:p.price, color, size, qty })}>
            Adicionar ao carrinho
          </button>
        </div>
        <Link className="btn ghost" to={`/produto/${p.id}`}>Ver detalhes</Link>
      </div>
    </div>
  )
}

function ProductDetails({p, onClose, onAdd}){
  const [color,setColor]=useState(p.colors?.[0]||'')
  const [size,setSize]=useState(p.sizes?.[0]||'')
  const [qty,setQty]=useState(1)
  const [active,setActive]=useState(0)
  const imgs = (p.images && p.images.length? p.images: [p.image]).filter(Boolean)
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={e=>e.stopPropagation()}>
        <button className="close-x" onClick={onClose}>✕</button>
        <div>
          <div className="gallery">
            <img src={imgs[active] || defaultImg} alt={p.name}/>
          </div>
          <div className="thumbs">
            {imgs.map((im,ix)=> (
              <div key={ix} className={'thumb '+(ix===active?'active':'')} onClick={()=>setActive(ix)}>
                <img src={im || defaultImg}/>
              </div>
            ))}
          </div>
        </div>
        <div>
          <h2>{p.name}</h2>
          <div className="small">{p.model}</div>
          <div className="price" style={{margin:'8px 0 12px 0'}}>{money(p.price)}</div>
          {p.badges?.length>0 && <div className="row" style={{marginBottom:8}}>{p.badges.map(b=><span key={b} className="badge">{b}</span>)}</div>}
          <div className="desc">{p.description || 'Peça fitness confortável e estilosa.'}</div>
          <hr/>
          <div className="row">
            {p.colors?.map(c=> <button key={c} className={'pill '+(c===color?'active':'')} onClick={()=>setColor(c)}>{c}</button>)}
          </div>
          <div className="row">
            {p.sizes?.map(s=> <button key={s} className={'pill '+(s===size?'active':'')} onClick={()=>setSize(s)}>{s}</button>)}
          </div>
          <div className="row" style={{alignItems:'center', justifyContent:'space-between'}}>
            <div>
              <label>Quantidade</label><br/>
              <input type="number" min="1" value={qty} onChange={e=>setQty(parseInt(e.target.value||'1'))} style={{width:100}}/>
            </div>
            <button className="btn" onClick={()=>{onAdd({ id:p.id, name:p.name, model:p.model, price:p.price, color, size, qty }); onClose();}}>Adicionar ao carrinho</button>
          </div>
        </div>
      </div>
    </div>
  )
}

function Catalogo({products, addToCart, query}){
  const filtered = useMemo(()=>{
    const q = (query||'').toLowerCase()
    return products.filter(p=> [p.name,p.model, ...(p.colors||[])].join(' ').toLowerCase().includes(q))
  },[products,query])
  return (
    <div className="container">
      <div className="section-title">Catálogo</div>
      <div className="grid">
        {filtered.map(p => <ProductCard key={p.id} p={p} onAdd={addToCart}/>)}
      </div>
    </div>
  )
}

function Carrinho({cart, removeItem, total, finalizar}){
  return (
    <div className="container">
      <div className="section-title">Seu carrinho</div>
      <div className="panel">
        {cart.length===0? <div>Seu carrinho está vazio.</div> : (
          <table className="table">
            <thead>
              <tr>
                <th>Produto</th><th>Variações</th><th>Qtd</th><th>Preço</th><th></th>
              </tr>
            </thead>
            <tbody>
              {cart.map((i,ix)=>(
                <tr key={ix}>
                  <td>{i.name}</td>
                  <td>Cor: {i.color} · Tam: {i.size}</td>
                  <td>{i.qty}</td>
                  <td>{money(i.price * i.qty)}</td>
                  <td><button className="btn ghost" onClick={()=>removeItem(ix)}>remover</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        <div className="footer">
          <div className="price">Total: {money(total)}</div>
          <button className="btn" onClick={finalizar}>Finalizar pedido no WhatsApp</button>
        </div>
        <div className="small">Ao finalizar, você será redirecionada(o) ao WhatsApp com o resumo do pedido. Basta enviar a mensagem.</div>
      </div>
    </div>
  )
}

function Admin({model}){
  const [pinOk,setPinOk]=useState(false)
  const [pin,setPin]=useState('')
  const [form,setForm]=useState({ name:'', model:'', price:0, colors:'', sizes:'', images:[], badges:'', description:'' })

  const handleFiles = (files)=>{
    const arr = Array.from(files||[])
    const readers = arr.map(file => new Promise(res=>{
      const r = new FileReader()
      r.onload = e => res(e.target.result)
      r.readAsDataURL(file)
    }))
    Promise.all(readers).then(imgs=> setForm(f=>({...f, images:[...f.images, ...imgs]})))
  }

  const removeImage = (ix)=> setForm(f=>({...f, images: f.images.filter((_,i)=>i!==ix)}))

  const submit = (e)=>{
    e.preventDefault()
    const p = {
      id:crypto.randomUUID(),
      name:form.name,
      model:form.model,
      price:parseFloat(form.price||0),
      colors: form.colors.split(',').map(s=>s.trim()).filter(Boolean),
      sizes: form.sizes.split(',').map(s=>s.trim()).filter(Boolean),
      images: form.images,
      image: form.images[0] || '',
      badges: form.badges.split(',').map(s=>s.trim()).filter(Boolean),
      description: form.description
    }
    model.add(p)
    setForm({ name:'', model:'', price:0, colors:'', sizes:'', images:[], badges:'', description:'' })
    alert('Produto cadastrado!')
  }

  if(!pinOk){
    return (
      <div className="container">
        <div className="section-title">Admin</div>
        <div className="panel">
          <div className="form-row">
            <div>
              <label>Informe o PIN do admin</label>
              <input value={pin} onChange={e=>setPin(e.target.value)} placeholder="PIN"/>
            </div>
            <div style={{display:'flex', alignItems:'end'}}>
              <button className="btn" onClick={()=> setPinOk(pin===ADMIN_PIN)}>Entrar</button>
            </div>
          </div>
          <div className="small">PIN padrão: 1234 (altere em <code>src/utils.js</code>).</div>
        </div>
      </div>
    )
  }

  return (
    <div className="container">
      <div className="section-title">Cadastrar novo produto</div>
      <form className="panel" onSubmit={submit}>
        <div className="form-row">
          <div>
            <label>Nome</label>
            <input required value={form.name} onChange={e=>setForm(f=>({...f,name:e.target.value}))}/>
          </div>
          <div>
            <label>Modelo (Top, Legging...)</label>
            <input value={form.model} onChange={e=>setForm(f=>({...f,model:e.target.value}))}/>
          </div>
          <div>
            <label>Preço (R$)</label>
            <input type="number" step="0.01" min="0" required value={form.price} onChange={e=>setForm(f=>({...f,price:e.target.value}))}/>
          </div>
        </div>

        <div className="form-row">
          <div>
            <label>Cores (separadas por vírgula)</label>
            <input placeholder="Rosa, Preto, Branco" value={form.colors} onChange={e=>setForm(f=>({...f,colors:e.target.value}))}/>
          </div>
          <div>
            <label>Tamanhos (separados por vírgula)</label>
            <input placeholder="PP, P, M, G" value={form.sizes} onChange={e=>setForm(f=>({...f,sizes:e.target.value}))}/>
          </div>
          <div>
            <label>Badges (separadas por vírgula)</label>
            <input placeholder="novo, compressão" value={form.badges} onChange={e=>setForm(f=>({...f,badges:e.target.value}))}/>
          </div>
        </div>

        <div className="form-row">
          <div>
            <label>Imagens do produto (várias)</label>
            <input type="file" accept="image/*" multiple onChange={e=> handleFiles(e.target.files) }/>
            <div className="thumbs" style={{marginTop:8}}>
              {form.images.map((im,ix)=>(
                <div key={ix} className="thumb active" title="Remover" onClick={()=>removeImage(ix)}>
                  <img src={im}/>
                </div>
              ))}
            </div>
            <div className="small">Clique na miniatura para remover.</div>
          </div>
          <div>
            <label>Descrição</label>
            <textarea rows="6" placeholder="Detalhes de tecido, tecnologia, caimento..." value={form.description} onChange={e=>setForm(f=>({...f,description:e.target.value}))}></textarea>
          </div>
        </div>

        <div style={{display:'flex', justifyContent:'flex-end'}}>
          <button className="btn" type="submit">Salvar produto</button>
        </div>
      </form>

      <div className="section-title">Produtos cadastrados</div>
      <div className="grid">
        {model.products.map(p=> (
          <div className="card" key={p.id}>
            <div className="img"><img src={(p.images?.[0]) || p.image || defaultImg}/></div>
            <div className="content">
              <div style={{fontWeight:700}}>{p.name}</div>
              <div className="small">{p.model}</div>
              <div className="price">{money(p.price)}</div>
              <div className="row">{(p.colors||[]).map(c=><span className="pill" key={c}>{c}</span>)}</div>
              <div className="row">{(p.sizes||[]).map(s=><span className="pill" key={s}>{s}</span>)}</div>
              <div className="small">{(p.description||'').slice(0,80)}{(p.description||'').length>80?'...':''}</div>
              <Link className="btn ghost" to={`/produto/${p.id}`}>Ver</Link>
              <button className="btn ghost" onClick={()=>model.remove(p.id)}>Excluir</button>
            </div>
          </div>
        ))}
      </div>
      <div className="footer">
        <button className="btn secondary" onClick={model.reset}>Restaurar catálogo inicial</button>
        <div className="small">Todos os dados ficam salvos no seu navegador (LocalStorage).</div>
      </div>
    </div>
  )
}

function ProductPage({ products, onAdd }){
  const { id } = useParams()
  const nav = useNavigate()
  const p = products.find(p => p.id === id)
  if(!p) return <div className="container"><h2>Produto não encontrado</h2></div>
  return <ProductDetails p={p} onClose={()=>nav('/')} onAdd={onAdd}/>
}

function AppInner(){
  const prod = useProducts()
  const cart = useCart()
  const [q,setQ]=useState('')

  const finalizar = ()=>{
    if(cart.items.length===0) return alert('Carrinho vazio')
    const text = waCheckoutMessage(cart.items, cart.total)
    const url = `https://wa.me/${PHONE_NUMBER}?text=${text}`
    window.open(url,'_blank')
  }

  return (
    <>
      <Navbar onSearch={setQ} cartCount={cart.items.length}/>
      <Routes>
        <Route path="/" element={<Catalogo products={prod.products} addToCart={cart.add} query={q}/>}/>
        <Route path="/produto/:id" element={<ProductPage products={prod.products} onAdd={cart.add}/>}/>
        <Route path="/carrinho" element={<Carrinho cart={cart.items} removeItem={cart.remove} total={cart.total} finalizar={finalizar}/>}/>
        <Route path="/admin" element={<Admin model={prod}/>}/>
      </Routes>
      <div className="container small" style={{textAlign:'center', marginTop:24}}>
        © {new Date().getFullYear()} Sunrise Fitwear · Moda Fitness
      </div>
    </>
  )
}

export default function App(){
  return <Router><AppInner/></Router>
}
