import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Grid2 as Grid,
  Card,
  CardContent,
  Typography,
  Box,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Chip,
  Button,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  TablePagination,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  CircularProgress,
} from '@mui/material';
import {
  Payment,
  PendingActions,
  CheckCircle,
  Error as ErrorIcon,
  CreditCard,
} from '@mui/icons-material';
import { UserRole } from '@buildings-service/shared';
import { paymentsApi } from '../api';
import { useAuth } from '../context/AuthContext';
import {
  PageHeader,
  StatusChip,
  StatsCard,
  EmptyState,
  LoadingScreen,
} from '../components/common';

interface PopulatedRef {
  _id: string;
  firstName?: string;
  lastName?: string;
  name?: string;
  address?: string;
  email?: string;
  number?: number;
  floor?: number;
}

interface PaymentRecord {
  _id: string;
  type: string;
  amount: number;
  currency: string;
  period?: string;
  dueDate: string;
  status: string;
  paidAt?: string;
  description?: string;
  buildingId: string | PopulatedRef;
  apartmentId: string | PopulatedRef;
  userId: string | PopulatedRef;
  grow?: {
    paymentUrl?: string;
  };
}

interface PaymentSummary {
  pendingAmount: number;
  completedAmount: number;
  pendingCount: number;
  completedCount: number;
}

const PAYMENT_STATUSES = ['pending', 'processing', 'completed', 'failed', 'refunded'] as const;

export default function PaymentsPage() {
  const { t } = useTranslation();
  const { user } = useAuth();

  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [summary, setSummary] = useState<PaymentSummary>({
    pendingAmount: 0,
    completedAmount: 0,
    pendingCount: 0,
    completedCount: 0,
  });
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [totalCount, setTotalCount] = useState(0);
  const [payingId, setPayingId] = useState<string | null>(null);
  const [payDialogOpen, setPayDialogOpen] = useState(false);
  const [paymentError, setPaymentError] = useState('');

  const isManagement =
    user?.role === UserRole.MANAGEMENT_COMPANY ||
    user?.role === UserRole.SUPER_ADMIN ||
    user?.role === UserRole.COMMITTEE;

  const fetchSummary = async () => {
    try {
      if (isManagement) {
        const { data } = await paymentsApi.getSummary();
        const d = data.data || {};
        setSummary({
          pendingAmount: d.sumPending ?? d.pendingAmount ?? 0,
          completedAmount: d.sumCompleted ?? d.completedAmount ?? 0,
          pendingCount: d.totalPending ?? d.pendingCount ?? 0,
          completedCount: d.totalCompleted ?? d.completedCount ?? 0,
        });
      } else {
        const { data } = await paymentsApi.getResidentSummary();
        const d = data.data || {};
        setSummary({
          pendingAmount: d.pending?.total ?? 0,
          completedAmount: d.paid?.total ?? 0,
          pendingCount: d.pending?.count ?? 0,
          completedCount: d.paid?.count ?? 0,
        });
      }
    } catch {
      // summary fetch failed silently
    }
  };

  const fetchPayments = async () => {
    try {
      setLoading(true);
      const params: Record<string, unknown> = {
        page: page + 1,
        limit: rowsPerPage,
      };
      if (statusFilter !== 'all') {
        params.status = statusFilter;
      }
      const { data } = await paymentsApi.getAll(params);
      setPayments(data.data);
      setTotalCount(data.pagination?.total ?? 0);
    } catch {
      setPayments([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSummary();
  }, []);

  useEffect(() => {
    fetchPayments();
  }, [page, rowsPerPage, statusFilter]);

  const handlePayNow = async (paymentId: string) => {
    setPayingId(paymentId);
    setPaymentError('');
    setPayDialogOpen(true);

    try {
      const { data } = await paymentsApi.createProcess(paymentId);
      const paymentUrl = data.data?.paymentUrl;
      if (paymentUrl) {
        window.open(paymentUrl, '_blank', 'noopener,noreferrer');
        setPayDialogOpen(false);
      } else {
        setPaymentError(t('common.error'));
      }
    } catch {
      setPaymentError(t('common.error'));
    } finally {
      setPayingId(null);
    }
  };

  const handleClosePayDialog = () => {
    setPayDialogOpen(false);
    setPaymentError('');
    setPayingId(null);
    fetchPayments();
    fetchSummary();
  };

  const formatDate = (dateStr?: string) => {
    if (!dateStr) return '-';
    return new Date(dateStr).toLocaleDateString('he-IL');
  };

  const formatAmount = (amount?: number) => {
    const val = amount ?? 0;
    return `${t('common.shekel')}${val.toLocaleString('he-IL', { minimumFractionDigits: 2 })}`;
  };

  if (loading && payments.length === 0) {
    return <LoadingScreen />;
  }

  return (
    <Box>
      <PageHeader
        title={t('payments.title')}
        subtitle={t('payments.summary')}
      />

      {/* Summary Cards */}
      <Grid container spacing={3} sx={{ mb: 3 }}>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <StatsCard
            title={t('payments.pendingAmount')}
            value={formatAmount(summary.pendingAmount)}
            icon={<PendingActions />}
            color="#ed6c02"
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <StatsCard
            title={t('payments.completedAmount')}
            value={formatAmount(summary.completedAmount)}
            icon={<CheckCircle />}
            color="#2e7d32"
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <StatsCard
            title={t('dashboard.pendingPayments')}
            value={summary.pendingCount}
            icon={<Payment />}
            color="#ed6c02"
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <StatsCard
            title={t('dashboard.completedPayments')}
            value={summary.completedCount}
            icon={<CreditCard />}
            color="#2e7d32"
          />
        </Grid>
      </Grid>

      {/* Filter */}
      <Card sx={{ mb: 3 }}>
        <CardContent sx={{ py: 2, '&:last-child': { pb: 2 } }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            <FormControl size="small" sx={{ minWidth: 200 }}>
              <InputLabel>{t('common.status')}</InputLabel>
              <Select
                value={statusFilter}
                label={t('common.status')}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setPage(0);
                }}
              >
                <MenuItem value="all">{t('common.all')}</MenuItem>
                {PAYMENT_STATUSES.map((status) => (
                  <MenuItem key={status} value={status}>
                    {t(`payments.statuses.${status}`)}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Box>
        </CardContent>
      </Card>

      {/* Payments Table */}
      {payments.length === 0 && !loading ? (
        <EmptyState message={t('common.noData')} />
      ) : (
        <Card>
          <TableContainer component={Paper} elevation={0}>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>{t('payments.type')}</TableCell>
                  <TableCell>{t('payments.amount')}</TableCell>
                  <TableCell>{t('payments.period')}</TableCell>
                  <TableCell>{t('payments.dueDate')}</TableCell>
                  <TableCell>{t('common.status')}</TableCell>
                  <TableCell>{t('payments.paidAt')}</TableCell>
                  <TableCell>{t('common.actions')}</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {payments.map((payment) => (
                  <TableRow key={payment._id} hover>
                    <TableCell>
                      <Chip
                        label={t(`payments.types.${payment.type}`, payment.type)}
                        size="small"
                        variant="outlined"
                      />
                    </TableCell>
                    <TableCell>
                      <Typography fontWeight={600}>
                        {formatAmount(payment.amount)}
                      </Typography>
                    </TableCell>
                    <TableCell>{payment.period || '-'}</TableCell>
                    <TableCell>{formatDate(payment.dueDate)}</TableCell>
                    <TableCell>
                      <StatusChip
                        status={payment.status}
                        label={t(`payments.statuses.${payment.status}`, payment.status)}
                      />
                    </TableCell>
                    <TableCell>{formatDate(payment.paidAt)}</TableCell>
                    <TableCell>
                      {payment.status === 'pending' && (
                        <Button
                          variant="contained"
                          size="small"
                          startIcon={<CreditCard />}
                          onClick={() => handlePayNow(payment._id)}
                          disabled={payingId === payment._id}
                          sx={{ borderRadius: 2 }}
                        >
                          {payingId === payment._id ? (
                            <CircularProgress size={18} color="inherit" />
                          ) : (
                            t('payments.payNow')
                          )}
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
          <TablePagination
            component="div"
            count={totalCount}
            page={page}
            onPageChange={(_, newPage) => setPage(newPage)}
            rowsPerPage={rowsPerPage}
            onRowsPerPageChange={(e) => {
              setRowsPerPage(parseInt(e.target.value, 10));
              setPage(0);
            }}
            labelRowsPerPage={t('common.rowsPerPage')}
            labelDisplayedRows={({ from, to, count }) =>
              `${from}-${to} ${t('common.of')} ${count !== -1 ? count : `${to}+`}`
            }
          />
        </Card>
      )}

      {/* Payment Processing Dialog */}
      <Dialog open={payDialogOpen} onClose={handleClosePayDialog} maxWidth="xs" fullWidth>
        <DialogTitle>{t('payments.payNow')}</DialogTitle>
        <DialogContent>
          {payingId && !paymentError ? (
            <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', py: 3, gap: 2 }}>
              <CircularProgress />
              <Typography color="text.secondary">
                {t('common.loading')}
              </Typography>
            </Box>
          ) : paymentError ? (
            <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', py: 3, gap: 2 }}>
              <ErrorIcon color="error" sx={{ fontSize: 48 }} />
              <Typography color="error">{paymentError}</Typography>
            </Box>
          ) : null}
        </DialogContent>
        <DialogActions>
          <Button onClick={handleClosePayDialog}>{t('common.close')}</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
