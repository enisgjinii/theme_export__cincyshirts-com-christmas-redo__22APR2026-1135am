import { alpha, createTheme } from '@mui/material/styles'

const primary = '#d62839'
const secondary = '#1d4ed8'
const ink = '#0f172a'
const cloud = '#f4f7fb'
const radius = 18

const theme = createTheme({
  palette: {
    mode: 'light',
    primary: {
      main: primary,
      light: '#ef6a75',
      dark: '#9f1f2b',
      contrastText: '#ffffff',
    },
    secondary: {
      main: secondary,
      light: '#5b8cff',
      dark: '#163b9e',
      contrastText: '#ffffff',
    },
    success: {
      main: '#15803d',
    },
    warning: {
      main: '#d97706',
    },
    error: {
      main: '#dc2626',
    },
    info: {
      main: '#0284c7',
    },
    text: {
      primary: ink,
      secondary: '#475569',
    },
    background: {
      default: cloud,
      paper: '#ffffff',
    },
    divider: alpha(ink, 0.08),
  },
  shape: {
    borderRadius: radius,
  },
  typography: {
    fontFamily: ['Inter', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'sans-serif'].join(','),
    h3: {
      fontWeight: 800,
      letterSpacing: '-0.04em',
    },
    h4: {
      fontWeight: 800,
      letterSpacing: '-0.03em',
    },
    h5: {
      fontWeight: 700,
      letterSpacing: '-0.02em',
    },
    h6: {
      fontWeight: 700,
    },
    subtitle1: {
      fontWeight: 600,
    },
    button: {
      fontWeight: 700,
      letterSpacing: 0,
      textTransform: 'none',
    },
  },
  components: {
    MuiCssBaseline: {
      styleOverrides: {
        body: {
          background: 'radial-gradient(circle at top left, rgba(214,40,57,0.08), transparent 30%), radial-gradient(circle at top right, rgba(29,78,216,0.08), transparent 24%), #f4f7fb',
        },
        '#root': {
          minHeight: '100vh',
        },
      },
    },
    MuiCard: {
      styleOverrides: {
        root: {
          borderRadius: radius,
          border: `1px solid ${alpha(ink, 0.06)}`,
          boxShadow: '0 18px 40px rgba(15, 23, 42, 0.08)',
        },
      },
    },
    MuiButton: {
      defaultProps: {
        disableElevation: true,
      },
      styleOverrides: {
        root: {
          minHeight: 44,
          borderRadius: radius,
          paddingInline: 18,
        },
      },
    },
    MuiPaper: {
      styleOverrides: {
        root: {
          backgroundImage: 'none',
        },
      },
    },
    MuiChip: {
      styleOverrides: {
        root: {
          borderRadius: radius,
          fontWeight: 700,
        },
      },
    },
    MuiAlert: {
      styleOverrides: {
        root: {
          borderRadius: radius,
        },
      },
    },
    MuiDialog: {
      styleOverrides: {
        paper: {
          borderRadius: radius,
        },
      },
    },
    MuiOutlinedInput: {
      styleOverrides: {
        root: {
          borderRadius: radius,
        },
      },
    },
    MuiAccordion: {
      styleOverrides: {
        root: {
          borderRadius: radius,
          overflow: 'hidden',
          '&:before': {
            display: 'none',
          },
        },
      },
    },
    MuiDrawer: {
      styleOverrides: {
        paper: {
          borderRight: `1px solid ${alpha(ink, 0.06)}`,
          background: 'linear-gradient(180deg, #ffffff 0%, #f8fbff 100%)',
        },
      },
    },
  },
})

export default theme
