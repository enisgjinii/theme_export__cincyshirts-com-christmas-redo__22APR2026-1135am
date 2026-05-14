import './Header.css'

export default function Header({ status }) {
  return (
    <header className="header">
      <div className="header-content">
        <div>
          <h1>CincyShirts Admin Dashboard</h1>
          <p className="subtitle">Phase 1 SKU & Variant Manager</p>
        </div>
      </div>

      {status && (
        <div className="status-bar">
          <div className="status-item">
            <div className="label">Products</div>
            <div className="value">{status.active_products}</div>
          </div>
          <div className="status-item">
            <div className="label">Variants</div>
            <div className="value">{status.total_variants_mapped}</div>
          </div>
          <div className="status-item">
            <div className="label">Garment Rows</div>
            <div className="value">{status.garment_rows}</div>
          </div>
        </div>
      )}
    </header>
  )
}
