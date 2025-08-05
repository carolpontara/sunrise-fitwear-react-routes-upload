export const PHONE_NUMBER = '5518996089360'
export const ADMIN_PIN = '1234'
export const STORAGE_KEYS = {
  PRODUCTS: 'sunrise_products',
  CART: 'sunrise_cart'
}

export function money(v){
  return v.toLocaleString('pt-BR', {style:'currency', currency:'BRL'})
}

export function save(key, value){ localStorage.setItem(key, JSON.stringify(value)) }
export function load(key, fallback){ try { return JSON.parse(localStorage.getItem(key)) ?? fallback } catch { return fallback } }

export function waCheckoutMessage(cart, total){
  const lines = []
  lines.push('*Novo pedido - Catálogo Sunrise Fitwear*')
  lines.push('')
  cart.forEach((item, i)=>{
    lines.push(`${i+1}. ${item.name} (${item.model})`)
    lines.push(`   • Cor: ${item.color} | Tamanho: ${item.size}`)
    lines.push(`   • Qtde: ${item.qty} x ${money(item.price)} = ${money(item.price*item.qty)}`)
    lines.push('')
  })
  lines.push(`*Total:* ${money(total)}`)
  return encodeURIComponent(lines.join('\n'))
}
