  import { useState, useEffect, useContext } from 'react';
import axios from 'axios';
import { AuthContext } from '../context/AuthContext';
import {
  Box,
  Container,
  Typography,
  Card,
  CardContent,
  Grid,
  Button,
  TextField,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Chip,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Alert,
  Snackbar,
  Tabs,
  Tab,
  Avatar,
  Divider,
  Stack,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  TextareaAutosize
} from '@mui/material';
import {
  People as PeopleIcon,
  Description as DescriptionIcon,
  Search as SearchIcon,
  Add as AddIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  Check as CheckIcon,
  Close as CloseIcon,
  Visibility as VisibilityIcon,
  Dashboard as DashboardIcon,
  Person as PersonIcon,
  Phone as PhoneIcon,
  LocationOn as LocationIcon,
  Badge as BadgeIcon,
  Report as ReportIcon,
  Assignment as AssignmentIcon,
  Download as DownloadIcon,
  OpenInNew as OpenInNewIcon
} from '@mui/icons-material';

// Configurable API base URL (defaults to backend on 8080)
const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:8080';

function AdminDashboard() {
  const { user } = useContext(AuthContext);
  const [customers, setCustomers] = useState([]);
  const [policies, setPolicies] = useState([]);
  const [claims, setClaims] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);
  const [showEditForm, setShowEditForm] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [customerToDelete, setCustomerToDelete] = useState(null);
  const [customerToEdit, setCustomerToEdit] = useState(null);
  const [successMessage, setSuccessMessage] = useState('');
  const [activeTab, setActiveTab] = useState(0); // 0: customers, 1: policies, 2: claims

  // Files dialog state
  const [filesOpen, setFilesOpen] = useState(false);
  const [filesLoading, setFilesLoading] = useState(false);
  const [filesError, setFilesError] = useState('');
  const [files, setFiles] = useState([]);
  const [filesSuccess, setFilesSuccess] = useState('');
  const [selectedClaim, setSelectedClaim] = useState(null);
  const [uploadFiles, setUploadFiles] = useState([]);

  const handleViewFile = async (fileItem) => {
    try {
      const path = fileItem.viewUrl || '';
      if (path.includes('/presign-view-url')) {
        const token = localStorage.getItem('token');
        const res = await axios.get(`${API_BASE}${path}`, { headers: { 'Authorization': `Bearer ${token}` } });
        const url = res.data?.url;
        if (url) {
          window.open(url, '_blank', 'noopener');
          return;
        }
        setFilesError('Ön imzalı URL alınamadı');
      } else {
        window.open(`${API_BASE}${path}`, '_blank', 'noopener');
      }
    } catch (e) {
      console.error('Admin view error', e);
      setFilesError('Dosya görüntülenemedi (yetki gerekebilir).');
    }
  };

  const handleDeleteFile = async (fileItem) => {
    // Prevent delete if this claim has only one file left
    if ((files || []).length <= 1) {
      return;
    }
    try {
      const token = localStorage.getItem('token');
      await axios.delete(`${API_BASE}/api/admin/files/${fileItem.id}`,{ headers: { 'Authorization': `Bearer ${token}` }});
      // Optimistic update
      setFiles(prev => prev.filter(f => String(f.id) !== String(fileItem.id)));
      setFilesSuccess('Dosya silindi.');
      // Refresh in background (silent, no loading spinner and without clearing success)
      if (selectedClaim) {
        try {
          const resp = await axios.get(`${API_BASE}/api/claims/${selectedClaim.id}/files`, {
            headers: { 'Authorization': `Bearer ${token}` }
          });
          setFiles(resp.data);
        } catch (e) {
          console.error('Silent refresh failed', e);
        }
      }
    } catch (e) {
      if (e?.response?.status === 409) {
        setFilesError('Son dosya silinemez.');
      } else {
        setFilesError('Dosya silinemedi (yetki gerekebilir).');
      }
      console.error('Admin delete error', e);
    }
  };
  const handleDownloadFile = async (file) => {
    try {
      const token = localStorage.getItem('token');
      const url = `${API_BASE}${file.downloadUrl}`;
      const resp = await axios.get(url, {
        responseType: 'blob',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const blob = new Blob([resp.data]);
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = file.originalFilename || 'file';
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(link.href);
    } catch (e) {
      console.error('Dosya indirme hatası:', e);
      setFilesError('Dosya indirilemedi (yetki gerekebilir).');
    }
  };

  // Clear error message after 5 seconds
  useEffect(() => {
    if (error) {
      const timer = setTimeout(() => {
        setError('');
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [error]);

  // Clear success message after 3 seconds
  useEffect(() => {
    if (successMessage) {
      const timer = setTimeout(() => {
        setSuccessMessage('');
      }, 3000);
      return () => clearTimeout(timer);
    }
  }, [successMessage]);

  // Form states
  const [addForm, setAddForm] = useState({
    username: '',
    password: '',
    name: '',
    phone: '',
    address: '',
    nationalId: ''
  });

  const [editForm, setEditForm] = useState({
    name: '',
    phone: '',
    address: '',
    nationalId: ''
  });

  useEffect(() => {
    if (activeTab === 0) {
      fetchCustomers();
    } else if (activeTab === 1) {
      fetchPolicies();
    } else {
      fetchClaims();
    }
  }, [activeTab]);

  const fetchCustomers = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      const response = await axios.get(`${API_BASE}/api/admin/users`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      const customerUsers = response.data.filter(user => user.role === 'ROLE_CUSTOMER');
      setCustomers(customerUsers);
      setError('');
    } catch (error) {
      setError('Müşteriler yüklenirken hata oluştu');
      console.error('Error fetching customers:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchClaimFiles = async (claimId) => {
    try {
      setFilesLoading(true);
      setFilesError('');
      const token = localStorage.getItem('token');
      const resp = await axios.get(`${API_BASE}/api/claims/${claimId}/files`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      setFiles(resp.data);
    } catch (e) {
      setFilesError('Dosyalar yüklenirken hata oluştu');
      console.error('Error fetching claim files:', e);
    } finally {
      setFilesLoading(false);
    }
  };

  const openFilesDialog = (claim) => {
    setSelectedClaim(claim);
    setFiles([]);
    setUploadFiles([]);
    setFilesOpen(true);
    fetchClaimFiles(claim.id);
  };

  const closeFilesDialog = () => {
    setFilesOpen(false);
    setSelectedClaim(null);
    setFiles([]);
    setFilesError('');
    setFilesSuccess('');
    setUploadFiles([]);
  };

  const handleSelectUploadFiles = (e) => {
    const sel = Array.from(e.target.files || []);
    setUploadFiles(sel);
  };

  const handleUploadSelectedFiles = async () => {
    if (!selectedClaim || uploadFiles.length === 0) return;
    try {
      setFilesLoading(true);
      const token = localStorage.getItem('token');
      const fd = new FormData();
      uploadFiles.forEach(f => fd.append('files', f));
      await axios.post(`${API_BASE}/api/claims/${selectedClaim.id}/upload`, fd, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      setUploadFiles([]);
      await fetchClaimFiles(selectedClaim.id);
    } catch (e) {
      console.error('Dosya yükleme hatası:', e);
      setFilesError('Dosyalar yüklenemedi. Lütfen dosya türü/boyutunu kontrol edin.');
    } finally {
      setFilesLoading(false);
    }
  };

  const fetchPolicies = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      const response = await axios.get(`${API_BASE}/api/policies/admin/all`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      setPolicies(response.data);
      setError('');
    } catch (error) {
      setError('Poliçeler yüklenirken hata oluştu');
      console.error('Error fetching policies:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchClaims = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      const response = await axios.get(`${API_BASE}/api/claims`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      setClaims(response.data);
      setError('');
    } catch (error) {
      setError('Hasar başvuruları yüklenirken hata oluştu');
      console.error('Error fetching claims:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleAddCustomer = async (e) => {
    e.preventDefault();
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      await axios.post(`${API_BASE}/api/customer/admin/create`, addForm, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      setSuccessMessage('Müşteri başarıyla eklendi!');
      setShowAddForm(false);
      setAddForm({
        username: '',
        password: '',
        name: '',
        phone: '',
        address: '',
        nationalId: ''
      });
      await fetchCustomers();
    } catch (error) {
      setError('Müşteri eklenirken hata oluştu');
      console.error('Error adding customer:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleEditCustomer = async (e) => {
    e.preventDefault();
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      await axios.put(`${API_BASE}/api/admin/customers/${customerToEdit.customerId}`, editForm, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      setSuccessMessage('Müşteri başarıyla güncellendi!');
      setShowEditForm(false);
      await fetchCustomers();
    } catch (error) {
      setError('Müşteri güncellenirken hata oluştu');
      console.error('Error updating customer:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteCustomer = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      await axios.delete(`${API_BASE}/api/admin/customers/${customerToDelete.customerId}`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      setSuccessMessage('Müşteri başarıyla silindi!');
      setShowDeleteConfirm(false);
      await fetchCustomers();
    } catch (error) {
      setError('Müşteri silinirken hata oluştu');
      console.error('Error deleting customer:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleApprovePolicy = async (policyId) => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      await axios.post(`${API_BASE}/api/policies/admin/${policyId}/approve`, {}, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      setSuccessMessage('Poliçe onaylandı!');
      await fetchPolicies();
    } catch (error) {
      setError('Poliçe onaylanırken hata oluştu');
      console.error('Error approving policy:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleRejectPolicy = async (policyId) => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      await axios.post(`${API_BASE}/api/policies/admin/${policyId}/reject`, {}, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      setSuccessMessage('Poliçe reddedildi!');
      await fetchPolicies();
    } catch (error) {
      setError('Poliçe reddedilirken hata oluştu');
      console.error('Error rejecting policy:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateClaimStatus = async (claimId, status) => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      await axios.put(`${API_BASE}/api/claims/${claimId}/status`, { status }, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      setSuccessMessage('Hasar başvurusu durumu güncellendi!');
      await fetchClaims();
    } catch (error) {
      setError('Hasar başvurusu durumu güncellenirken hata oluştu');
      console.error('Error updating claim status:', error);
    } finally {
      setLoading(false);
    }
  };

  const openEditForm = (customer) => {
    setCustomerToEdit(customer);
    setEditForm({
      name: customer.customerName || '',
      phone: customer.customerPhone || '',
      address: customer.customerAddress || '',
      nationalId: customer.customerNationalId || ''
    });
    setShowEditForm(true);
  };

  const openDeleteConfirm = (customer) => {
    setCustomerToDelete(customer);
    setShowDeleteConfirm(true);
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'PENDING': return 'warning';
      case 'APPROVED': return 'success';
      case 'REJECTED': return 'error';
      case 'ACTIVE': return 'info';
      case 'IN_PROGRESS': return 'info';
      default: return 'default';
    }
  };

  const getStatusText = (status) => {
    switch (status) {
      case 'PENDING': return 'Beklemede';
      case 'APPROVED': return 'Onaylandı';
      case 'REJECTED': return 'Reddedildi';
      case 'ACTIVE': return 'Aktif';
      case 'IN_PROGRESS': return 'İşlemde';
      default: return status;
    }
  };

  const getClaimStatusColor = (status) => {
    switch (status) {
      case 'PENDING': return 'warning';
      case 'IN_PROGRESS': return 'info';
      case 'APPROVED': return 'success';
      case 'REJECTED': return 'error';
      default: return 'default';
    }
  };

  const getClaimStatusText = (status) => {
    switch (status) {
      case 'PENDING': return 'Beklemede';
      case 'IN_PROGRESS': return 'İşlemde';
      case 'APPROVED': return 'Onaylandı';
      case 'REJECTED': return 'Reddedildi';
      default: return status;
    }
  };

  const filteredCustomers = customers.filter(customer =>
    customer.customerName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    customer.username?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    customer.customerNationalId?.includes(searchTerm)
  );

  const filteredPolicies = policies.filter(policy =>
    policy.customerName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    policy.type?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const filteredClaims = claims.filter(claim =>
    claim.customerName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    claim.policyType?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (loading && customers.length === 0 && policies.length === 0 && claims.length === 0) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="100vh">
        <Typography variant="h6">Yükleniyor...</Typography>
      </Box>
    );
  }

  return (
    <Box sx={{ backgroundColor: 'background.default', minHeight: '100vh' }}>
      {/* Header */}
      <Box sx={{ backgroundColor: 'background.paper', borderBottom: 1, borderColor: 'divider' }}>
        <Container maxWidth="xl">
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', py: 2 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
              <Avatar sx={{ bgcolor: 'primary.main' }}>
                <DashboardIcon />
              </Avatar>
              <Typography variant="h5" fontWeight="bold">
                Admin Paneli
              </Typography>
            </Box>
            <div className="text-sm text-gray-500">
              Hoş geldiniz, {user?.username}
            </div>
          </Box>
        </Container>
      </Box>

      <Container maxWidth="xl" sx={{ py: 4 }}>
        {/* Success/Error Messages */}
        <Snackbar open={!!successMessage} autoHideDuration={3000} onClose={() => setSuccessMessage('')}>
          <Alert severity="success" onClose={() => setSuccessMessage('')}>
            {successMessage}
          </Alert>
        </Snackbar>

        <Snackbar open={!!error} autoHideDuration={5000} onClose={() => setError('')}>
          <Alert severity="error" onClose={() => setError('')}>
            {error}
          </Alert>
        </Snackbar>

        {/* Stats Cards */}
        <Grid container spacing={3} sx={{ mb: 4 }}>
          <Grid item xs={12} sm={6} md={3}>
            <Card>
              <CardContent>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                  <Avatar sx={{ bgcolor: 'primary.main' }}>
                    <PeopleIcon />
                  </Avatar>
                  <Box>
                    <Typography variant="h4" fontWeight="bold">
                      {customers.length}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      Toplam Müşteri
                    </Typography>
                  </Box>
                </Box>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <Card>
              <CardContent>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                  <Avatar sx={{ bgcolor: 'secondary.main' }}>
                    <DescriptionIcon />
                  </Avatar>
                  <Box>
                    <Typography variant="h4" fontWeight="bold">
                      {policies.length}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      Toplam Poliçe
                    </Typography>
                  </Box>
                </Box>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <Card>
              <CardContent>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                  <Avatar sx={{ bgcolor: 'success.main' }}>
                    <CheckIcon />
                  </Avatar>
                  <Box>
                    <Typography variant="h4" fontWeight="bold">
                      {policies.filter(p => p.status === 'APPROVED').length}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      Ödeme Bekleyen Poliçe
                    </Typography>
                  </Box>
                </Box>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <Card>
              <CardContent>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                  <Avatar sx={{ bgcolor: 'warning.main' }}>
                    <ReportIcon />
                  </Avatar>
                  <Box>
                    <Typography variant="h4" fontWeight="bold">
                      {claims.length}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      Hasar Başvurusu
                    </Typography>
                  </Box>
                </Box>
              </CardContent>
            </Card>
          </Grid>
        </Grid>

        {/* Tabs */}
        <Card sx={{ mb: 3 }}>
          <Box sx={{ borderBottom: 1, borderColor: 'divider' }}>
            <Tabs value={activeTab} onChange={(e, newValue) => setActiveTab(newValue)}>
              <Tab 
                icon={<PeopleIcon />} 
                label="Müşteriler" 
                iconPosition="start"
              />
              <Tab 
                icon={<DescriptionIcon />} 
                label="Poliçeler" 
                iconPosition="start"
              />
              <Tab 
                icon={<ReportIcon />} 
                label="Hasar Başvuruları" 
                iconPosition="start"
              />
            </Tabs>
          </Box>
        </Card>

        {/* Search and Add Button */}
        <Box sx={{ display: 'flex', gap: 2, mb: 3, alignItems: 'center' }}>
          <TextField
            placeholder={
              activeTab === 0 ? 'Müşteri ara...' : 
              activeTab === 1 ? 'Poliçe ara...' : 'Hasar başvurusu ara...'
            }
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            sx={{ flexGrow: 1 }}
            InputProps={{
              startAdornment: <SearchIcon sx={{ mr: 1, color: 'text.secondary' }} />
            }}
          />
          {activeTab === 0 && (
            <Button
              variant="contained"
              startIcon={<AddIcon />}
              onClick={() => setShowAddForm(true)}
            >
              Yeni Müşteri
            </Button>
          )}
        </Box>

        {/* Content based on active tab */}
        {activeTab === 0 ? (
          // Customers Tab Content
          <Card>
            <TableContainer>
              <Table>
                <TableHead>
                  <TableRow>
                    <TableCell>Müşteri</TableCell>
                    <TableCell>İletişim</TableCell>
                    <TableCell>TC Kimlik</TableCell>
                    <TableCell>Adres</TableCell>
                    <TableCell align="right">İşlemler</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {filteredCustomers.map((customer) => (
                    <TableRow key={customer.id} hover>
                      <TableCell>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                          <Avatar sx={{ bgcolor: 'primary.main' }}>
                            {customer.customerName?.charAt(0) || customer.username?.charAt(0) || '?'}
                          </Avatar>
                          <Box>
                            <Typography variant="subtitle2" fontWeight="bold">
                              {customer.customerName || 'Belirtilmemiş'}
                            </Typography>
                            <Typography variant="body2" color="text.secondary">
                              {customer.username}
                            </Typography>
                          </Box>
                        </Box>
                      </TableCell>
                      <TableCell>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                          <PhoneIcon fontSize="small" color="action" />
                          <Typography variant="body2">
                            {customer.customerPhone || 'Belirtilmemiş'}
                          </Typography>
                        </Box>
                      </TableCell>
                      <TableCell>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                          <BadgeIcon fontSize="small" color="action" />
                          <Typography variant="body2">
                            {customer.customerNationalId || 'Belirtilmemiş'}
                          </Typography>
                        </Box>
                      </TableCell>
                      <TableCell>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                          <LocationIcon fontSize="small" color="action" />
                          <Typography variant="body2" sx={{ maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {customer.customerAddress || 'Belirtilmemiş'}
                          </Typography>
                        </Box>
                      </TableCell>
                      <TableCell align="right">
                        <Stack direction="row" spacing={1}>
                          <IconButton
                            color="primary"
                            onClick={() => openEditForm(customer)}
                            size="small"
                          >
                            <EditIcon />
                          </IconButton>
                          <IconButton
                            color="error"
                            onClick={() => openDeleteConfirm(customer)}
                            size="small"
                          >
                            <DeleteIcon />
                          </IconButton>
                        </Stack>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
            {filteredCustomers.length === 0 && (
              <Box sx={{ textAlign: 'center', py: 4 }}>
                <PeopleIcon sx={{ fontSize: 48, color: 'text.secondary', mb: 2 }} />
                <Typography variant="h6" color="text.secondary">
                  Müşteri bulunamadı
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  {searchTerm ? 'Farklı arama kriterleri deneyin' : 'İlk müşteriyi eklemek için "Yeni Müşteri" butonunu kullanın'}
                </Typography>
              </Box>
            )}
          </Card>
        ) : activeTab === 1 ? (
          // Policies Tab Content
          <Card>
            <TableContainer>
              <Table>
                <TableHead>
                  <TableRow>
                    <TableCell>Müşteri</TableCell>
                    <TableCell>Poliçe Türü</TableCell>
                    <TableCell>Tarih Aralığı</TableCell>
                    <TableCell>Prim</TableCell>
                    <TableCell>Durum</TableCell>
                    <TableCell>Ödeme</TableCell>
                    <TableCell align="right">İşlemler</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {filteredPolicies.map((policy) => (
                    <TableRow key={policy.id} hover>
                      <TableCell>
                        <Typography variant="subtitle2" fontWeight="bold">
                          {policy.customerName || 'Belirtilmemiş'}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Typography variant="body2">{policy.type}</Typography>
                      </TableCell>
                      <TableCell>
                        <Typography variant="body2">
                          {new Date(policy.startDate).toLocaleDateString('tr-TR')} - {new Date(policy.endDate).toLocaleDateString('tr-TR')}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Typography variant="body2" fontWeight="bold">
                          ₺{policy.premium}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Chip
                          label={getStatusText(policy.status)}
                          color={getStatusColor(policy.status)}
                          size="small"
                        />
                      </TableCell>
                      <TableCell>
                        <Chip
                          label={(policy.isPaid === true || policy.paid === true) ? 'Yapıldı' : 'Yapılmadı'}
                          color={(policy.isPaid === true || policy.paid === true) ? 'success' : 'default'}
                          size="small"
                        />
                      </TableCell>
                      <TableCell align="right">
                        <div className="flex items-center justify-end space-x-2">
                          {policy.status === 'PENDING' && (
                            <>
                              <IconButton
                                color="success"
                                onClick={() => handleApprovePolicy(policy.id)}
                                size="small"
                                title="Onayla"
                              >
                                <CheckIcon />
                              </IconButton>
                              <IconButton
                                color="error"
                                onClick={() => handleRejectPolicy(policy.id)}
                                size="small"
                                title="Reddet"
                              >
                                <CloseIcon />
                              </IconButton>
                            </>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
            {filteredPolicies.length === 0 && (
              <Box sx={{ textAlign: 'center', py: 4 }}>
                <DescriptionIcon sx={{ fontSize: 48, color: 'text.secondary', mb: 2 }} />
                <Typography variant="h6" color="text.secondary">
                  Poliçe bulunamadı
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  {searchTerm ? 'Farklı arama kriterleri deneyin' : 'Henüz poliçe bulunmuyor'}
                </Typography>
              </Box>
            )}
          </Card>
        ) : (
          // Claims Tab Content
          <Card>
            <TableContainer>
              <Table>
                <TableHead>
                  <TableRow>
                    <TableCell>Müşteri</TableCell>
                    <TableCell>Poliçe Türü</TableCell>
                    <TableCell>Başvuru Tarihi</TableCell>
                    <TableCell>Hasar Açıklaması</TableCell>
                    <TableCell>Durum</TableCell>
                    <TableCell align="right">İşlemler</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {filteredClaims.map((claim) => (
                    <TableRow key={claim.id} hover>
                      <TableCell>
                        <Typography variant="subtitle2" fontWeight="bold">
                          {claim.customerName || 'Belirtilmemiş'}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Typography variant="body2">{claim.policyType}</Typography>
                      </TableCell>
                      <TableCell>
                        <Typography variant="body2">
                          {new Date(claim.claimDate).toLocaleDateString('tr-TR')}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Typography variant="body2" sx={{ maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {claim.description}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Chip
                          label={getClaimStatusText(claim.status)}
                          color={getClaimStatusColor(claim.status)}
                          size="small"
                        />
                      </TableCell>
                      <TableCell align="right">
                        <Stack direction="row" spacing={1}>
                          <IconButton
                            color="primary"
                            onClick={() => openFilesDialog(claim)}
                            size="small"
                            title="Dosyaları Gör"
                          >
                            <VisibilityIcon />
                          </IconButton>
                          {claim.status === 'PENDING' && (
                            <>
                              <IconButton
                                color="info"
                                onClick={() => handleUpdateClaimStatus(claim.id, 'IN_PROGRESS')}
                                size="small"
                                title="İşleme Al"
                              >
                                <AssignmentIcon />
                              </IconButton>
                              <IconButton
                                color="success"
                                onClick={() => handleUpdateClaimStatus(claim.id, 'APPROVED')}
                                size="small"
                                title="Onayla"
                              >
                                <CheckIcon />
                              </IconButton>
                              <IconButton
                                color="error"
                                onClick={() => handleUpdateClaimStatus(claim.id, 'REJECTED')}
                                size="small"
                                title="Reddet"
                              >
                                <CloseIcon />
                              </IconButton>
                            </>
                          )}
                          {claim.status === 'IN_PROGRESS' && (
                            <>
                              <IconButton
                                color="success"
                                onClick={() => handleUpdateClaimStatus(claim.id, 'APPROVED')}
                                size="small"
                                title="Onayla"
                              >
                                <CheckIcon />
                              </IconButton>
                              <IconButton
                                color="error"
                                onClick={() => handleUpdateClaimStatus(claim.id, 'REJECTED')}
                                size="small"
                                title="Reddet"
                              >
                                <CloseIcon />
                              </IconButton>
                            </>
                          )}
                        </Stack>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
            {filteredClaims.length === 0 && (
              <Box sx={{ textAlign: 'center', py: 4 }}>
                <ReportIcon sx={{ fontSize: 48, color: 'text.secondary', mb: 2 }} />
                <Typography variant="h6" color="text.secondary">
                  Hasar başvurusu bulunamadı
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  {searchTerm ? 'Farklı arama kriterleri deneyin' : 'Henüz hasar başvurusu bulunmuyor'}
                </Typography>
              </Box>
            )}
          </Card>
        )}

        {/* Claim Files Dialog */}
        <Dialog open={filesOpen} onClose={closeFilesDialog} maxWidth="md" fullWidth>
          <DialogTitle>
            Hasar Dosyaları {selectedClaim ? `#${selectedClaim.id}` : ''}
          </DialogTitle>
          <DialogContent dividers>
            {/* Upload section */}
            <Box sx={{ mb: 2, display: 'flex', gap: 1, alignItems: 'center', flexWrap: 'wrap' }}>
              <Button variant="outlined" component="label">
                Dosya Seç
                <input hidden type="file" multiple accept=".pdf,.jpg,.jpeg,.png" onChange={handleSelectUploadFiles} />
              </Button>
              <Button variant="contained" onClick={handleUploadSelectedFiles} disabled={uploadFiles.length === 0 || filesLoading}>
                Yükle ({uploadFiles.length})
              </Button>
              {uploadFiles.length > 0 && (
                <Typography variant="body2" color="text.secondary">
                  Seçilen: {uploadFiles.map(f => f.name).join(', ')}
                </Typography>
              )}
            </Box>

            {filesLoading ? (
              <Typography>Yükleniyor...</Typography>
            ) : filesError ? (
              <Alert severity="error">{filesError}</Alert>
            ) : files.length === 0 ? (
              <Typography>Bu başvuru için dosya bulunamadı.</Typography>
            ) : (
              <TableContainer component={Paper}>
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell>Dosya Adı</TableCell>
                      <TableCell>Tip</TableCell>
                      <TableCell>Boyut</TableCell>
                      <TableCell>Tarih</TableCell>
                      <TableCell align="right">İşlemler</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {files.map((f) => (
                      <TableRow key={f.id} hover>
                        <TableCell>{f.originalFilename}</TableCell>
                        <TableCell>{f.contentType}</TableCell>
                        <TableCell>{Math.round((f.size || 0) / 1024)} KB</TableCell>
                        <TableCell>{f.createdAt ? new Date(f.createdAt).toLocaleString('tr-TR') : '-'}</TableCell>
                        <TableCell align="right">
                          <Stack direction="row" spacing={1} justifyContent="flex-end">
                            <Button
                              size="small"
                              color="info"
                              variant="outlined"
                              startIcon={<OpenInNewIcon />}
                              onClick={() => handleViewFile(f)}
                            >
                              Görüntüle
                            </Button>
                            <Button
                              size="small"
                              color="error"
                              variant="outlined"
                              onClick={() => handleDeleteFile(f)}
                              disabled={(files || []).length <= 1}
                              title={(files || []).length <= 1 ? 'Son dosya silinemez' : ''}
                            >
                              Sil
                            </Button>
                            <Button
                              size="small"
                              color="primary"
                              variant="contained"
                              startIcon={<DownloadIcon />}
                              onClick={() => handleDownloadFile(f)}
                            >
                              İndir
                            </Button>
                          </Stack>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            )}
          </DialogContent>
          <DialogActions>
            <Button onClick={closeFilesDialog}>Kapat</Button>
          </DialogActions>
        </Dialog>

        <Snackbar
          open={!!filesSuccess}
          autoHideDuration={2500}
          onClose={() => setFilesSuccess('')}
        >
          <Alert onClose={() => setFilesSuccess('')} severity="success" sx={{ width: '100%' }}>
            {filesSuccess}
          </Alert>
        </Snackbar>

        {/* Add Customer Dialog */}
        <Dialog open={showAddForm} onClose={() => setShowAddForm(false)} maxWidth="md" fullWidth>
          <DialogTitle>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
              <Avatar sx={{ bgcolor: 'primary.main' }}>
                <AddIcon />
              </Avatar>
              <Typography variant="h6">Yeni Müşteri Ekle</Typography>
            </Box>
          </DialogTitle>
          <form onSubmit={handleAddCustomer}>
            <DialogContent>
              <Grid container spacing={3}>
                <Grid item xs={12} md={6}>
                  <TextField
                    fullWidth
                    label="Kullanıcı Adı"
                    required
                    value={addForm.username}
                    onChange={(e) => setAddForm({ ...addForm, username: e.target.value })}
                  />
                </Grid>
                <Grid item xs={12} md={6}>
                  <TextField
                    fullWidth
                    label="Şifre"
                    type="password"
                    required
                    value={addForm.password}
                    onChange={(e) => setAddForm({ ...addForm, password: e.target.value })}
                  />
                </Grid>
                <Grid item xs={12} md={6}>
                  <TextField
                    fullWidth
                    label="Ad Soyad"
                    value={addForm.name}
                    onChange={(e) => setAddForm({ ...addForm, name: e.target.value })}
                  />
                </Grid>
                <Grid item xs={12} md={6}>
                  <TextField
                    fullWidth
                    label="Telefon"
                    value={addForm.phone}
                    onChange={(e) => setAddForm({ ...addForm, phone: e.target.value })}
                  />
                </Grid>
                <Grid item xs={12}>
                  <TextField
                    fullWidth
                    label="Adres"
                    value={addForm.address}
                    onChange={(e) => setAddForm({ ...addForm, address: e.target.value })}
                  />
                </Grid>
                <Grid item xs={12} md={6}>
                  <TextField
                    fullWidth
                    label="TC Kimlik No"
                    inputProps={{ maxLength: 11 }}
                    value={addForm.nationalId}
                    onChange={(e) => setAddForm({ ...addForm, nationalId: e.target.value })}
                  />
                </Grid>
              </Grid>
            </DialogContent>
            <DialogActions>
              <Button onClick={() => setShowAddForm(false)}>
                İptal
              </Button>
              <Button type="submit" variant="contained" disabled={loading}>
                {loading ? 'Ekleniyor...' : 'Müşteriyi Ekle'}
              </Button>
            </DialogActions>
          </form>
        </Dialog>

        {/* Edit Customer Dialog */}
        <Dialog open={showEditForm} onClose={() => setShowEditForm(false)} maxWidth="md" fullWidth>
          <DialogTitle>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
              <Avatar sx={{ bgcolor: 'primary.main' }}>
                <EditIcon />
              </Avatar>
              <Typography variant="h6">Müşteri Bilgilerini Düzenle</Typography>
            </Box>
          </DialogTitle>
          <form onSubmit={handleEditCustomer}>
            <DialogContent>
              <Grid container spacing={3}>
                <Grid item xs={12}>
                  <TextField
                    fullWidth
                    label="Kullanıcı Adı"
                    value={customerToEdit?.username || ''}
                    disabled
                  />
                </Grid>
                <Grid item xs={12} md={6}>
                  <TextField
                    fullWidth
                    label="Ad Soyad"
                    value={editForm.name}
                    onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                  />
                </Grid>
                <Grid item xs={12} md={6}>
                  <TextField
                    fullWidth
                    label="Telefon"
                    value={editForm.phone}
                    onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                  />
                </Grid>
                <Grid item xs={12}>
                  <TextField
                    fullWidth
                    label="Adres"
                    value={editForm.address}
                    onChange={(e) => setEditForm({ ...editForm, address: e.target.value })}
                  />
                </Grid>
                <Grid item xs={12} md={6}>
                  <TextField
                    fullWidth
                    label="TC Kimlik No"
                    inputProps={{ maxLength: 11 }}
                    value={editForm.nationalId}
                    onChange={(e) => setEditForm({ ...editForm, nationalId: e.target.value })}
                  />
                </Grid>
              </Grid>
            </DialogContent>
            <DialogActions>
              <Button onClick={() => setShowEditForm(false)}>
                İptal
              </Button>
              <Button type="submit" variant="contained" disabled={loading}>
                {loading ? 'Güncelleniyor...' : 'Değişiklikleri Kaydet'}
              </Button>
            </DialogActions>
          </form>
        </Dialog>

        {/* Delete Confirmation Dialog */}
        <Dialog open={showDeleteConfirm} onClose={() => setShowDeleteConfirm(false)}>
          <DialogTitle>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
              <Avatar sx={{ bgcolor: 'error.main' }}>
                <DeleteIcon />
              </Avatar>
              <Typography variant="h6">Müşteriyi Sil</Typography>
            </Box>
          </DialogTitle>
          <DialogContent>
            <Typography>
              <strong>{customerToDelete?.customerName || customerToDelete?.username}</strong> adlı müşteriyi silmek istediğinizden emin misiniz?
            </Typography>
            <Alert severity="warning" sx={{ mt: 2 }}>
              Bu işlem geri alınamaz!
            </Alert>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setShowDeleteConfirm(false)}>
              İptal
            </Button>
            <Button onClick={handleDeleteCustomer} color="error" variant="contained" disabled={loading}>
              {loading ? 'Siliniyor...' : 'Evet, Sil'}
            </Button>
          </DialogActions>
        </Dialog>
      </Container>
    </Box>
  );
}

export default AdminDashboard; 