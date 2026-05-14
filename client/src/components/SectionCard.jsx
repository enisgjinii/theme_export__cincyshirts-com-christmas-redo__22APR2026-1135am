import { Box, Card, CardContent, Divider, Stack, Typography } from '@mui/material'

export default function SectionCard({ title, subtitle, action, children, contentSx, headerSx }) {
  return (
    <Card>
      <CardContent sx={{ p: { xs: 2.25, md: 2.75 } }}>
        {(title || subtitle || action) ? (
          <>
            <Stack
              direction={{ xs: 'column', sm: 'row' }}
              spacing={1.5}
              justifyContent="space-between"
              alignItems={{ xs: 'flex-start', sm: 'center' }}
              sx={headerSx}
            >
              <Box>
                {title ? <Typography variant="h6">{title}</Typography> : null}
                {subtitle ? (
                  <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                    {subtitle}
                  </Typography>
                ) : null}
              </Box>
              {action}
            </Stack>
            <Divider sx={{ my: 2 }} />
          </>
        ) : null}

        <Box sx={contentSx}>{children}</Box>
      </CardContent>
    </Card>
  )
}
