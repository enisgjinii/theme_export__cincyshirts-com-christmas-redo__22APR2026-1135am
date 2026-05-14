import { Avatar, Box, Chip, Stack, Typography } from '@mui/material'

export default function PageHeader({ icon: Icon, eyebrow, title, subtitle, chips = [], actions }) {
  return (
    <Box
      sx={{
        p: { xs: 2.5, md: 3.5 },
        borderRadius: '18px',
        background: 'linear-gradient(135deg, rgba(214,40,57,0.95) 0%, rgba(159,31,43,0.92) 45%, rgba(15,23,42,0.95) 100%)',
        color: 'white',
        boxShadow: '0 22px 50px rgba(15, 23, 42, 0.18)',
      }}
    >
      <Stack
        direction={{ xs: 'column', md: 'row' }}
        spacing={2.5}
        justifyContent="space-between"
        alignItems={{ xs: 'flex-start', md: 'center' }}
      >
        <Stack direction="row" spacing={2} alignItems="center">
          <Avatar
            sx={{
              width: 60,
              height: 60,
              backgroundColor: 'rgba(255,255,255,0.16)',
              color: 'white',
              backdropFilter: 'blur(10px)',
            }}
          >
            {Icon ? <Icon /> : null}
          </Avatar>

          <Box>
            {eyebrow ? (
              <Typography sx={{ fontSize: 12, fontWeight: 800, letterSpacing: '0.14em', textTransform: 'uppercase', opacity: 0.78 }}>
                {eyebrow}
              </Typography>
            ) : null}
            <Typography variant="h4" sx={{ mt: 0.5 }}>
              {title}
            </Typography>
            {subtitle ? (
              <Typography sx={{ mt: 1, maxWidth: 720, color: 'rgba(255,255,255,0.8)' }}>
                {subtitle}
              </Typography>
            ) : null}
          </Box>
        </Stack>

        <Stack spacing={1.5} alignItems={{ xs: 'flex-start', md: 'flex-end' }}>
          {actions}
          {chips.length > 0 ? (
            <Stack direction="row" spacing={1} useFlexGap flexWrap="wrap">
              {chips.map((chip) => (
                <Chip
                  key={`${chip.label}-${chip.value || ''}`}
                  label={chip.value ? `${chip.label}: ${chip.value}` : chip.label}
                  sx={{
                    color: 'white',
                    backgroundColor: 'rgba(255,255,255,0.12)',
                    border: '1px solid rgba(255,255,255,0.18)',
                  }}
                />
              ))}
            </Stack>
          ) : null}
        </Stack>
      </Stack>
    </Box>
  )
}
