import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Alert,
  AlertTitle,
  Box,
  Button,
  Chip,
  Stack,
  Typography,
} from '@mui/material'
import { ExpandMore as ExpandMoreIcon } from '@mui/icons-material'
import { getErrorPresentation } from '../lib/api'

export default function ErrorDetails({ error, title, onDismiss }) {
  if (!error) return null

  const presentation = getErrorPresentation(error, title)

  return (
    <Box sx={{ display: 'grid', gap: 1.5 }}>
      <Alert
        severity="error"
        action={onDismiss ? <Button color="inherit" size="small" onClick={onDismiss}>Dismiss</Button> : null}
      >
        <AlertTitle>{presentation.title}</AlertTitle>
        {presentation.message}
      </Alert>

      {presentation.details.length > 0 ? (
        <Stack direction="row" spacing={1} useFlexGap flexWrap="wrap">
          {presentation.details.map((detail) => (
            <Chip
              key={`${detail.label}-${detail.value}`}
              label={`${detail.label}: ${detail.value}`}
              variant="outlined"
              color="error"
            />
          ))}
        </Stack>
      ) : null}

      {presentation.raw ? (
        <Accordion disableGutters sx={{ borderRadius: '18px', overflow: 'hidden' }}>
          <AccordionSummary expandIcon={<ExpandMoreIcon />}>
            <Typography variant="subtitle2">Advanced error details</Typography>
          </AccordionSummary>
          <AccordionDetails>
            <Box
              component="pre"
              sx={{
                m: 0,
                p: 2,
                borderRadius: '18px',
                fontSize: 12,
                overflow: 'auto',
                backgroundColor: '#0f172a',
                color: '#e2e8f0',
                whiteSpace: 'pre-wrap',
                wordBreak: 'break-word',
              }}
            >
              {typeof presentation.raw === 'string'
                ? presentation.raw
                : JSON.stringify(presentation.raw, null, 2)}
            </Box>
          </AccordionDetails>
        </Accordion>
      ) : null}
    </Box>
  )
}
