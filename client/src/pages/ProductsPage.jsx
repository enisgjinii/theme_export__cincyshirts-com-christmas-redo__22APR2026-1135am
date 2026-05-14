import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Grid,
  InputAdornment,
  MenuItem,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TablePagination,
  TableRow,
  TextField,
  Typography,
  Chip,
} from '@mui/material'
import {
  AddRounded as AddIcon,
  CachedRounded as RefreshIcon,
  EditRounded as EditIcon,
  Inventory2Rounded as InventoryIcon,
  PaletteRounded as PaletteIcon,
  SearchRounded as SearchIcon,
  ToggleOffRounded as ToggleOffIcon,
  ToggleOnRounded as ToggleOnIcon,
} from '@mui/icons-material'
import ErrorDetails from '../components/ErrorDetails'
import LoadingState from '../components/LoadingState'
import PageHeader from '../components/PageHeader'
import SectionCard from '../components/SectionCard'
import StatCard from '../components/StatCard'
import { useToast } from '../contexts/ToastContext'
import { apiRequest } from '../lib/api'

const emptyForm = {
  productTitle: '',
  artCode: '',
  colorPhase1: '',
}

export default function ProductsPage() {
  const { showToast } = useToast()
  const [products, setProducts] = useState([])
  const [colors, setColors] = useState([])
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState(null)
  const [formData, setFormData] = useState(emptyForm)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [editingProduct, setEditingProduct] = useState(null)
  const [editingData, setEditingData] = useState({ product_title: '', color_phase1: '', active: true })
  const [page, setPage] = useState(0)
  const [rowsPerPage, setRowsPerPage] = useState(25)

  const loadData = useCallback(async (notify = false) => {
    try {
      setError(null)
      const data = await apiRequest('/api/products')
      setProducts(data.products || [])
      setColors(data.colors || [])
      setFormData((current) => ({
        ...current,
        colorPhase1: current.colorPhase1 || data.colors?.[0] || '',
      }))

      if (notify) {
        showToast({ severity: 'success', title: 'Catalog refreshed', message: 'Latest products loaded successfully.' })
      }
    } catch (err) {
      setError(err)
      if (notify) {
        showToast({ severity: 'error', title: 'Refresh failed', message: 'Unable to load the product catalog.' })
      }
    } finally {
      setLoading(false)
    }
  }, [showToast])

  useEffect(() => {
    loadData(false)
  }, [loadData])

  const filteredProducts = useMemo(() => {
    return products.filter((product) => {
      const searchValue = search.trim().toLowerCase()
      const matchesSearch = !searchValue || [product.product_title, product.art_code, product.color_phase1]
        .filter(Boolean)
        .some((value) => value.toLowerCase().includes(searchValue))

      const matchesStatus =
        statusFilter === 'all' ||
        (statusFilter === 'active' && product.active) ||
        (statusFilter === 'inactive' && !product.active)

      return matchesSearch && matchesStatus
    })
  }, [products, search, statusFilter])

  useEffect(() => {
    setPage(0)
  }, [search, statusFilter])

  const paginatedProducts = useMemo(() => {
    const start = page * rowsPerPage
    return filteredProducts.slice(start, start + rowsPerPage)
  }, [filteredProducts, page, rowsPerPage])

  const visibleStart = filteredProducts.length === 0 ? 0 : page * rowsPerPage + 1
  const visibleEnd = Math.min(filteredProducts.length, page * rowsPerPage + rowsPerPage)

  const activeProducts = products.filter((product) => product.active).length
  const inactiveProducts = products.length - activeProducts
  const uniqueColors = new Set(products.map((product) => product.color_phase1)).size

  const handleFormChange = (event) => {
    const { name, value } = event.target
    setFormData((current) => ({ ...current, [name]: value }))
  }

  const handleAddProduct = async (event) => {
    event.preventDefault()

    try {
      setSubmitting(true)
      setError(null)

      const payload = await apiRequest('/api/products', {
        method: 'POST',
        body: JSON.stringify({
          product_title: formData.productTitle,
          art_code: formData.artCode,
          color_phase1: formData.colorPhase1,
        }),
      })

      showToast({ severity: 'success', title: 'Product added', message: payload.message || 'New product added to the catalog.' })

      setFormData({
        ...emptyForm,
        colorPhase1: colors[0] || formData.colorPhase1,
      })

      await loadData(false)
    } catch (err) {
      setError(err)
      showToast({ severity: 'error', title: 'Add product failed', message: 'The product could not be created.' })
    } finally {
      setSubmitting(false)
    }
  }

  const openEditDialog = (product) => {
    setEditingProduct(product)
    setEditingData({
      product_title: product.product_title,
      color_phase1: product.color_phase1,
      active: product.active,
    })
  }

  const handleSaveEdit = async () => {
    if (!editingProduct) return

    try {
      setSubmitting(true)
      setError(null)

      const payload = await apiRequest(`/api/products/${editingProduct.art_code}`, {
        method: 'PUT',
        body: JSON.stringify(editingData),
      })

      showToast({ severity: 'success', title: 'Product updated', message: payload.message || 'Changes saved successfully.' })
      setEditingProduct(null)
      await loadData(false)
    } catch (err) {
      setError(err)
      showToast({ severity: 'error', title: 'Update failed', message: 'The product changes could not be saved.' })
    } finally {
      setSubmitting(false)
    }
  }

  const handleToggleActive = async (product) => {
    try {
      setSubmitting(true)
      setError(null)

      const payload = await apiRequest(`/api/products/${product.art_code}`, {
        method: 'PUT',
        body: JSON.stringify({ active: !product.active }),
      })

      showToast({
        severity: 'success',
        title: 'Status updated',
        message: payload.message || `${product.art_code} is now ${product.active ? 'inactive' : 'active'}.`,
      })

      await loadData(false)
    } catch (err) {
      setError(err)
      showToast({ severity: 'error', title: 'Status update failed', message: 'Unable to change product status.' })
    } finally {
      setSubmitting(false)
    }
  }

  const handleChangePage = (_event, newPage) => {
    setPage(newPage)
  }

  const handleChangeRowsPerPage = (event) => {
    setRowsPerPage(Number(event.target.value))
    setPage(0)
  }

  if (loading) {
    return <LoadingState label="Loading product workspace..." />
  }

  return (
    <Box sx={{ display: 'grid', gap: 3 }}>
      <PageHeader
        icon={InventoryIcon}
        eyebrow="Catalog control"
        title="Products"
        subtitle="Manage your design records with a more capable workspace: quick add, search, filters, edit controls, status toggles, and clearer errors when requests fail."
        chips={[
          { label: 'Total', value: products.length },
          { label: 'Active', value: activeProducts },
          { label: 'Colors', value: uniqueColors },
        ]}
        actions={
          <Button variant="contained" startIcon={<RefreshIcon />} onClick={() => loadData(true)}>
            Refresh catalog
          </Button>
        }
      />

      <ErrorDetails error={error} title="Product workspace error" onDismiss={() => setError(null)} />

      <Grid container spacing={2.5}>
        <Grid item xs={12} sm={6} lg={3}>
          <StatCard label="Catalog size" value={products.length} note="Total rows currently loaded" icon={InventoryIcon} color="#111111" />
        </Grid>
        <Grid item xs={12} sm={6} lg={3}>
          <StatCard label="Active products" value={activeProducts} note="Included in pipeline actions" icon={ToggleOnIcon} color="#2f2f2f" />
        </Grid>
        <Grid item xs={12} sm={6} lg={3}>
          <StatCard label="Inactive products" value={inactiveProducts} note="Excluded until re-enabled" icon={ToggleOffIcon} color="#5a5a5a" />
        </Grid>
        <Grid item xs={12} sm={6} lg={3}>
          <StatCard label="Unique colors" value={uniqueColors} note="Phase 1 color coverage" icon={PaletteIcon} color="#767676" />
        </Grid>
      </Grid>

      <Grid container spacing={2.5}>
        <Grid item xs={12} lg={4}>
          <SectionCard title="Add a new product" subtitle="Create a catalog entry with the required Phase 1 fields.">
            <Box component="form" onSubmit={handleAddProduct} sx={{ display: 'grid', gap: 2 }}>
              <TextField
                label="Product title"
                name="productTitle"
                value={formData.productTitle}
                onChange={handleFormChange}
                placeholder="e.g. Cincinnati Football Club Tee"
                required
              />

              <TextField
                label="Art code"
                name="artCode"
                value={formData.artCode}
                onChange={handleFormChange}
                placeholder="e.g. CN1234"
                required
              />

              <TextField
                select
                label="Phase 1 color"
                name="colorPhase1"
                value={formData.colorPhase1}
                onChange={handleFormChange}
                required
                helperText={colors.length ? 'Color options come from the garment catalog.' : 'No colors loaded from the catalog yet.'}
              >
                {colors.map((color) => (
                  <MenuItem key={color} value={color}>
                    {color}
                  </MenuItem>
                ))}
              </TextField>

              <Button type="submit" variant="contained" startIcon={<AddIcon />} disabled={submitting || !colors.length}>
                Add product
              </Button>
            </Box>
          </SectionCard>
        </Grid>

        <Grid item xs={12} lg={8}>
          <SectionCard title="Catalog workspace" subtitle="Search, filter, edit, and toggle product readiness without leaving the page.">
            <Grid container spacing={2} sx={{ mb: 2.5 }}>
              <Grid item xs={12} md={8}>
                <TextField
                  fullWidth
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search by title, art code, or color"
                  InputProps={{
                    startAdornment: (
                      <InputAdornment position="start">
                        <SearchIcon />
                      </InputAdornment>
                    ),
                  }}
                />
              </Grid>
              <Grid item xs={12} md={4}>
                <TextField
                  fullWidth
                  select
                  label="Status"
                  value={statusFilter}
                  onChange={(event) => setStatusFilter(event.target.value)}
                >
                  <MenuItem value="all">All products</MenuItem>
                  <MenuItem value="active">Active only</MenuItem>
                  <MenuItem value="inactive">Inactive only</MenuItem>
                </TextField>
              </Grid>
            </Grid>

            <Stack direction="row" spacing={1} useFlexGap flexWrap="wrap" sx={{ mb: 2 }}>
              <Chip label={`${filteredProducts.length} visible`} variant="outlined" />
              <Chip label={`${colors.length} available colors`} variant="outlined" />
              <Chip label={`Showing ${visibleStart}-${visibleEnd} of ${filteredProducts.length}`} variant="outlined" />
              <Chip label={`Rows per page ${rowsPerPage}`} variant="outlined" />
            </Stack>

            <TableContainer sx={{ maxHeight: 720 }}>
              <Table stickyHeader>
                <TableHead>
                  <TableRow>
                    <TableCell>Art code</TableCell>
                    <TableCell>Product</TableCell>
                    <TableCell>Color</TableCell>
                    <TableCell>Status</TableCell>
                    <TableCell>Created</TableCell>
                    <TableCell align="right">Actions</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {paginatedProducts.map((product) => (
                    <TableRow key={product.art_code} hover>
                      <TableCell sx={{ fontWeight: 800 }}>{product.art_code}</TableCell>
                      <TableCell>
                        <Typography sx={{ fontWeight: 700 }}>{product.product_title}</Typography>
                      </TableCell>
                      <TableCell>{product.color_phase1}</TableCell>
                      <TableCell>
                        <Chip label={product.active ? 'Active' : 'Inactive'} color={product.active ? 'success' : 'default'} size="small" />
                      </TableCell>
                      <TableCell>
                        {product.created_at ? new Date(product.created_at).toLocaleDateString() : '—'}
                      </TableCell>
                      <TableCell align="right">
                        <Stack direction="row" spacing={1} justifyContent="flex-end">
                          <Button size="small" variant="outlined" startIcon={<EditIcon />} onClick={() => openEditDialog(product)}>
                            Edit
                          </Button>
                          <Button
                            size="small"
                            variant="text"
                            color={product.active ? 'warning' : 'success'}
                            startIcon={product.active ? <ToggleOffIcon /> : <ToggleOnIcon />}
                            onClick={() => handleToggleActive(product)}
                            disabled={submitting}
                          >
                            {product.active ? 'Disable' : 'Enable'}
                          </Button>
                        </Stack>
                      </TableCell>
                    </TableRow>
                  ))}

                  {filteredProducts.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6}>
                        <Typography color="text.secondary" sx={{ py: 3, textAlign: 'center' }}>
                          No products match the current search or filter.
                        </Typography>
                      </TableCell>
                    </TableRow>
                  ) : null}
                </TableBody>
              </Table>
            </TableContainer>

            <TablePagination
              component="div"
              count={filteredProducts.length}
              page={page}
              onPageChange={handleChangePage}
              rowsPerPage={rowsPerPage}
              onRowsPerPageChange={handleChangeRowsPerPage}
              rowsPerPageOptions={[10, 25, 50, 100]}
              labelRowsPerPage="Length"
              labelDisplayedRows={({ from, to, count }) => `${from}-${to} of ${count}`}
              sx={{ mt: 1 }}
            />
          </SectionCard>
        </Grid>
      </Grid>

      <Dialog open={Boolean(editingProduct)} onClose={() => setEditingProduct(null)} fullWidth maxWidth="sm">
        <DialogTitle>Edit product</DialogTitle>
        <DialogContent sx={{ pt: 1, display: 'grid', gap: 2 }}>
          <TextField
            label="Product title"
            value={editingData.product_title}
            onChange={(event) => setEditingData((current) => ({ ...current, product_title: event.target.value }))}
            fullWidth
          />
          <TextField
            select
            label="Color"
            value={editingData.color_phase1}
            onChange={(event) => setEditingData((current) => ({ ...current, color_phase1: event.target.value }))}
            fullWidth
          >
            {colors.map((color) => (
              <MenuItem key={color} value={color}>
                {color}
              </MenuItem>
            ))}
          </TextField>
          <TextField
            select
            label="Status"
            value={editingData.active ? 'active' : 'inactive'}
            onChange={(event) => setEditingData((current) => ({ ...current, active: event.target.value === 'active' }))}
            fullWidth
          >
            <MenuItem value="active">Active</MenuItem>
            <MenuItem value="inactive">Inactive</MenuItem>
          </TextField>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 3 }}>
          <Button onClick={() => setEditingProduct(null)}>Cancel</Button>
          <Button variant="contained" onClick={handleSaveEdit} disabled={submitting}>
            Save changes
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  )
}
