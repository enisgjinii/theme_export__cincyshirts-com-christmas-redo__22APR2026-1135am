import { useEffect, useMemo, useState } from 'react'
import {
  Box,
  Button,
  FormControlLabel,
  Grid,
  Stack,
  Switch,
  TextField,
  Typography,
  Alert,
} from '@mui/material'
import {
  NotificationsActiveRounded as NotificationsIcon,
  SaveRounded as SaveIcon,
  SettingsRounded as SettingsIcon,
  ShieldRounded as ShieldIcon,
  TuneRounded as TuneIcon,
  WarningAmberRounded as WarningAmberIcon,
} from '@mui/icons-material'
import ErrorDetails from '../components/ErrorDetails'
import PageHeader from '../components/PageHeader'
import SectionCard from '../components/SectionCard'
import StatCard from '../components/StatCard'
import { useToast } from '../contexts/ToastContext'
import { DashboardApiError } from '../lib/api'

const STORAGE_KEY = 'cincyshirts-admin-settings'

export default function SettingsPage() {
  const { showToast } = useToast()
  const [settings, setSettings] = useState({
    shopifyStore: 'cincyshirts.myshopify.com',
    autoValidate: true,
    maxBatchSize: 250,
    dryRunMode: false,
    apiTimeout: 30000,
    notifyOnPush: true,
    notifyOnError: true,
  })
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState(null)

  useEffect(() => {
    const stored = window.localStorage.getItem(STORAGE_KEY)
    if (!stored) return

    try {
      const parsed = JSON.parse(stored)
      setSettings((current) => ({ ...current, ...parsed }))
    } catch (err) {
      console.error('Failed to parse local settings', err)
    }
  }, [])

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target
    setSettings(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }))
    setSaved(false)
  }

  const diagnostics = useMemo(() => ([
    { label: 'Batch size', value: settings.maxBatchSize, note: 'Must stay within Shopify bulk mutation limits.' },
    { label: 'API timeout', value: `${settings.apiTimeout} ms`, note: 'Local request timeout used by the admin UI.' },
    { label: 'Toast alerts', value: settings.notifyOnError || settings.notifyOnPush ? 'Enabled' : 'Off', note: 'Global notification stack for feedback.' },
  ]), [settings.apiTimeout, settings.maxBatchSize, settings.notifyOnError, settings.notifyOnPush])

  const handleSave = async () => {
    try {
      setError(null)

      if (Number(settings.maxBatchSize) < 1 || Number(settings.maxBatchSize) > 250) {
        throw new DashboardApiError('Max batch size must stay between 1 and 250.', {
          code: 'SETTINGS_BATCH_LIMIT',
          payload: {
            details: {
              field: 'maxBatchSize',
              received: settings.maxBatchSize,
              allowedRange: '1-250',
            },
          },
        })
      }

      if (Number(settings.apiTimeout) < 1000) {
        throw new DashboardApiError('API timeout must be at least 1000 milliseconds.', {
          code: 'SETTINGS_TIMEOUT_TOO_LOW',
          payload: {
            details: {
              field: 'apiTimeout',
              received: settings.apiTimeout,
              minimum: 1000,
            },
          },
        })
      }

      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(settings))
      setSaved(true)
      showToast({ severity: 'success', title: 'Settings saved', message: 'Local dashboard preferences were updated successfully.' })
      setTimeout(() => setSaved(false), 3000)
    } catch (err) {
      setError(err)
      showToast({ severity: 'error', title: 'Settings not saved', message: 'Validation failed. Review the advanced details below.' })
    }
  }

  const handleReset = () => {
    window.localStorage.removeItem(STORAGE_KEY)
    setSettings({
      shopifyStore: 'cincyshirts.myshopify.com',
      autoValidate: true,
      maxBatchSize: 250,
      dryRunMode: false,
      apiTimeout: 30000,
      notifyOnPush: true,
      notifyOnError: true,
    })
    setSaved(false)
    setError(null)
    showToast({ severity: 'info', title: 'Settings reset', message: 'Local dashboard preferences were restored to defaults.' })
  }

  return (
    <Box sx={{ display: 'grid', gap: 3 }}>
      <PageHeader
        icon={SettingsIcon}
        eyebrow="Control room"
        title="Settings"
        subtitle="Local admin preferences now live in a cleaner settings area with validation, toasts, and detailed error reporting when a value is out of bounds."
        chips={[
          { label: 'Store', value: 'CincyShirts' },
          { label: 'Mode', value: settings.dryRunMode ? 'Dry-run' : 'Live-ready' },
        ]}
        actions={
          <Button variant="contained" startIcon={<SaveIcon />} onClick={handleSave}>
            Save settings
          </Button>
        }
      />

      {saved ? <Alert severity="success">Settings saved successfully.</Alert> : null}
      <ErrorDetails error={error} title="Settings validation error" onDismiss={() => setError(null)} />

      <Grid container spacing={2.5}>
        {diagnostics.map((item, index) => (
          <Grid item xs={12} sm={6} lg={4} key={item.label}>
            <StatCard
              label={item.label}
              value={item.value}
              note={item.note}
              icon={index === 0 ? ShieldIcon : index === 1 ? TuneIcon : NotificationsIcon}
              color={index === 0 ? '#111111' : index === 1 ? '#4a4a4a' : '#767676'}
            />
          </Grid>
        ))}
      </Grid>

      <Grid container spacing={2.5}>
        <Grid item xs={12} lg={6}>
          <SectionCard title="Shopify configuration" subtitle="Store connection details and request constraints used by the admin UI.">
            <Grid container spacing={2}>
              <Grid item xs={12}>
                <TextField
                  fullWidth
                  label="Shopify store"
                  name="shopifyStore"
                  value={settings.shopifyStore}
                  onChange={handleChange}
                  disabled
                  helperText="Store domain is locked to the active environment."
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="Max batch size"
                  name="maxBatchSize"
                  type="number"
                  value={settings.maxBatchSize}
                  onChange={handleChange}
                  helperText="Allowed range: 1 to 250"
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="API timeout (ms)"
                  name="apiTimeout"
                  type="number"
                  value={settings.apiTimeout}
                  onChange={handleChange}
                  helperText="Must be at least 1000 ms"
                />
              </Grid>
            </Grid>
          </SectionCard>
        </Grid>

        <Grid item xs={12} lg={6}>
          <SectionCard title="Automation preferences" subtitle="Fine-tune how the dashboard behaves before release actions are triggered.">
            <Stack spacing={1.5}>
              <FormControlLabel
                control={<Switch name="autoValidate" checked={settings.autoValidate} onChange={handleChange} />}
                label="Auto-validate before push"
              />
              <FormControlLabel
                control={<Switch name="dryRunMode" checked={settings.dryRunMode} onChange={handleChange} />}
                label="Prefer dry-run mode by default"
              />
            </Stack>
          </SectionCard>
        </Grid>

        <Grid item xs={12} lg={6}>
          <SectionCard title="Notifications" subtitle="Configure toast behavior and who gets nudged about activity.">
            <Stack spacing={1.5}>
              <FormControlLabel
                control={<Switch name="notifyOnPush" checked={settings.notifyOnPush} onChange={handleChange} />}
                label="Show toast after successful push"
              />
              <FormControlLabel
                control={<Switch name="notifyOnError" checked={settings.notifyOnError} onChange={handleChange} />}
                label="Show toast after errors"
              />
              <TextField fullWidth label="Notification email" type="email" defaultValue="admin@cincyshirts.com" />
            </Stack>
          </SectionCard>
        </Grid>

        <Grid item xs={12} lg={6}>
          <SectionCard title="Danger zone" subtitle="Use these reset tools carefully. They only affect local admin preferences in this rebuild.">
            <Stack spacing={2}>
              <Alert severity="warning" icon={<WarningAmberIcon fontSize="inherit" />}>
                Resetting here clears local dashboard preferences only. It does not touch Shopify data.
              </Alert>
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
                <Button variant="outlined" color="warning" onClick={() => sessionStorage.clear()}>
                  Clear session cache
                </Button>
                <Button variant="outlined" color="error" onClick={handleReset}>
                  Reset local settings
                </Button>
              </Stack>
            </Stack>
          </SectionCard>
        </Grid>
      </Grid>
    </Box>
  )
}
