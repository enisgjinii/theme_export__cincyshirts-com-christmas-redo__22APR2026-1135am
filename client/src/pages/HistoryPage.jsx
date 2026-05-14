import { useEffect, useMemo, useState } from 'react'
import {
  Box,
  Chip,
  Grid,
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
} from '@mui/material'
import {
  CheckCircleRounded as CheckCircleIcon,
  ErrorRounded as ErrorIcon,
  HistoryRounded as HistoryIcon,
  LocalShippingRounded as ShippingIcon,
  QueryStatsRounded as QueryStatsIcon,
  TaskAltRounded as TaskAltIcon,
} from '@mui/icons-material'
import PageHeader from '../components/PageHeader'
import SectionCard from '../components/SectionCard'
import StatCard from '../components/StatCard'

// Mock history data - in production, this would come from an API
const MOCK_HISTORY = [
  {
    id: 1,
    timestamp: '2026-05-14T10:30:00Z',
    action: 'Push to Shopify',
    variants: 80,
    status: 'success',
    details: 'CN10124 pushed successfully',
  },
  {
    id: 2,
    timestamp: '2026-05-14T09:15:00Z',
    action: 'Dry-Run',
    variants: 80,
    status: 'success',
    details: 'Validation passed',
  },
  {
    id: 3,
    timestamp: '2026-05-13T14:45:00Z',
    action: 'Product Added',
    variants: 0,
    status: 'success',
    details: 'CN18494 added to catalog',
  },
  {
    id: 4,
    timestamp: '2026-05-13T10:20:00Z',
    action: 'Push to Shopify',
    variants: 85,
    status: 'success',
    details: 'Batch push completed',
  },
]

export default function HistoryPage() {
  const [history] = useState(MOCK_HISTORY)
  const [filter, setFilter] = useState('all')
  const [page, setPage] = useState(0)
  const [rowsPerPage, setRowsPerPage] = useState(10)

  const formatDate = (dateString) => {
    const date = new Date(dateString)
    return date.toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  }

  const getStatusIcon = (status) => {
    if (status === 'success') {
      return <CheckCircleIcon sx={{ color: '#111111', mr: 1 }} />
    }
    return <ErrorIcon sx={{ color: '#666666', mr: 1 }} />
  }

  const filteredHistory = useMemo(() => {
    if (filter === 'all') return history
    return history.filter((entry) => entry.status === filter)
  }, [filter, history])

  useEffect(() => {
    setPage(0)
  }, [filter])

  const paginatedHistory = useMemo(() => {
    const start = page * rowsPerPage
    return filteredHistory.slice(start, start + rowsPerPage)
  }, [filteredHistory, page, rowsPerPage])

  const visibleStart = filteredHistory.length === 0 ? 0 : page * rowsPerPage + 1
  const visibleEnd = Math.min(filteredHistory.length, page * rowsPerPage + rowsPerPage)

  const handleChangePage = (_event, newPage) => {
    setPage(newPage)
  }

  const handleChangeRowsPerPage = (event) => {
    setRowsPerPage(Number(event.target.value))
    setPage(0)
  }

  const totalVariants = history.reduce((sum, entry) => sum + entry.variants, 0)
  const successCount = history.filter((entry) => entry.status === 'success').length
  const successRate = history.length ? `${Math.round((successCount / history.length) * 100)}%` : '0%'

  return (
    <Box sx={{ display: 'grid', gap: 3 }}>
      <PageHeader
        icon={HistoryIcon}
        eyebrow="Operational trail"
        title="History"
        subtitle="A clearer review surface for what happened, when it happened, and how many variants were involved."
        chips={[
          { label: 'Events', value: history.length },
          { label: 'Success rate', value: successRate },
        ]}
      />

      <Grid container spacing={2.5}>
        <Grid item xs={12} sm={6} lg={4}>
          <StatCard label="Logged actions" value={history.length} note="Items currently available in the activity feed" icon={HistoryIcon} color="#111111" />
        </Grid>
        <Grid item xs={12} sm={6} lg={4}>
          <StatCard label="Variants touched" value={totalVariants} note="Total variants referenced in the feed" icon={ShippingIcon} color="#4a4a4a" />
        </Grid>
        <Grid item xs={12} sm={6} lg={4}>
          <StatCard label="Successful runs" value={successCount} note="Healthy execution count" icon={TaskAltIcon} color="#767676" />
        </Grid>
      </Grid>

      <SectionCard
        title="Activity feed"
        subtitle="Filter the mock dataset by outcome while the real audit source is still being wired up."
        action={
          <TextField
            select
            size="small"
            label="Status"
            value={filter}
            onChange={(event) => setFilter(event.target.value)}
            sx={{ minWidth: 180 }}
          >
            <MenuItem value="all">All statuses</MenuItem>
            <MenuItem value="success">Success only</MenuItem>
            <MenuItem value="error">Errors only</MenuItem>
          </TextField>
        }
      >
        <Stack direction="row" spacing={1} useFlexGap flexWrap="wrap" sx={{ mb: 2 }}>
          <Chip label={`${filteredHistory.length} visible`} variant="outlined" />
          <Chip label={`Showing ${visibleStart}-${visibleEnd} of ${filteredHistory.length}`} variant="outlined" />
          <Chip label={`Length ${rowsPerPage}`} variant="outlined" />
        </Stack>

        {filteredHistory.length === 0 ? (
          <Typography color="text.secondary">No history items match the current filter.</Typography>
        ) : (
          <TableContainer sx={{ maxHeight: 560 }}>
            <Table stickyHeader>
              <TableHead>
                <TableRow>
                  <TableCell>Date</TableCell>
                  <TableCell>Action</TableCell>
                  <TableCell align="center">Variants</TableCell>
                  <TableCell>Details</TableCell>
                  <TableCell align="center">Status</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {paginatedHistory.map((entry) => (
                  <TableRow key={entry.id} hover>
                    <TableCell>{formatDate(entry.timestamp)}</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>{entry.action}</TableCell>
                    <TableCell align="center">
                      {entry.variants > 0 ? <Chip label={entry.variants} size="small" variant="outlined" /> : '—'}
                    </TableCell>
                    <TableCell>{entry.details}</TableCell>
                    <TableCell align="center">
                      <Stack direction="row" spacing={1} justifyContent="center" alignItems="center">
                        {getStatusIcon(entry.status)}
                        <Chip
                          label={entry.status}
                          size="small"
                          color={entry.status === 'success' ? 'success' : 'error'}
                          variant="outlined"
                        />
                      </Stack>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        )}

        <TablePagination
          component="div"
          count={filteredHistory.length}
          page={page}
          onPageChange={handleChangePage}
          rowsPerPage={rowsPerPage}
          onRowsPerPageChange={handleChangeRowsPerPage}
          rowsPerPageOptions={[5, 10, 25, 50]}
          labelRowsPerPage="Length"
          labelDisplayedRows={({ from, to, count }) => `${from}-${to} of ${count}`}
          sx={{ mt: 1 }}
        />
      </SectionCard>

      <SectionCard title="Readiness note" subtitle="This section is using mock history today, but the design is now ready for a real backend source.">
        <Stack direction={{ xs: 'column', md: 'row' }} spacing={2} alignItems={{ xs: 'flex-start', md: 'center' }}>
          <QueryStatsIcon sx={{ color: '#444444' }} />
          <Typography color="text.secondary">
            Once you expose a real history endpoint, this page can swap from mock records to live audit entries without another visual rebuild.
          </Typography>
        </Stack>
      </SectionCard>
    </Box>
  )
}
