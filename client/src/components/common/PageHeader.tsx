import { Box, Typography, Button, Breadcrumbs, Link as MuiLink } from '@mui/material';
import { Add } from '@mui/icons-material';
import { Link } from 'react-router-dom';

interface Breadcrumb {
  label: string;
  path?: string;
}

interface PageHeaderProps {
  title: string;
  subtitle?: string;
  action?: {
    label: string;
    onClick: () => void;
    icon?: React.ReactNode;
  };
  breadcrumbs?: Breadcrumb[];
}

export default function PageHeader({ title, subtitle, action, breadcrumbs }: PageHeaderProps) {
  return (
    <Box sx={{ mb: 3 }}>
      {breadcrumbs && breadcrumbs.length > 0 && (
        <Breadcrumbs sx={{ mb: 1 }}>
          {breadcrumbs.map((bc, index) =>
            bc.path ? (
              <MuiLink
                key={index}
                component={Link}
                to={bc.path}
                underline="hover"
                color="inherit"
                sx={{ fontSize: 14 }}
              >
                {bc.label}
              </MuiLink>
            ) : (
              <Typography key={index} color="text.primary" fontSize={14}>
                {bc.label}
              </Typography>
            )
          )}
        </Breadcrumbs>
      )}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Box>
          <Typography variant="h5" fontWeight={700}>
            {title}
          </Typography>
          {subtitle && (
            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
              {subtitle}
            </Typography>
          )}
        </Box>
        {action && (
          <Button
            variant="contained"
            startIcon={action.icon || <Add />}
            onClick={action.onClick}
            sx={{ borderRadius: 2 }}
          >
            {action.label}
          </Button>
        )}
      </Box>
    </Box>
  );
}
