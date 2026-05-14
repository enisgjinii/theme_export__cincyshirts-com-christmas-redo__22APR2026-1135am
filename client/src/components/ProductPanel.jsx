import { useState } from 'react'
import Alert from './Alert'
import ProductList from './ProductList'
import './ProductPanel.css'

export default function ProductPanel({ products, colors, onProductAdded }) {
  const [formData, setFormData] = useState({
    productTitle: '',
    artCode: '',
    colorPhase1: colors[0] || ''
  })
  const [alert, setAlert] = useState(null)

  const handleInputChange = (e) => {
    const { name, value } = e.target
    setFormData(prev => ({
      ...prev,
      [name]: value
    }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()

    try {
      const res = await fetch('/api/products', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          product_title: formData.productTitle,
          art_code: formData.artCode,
          color_phase1: formData.colorPhase1
        })
      })

      const data = await res.json()

      if (data.success) {
        setAlert({ type: 'success', message: data.message })
        setFormData({
          productTitle: '',
          artCode: '',
          colorPhase1: colors[0] || ''
        })
        onProductAdded()
      } else {
        setAlert({ type: 'error', message: data.error })
      }
    } catch (e) {
      setAlert({ type: 'error', message: 'Error: ' + e.message })
    }
  }

  return (
    <div className="panel">
      <h2>Add Product</h2>
      {alert && (
        <Alert
          type={alert.type}
          message={alert.message}
          onClose={() => setAlert(null)}
        />
      )}

      <form onSubmit={handleSubmit} className="form">
        <div className="form-group">
          <label>Product Title</label>
          <input
            type="text"
            name="productTitle"
            placeholder="e.g., Bengal Tiger Unisex"
            value={formData.productTitle}
            onChange={handleInputChange}
            required
          />
        </div>

        <div className="form-group">
          <label>Art Code</label>
          <input
            type="text"
            name="artCode"
            placeholder="e.g., CN1234"
            value={formData.artCode}
            onChange={handleInputChange}
            required
          />
        </div>

        <div className="form-group">
          <label>Color (Phase 1)</label>
          <select
            name="colorPhase1"
            value={formData.colorPhase1}
            onChange={handleInputChange}
            required
          >
            {colors.map(color => (
              <option key={color} value={color}>{color}</option>
            ))}
          </select>
        </div>

        <button type="submit" className="btn btn-primary">
          Add Product
        </button>
      </form>

      <h2 style={{ marginTop: '40px' }}>Current Products</h2>
      <ProductList products={products} />
    </div>
  )
}
