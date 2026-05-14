import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  Alert,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  Grid,
  Stack,
  TextField,
  Typography,
  Chip,
} from '@mui/material'
import {
  AutoAwesomeRounded as ActionsIcon,
  FactCheckRounded as DryRunIcon,
  PreviewRounded as PreviewIcon,
  PublishRounded as PushIcon,
  RefreshRounded as RefreshIcon,
  ShieldRounded as ShieldIcon,
  TerminalRounded as TerminalIcon,
  WarningAmberRounded as WarningIcon,
} from '@mui/icons-material'
import ErrorDetails from '../components/ErrorDetails'
import LoadingState from '../components/LoadingState'
import PageHeader from '../components/PageHeader'
import SectionCard from '../components/SectionCard'
import StatCard from '../components/StatCard'
import { useToast } from '../contexts/ToastContext'
import { apiRequest } from '../lib/api'

const actionCards = [
  {
    key: 'preview',
    title: 'Preview SKUs',
    description: 'Generate a fresh SKU matrix and inspect the result before touching the store.',
    icon: PreviewIcon,
    color: 'secondary',
  },
  {
    key: 'dry-run',
    title: 'Run dry-run',
    description: 'Validate the full pipeline locally and surface any structural issues without deploying.',
    icon: DryRunIcon,
    color: 'info',
  },
  {
    key: 'push',
    title: 'Push to Shopify',
    description: 'Release variants to the live store after explicit approval and token confirmation.',
    icon: PushIcon,
    color: 'error',
  },
]

export default function ActionsPage() {
  const { showToast } = useToast()
  const [products, setProducts] = useState([])
  const [status, setStatus] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [activeAction, setActiveAction] = useState('')
  const [previewOpen, setPreviewOpen] = useState(false)
  const [approvalOpen, setApprovalOpen] = useState(false)
  const [approvalCode, setApprovalCode] = useState('')
  const [approvalToken, setApprovalToken] = useState('')
  const [previewData, setPreviewData] = useState(null)
  const [consoleResult, setConsoleResult] = useState(null)

  const loadData = useCallback(async (notify = false) => {
    try {
      setError(null)
      const [productsData, statusData] = await Promise.all([
        apiRequest('/api/products'),
        apiRequest('/api/status'),
      ])

      setProducts(productsData.products || [])
      setStatus(statusData.status)

      if (notify) {
        showToast({ severity: 'success', title: 'Action center refreshed', message: 'Products and pipeline status are up to date.' })
      }
    } catch (err) {
      setError(err)
      if (notify) {
        showToast({ severity: 'error', title: 'Refresh failed', message: 'Could not refresh action data.' })
      }
    } finally {
      setLoading(false)
    }
  }, [showToast])

  useEffect(() => {
    loadData(false)
  }, [loadData])

  const activeProducts = useMemo(() => products.filter((product) => product.active), [products])

  const preflightItems = useMemo(() => {
    return [
      {
        label: 'Catalog loaded',
        ok: products.length > 0,
        text: products.length > 0 ? `${products.length} products available in the workspace.` : 'No products loaded yet.',
      },
      {
        label: 'Active release set',
        ok: activeProducts.length > 0,
        text: activeProducts.length > 0 ? `${activeProducts.length} active product records ready for preview.` : 'There are no active products to process.',
      },
      {
        label: 'Variant map state',
        ok: Boolean(status?.total_variants_mapped),
        text: status?.total_variants_mapped ? `${status.total_variants_mapped} variants currently mapped.` : 'The variant map will be generated on demand.',
      },
      {
        label: 'Safety controls',
        ok: true,
        text: 'Approval token confirmation and advanced error reporting are enabled.',
      },
    ]
  }, [activeProducts.length, products.length, status?.total_variants_mapped])

  const runPreview = async () => {
    if (!activeProducts.length) {
      showToast({ severity: 'warning', title: 'Nothing to preview', message: 'There are no active products in the catalog.' })
      return
    }

    try {
      setActiveAction('preview')
      setError(null)
      const payload = await apiRequest('/api/preview-skus', {
        method: 'POST',
        body: JSON.stringify({ art_codes: activeProducts.map((product) => product.art_code) }),
      })

      setPreviewData(payload)
      setPreviewOpen(true)
      setConsoleResult({
        title: 'Preview generated',
        summary: `${payload.summary.total_variants} variants generated across ${payload.summary.total_products} product records.`,
        raw: payload.preview,
      })
      showToast({ severity: 'success', title: 'Preview ready', message: 'The SKU preview has been generated successfully.' })
    } catch (err) {
      setError(err)
      showToast({ severity: 'error', title: 'Preview failed', message: 'Could not generate preview data.' })
    } finally {
      setActiveAction('')
    }
  }

  const runDryRun = async () => {
    try {
      setActiveAction('dry-run')
      setError(null)
      const payload = await apiRequest('/api/dry-run', {
        method: 'POST',
        body: JSON.stringify({}),
      })

      setConsoleResult({
        title: 'Dry-run completed',
        summary: `${payload.summary.total_variants} variants are ready across ${payload.summary.total_products} products.`,
        raw: payload,
      })
      showToast({ severity: 'success', title: 'Dry-run passed', message: payload.message || 'Validation finished successfully.' })
      await loadData(false)
    } catch (err) {
      setError(err)
      showToast({ severity: 'error', title: 'Dry-run failed', message: 'Validation surfaced a problem. Open the advanced details for more context.' })
    } finally {
      setActiveAction('')
    }
  }

  const openPushDialog = async () => {
    try {
      setActiveAction('push')
      setError(null)
      const payload = await apiRequest('/api/approval-token')
      setApprovalToken(payload.token)
      setApprovalOpen(true)
    } catch (err) {
      setError(err)
      showToast({ severity: 'error', title: 'Approval setup failed', message: 'Could not generate an approval token.' })
    } finally {
      setActiveAction('')
    }
  }

  const confirmPush = async () => {
    try {
      setActiveAction('push')
      setError(null)
      const payload = await apiRequest('/api/push', {
        method: 'POST',
        body: JSON.stringify({
          confirmation: true,
          approval_token: approvalToken,
        }),
      })

      setConsoleResult({
        title: 'Push completed',
        summary: payload.message || 'Variants were pushed successfully.',
        raw: payload.output || payload,
      })
      setApprovalOpen(false)
      setApprovalCode('')
      showToast({ severity: 'success', title: 'Push complete', message: payload.message || 'Variants were pushed to Shopify.' })
      await loadData(false)
    } catch (err) {
      setError(err)
      showToast({ severity: 'error', title: 'Push failed', message: 'The push did not complete. Review the advanced details below.' })
    } finally {
      setActiveAction('')
    }
  }

  if (loading) {
    return <LoadingState label="Preparing action center..." />
  }

  return (
    <Box sx={{ display: 'grid', gap: 3 }}>
      <PageHeader
        icon={ActionsIcon}
        eyebrow="Release center"
        title="Actions"
        subtitle="Run the pipeline with confidence: previews, dry-runs, approvals, toast feedback, and advanced troubleshooting all live in one place now."
        chips={[
          { label: 'Active products', value: activeProducts.length },
          { label: 'Variants mapped', value: status?.total_variants_mapped ?? 0 },
        ]}
        actions={
          <Button variant="contained" color="secondary" startIcon={<RefreshIcon />} onClick={() => loadData(true)}>
            Refresh action data
          </Button>
        }
      />

      <ErrorDetails error={error} title="Action pipeline error" onDismiss={() => setError(null)} />

      <Grid container spacing={2.5}>
        <Grid item xs={12} sm={6} lg={3}>
          <StatCard label="Active products" value={activeProducts.length} note="Records ready for action" icon={PreviewIcon} color="#1d4ed8" />
        </Grid>
        <Grid item xs={12} sm={6} lg={3}>
          <StatCard label="Mapped variants" value={status?.total_variants_mapped ?? 0} note="Current output from the SKU map" icon={DryRunIcon} color="#7c3aed" />
        </Grid>
        <Grid item xs={12} sm={6} lg={3}>
          <StatCard label="Safety gates" value="Enabled" note="Approval tokens and dry-run flow available" icon={ShieldIcon} color="#15803d" />
        </Grid>
        <Grid item xs={12} sm={6} lg={3}>
          <StatCard label="Error reporting" value="Advanced" note="Detailed payloads shown inline" icon={WarningIcon} color="#d97706" />
        </Grid>
      </Grid>

      <Grid container spacing={2.5}>
        <Grid item xs={12} lg={8}>
          <SectionCard title="Run an action" subtitle="Each action now provides better feedback, safer controls, and richer diagnostics.">
            <Grid container spacing={2}>
              {actionCards.map((item) => {
                const Icon = item.icon
                const busy = activeAction === item.key
                const onClick = item.key === 'preview' ? runPreview : item.key === 'dry-run' ? runDryRun : openPushDialog

                return (
                  <Grid item xs={12} md={4} key={item.key}>
                    <Box
                      sx={{
                        p: 2.25,
                        height: '100%',
                        borderRadius: '18px',
                        border: '1px solid rgba(15, 23, 42, 0.08)',
                        backgroundColor: 'background.default',
                        display: 'grid',
                        gap: 1.5,
                      }}
                    >
                      <Chip icon={<Icon />} label={item.title} color={item.color} variant="outlined" sx={{ width: 'fit-content' }} />
                      <Typography variant="body2" color="text.secondary">
                        {item.description}
                      </Typography>
                      <Button variant="contained" color={item.color} onClick={onClick} disabled={Boolean(activeAction && !busy)}>
                        {busy ? 'Working...' : item.title}
                      </Button>
                    </Box>
                  </Grid>
                )
              })}
            </Grid>
          </SectionCard>
        </Grid>

        <Grid item xs={12} lg={4}>
          <SectionCard title="Preflight checklist" subtitle="These checks update automatically from the current dataset.">
            <Stack spacing={1.5}>
              {preflightItems.map((item) => (
                <Alert key={item.label} severity={item.ok ? 'success' : 'warning'}>
                  <Typography variant="subtitle2" sx={{ fontWeight: 800, mb: 0.25 }}>{item.label}</Typography>
                  {item.text}
                </Alert>
              ))}
            </Stack>
          </SectionCard>
        </Grid>
      </Grid>

      <SectionCard title="Execution console" subtitle="Readable feedback for the last action, with raw payload details available whenever you need them.">
        {consoleResult ? (
          <Stack spacing={2}>
            <Box>
              <Typography variant="subtitle1" sx={{ fontWeight: 800 }}>{consoleResult.title}</Typography>
              <Typography color="text.secondary">{consoleResult.summary}</Typography>
            </Box>

            <Divider />

            <Box>
              <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1 }}>
                <TerminalIcon fontSize="small" />
                <Typography variant="subtitle2">Raw action output</Typography>
              </Stack>
              <Box
                component="pre"
                sx={{
                  m: 0,
                  p: 2,
                  borderRadius: '18px',
                  overflow: 'auto',
                  fontSize: 12,
                  backgroundColor: '#0f172a',
                  color: '#e2e8f0',
                  whiteSpace: 'pre-wrap',
                  wordBreak: 'break-word',
                }}
              >
                {typeof consoleResult.raw === 'string' ? consoleResult.raw : JSON.stringify(consoleResult.raw, null, 2)}
              </Box>
            </Box>
          </Stack>
        ) : (
          <Typography color="text.secondary">Run any action to populate the console.</Typography>
        )}
      </SectionCard>

      <Dialog open={previewOpen} onClose={() => setPreviewOpen(false)} fullWidth maxWidth="lg">
        <DialogTitle>SKU preview</DialogTitle>
        <DialogContent>
          <Box
            component="pre"
            sx={{
              m: 0,
              p: 2,
              borderRadius: '18px',
              backgroundColor: '#0f172a',
              color: '#e2e8f0',
              overflow: 'auto',
              maxHeight: 520,
              whiteSpace: 'pre-wrap',
              wordBreak: 'break-word',
            }}
          >
            {previewData ? JSON.stringify(previewData.preview, null, 2) : 'No preview data available.'}
          </Box>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 3 }}>
          <Button onClick={() => setPreviewOpen(false)}>Close</Button>
        </DialogActions>
      </Dialog>

      <Dialog open={approvalOpen} onClose={() => setApprovalOpen(false)} fullWidth maxWidth="sm">
        <DialogTitle>Confirm Shopify push</DialogTitle>
        <DialogContent sx={{ display: 'grid', gap: 2 }}>
          <Alert severity="warning">
            This action pushes changes to the live store. Double-check the preview or dry-run before confirming.
          </Alert>

          <Box>
            <Typography variant="subtitle2" sx={{ fontWeight: 800, mb: 0.5 }}>
              Approval checklist
            </Typography>
            <Typography color="text.secondary">• Preview reviewed</Typography>
            <Typography color="text.secondary">• Dry-run completed</Typography>
            <Typography color="text.secondary">• Approval token fetched: {approvalToken || 'pending'}</Typography>
          </Box>

          <TextField
            label='Type "APPROVE" to continue'
            value={approvalCode}
            onChange={(event) => setApprovalCode(event.target.value)}
            autoFocus
          />
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 3 }}>
          <Button onClick={() => setApprovalOpen(false)}>Cancel</Button>
          <Button
            variant="contained"
            color="error"
            onClick={confirmPush}
            disabled={activeAction === 'push' || approvalCode !== 'APPROVE'}
          >
            {activeAction === 'push' ? 'Pushing...' : 'Confirm push'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  )
}
