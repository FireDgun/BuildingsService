import { Chip, type ChipProps } from '@mui/material';

const statusColors: Record<string, ChipProps['color']> = {
  // Service Request statuses
  new: 'info',
  in_progress: 'warning',
  completed: 'success',
  rejected: 'error',
  on_hold: 'default',

  // Payment statuses
  pending: 'warning',
  processing: 'info',
  failed: 'error',
  refunded: 'secondary',

  // Invoice statuses
  draft: 'default',
  sent: 'info',
  partially_paid: 'warning',
  paid: 'success',
  overdue: 'error',

  // Room Booking statuses
  approved: 'success',
  cancelled: 'default',

  // Voting statuses
  active: 'success',
  closed: 'default',

  // General
  true: 'success',
  false: 'error',
};

interface StatusChipProps {
  status: string;
  label: string;
  size?: 'small' | 'medium';
}

export default function StatusChip({ status, label, size = 'small' }: StatusChipProps) {
  return (
    <Chip
      label={label}
      color={statusColors[status] || 'default'}
      size={size}
      variant="filled"
      sx={{ fontWeight: 500 }}
    />
  );
}
