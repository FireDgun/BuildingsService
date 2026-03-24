import { Box, Typography, Button } from '@mui/material';
import { InboxOutlined, Add } from '@mui/icons-material';
import { useTranslation } from 'react-i18next';

interface EmptyStateProps {
  message?: string;
  action?: {
    label: string;
    onClick: () => void;
  };
}

export default function EmptyState({ message, action }: EmptyStateProps) {
  const { t } = useTranslation();

  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        py: 8,
        gap: 2,
      }}
    >
      <InboxOutlined sx={{ fontSize: 64, color: 'text.disabled' }} />
      <Typography color="text.secondary">
        {message || t('common.noData')}
      </Typography>
      {action && (
        <Button variant="outlined" startIcon={<Add />} onClick={action.onClick}>
          {action.label}
        </Button>
      )}
    </Box>
  );
}
