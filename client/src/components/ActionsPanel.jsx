import { useState } from 'react'
import Alert from './Alert'
import ApprovalModal from './ApprovalModal'
import './ActionsPanel.css'

export default function ActionsPanel({ products, onStatusChanged }) {
  const [alert, setAlert] = useState(null)
  const [previewResults, setPreviewResults] = useState(null)
  const [showPreview, setShowPreview] = useState(false)
  const [loading, setLoading] = useState(false)
  const [showApprovalModal, setShowApprovalModal] = useState(false)

  const handlePreviewSkus = async () => {
    const artCodes = products.filter(p => p.active).map(p => p.art_code)
    
    if (!artCodes.length) {
      setAlert({ type: 'error', message: 'No active products to preview' })
      return
    }

    setLoading(true)
    try {
      const res = await fetch('/api/preview-skus', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ art_codes: artCodes })
      })

      const data = await res.json()

      if (data.success) {
        setPreviewResults(data)
        setShowPreview(true)
        setAlert({
          type: 'success',
          message: `Preview generated: ${data.summary.total_variants} variants`
        })
      } else {
        setAlert({ type: 'error', message: data.error })
      }
    } catch (e) {
      setAlert({ type: 'error', message: 'Error: ' + e.message })
    } finally {
      setLoading(false)
    }
  }

  const handleDryRun = async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/dry-run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      })

      const data = await res.json()

      if (data.success) {
        setAlert({
          type: 'success',
          message: `Dry-run passed: ${data.summary.total_variants} variants ready`
        })
        await onStatusChanged()
      } else {
        setAlert({ type: 'error', message: data.error })
      }
    } catch (e) {
      setAlert({ type: 'error', message: 'Error: ' + e.message })
    } finally {
      setLoading(false)
    }
  }

  const handlePushClick = () => {
    setShowApprovalModal(true)
  }

  const handlePushConfirm = async (approvalToken) => {
    setLoading(true)
    try {
      const res = await fetch('/api/push', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          confirmation: true,
          approval_token: approvalToken
        })
      })

      const data = await res.json()

      if (data.success) {
        setAlert({
          type: 'success',
          message: 'Push completed successfully.'
        })
        setShowApprovalModal(false)
        await onStatusChanged()
      } else {
        setAlert({ type: 'error', message: data.error })
      }
    } catch (e) {
      setAlert({ type: 'error', message: 'Error: ' + e.message })
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      <div className="panel">
        <h2>Actions</h2>
        {alert && (
          <Alert
            type={alert.type}
            message={alert.message}
            onClose={() => setAlert(null)}
          />
        )}

        <div className="actions-grid">
          <button
            onClick={handlePreviewSkus}
            disabled={loading}
            className="btn btn-success"
          >
            {loading ? 'Processing...' : 'Preview SKUs'}
          </button>

          <button
            onClick={handleDryRun}
            disabled={loading}
            className="btn btn-info"
          >
            {loading ? 'Processing...' : 'Run Dry-Run'}
          </button>

          <button
            onClick={handlePushClick}
            disabled={loading}
            className="btn btn-danger"
          >
            {loading ? 'Processing...' : 'Push to Shopify'}
          </button>
        </div>

        {showPreview && previewResults && (
          <div className="preview-section">
            <h3>SKU Preview</h3>
            <pre className="preview-output">
              {JSON.stringify(previewResults.preview, null, 2)}
            </pre>
          </div>
        )}
      </div>

      <ApprovalModal
        isOpen={showApprovalModal}
        onClose={() => setShowApprovalModal(false)}
        onConfirm={handlePushConfirm}
        loading={loading}
      />
    </>
  )
}
