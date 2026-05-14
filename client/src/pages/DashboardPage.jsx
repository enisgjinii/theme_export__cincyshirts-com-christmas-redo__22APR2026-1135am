import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  Alert,
  Box,
  Button,
  Chip,
  Divider,
  Grid,
  Stack,
  Typography,
} from '@mui/material'
import {
  AutoAwesomeRounded as AutoAwesomeIcon,
  CategoryRounded as CategoryIcon,
  HealthAndSafetyRounded as HealthIcon,
  Inventory2Rounded as InventoryIcon,
  LocalShippingRounded as VariantsIcon,
  RefreshRounded as RefreshIcon,
  RocketLaunchRounded as RocketIcon,
  SettingsRounded as SettingsIcon,
  WarningAmberRounded as WarningIcon,
  SpaceDashboardRounded as DashboardIcon,
} from '@mui/icons-material'
import { useNavigate } from 'react-router-dom'
import ErrorDetails from '../components/ErrorDetails'
import LoadingState from '../components/LoadingState'
import PageHeader from '../components/PageHeader'
import SectionCard from '../components/SectionCard'
import StatCard from '../components/StatCard'
import { useToast } from '../contexts/ToastContext'
import { apiRequest } from '../lib/api'

export default function DashboardPage() {
  const navigate = useNavigate()
  const { showToast } = useToast()
  const [status, setStatus] = useState(null)
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const loadData = useCallback(async (notify = false) => {
    try {
      setError(null)

      const [statusData, productsData] = await Promise.all([
        apiRequest('/api/status'),
        apiRequest('/api/products'),
      ])

      setStatus(statusData.status)
      setProducts(productsData.products || [])

      if (notify) {
        showToast({
          severity: 'success',
          title: 'Overview refreshed',
          message: 'Latest catalog metrics loaded successfully.',
        })
      }
    } catch (err) {
      setError(err)
      if (notify) {
        showToast({
          severity: 'error',
          title: 'Refresh failed',
          message: 'Unable to refresh dashboard data.',
        })
      }
    } finally {
      setLoading(false)
    }
  }, [showToast])

  useEffect(() => {
    loadData(false)
  }, [loadData])

  const activeProducts = status?.active_products ?? 0
  const totalProducts = status?.products_loaded ?? products.length
  const totalVariants = status?.total_variants_mapped ?? 0
  const garmentRows = status?.garment_rows ?? 0
  const uniqueColors = useMemo(() => new Set(products.map((product) => product.color_phase1)).size, [products])
  const inactiveProducts = Math.max(totalProducts - activeProducts, 0)
  const recentProducts = useMemo(() => {
    return [...products]
      .sort((a, b) => new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime())
      .slice(0, 6)
  }, [products])

  const attentionItems = useMemo(() => {
    const items = []

    if (!totalVariants) {
      items.push({
        severity: 'warning',
        text: 'The SKU map is empty right now. Run Preview SKUs or a Dry-Run to generate fresh variant data.',
      })
    }

    if (inactiveProducts > 0) {
      items.push({
        severity: 'info',
        text: `${inactiveProducts} product${inactiveProducts === 1 ? '' : 's'} are inactive and excluded from release actions.`,
      })
    }

    if (items.length === 0) {
      items.push({
        severity: 'success',
        text: 'Everything looks steady. Catalog data is loaded and no obvious blockers are visible.',
      })
    }

    return items
  }, [inactiveProducts, totalVariants])

  if (loading) {
    return <LoadingState label="Loading your new dashboard experience..." />
  }

  return (
    <Box sx={{ display: 'grid', gap: 3 }}>
      <PageHeader
        icon={DashboardIcon}
        eyebrow="Mission control"
        title="Overview"
        subtitle="A cleaner command center for your CincyShirts variant workflow, with clear health signals, safer actions, and much better visibility when something breaks."
        chips={[
          { label: 'Products', value: totalProducts },
          { label: 'Active', value: activeProducts },
          { label: 'Colors', value: uniqueColors },
        ]}
        actions={
          <Button variant="contained" color="secondary" startIcon={<RefreshIcon />} onClick={() => loadData(true)}>
            Refresh data
          </Button>
        }
      />

      <ErrorDetails error={error} title="Dashboard data failed to load" onDismiss={() => setError(null)} />

      <Grid container spacing={2.5}>
        <Grid item xs={12} sm={6} xl={3}>
          <StatCard label="Active products" value={activeProducts} note="Live records ready for automation" icon={InventoryIcon} color="#d62839" />
        </Grid>
        <Grid item xs={12} sm={6} xl={3}>
          <StatCard label="Mapped variants" value={totalVariants} note="Generated from the current catalog rules" icon={VariantsIcon} color="#1d4ed8" />
        </Grid>
        <Grid item xs={12} sm={6} xl={3}>
          <StatCard label="Garment rows" value={garmentRows} note="Catalog rows powering the matrix" icon={CategoryIcon} color="#7c3aed" />
        </Grid>
        <Grid item xs={12} sm={6} xl={3}>
          <StatCard label="System health" value={error ? 'Needs review' : 'Healthy'} note="Advanced errors enabled across the app" icon={HealthIcon} color="#15803d" />
        </Grid>
      </Grid>

      <Grid container spacing={2.5}>
        <Grid item xs={12} lg={7}>
          <SectionCard
            title="Quick action deck"
            subtitle="Jump into the most common tasks without hunting around the sidebar."
          >
            <Grid container spacing={2}>
              {[
                {
                  title: 'Manage products',
                  description: 'Add new items, search the catalog, and edit status or colors.',
                  icon: <InventoryIcon />,
                  action: () => navigate('/products'),
                  button: 'Open catalog',
                },
                {
                  title: 'Run release actions',
                  description: 'Preview SKUs, validate the matrix, and push with approval gates.',
                  icon: <RocketIcon />,
                  action: () => navigate('/actions'),
                  button: 'Open actions',
                },
                {
                  title: 'Tune settings',
                  description: 'Control notifications, dry-run defaults, and local safety preferences.',
                  icon: <SettingsIcon />,
                  action: () => navigate('/settings'),
                  button: 'Open settings',
                },
              ].map((item) => (
                <Grid item xs={12} md={4} key={item.title}>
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
                    <Chip icon={item.icon} label={item.title} sx={{ justifyContent: 'flex-start', width: 'fit-content' }} />
                    <Typography variant="body2" color="text.secondary">
                      {item.description}
                    </Typography>
                    <Box>
                      <Button variant="text" onClick={item.action} endIcon={<AutoAwesomeIcon />}>
                        {item.button}
                      </Button>
                    </Box>
                  </Box>
                </Grid>
              ))}
            </Grid>
          </SectionCard>
        </Grid>

        <Grid item xs={12} lg={5}>
          <SectionCard title="Attention center" subtitle="Important context surfaced automatically so you do not have to guess what is blocking the pipeline.">
            <Stack spacing={1.5}>
              {attentionItems.map((item) => (
                <Alert key={item.text} severity={item.severity} icon={<WarningIcon fontSize="inherit" />}>
                  {item.text}
                </Alert>
              ))}
            </Stack>
          </SectionCard>
        </Grid>
      </Grid>

      <Grid container spacing={2.5}>
        <Grid item xs={12} lg={8}>
          <SectionCard title="Recent products" subtitle="The newest or most recently touched records in the current data set.">
            {recentProducts.length === 0 ? (
              <Typography color="text.secondary">No products are available yet.</Typography>
            ) : (
              <Stack spacing={1.5}>
                {recentProducts.map((product, index) => (
                  <Box key={`${product.art_code}-${index}`} sx={{ p: 2, borderRadius: '18px', backgroundColor: 'background.default' }}>
                    <Stack direction={{ xs: 'column', md: 'row' }} spacing={1.5} justifyContent="space-between" alignItems={{ xs: 'flex-start', md: 'center' }}>
                      <Box>
                        <Typography variant="subtitle1" sx={{ fontWeight: 800 }}>
                          {product.product_title}
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                          {product.art_code}
                        </Typography>
                      </Box>

                      <Stack direction="row" spacing={1} useFlexGap flexWrap="wrap">
                        <Chip label={product.color_phase1} variant="outlined" />
                        <Chip label={product.active ? 'Active' : 'Inactive'} color={product.active ? 'success' : 'default'} />
                      </Stack>
                    </Stack>
                  </Box>
                ))}
              </Stack>
            )}
          </SectionCard>
        </Grid>

        <Grid item xs={12} lg={4}>
          <SectionCard title="Catalog pulse" subtitle="Fast read on the shape of the data currently loaded into the admin app.">
            <Stack spacing={1.75} divider={<Divider flexItem />}>
              <Box>
                <Typography variant="body2" color="text.secondary">Unique colors</Typography>
                <Typography variant="h6">{uniqueColors}</Typography>
              </Box>
              <Box>
                <Typography variant="body2" color="text.secondary">Inactive products</Typography>
                <Typography variant="h6">{inactiveProducts}</Typography>
              </Box>
              <Box>
                <Typography variant="body2" color="text.secondary">Catalog coverage</Typography>
                <Typography variant="h6">
                  {totalProducts > 0 ? `${Math.round((activeProducts / totalProducts) * 100)}% active` : 'No data'}
                </Typography>
              </Box>
            </Stack>
          </SectionCard>
        </Grid>
      </Grid>
    </Box>
  )
}
