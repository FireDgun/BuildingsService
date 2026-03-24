import { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  Drawer,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Collapse,
  Toolbar,
  Box,
  Typography,
  Divider,
} from '@mui/material';
import {
  Dashboard,
  Apartment,
  People,
  Build,
  Payment,
  Receipt,
  QrCode,
  FactCheck,
  MeetingRoom,
  Forum,
  Message,
  HowToVote,
  ExpandLess,
  ExpandMore,
} from '@mui/icons-material';
import { useAuth } from '../../context/AuthContext';
import { getNavItemsForRole, type NavItem } from '../../utils/roleNav';

const DRAWER_WIDTH = 260;

const iconMap: Record<string, React.ReactElement> = {
  Dashboard: <Dashboard />,
  Apartment: <Apartment />,
  People: <People />,
  Build: <Build />,
  Payment: <Payment />,
  Receipt: <Receipt />,
  QrCode: <QrCode />,
  FactCheck: <FactCheck />,
  MeetingRoom: <MeetingRoom />,
  Forum: <Forum />,
  Message: <Message />,
  HowToVote: <HowToVote />,
};

interface SidebarProps {
  open: boolean;
  onClose: () => void;
  variant: 'permanent' | 'temporary';
}

export default function Sidebar({ open, onClose, variant }: SidebarProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();
  const [expandedItems, setExpandedItems] = useState<string[]>([]);

  if (!user) return null;

  const navItems = getNavItemsForRole(user.role);

  const handleToggle = (key: string) => {
    setExpandedItems((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  };

  const handleNavigate = (path: string) => {
    navigate(path);
    if (variant === 'temporary') onClose();
  };

  const isActive = (path: string) => {
    if (path === '/') return location.pathname === '/';
    return location.pathname.startsWith(path);
  };

  const renderNavItem = (item: NavItem, nested = false) => {
    const hasChildren = item.children && item.children.length > 0;
    const expanded = expandedItems.includes(item.key);
    const active = isActive(item.path);

    return (
      <Box key={item.key}>
        <ListItemButton
          onClick={() => hasChildren ? handleToggle(item.key) : handleNavigate(item.path)}
          selected={active && !hasChildren}
          sx={{
            borderRadius: 2,
            mx: 1,
            mb: 0.5,
            pl: nested ? 4 : 2,
            '&.Mui-selected': {
              bgcolor: 'primary.main',
              color: 'white',
              '&:hover': { bgcolor: 'primary.dark' },
              '& .MuiListItemIcon-root': { color: 'white' },
            },
          }}
        >
          <ListItemIcon sx={{ minWidth: 40 }}>
            {iconMap[item.icon] || <Dashboard />}
          </ListItemIcon>
          <ListItemText primary={t(item.labelKey)} />
          {hasChildren && (expanded ? <ExpandLess /> : <ExpandMore />)}
        </ListItemButton>
        {hasChildren && (
          <Collapse in={expanded} timeout="auto" unmountOnExit>
            <List disablePadding>
              {item.children!.map((child) => renderNavItem(child, true))}
            </List>
          </Collapse>
        )}
      </Box>
    );
  };

  const drawerContent = (
    <>
      <Toolbar sx={{ justifyContent: 'center', py: 2 }}>
        <Box sx={{ textAlign: 'center' }}>
          <Typography variant="h6" fontWeight={700} color="primary">
            {t('common.appName')}
          </Typography>
        </Box>
      </Toolbar>
      <Divider />
      <List sx={{ pt: 1 }}>
        {navItems.map((item) => renderNavItem(item))}
      </List>
    </>
  );

  return (
    <Drawer
      variant={variant}
      open={open}
      onClose={onClose}
      sx={{
        width: DRAWER_WIDTH,
        flexShrink: 0,
        '& .MuiDrawer-paper': {
          width: DRAWER_WIDTH,
          boxSizing: 'border-box',
          borderLeft: 'none',
          borderRight: '1px solid',
          borderColor: 'divider',
        },
      }}
    >
      {drawerContent}
    </Drawer>
  );
}

export { DRAWER_WIDTH };
