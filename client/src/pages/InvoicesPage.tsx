import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useForm } from 'react-hook-form';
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
  TextField,
  IconButton,
  Alert,
  CircularProgress,
} from '@mui/material';
import {
  Receipt,
  Send,
  Add,
  Delete as DeleteIcon,
} from '@mui/icons-material';
import { invoicesApi, buildingsApi } from '../api';
import {
  PageHeader,
  StatusChip,
  EmptyState,
  LoadingScreen,
} from '../components/common';

interface PopulatedRef {
  _id: string;
  firstName?: string;
  lastName?: string;
  name?: string;
  address?: string;
  number?: number;
  floor?: number;
  email?: string;
}

interface InvoiceRecord {
  _id: string;
  invoiceNumber: string;
  buildingId: string | PopulatedRef;
  period: string;
  totalAmount: number;
  paidAmount: number;
  status: string;
  dueDate: string;
  sentAt?: string;
  generatedBy?: string | PopulatedRef;
  items: Array<{
    description: string;
    amount: number;
    apartmentId: string | PopulatedRef;
    userId?: string | PopulatedRef;
  }>;
  createdAt: string;
}

interface BuildingOption {
  _id: string;
  name: string;
}

interface InvoiceFormItem {
  description: string;
  amount: number | string;
}

interface InvoiceFormData {
  buildingId: string;
  period: string;
  dueDate: string;
}

const INVOICE_STATUSES = ['draft', 'sent', 'partially_paid', 'paid', 'overdue'] as const;

export default function InvoicesPage() {
  const { t } = useTranslation();

  const [invoices, setInvoices] = useState<InvoiceRecord[]>([]);
  const [buildings, setBuildings] = useState<BuildingOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [totalCount, setTotalCount] = useState(0);

  const [generateDialogOpen, setGenerateDialogOpen] = useState(false);
  const [formItems, setFormItems] = useState<InvoiceFormItem[]>([{ description: '', amount: '' }]);
  const [submitting, setSubmitting] = useState(false);
  const [sendingId, setSendingId] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<InvoiceFormData>();

  const fetchInvoices = async () => {
    try {
      setLoading(true);
      const params: Record<string, unknown> = {
        page: page + 1,
        limit: rowsPerPage,
      };
      if (statusFilter !== 'all') {
        params.status = statusFilter;
      }
      const { data } = await invoicesApi.getAll(params);
      setInvoices(data.data);
      setTotalCount(data.pagination?.total ?? 0);
    } catch {
      setInvoices([]);
    } finally {
      setLoading(false);
    }
  };

  const fetchBuildings = async () => {
    try {
      const { data } = await buildingsApi.getAll();
      setBuildings(data.data || []);
    } catch {
      setBuildings([]);
    }
  };

  useEffect(() => {
    fetchBuildings();
  }, []);

  useEffect(() => {
    fetchInvoices();
  }, [page, rowsPerPage, statusFilter]);

  const handleOpenGenerateDialog = () => {
    reset();
    setFormItems([{ description: '', amount: '' }]);
    setError('');
    setGenerateDialogOpen(true);
  };

  const handleCloseGenerateDialog = () => {
    setGenerateDialogOpen(false);
    setError('');
  };

  const handleAddItem = () => {
    setFormItems([...formItems, { description: '', amount: '' }]);
  };

  const handleRemoveItem = (index: number) => {
    if (formItems.length <= 1) return;
    setFormItems(formItems.filter((_, i) => i !== index));
  };

  const handleItemChange = (index: number, field: keyof InvoiceFormItem, value: string) => {
    const updated = [...formItems];
    updated[index] = { ...updated[index], [field]: value };
    setFormItems(updated);
  };

  const onGenerateSubmit = async (formData: InvoiceFormData) => {
    setError('');

    const validItems = formItems.filter(
      (item) => item.description.trim() && Number(item.amount) > 0
    );

    if (validItems.length === 0) {
      setError(t('common.required'));
      return;
    }

    setSubmitting(true);
    try {
      await invoicesApi.generate({
        buildingId: formData.buildingId,
        period: formData.period,
        dueDate: formData.dueDate,
        items: validItems.map((item) => ({
          description: item.description,
          amount: Number(item.amount),
        })),
      });
      setSuccessMessage(t('common.success'));
      handleCloseGenerateDialog();
      fetchInvoices();
      setTimeout(() => setSuccessMessage(''), 4000);
    } catch {
      setError(t('common.error'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleSendInvoice = async (invoiceId: string) => {
    setSendingId(invoiceId);
    try {
      await invoicesApi.send(invoiceId);
      setSuccessMessage(t('common.success'));
      fetchInvoices();
      setTimeout(() => setSuccessMessage(''), 4000);
    } catch {
      setError(t('common.error'));
      setTimeout(() => setError(''), 4000);
    } finally {
      setSendingId(null);
    }
  };

  const formatDate = (dateStr?: string) => {
    if (!dateStr) return '-';
    return new Date(dateStr).toLocaleDateString('he-IL');
  };

  const formatAmount = (amount: number) => {
    return `${t('common.shekel')}${amount.toLocaleString('he-IL', { minimumFractionDigits: 2 })}`;
  };

  if (loading && invoices.length === 0) {
    return <LoadingScreen />;
  }

  return (
    <Box>
      <PageHeader
        title={t('invoices.title')}
        action={{
          label: t('invoices.generate'),
          onClick: handleOpenGenerateDialog,
          icon: <Receipt />,
        }}
      />

      {successMessage && (
        <Alert severity="success" sx={{ mb: 2 }} onClose={() => setSuccessMessage('')}>
          {successMessage}
        </Alert>
      )}

      {error && !generateDialogOpen && (
        <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>
          {error}
        </Alert>
      )}

      {/* Status Filter */}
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
                {INVOICE_STATUSES.map((status) => (
                  <MenuItem key={status} value={status}>
                    {t(`invoices.statuses.${status}`)}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Box>
        </CardContent>
      </Card>

      {/* Invoices Table */}
      {invoices.length === 0 && !loading ? (
        <EmptyState
          message={t('common.noData')}
          action={{
            label: t('invoices.generate'),
            onClick: handleOpenGenerateDialog,
          }}
        />
      ) : (
        <Card>
          <TableContainer component={Paper} elevation={0}>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>{t('invoices.invoiceNumber')}</TableCell>
                  <TableCell>{t('buildings.name')}</TableCell>
                  <TableCell>{t('invoices.period')}</TableCell>
                  <TableCell>{t('invoices.totalAmount')}</TableCell>
                  <TableCell>{t('invoices.paidAmount')}</TableCell>
                  <TableCell>{t('common.status')}</TableCell>
                  <TableCell>{t('common.actions')}</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {invoices.map((invoice) => {
                  const buildingName = typeof invoice.buildingId === 'object'
                    ? (invoice.buildingId.name || invoice.buildingId._id)
                    : (buildings.find((b) => b._id === invoice.buildingId)?.name || invoice.buildingId);
                  return (
                    <TableRow key={invoice._id} hover>
                      <TableCell>
                        <Typography fontWeight={600}>{invoice.invoiceNumber}</Typography>
                      </TableCell>
                      <TableCell>{buildingName}</TableCell>
                      <TableCell>{invoice.period}</TableCell>
                      <TableCell>
                        <Typography fontWeight={600}>
                          {formatAmount(invoice.totalAmount)}
                        </Typography>
                      </TableCell>
                      <TableCell>{formatAmount(invoice.paidAmount)}</TableCell>
                      <TableCell>
                        <StatusChip
                          status={invoice.status}
                          label={t(`invoices.statuses.${invoice.status}`, invoice.status)}
                        />
                      </TableCell>
                      <TableCell>
                        {(invoice.status === 'draft' || invoice.status === 'overdue') && (
                          <Button
                            variant="outlined"
                            size="small"
                            startIcon={
                              sendingId === invoice._id ? (
                                <CircularProgress size={16} />
                              ) : (
                                <Send />
                              )
                            }
                            onClick={() => handleSendInvoice(invoice._id)}
                            disabled={sendingId === invoice._id}
                            sx={{ borderRadius: 2 }}
                          >
                            {t('invoices.send')}
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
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

      {/* Generate Invoice Dialog */}
      <Dialog
        open={generateDialogOpen}
        onClose={handleCloseGenerateDialog}
        maxWidth="sm"
        fullWidth
      >
        <form onSubmit={handleSubmit(onGenerateSubmit)}>
          <DialogTitle>{t('invoices.generate')}</DialogTitle>
          <DialogContent>
            {error && generateDialogOpen && (
              <Alert severity="error" sx={{ mb: 2 }}>
                {error}
              </Alert>
            )}

            <Grid container spacing={2} sx={{ mt: 0.5 }}>
              <Grid size={{ xs: 12 }}>
                <FormControl fullWidth error={!!errors.buildingId}>
                  <InputLabel>{t('buildings.name')}</InputLabel>
                  <Select
                    defaultValue=""
                    label={t('buildings.name')}
                    {...register('buildingId', { required: t('common.required') })}
                  >
                    {buildings.map((building) => (
                      <MenuItem key={building._id} value={building._id}>
                        {building.name}
                      </MenuItem>
                    ))}
                  </Select>
                  {errors.buildingId && (
                    <Typography variant="caption" color="error" sx={{ mt: 0.5, ml: 1.5 }}>
                      {errors.buildingId.message}
                    </Typography>
                  )}
                </FormControl>
              </Grid>

              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField
                  fullWidth
                  label={t('invoices.period')}
                  placeholder="2025-01"
                  {...register('period', { required: t('common.required') })}
                  error={!!errors.period}
                  helperText={errors.period?.message}
                />
              </Grid>

              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField
                  fullWidth
                  label={t('payments.dueDate')}
                  type="date"
                  InputLabelProps={{ shrink: true }}
                  {...register('dueDate', { required: t('common.required') })}
                  error={!!errors.dueDate}
                  helperText={errors.dueDate?.message}
                />
              </Grid>

              {/* Dynamic Items */}
              <Grid size={{ xs: 12 }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
                  <Typography variant="subtitle2" fontWeight={600}>
                    {t('invoices.items')}
                  </Typography>
                  <Button
                    size="small"
                    startIcon={<Add />}
                    onClick={handleAddItem}
                  >
                    {t('common.add')}
                  </Button>
                </Box>

                {formItems.map((item, index) => (
                  <Box
                    key={index}
                    sx={{
                      display: 'flex',
                      gap: 1.5,
                      mb: 1.5,
                      alignItems: 'flex-start',
                    }}
                  >
                    <TextField
                      fullWidth
                      size="small"
                      label={`${t('serviceRequests.description')} ${index + 1}`}
                      value={item.description}
                      onChange={(e) => handleItemChange(index, 'description', e.target.value)}
                      required
                    />
                    <TextField
                      sx={{ minWidth: 120 }}
                      size="small"
                      label={t('payments.amount')}
                      type="number"
                      value={item.amount}
                      onChange={(e) => handleItemChange(index, 'amount', e.target.value)}
                      inputProps={{ min: 0, step: '0.01' }}
                      required
                    />
                    <IconButton
                      size="small"
                      onClick={() => handleRemoveItem(index)}
                      disabled={formItems.length <= 1}
                      color="error"
                      sx={{ mt: 0.5 }}
                    >
                      <DeleteIcon fontSize="small" />
                    </IconButton>
                  </Box>
                ))}

                {formItems.length > 0 && (
                  <Box sx={{ display: 'flex', justifyContent: 'flex-end', mt: 1 }}>
                    <Typography variant="body2" fontWeight={600}>
                      {t('common.total')}: {formatAmount(
                        formItems.reduce((sum, item) => sum + (Number(item.amount) || 0), 0)
                      )}
                    </Typography>
                  </Box>
                )}
              </Grid>
            </Grid>
          </DialogContent>
          <DialogActions>
            <Button onClick={handleCloseGenerateDialog} disabled={submitting}>
              {t('common.cancel')}
            </Button>
            <Button
              type="submit"
              variant="contained"
              disabled={submitting}
              startIcon={submitting ? <CircularProgress size={18} /> : <Receipt />}
            >
              {t('invoices.generate')}
            </Button>
          </DialogActions>
        </form>
      </Dialog>
    </Box>
  );
}
