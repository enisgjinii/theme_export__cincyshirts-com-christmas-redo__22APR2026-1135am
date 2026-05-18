import React from 'react'
import { Alert, AlertTitle, Box, Button, Card, CardContent, Container, Typography } from '@mui/material'
import ErrorDetails from './ErrorDetails'
import { toDisplayText } from '../lib/api'

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props)
    this.state = { error: null }
  }

  static getDerivedStateFromError(error) {
    return { error }
  }

  componentDidCatch(error, errorInfo) {
    console.error('Dashboard render error:', error, errorInfo)
  }

  handleReload = () => {
    window.location.reload()
  }

  render() {
    if (!this.state.error) {
      return this.props.children
    }

    return (
      <Container maxWidth="md" sx={{ py: 8 }}>
        <Card>
          <CardContent sx={{ p: 4, display: 'grid', gap: 3 }}>
            <Box>
              <Typography variant="h4" sx={{ mb: 1 }}>
                Dashboard crashed
              </Typography>
              <Typography color="text.secondary">
                The interface hit an unexpected rendering problem. You can reload now, and the advanced details below should help pinpoint it.
              </Typography>
            </Box>

            <Alert severity="error">
              <AlertTitle>Rendering error</AlertTitle>
              {toDisplayText(this.state.error?.message || this.state.error)}
            </Alert>

            <ErrorDetails error={this.state.error} title="React render failure" />

            <Box sx={{ display: 'flex', gap: 1.5 }}>
              <Button variant="contained" onClick={this.handleReload}>
                Reload dashboard
              </Button>
            </Box>
          </CardContent>
        </Card>
      </Container>
    )
  }
}
