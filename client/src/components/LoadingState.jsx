import { Box, CircularProgress, Typography } from '@mui/material'

export default function LoadingState({ label = 'Loading dashboard data...' }) {
  return (
    <Box
      sx={{
        minHeight: '42vh',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 2,
      }}
    >
      <CircularProgress size={36} />
      <Typography color="text.secondary">{label}</Typography>
    </Box>
  )
}
