import './ProductList.css'

export default function ProductList({ products }) {
  if (!products || products.length === 0) {
    return <p className="empty-message">No products yet</p>
  }

  return (
    <ul className="product-list">
      {products.map(product => (
        <li key={product.art_code} className="product-item">
          <div className="product-info">
            <div className="art-code">{product.art_code}</div>
            <div className="title">{product.product_title}</div>
            <div className="color">Color: {product.color_phase1}</div>
          </div>
        </li>
      ))}
    </ul>
  )
}
