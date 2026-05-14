import { useState, useEffect } from 'react'
import './ApprovalModal.css'

export default function ApprovalModal({ isOpen, onClose, onConfirm, loading }) {
  const [approvalCode, setApprovalCode] = useState('')
  const [token, setToken] = useState('')

  useEffect(() => {
    if (isOpen) {
      // Fetch approval token
      fetch('/api/approval-token')
        .then(res => res.json())
        .then(data => setToken(data.token))
        .catch(err => console.error('Failed to get approval token:', err))
    }
  }, [isOpen])

  const handleConfirm = () => {
    if (approvalCode !== 'APPROVE') {
      alert('Approval code must be "APPROVE"')
      return
    }
    onConfirm(token)
    setApprovalCode('')
  }

  const handleClose = () => {
    setApprovalCode('')
    onClose()
  }

  if (!isOpen) return null

  return (
    <div className="modal-backdrop">
      <div className="modal">
        <h3>Confirm Shopify Push</h3>
        <p className="modal-description">
          You are about to push variants to <strong>cincyshirts.myshopify.com</strong>.<br /><br />
          This action will:<br />
          • Create new variants<br />
          • Update existing SKUs<br />
          • Sync with Shopify
        </p>

        <div className="form-group">
          <label>Type "APPROVE" to confirm</label>
          <input
            type="text"
            placeholder="Type APPROVE"
            value={approvalCode}
            onChange={(e) => setApprovalCode(e.target.value)}
            autoFocus
          />
        </div>

        <div className="modal-actions">
          <button
            onClick={handleClose}
            disabled={loading}
            className="btn btn-secondary"
          >
            Cancel
          </button>
          <button
            onClick={handleConfirm}
            disabled={loading || approvalCode !== 'APPROVE'}
            className="btn btn-danger"
          >
            {loading ? 'Processing...' : 'Confirm Push'}
          </button>
        </div>
      </div>
    </div>
  )
}
