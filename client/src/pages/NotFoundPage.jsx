import { Box, Button, Typography } from '@mui/material'
import { SearchOffRounded as SearchOffRoundedIcon } from '@mui/icons-material'
import { useNavigate } from 'react-router-dom'
import PageHeader from '../components/PageHeader'
import SectionCard from '../components/SectionCard'

export default function NotFoundPage() {
  const navigate = useNavigate()

  return (
    <Box sx={{ display: 'grid', gap: 3 }}>
      <PageHeader
        icon={SearchOffRoundedIcon}
        eyebrow="Routing"
        title="Page not found"
        subtitle="That route does not exist in the dashboard. Let’s get you back to something useful."
      />

      <SectionCard>
        <Box sx={{ display: 'grid', gap: 2, justifyItems: 'start' }}>
          <Typography color="text.secondary">
            The page you requested is missing or the URL is outdated.
          </Typography>
          <Button variant="contained" onClick={() => navigate('/')}>
            Return to overview
          </Button>
        </Box>
      </SectionCard>
    </Box>
  )
}
