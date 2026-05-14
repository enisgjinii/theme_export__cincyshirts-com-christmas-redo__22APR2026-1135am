import { alpha, createTheme } from '@mui/material/styles'

const primary = '#111111'
const secondary = '#444444'
const ink = '#111111'
const cloud = '#f5f5f5'
const radius = 18

const theme = createTheme({
  palette: {
    mode: 'light',
    primary: {
      main: primary,
      light: '#4b4b4b',
      dark: '#000000',
      contrastText: '#ffffff',
    },
    secondary: {
      main: secondary,
      light: '#6b6b6b',
      dark: '#222222',
      contrastText: '#ffffff',
    },
    success: {
      main: '#2f2f2f',
    },
    warning: {
      main: '#5a5a5a',
    },
    error: {
      main: '#1a1a1a',
    },
    info: {
      main: '#707070',
    },
    text: {
      primary: ink,
      secondary: '#5c5c5c',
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
          background: '#f5f5f5',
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
          background: 'linear-gradient(180deg, #ffffff 0%, #f3f3f3 100%)',
        },
      },
    },
  },
})

export default theme
