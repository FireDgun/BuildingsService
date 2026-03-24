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
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  IconButton,
  Tabs,
  Tab,
  Chip,
  Avatar,
} from '@mui/material';
import {
  QrCode,
  Add,
  Print,
  History,
  Person,
  LocationOn,
} from '@mui/icons-material';
import { UserRole } from '@buildings-service/shared';
import { qrCodesApi, qrScansApi, buildingsApi } from '../api';
import { useAuth } from '../context/AuthContext';
import { PageHeader, StatusChip, LoadingScreen, EmptyState } from '../components/common';

interface PopulatedRef {
  _id: string;
  firstName?: string;
  lastName?: string;
  name?: string;
  address?: string;
  location?: string;
  description?: string;
  code?: string;
}

interface QrCodeItem {
  _id: string;
  buildingId: string | PopulatedRef;
  location: string;
  description?: string;
  code: string;
  qrImageUrl?: string;
  isActive: boolean;
  createdBy: string | PopulatedRef;
  createdAt: string;
}

interface QrScanItem {
  _id: string;
  qrCodeId: string | PopulatedRef;
  scannedBy: string | PopulatedRef;
  buildingId: string | PopulatedRef;
  scannedAt: string;
  scanType: string;
  notes?: string;
}

interface Building {
  _id: string;
  name: string;
}

interface CreateQrCodeForm {
  buildingId: string;
  location: string;
  description: string;
}

interface AttendanceRecord {
  workerId: string;
  workerName: string;
  totalScans: number;
  checkIns: number;
  checkOuts: number;
  inspections: number;
}

interface TabPanelProps {
  children: React.ReactNode;
  value: number;
  index: number;
}

function TabPanel({ children, value, index }: TabPanelProps) {
  return (
    <Box role="tabpanel" hidden={value !== index} sx={{ pt: 3 }}>
      {value === index && children}
    </Box>
  );
}

export default function QrCodesPage() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const [tabValue, setTabValue] = useState(0);
  const [qrCodes, setQrCodes] = useState<QrCodeItem[]>([]);
  const [scans, setScans] = useState<QrScanItem[]>([]);
  const [buildings, setBuildings] = useState<Building[]>([]);
  const [attendance, setAttendance] = useState<AttendanceRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [printDialogOpen, setPrintDialogOpen] = useState(false);
  const [selectedQrCode, setSelectedQrCode] = useState<QrCodeItem | null>(null);
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  const isManagement =
    user?.role === UserRole.MANAGEMENT_COMPANY || user?.role === UserRole.COMMITTEE;

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CreateQrCodeForm>();

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [qrRes, scansRes, buildingsRes] = await Promise.all([
        qrCodesApi.getAll(),
        qrScansApi.getAll(),
        buildingsApi.getAll(),
      ]);
      setQrCodes(qrRes.data.data || []);
      setScans(scansRes.data.data || []);
      setBuildings(buildingsRes.data.data || []);
    } catch {
      // Error handled silently
    } finally {
      setIsLoading(false);
    }
  };

  const loadAttendance = async () => {
    try {
      const params: Record<string, unknown> = {};
      if (dateFrom) params.dateFrom = dateFrom;
      if (dateTo) params.dateTo = dateTo;
      const res = await qrScansApi.getAll({ ...params, groupByWorker: true });
      setAttendance(res.data.data || []);
    } catch {
      // Error handled silently
    }
  };

  useEffect(() => {
    if (tabValue === 2 && isManagement) {
      loadAttendance();
    }
  }, [tabValue, dateFrom, dateTo]);

  const onCreateQrCode = async (data: CreateQrCodeForm) => {
    try {
      await qrCodesApi.create({ ...data });
      setCreateDialogOpen(false);
      reset();
      loadData();
    } catch {
      // Error handled silently
    }
  };

  const handlePrint = (qrCode: QrCodeItem) => {
    setSelectedQrCode(qrCode);
    setPrintDialogOpen(true);
  };

  const getBuildingName = (buildingId: string | PopulatedRef) => {
    if (typeof buildingId === 'object') return buildingId.name || buildingId._id;
    const building = buildings.find((b) => b._id === buildingId);
    return building?.name || buildingId;
  };

  const getQrCodeLocation = (qrCodeId: string | PopulatedRef) => {
    if (typeof qrCodeId === 'object') return qrCodeId.location || qrCodeId._id;
    const qr = qrCodes.find((q) => q._id === qrCodeId);
    return qr?.location || qrCodeId;
  };

  const getUserDisplayName = (ref: string | PopulatedRef): string => {
    if (!ref) return '-';
    if (typeof ref === 'object') return `${ref.firstName || ''} ${ref.lastName || ''}`.trim() || ref._id;
    return ref;
  };

  const getScanTypeColor = (scanType: string) => {
    switch (scanType) {
      case 'check_in':
        return 'success';
      case 'check_out':
        return 'info';
      case 'inspection':
        return 'warning';
      default:
        return 'default';
    }
  };

  if (isLoading) return <LoadingScreen />;

  return (
    <Box>
      <PageHeader
        title={t('qrCodes.title')}
        subtitle={t('qrCodes.subtitle')}
        action={{
          label: t('qrCodes.create'),
          onClick: () => setCreateDialogOpen(true),
          icon: <Add />,
        }}
      />

      <Card>
        <Box sx={{ borderBottom: 1, borderColor: 'divider' }}>
          <Tabs
            value={tabValue}
            onChange={(_, newValue) => setTabValue(newValue)}
            sx={{ px: 2 }}
          >
            <Tab
              icon={<QrCode />}
              iconPosition="start"
              label={t('qrCodes.tabs.qrCodes')}
            />
            <Tab
              icon={<History />}
              iconPosition="start"
              label={t('qrCodes.tabs.scanHistory')}
            />
            {isManagement && (
              <Tab
                icon={<Person />}
                iconPosition="start"
                label={t('qrCodes.tabs.attendance')}
              />
            )}
          </Tabs>
        </Box>

        {/* QR Codes Tab */}
        <TabPanel value={tabValue} index={0}>
          {qrCodes.length === 0 ? (
            <EmptyState
              message={t('qrCodes.noQrCodes')}
              action={{
                label: t('qrCodes.create'),
                onClick: () => setCreateDialogOpen(true),
              }}
            />
          ) : (
            <TableContainer component={Paper} elevation={0}>
              <Table>
                <TableHead>
                  <TableRow>
                    <TableCell>{t('qrCodes.table.building')}</TableCell>
                    <TableCell>{t('qrCodes.table.location')}</TableCell>
                    <TableCell>{t('qrCodes.table.description')}</TableCell>
                    <TableCell>{t('qrCodes.table.status')}</TableCell>
                    <TableCell>{t('qrCodes.table.createdAt')}</TableCell>
                    <TableCell align="right">{t('common.actions')}</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {qrCodes.map((qr) => (
                    <TableRow key={qr._id} hover>
                      <TableCell>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                          <Avatar sx={{ bgcolor: 'primary.light', width: 32, height: 32 }}>
                            <LocationOn fontSize="small" />
                          </Avatar>
                          {getBuildingName(qr.buildingId)}
                        </Box>
                      </TableCell>
                      <TableCell>{qr.location}</TableCell>
                      <TableCell>{qr.description || '-'}</TableCell>
                      <TableCell>
                        <StatusChip
                          status={qr.isActive ? 'active' : 'false'}
                          label={
                            qr.isActive
                              ? t('qrCodes.status.active')
                              : t('qrCodes.status.inactive')
                          }
                        />
                      </TableCell>
                      <TableCell>
                        {new Date(qr.createdAt).toLocaleDateString('he-IL')}
                      </TableCell>
                      <TableCell align="right">
                        <IconButton
                          size="small"
                          onClick={() => handlePrint(qr)}
                          title={t('qrCodes.print')}
                        >
                          <Print fontSize="small" />
                        </IconButton>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          )}
        </TabPanel>

        {/* Scan History Tab */}
        <TabPanel value={tabValue} index={1}>
          {scans.length === 0 ? (
            <EmptyState message={t('qrCodes.noScans')} />
          ) : (
            <TableContainer component={Paper} elevation={0}>
              <Table>
                <TableHead>
                  <TableRow>
                    <TableCell>{t('qrCodes.scans.location')}</TableCell>
                    <TableCell>{t('qrCodes.scans.scannedBy')}</TableCell>
                    <TableCell>{t('qrCodes.scans.date')}</TableCell>
                    <TableCell>{t('qrCodes.scans.type')}</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {scans.map((scan) => (
                    <TableRow key={scan._id} hover>
                      <TableCell>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                          <LocationOn fontSize="small" color="action" />
                          {getQrCodeLocation(scan.qrCodeId)}
                        </Box>
                      </TableCell>
                      <TableCell>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                          <Avatar sx={{ width: 28, height: 28, fontSize: 14 }}>
                            <Person fontSize="small" />
                          </Avatar>
                          {getUserDisplayName(scan.scannedBy)}
                        </Box>
                      </TableCell>
                      <TableCell>
                        {new Date(scan.scannedAt).toLocaleString('he-IL')}
                      </TableCell>
                      <TableCell>
                        <Chip
                          label={t(`qrCodes.scanType.${scan.scanType}`)}
                          color={getScanTypeColor(scan.scanType) as 'success' | 'info' | 'warning' | 'default'}
                          size="small"
                          variant="filled"
                        />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          )}
        </TabPanel>

        {/* Attendance Tab (management only) */}
        {isManagement && (
          <TabPanel value={tabValue} index={2}>
            <Box sx={{ mb: 3, display: 'flex', gap: 2, px: 2 }}>
              <TextField
                type="date"
                label={t('qrCodes.attendance.dateFrom')}
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                InputLabelProps={{ shrink: true }}
                size="small"
              />
              <TextField
                type="date"
                label={t('qrCodes.attendance.dateTo')}
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                InputLabelProps={{ shrink: true }}
                size="small"
              />
              <Button variant="outlined" onClick={loadAttendance}>
                {t('qrCodes.attendance.filter')}
              </Button>
            </Box>

            {attendance.length === 0 ? (
              <EmptyState message={t('qrCodes.attendance.noData')} />
            ) : (
              <TableContainer component={Paper} elevation={0}>
                <Table>
                  <TableHead>
                    <TableRow>
                      <TableCell>{t('qrCodes.attendance.worker')}</TableCell>
                      <TableCell align="center">
                        {t('qrCodes.attendance.totalScans')}
                      </TableCell>
                      <TableCell align="center">
                        {t('qrCodes.attendance.checkIns')}
                      </TableCell>
                      <TableCell align="center">
                        {t('qrCodes.attendance.checkOuts')}
                      </TableCell>
                      <TableCell align="center">
                        {t('qrCodes.attendance.inspections')}
                      </TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {attendance.map((record) => (
                      <TableRow key={record.workerId} hover>
                        <TableCell>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                            <Avatar sx={{ width: 32, height: 32, bgcolor: 'secondary.light' }}>
                              <Person fontSize="small" />
                            </Avatar>
                            {record.workerName}
                          </Box>
                        </TableCell>
                        <TableCell align="center">
                          <Chip label={record.totalScans} size="small" />
                        </TableCell>
                        <TableCell align="center">
                          <Chip label={record.checkIns} color="success" size="small" variant="outlined" />
                        </TableCell>
                        <TableCell align="center">
                          <Chip label={record.checkOuts} color="info" size="small" variant="outlined" />
                        </TableCell>
                        <TableCell align="center">
                          <Chip label={record.inspections} color="warning" size="small" variant="outlined" />
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            )}
          </TabPanel>
        )}
      </Card>

      {/* Create QR Code Dialog */}
      <Dialog
        open={createDialogOpen}
        onClose={() => setCreateDialogOpen(false)}
        maxWidth="sm"
        fullWidth
      >
        <form onSubmit={handleSubmit(onCreateQrCode)}>
          <DialogTitle>{t('qrCodes.createDialog.title')}</DialogTitle>
          <DialogContent sx={{ pt: 2 }}>
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, mt: 1 }}>
              <FormControl fullWidth error={!!errors.buildingId}>
                <InputLabel>{t('qrCodes.createDialog.building')}</InputLabel>
                <Select
                  label={t('qrCodes.createDialog.building')}
                  defaultValue=""
                  {...register('buildingId', { required: t('common.required') })}
                >
                  {buildings.map((building) => (
                    <MenuItem key={building._id} value={building._id}>
                      {building.name}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>

              <TextField
                fullWidth
                label={t('qrCodes.createDialog.location')}
                {...register('location', { required: t('common.required') })}
                error={!!errors.location}
                helperText={errors.location?.message}
              />

              <TextField
                fullWidth
                label={t('qrCodes.createDialog.description')}
                multiline
                rows={3}
                {...register('description')}
              />
            </Box>
          </DialogContent>
          <DialogActions sx={{ px: 3, pb: 2 }}>
            <Button onClick={() => setCreateDialogOpen(false)}>
              {t('common.cancel')}
            </Button>
            <Button type="submit" variant="contained">
              {t('common.create')}
            </Button>
          </DialogActions>
        </form>
      </Dialog>

      {/* Print QR Code Dialog */}
      <Dialog
        open={printDialogOpen}
        onClose={() => setPrintDialogOpen(false)}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle>{t('qrCodes.printDialog.title')}</DialogTitle>
        <DialogContent>
          {selectedQrCode && (
            <Box
              sx={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 2,
                py: 3,
              }}
            >
              {selectedQrCode.qrImageUrl ? (
                <Box
                  component="img"
                  src={selectedQrCode.qrImageUrl}
                  alt="QR Code"
                  sx={{ width: 200, height: 200 }}
                />
              ) : (
                <Box
                  sx={{
                    width: 200,
                    height: 200,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    border: '2px dashed',
                    borderColor: 'divider',
                    borderRadius: 2,
                  }}
                >
                  <QrCode sx={{ fontSize: 80, color: 'text.disabled' }} />
                </Box>
              )}
              <Typography variant="h6" fontWeight={600}>
                {selectedQrCode.location}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                {getBuildingName(selectedQrCode.buildingId)}
              </Typography>
              {selectedQrCode.description && (
                <Typography variant="body2" color="text.secondary">
                  {selectedQrCode.description}
                </Typography>
              )}
              <Typography variant="caption" color="text.disabled">
                {t('qrCodes.printDialog.code')}: {selectedQrCode.code}
              </Typography>
            </Box>
          )}
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setPrintDialogOpen(false)}>
            {t('common.close')}
          </Button>
          <Button
            variant="contained"
            startIcon={<Print />}
            onClick={() => window.print()}
          >
            {t('qrCodes.print')}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
