import { useMemo, useState } from 'react'
import {
  AppBar,
  Avatar,
  Box,
  Chip,
  Divider,
  Drawer,
  IconButton,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Stack,
  Toolbar,
  Typography,
} from '@mui/material'
import {
  AutoAwesomeRounded as ActionsIcon,
  ChevronRightRounded as ChevronRightIcon,
  HistoryRounded as HistoryIcon,
  Inventory2Rounded as ProductsIcon,
  MenuRounded as MenuIcon,
  SettingsRounded as SettingsIcon,
  SpaceDashboardRounded as DashboardIcon,
  StorefrontRounded as BrandIcon,
} from '@mui/icons-material'
import { useLocation, useNavigate } from 'react-router-dom'

const DRAWER_WIDTH = 304

const menuItems = [
  {
    label: 'Overview',
    path: '/',
    description: 'Health, KPIs, and quick actions',
    icon: <DashboardIcon fontSize="small" />,
  },
  {
    label: 'Products',
    path: '/products',
    description: 'Catalog entry, filters, and edits',
    icon: <ProductsIcon fontSize="small" />,
  },
  {
    label: 'Actions',
    path: '/actions',
    description: 'Preview, validate, and push',
    icon: <ActionsIcon fontSize="small" />,
  },
  {
    label: 'History',
    path: '/history',
    description: 'Recent activity and review trail',
    icon: <HistoryIcon fontSize="small" />,
  },
  {
    label: 'Settings',
    path: '/settings',
    description: 'Safety rails and preferences',
    icon: <SettingsIcon fontSize="small" />,
  },
]

export default function Layout({ children }) {
  const [mobileOpen, setMobileOpen] = useState(false)
  const navigate = useNavigate()
  const location = useLocation()

  const activeItem = useMemo(
    () => menuItems.find((item) => item.path === location.pathname) || menuItems[0],
    [location.pathname],
  )

  const handleDrawerToggle = () => {
    setMobileOpen((current) => !current)
  }

  const handleMenuClick = (path) => {
    navigate(path)
    setMobileOpen(false)
  }

  const drawerContent = (
    <Box sx={{ display: 'flex', height: '100%', flexDirection: 'column', p: 2 }}>
      <Box
        sx={{
          p: 2,
          borderRadius: '18px',
          color: 'white',
          background: 'linear-gradient(135deg, #d62839 0%, #0f172a 100%)',
          boxShadow: '0 18px 35px rgba(15, 23, 42, 0.18)',
        }}
      >
        <Stack direction="row" spacing={1.5} alignItems="center">
          <Avatar sx={{ bgcolor: 'rgba(255,255,255,0.16)' }}>
            <BrandIcon />
          </Avatar>
          <Box>
            <Typography variant="subtitle1" sx={{ fontWeight: 800 }}>
              CincyShirts
            </Typography>
            <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.74)' }}>
              Variant control center
            </Typography>
          </Box>
        </Stack>

        <Stack direction="row" spacing={1} useFlexGap flexWrap="wrap" sx={{ mt: 2 }}>
          <Chip size="small" label="Phase 1" sx={{ color: 'white', bgcolor: 'rgba(255,255,255,0.14)' }} />
          <Chip size="small" label="Single store" sx={{ color: 'white', bgcolor: 'rgba(255,255,255,0.14)' }} />
        </Stack>
      </Box>

      <Typography variant="overline" sx={{ px: 1, pt: 3, pb: 1, color: 'text.secondary', fontWeight: 800 }}>
        Workspace
      </Typography>

      <List sx={{ p: 0, display: 'grid', gap: 0.75 }}>
        {menuItems.map((item) => {
          const selected = location.pathname === item.path

          return (
            <ListItemButton
              key={item.path}
              selected={selected}
              onClick={() => handleMenuClick(item.path)}
              sx={{
                borderRadius: '18px',
                alignItems: 'flex-start',
                py: 1.25,
                '&.Mui-selected': {
                  backgroundColor: 'rgba(214,40,57,0.09)',
                  color: 'primary.main',
                  '&:hover': {
                    backgroundColor: 'rgba(214,40,57,0.14)',
                  },
                  '& .MuiListItemIcon-root': {
                    color: 'primary.main',
                  },
                },
              }}
            >
              <ListItemIcon sx={{ minWidth: 38, mt: 0.25 }}>{item.icon}</ListItemIcon>
              <ListItemText
                primary={item.label}
                secondary={item.description}
                primaryTypographyProps={{ fontWeight: 800, fontSize: 14 }}
                secondaryTypographyProps={{ fontSize: 12, color: selected ? 'primary.main' : 'text.secondary' }}
              />
              <ChevronRightIcon sx={{ color: selected ? 'primary.main' : 'transparent' }} />
            </ListItemButton>
          )
        })}
      </List>

      <Box sx={{ flexGrow: 1 }} />

      <Divider sx={{ my: 2 }} />

      <Box sx={{ px: 1, pb: 1 }}>
        <Typography variant="body2" sx={{ fontWeight: 700 }}>
          Safer operations
        </Typography>
        <Typography variant="caption" color="text.secondary">
          Dry-run flows, advanced errors, and toast feedback are now baked in.
        </Typography>
      </Box>
    </Box>
  )

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh' }}>
      <AppBar
        position="fixed"
        color="transparent"
        elevation={0}
        sx={{
          backdropFilter: 'blur(18px)',
          borderBottom: '1px solid rgba(15, 23, 42, 0.06)',
          width: { md: `calc(100% - ${DRAWER_WIDTH}px)` },
          ml: { md: `${DRAWER_WIDTH}px` },
        }}
      >
        <Toolbar sx={{ minHeight: 78 }}>
          <IconButton onClick={handleDrawerToggle} sx={{ display: { md: 'none' }, mr: 1.5 }}>
            <MenuIcon />
          </IconButton>

          <Box sx={{ flexGrow: 1 }}>
            <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 800, letterSpacing: '0.12em', textTransform: 'uppercase' }}>
              CincyShirts Admin
            </Typography>
            <Typography variant="h6" sx={{ mt: 0.25, fontWeight: 800 }}>
              {activeItem.label}
            </Typography>
          </Box>

          <Stack direction="row" spacing={1}>
            <Chip label="React rebuild" color="primary" variant="outlined" />
            <Chip label="Advanced errors" color="secondary" variant="outlined" />
          </Stack>
        </Toolbar>
      </AppBar>

      <Box component="nav" sx={{ width: { md: DRAWER_WIDTH }, flexShrink: { md: 0 } }}>
        <Drawer
          variant="temporary"
          open={mobileOpen}
          onClose={handleDrawerToggle}
          ModalProps={{ keepMounted: true }}
          sx={{
            display: { xs: 'block', md: 'none' },
            '& .MuiDrawer-paper': { width: DRAWER_WIDTH },
          }}
        >
          {drawerContent}
        </Drawer>

        <Drawer
          variant="permanent"
          open
          sx={{
            display: { xs: 'none', md: 'block' },
            '& .MuiDrawer-paper': { width: DRAWER_WIDTH, boxSizing: 'border-box' },
          }}
        >
          {drawerContent}
        </Drawer>
      </Box>

      <Box
        component="main"
        sx={{
          flexGrow: 1,
          width: { md: `calc(100% - ${DRAWER_WIDTH}px)` },
        }}
      >
        <Toolbar sx={{ minHeight: 78 }} />
        <Box sx={{ p: { xs: 2, sm: 3, md: 4 } }}>
          <Box sx={{ maxWidth: 1440, mx: 'auto' }}>{children}</Box>
        </Box>
      </Box>
    </Box>
  )
}
