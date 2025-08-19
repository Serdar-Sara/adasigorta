
import { useState, useEffect } from 'react';
import axios from 'axios';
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
  Avatar,
  Divider,
  Stack,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  FormGroup,
  FormControlLabel,
  Checkbox,
  TextareaAutosize,
  List,
  ListItem,
  ListItemText,
  Switch,
  Tooltip
} from '@mui/material';
import {
  Person as PersonIcon,
  Phone as PhoneIcon,
  LocationOn as LocationIcon,
  Badge as BadgeIcon,
  Add as AddIcon,
  Edit as EditIcon,
  Save as SaveIcon,
  Cancel as CancelIcon,
  Delete as DeleteIcon,
  Payment as PaymentIcon,
  Description as DescriptionIcon,
  Dashboard as DashboardIcon,
  Check as CheckIcon,
  Close as CloseIcon,
  Report as ReportIcon,
  Assignment as AssignmentIcon,
  CreditCard as CreditCardIcon,
  Info as InfoIcon,
  Visibility as VisibilityIcon,
  AttachFile as AttachFileIcon,
  CloudUpload as CloudUploadIcon,
  Download as DownloadIcon
} from '@mui/icons-material';

// Configurable API base URL (defaults to backend on 8080)
const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:8080';

function CustomerDashboard() {
  const [customerInfo, setCustomerInfo] = useState(null);
  const [policies, setPolicies] = useState([]);
  const [claims, setClaims] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [isEditing, setIsEditing] = useState(false);
  const [editForm, setEditForm] = useState({});
  const [showPolicyForm, setShowPolicyForm] = useState(false);
  const [showClaimForm, setShowClaimForm] = useState(false);
  const [selectedPolicy, setSelectedPolicy] = useState(null);
  const [claimFiles, setClaimFiles] = useState([]);
  // Customer claim files dialog state
  const [showClaimFilesDialog, setShowClaimFilesDialog] = useState(false);
  const [selectedClaimForFiles, setSelectedClaimForFiles] = useState(null);
  const [claimFilesList, setClaimFilesList] = useState([]);
  const [uploadingFiles, setUploadingFiles] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [policyDetail, setPolicyDetail] = useState(null);
  const [showPolicyDetail, setShowPolicyDetail] = useState(false);
  const [savedCards, setSavedCards] = useState([]);
  const [showCardDialog, setShowCardDialog] = useState(false);
  const [selectedCard, setSelectedCard] = useState(null);
  const [policyForm, setPolicyForm] = useState({
    type: 'TRAFFIC',
    startDate: '',
    endDate: '',
    premium: ''
  });
  const [availableCoverages, setAvailableCoverages] = useState([]);
  const [selectedCoverageIds, setSelectedCoverageIds] = useState([]);
  const [cardForm, setCardForm] = useState({
    cardNumber: '',
    cardHolderName: '',
    expiryMonth: '',
    expiryYear: '',
    cvv: '',
    saveCard: true
  });
  const [useSavedCard, setUseSavedCard] = useState(false);
  const [selectedSavedCardId, setSelectedSavedCardId] = useState('');
  const [showAddCardDialog, setShowAddCardDialog] = useState(false);
  const [addCardForm, setAddCardForm] = useState({ cardHolderName: '', cardNumber: '', expiryMonth: '', expiryYear: '', cvv: '' });
  const [claimForm, setClaimForm] = useState({
    description: ''
  });
  const [showEditCardDialog, setShowEditCardDialog] = useState(false);
  const [editCardForm, setEditCardForm] = useState({ id: null, cardHolderName: '', cardNumber: '', expiryMonth: '', expiryYear: '', isDefault: false });
  // Policy detail card update state
  const [detailUseSavedCard, setDetailUseSavedCard] = useState(true);
  const [detailSelectedSavedCardId, setDetailSelectedSavedCardId] = useState('');
  const [detailCardForm, setDetailCardForm] = useState({ cardHolderName: '', cardNumber: '', expiryMonth: '', expiryYear: '', cvv: '' });

  const fetchCoverages = async (type) => {
    try {
      const token = localStorage.getItem('token');
      const res = await axios.get(`${API_BASE}/api/coverages`, {
        params: { type },
        headers: { 'Authorization': `Bearer ${token}` }
      });
      setAvailableCoverages(res.data || []);
    } catch (e) {
      console.error('Teminatlar yüklenemedi', e);
      setAvailableCoverages([]);
    }
  };

  const handleCustomerViewFile = async (fileItem) => {
    const urlPath = fileItem.viewUrl || '';
    try {
      if (urlPath.includes('/presign-view-url')) {
        const token = localStorage.getItem('token');
        const res = await axios.get(`${API_BASE}${urlPath}`,{ headers: { 'Authorization': `Bearer ${token}` }});
        const presigned = res.data?.url;
        if (presigned) {
          window.open(presigned, '_blank', 'noopener');
          return;
        }
        setError('Ön imzalı URL alınamadı');
      } else {
        window.open(`${API_BASE}${urlPath}`, '_blank', 'noopener');
      }
    } catch (e) {
      console.error('Görüntüleme hatası', e);
      setError('Dosya görüntülenemedi');
    }
  };

  const handleCustomerDeleteFile = async (fileId) => {
    if (!selectedClaimForFiles) return;
    try {
      // Optimistic UI update
      setClaimFilesList(prev => prev.filter(f => String(f.id) !== String(fileId)));
      const token = localStorage.getItem('token');
      await axios.delete(`${API_BASE}/api/claims/${selectedClaimForFiles.id}/files/${fileId}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      setSuccessMessage('Dosya silindi');
      await fetchClaimFilesList(selectedClaimForFiles.id);
    } catch (e) {
      console.error('Silme hatası', e);
      const status = e?.response?.status;
      if (status === 409) {
        const msg = e?.response?.data?.message || 'En az bir dosya kalmalı';
        setError(msg);
      } else if (status === 400) {
        const msg = e?.response?.data?.message || 'Geçersiz istek';
        setError(msg);
      } else {
        setError('Dosya silinemedi');
      }
      // Re-sync list on failure
      if (selectedClaimForFiles?.id) {
        try { await fetchClaimFilesList(selectedClaimForFiles.id); } catch (_) {}
      }
    }
  };

  // =================== Claim Files (Customer) ===================
  const openClaimFilesDialog = async (claim) => {
    try {
      setSelectedClaimForFiles(claim);
      setShowClaimFilesDialog(true);
      await fetchClaimFilesList(claim.id);
    } catch (e) {
      console.error('Dosyalar yüklenemedi', e);
      setError('Dosyalar getirilirken hata oluştu');
    }
  };

  const closeClaimFilesDialog = () => {
    setShowClaimFilesDialog(false);
    setSelectedClaimForFiles(null);
    setClaimFilesList([]);
    setUploadingFiles([]);
    setUploading(false);
  };

  const fetchClaimFilesList = async (claimId) => {
    try {
      const token = localStorage.getItem('token');
      const res = await axios.get(`${API_BASE}/api/claims/${claimId}/files`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      setClaimFilesList(res.data || []);
    } catch (e) {
      console.error('Dosya listesi alınamadı', e);
      setClaimFilesList([]);
    }
  };

  const handleCustomerUploadFilesChange = (e) => {
    const files = Array.from(e.target.files || []);
    // simple validation using existing constants
    const MAX_SIZE = 10 * 1024 * 1024;
    const ok = files.every(f => (
      (f.type && ALLOWED_CLAIM_MIME.has(f.type)) || ALLOWED_CLAIM_EXT.some(ext => f.name.toLowerCase().endsWith(ext))
    ) && f.size <= MAX_SIZE);
    if (!ok) {
      setError('Sadece JPG/PNG/PDF ve maksimum 10MB dosyalar yüklenebilir');
      return;
    }
    setUploadingFiles(files);
  };

  const handleCustomerUploadToClaim = async () => {
    if (!selectedClaimForFiles || uploadingFiles.length === 0) {
      setError('Lütfen yüklenecek dosyaları seçin');
      return;
    }
    try {
      setUploading(true);
      setError('');
      const token = localStorage.getItem('token');
      const form = new FormData();
      uploadingFiles.forEach(f => form.append('files', f));
      await axios.post(`${API_BASE}/api/claims/${selectedClaimForFiles.id}/upload`, form, {
        headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'multipart/form-data' }
      });
      setSuccessMessage('Dosyalar yüklendi');
      setUploadingFiles([]);
      await fetchClaimFilesList(selectedClaimForFiles.id);
    } catch (e) {
      console.error('Dosya yükleme hatası', e);
      setError('Dosyalar yüklenemedi');
    } finally {
      setUploading(false);
    }
  };

  const handleCustomerDownloadFile = async (fileItem) => {
    try {
      const token = localStorage.getItem('token');
      const res = await axios.get(`${API_BASE}${fileItem.downloadUrl}`, {
        responseType: 'blob',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const blob = new Blob([res.data], { type: fileItem.contentType || 'application/octet-stream' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = fileItem.originalFilename || 'dosya';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (e) {
      console.error('İndirme hatası', e);
      setError('Dosya indirilemedi');
    }
  };

  // Add new saved card (standalone)
  const openAddCardDialog = () => {
    setAddCardForm({ cardHolderName: '', cardNumber: '', expiryMonth: '', expiryYear: '', cvv: '' });
    setShowAddCardDialog(true);
  };

  const closeAddCardDialog = () => {
    setShowAddCardDialog(false);
  };

  const handleAddCardFormChange = (e) => {
    const { name, value } = e.target;
    let v = value;
    if (name === 'cardNumber') v = value.replace(/\D/g, '').slice(0, 19);
    if (name === 'expiryMonth') v = value.replace(/\D/g, '').slice(0, 2);
    if (name === 'expiryYear') v = value.replace(/\D/g, '').slice(0, 2);
    if (name === 'cvv') v = value.replace(/\D/g, '').slice(0, 4);
    setAddCardForm(prev => ({ ...prev, [name]: v }));
  };

  const handleAddCardSubmit = async () => {
    // Frontend validation to prevent backend ConstraintViolation
    const numOk = /^\d{12,19}$/.test(addCardForm.cardNumber || '');
    const monthOk = /^\d{2}$/.test(addCardForm.expiryMonth || '') && Number(addCardForm.expiryMonth) >= 1 && Number(addCardForm.expiryMonth) <= 12;
    const yearOk = /^\d{2}$/.test(addCardForm.expiryYear || '');
    const cvvOk = /^\d{3,4}$/.test(addCardForm.cvv || '');
    if (!numOk) { setError('Kart numarası 12-19 hane ve sadece rakam olmalıdır'); return; }
    if (!monthOk) { setError('Son kullanma ayı 01-12 arasında ve 2 hane olmalıdır'); return; }
    if (!yearOk) { setError('Son kullanma yılı 2 hane olmalıdır'); return; }
    if (!cvvOk) { setError('CVV 3-4 hane olmalıdır'); return; }

    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      await axios.post(`${API_BASE}/api/cards`, addCardForm, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      setShowAddCardDialog(false);
      await fetchSavedCards();
      setSuccessMessage('Kart başarıyla eklendi');
    } catch (e) {
      console.error('Kart eklenemedi', e);
      setError('Kart eklenirken hata oluştu');
    } finally {
      setLoading(false);
    }
  };

  const fetchSavedCards = async () => {
    try {
      const token = localStorage.getItem('token');
      const res = await axios.get(`${API_BASE}/api/cards`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      setSavedCards(Array.isArray(res.data) ? res.data : []);
    } catch (e) {
      console.error('Kayıtlı kartlar yüklenemedi', e);
      setSavedCards([]);
    }
  };

  const handleViewCard = (card) => {
    setSelectedCard(card);
    setShowCardDialog(true);
  };

  const handleCloseCardDialog = () => {
    setShowCardDialog(false);
    setSelectedCard(null);
  };

  const handleDeleteCard = async (cardId) => {
    if (!window.confirm('Bu kartı silmek istediğinizden emin misiniz?')) return;
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      await axios.delete(`${API_BASE}/api/cards/${cardId}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      await fetchSavedCards();
      setSuccessMessage('Kart başarıyla silindi');
    } catch (e) {
      console.error('Kart silinirken hata', e);
      setError('Kart silinirken hata oluştu');
    } finally {
      setLoading(false);
    }
  };

  const openPolicyDetail = async (policyId) => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      const res = await axios.get(`${API_BASE}/api/policies/${policyId}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      setPolicyDetail(res.data);
      setShowPolicyDetail(true);
      // Prepare default detail form
      setDetailUseSavedCard(true);
      setDetailSelectedSavedCardId('');
      setDetailCardForm({ cardHolderName: '', cardNumber: '', expiryMonth: '', expiryYear: '', cvv: '' });
      // ensure saved cards available
      if (!savedCards || savedCards.length === 0) {
        await fetchSavedCards();
      }
    } catch (e) {
      console.error('Poliçe detayı alınamadı', e);
      setError('Poliçe detayı alınamadı');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCustomerInfo();
    fetchPolicies();
    fetchSavedCards();
  }, []);

  // Hasar başvurularını her 30 saniyede bir yenile
  useEffect(() => {
    const interval = setInterval(() => {
      if (customerInfo?.id) {
        fetchClaims();
      }
    }, 30000); // 30 saniye

    return () => clearInterval(interval);
  }, [customerInfo?.id]);

  // Customer bilgisi yüklendiğinde hasar başvurularını yenile
  useEffect(() => {
    if (customerInfo?.id) {
      fetchClaims();
    }
  }, [customerInfo?.id]);

  // Clear success message after 3 seconds
  useEffect(() => {
    if (successMessage) {
      const timer = setTimeout(() => {
        setSuccessMessage('');
      }, 3000);
      return () => clearTimeout(timer);
    }
  }, [successMessage]);

  const fetchCustomerInfo = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      const response = await axios.get(`${API_BASE}/api/customer/me`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      setCustomerInfo(response.data);
      setEditForm({
        name: response.data.name || '',
        phone: response.data.phone || '',
        address: response.data.address || '',
        nationalId: response.data.nationalId || ''
      });
    } catch (error) {
      setError('Müşteri bilgileri yüklenirken hata oluştu');
      console.error('Error fetching customer info:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchPolicies = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(`${API_BASE}/api/policies/me`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      setPolicies(response.data);
    } catch (error) {
      console.error('Error fetching policies:', error);
    }
  };

  const fetchClaims = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(`${API_BASE}/api/claims/customer/${customerInfo?.id}`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      setClaims(response.data);
    } catch (error) {
      console.error('Error fetching claims:', error);
    }
  };

  const handleEdit = () => setIsEditing(true);

  const handleCancel = () => {
    setIsEditing(false);
    setEditForm({
      name: customerInfo.name || '',
      phone: customerInfo.phone || '',
      address: customerInfo.address || '',
      nationalId: customerInfo.nationalId || ''
    });
  };

  const handleSave = async () => {
    try {
      setLoading(true);

      // Frontend validation
      if (editForm.name && editForm.name.length > 15) {
        setError('İsim en fazla 15 karakter olmalıdır');
        setLoading(false);
        return;
      }
      if (!/^\d{10}$/.test(editForm.phone || '')) {
        setError('Telefon 10 haneli ve sadece sayı olmalıdır');
        setLoading(false);
        return;
      }
      if (!/^\d{11}$/.test(editForm.nationalId || '')) {
        setError('TC Kimlik No 11 haneli ve sadece sayı olmalıdır');
        setLoading(false);
        return;
      }

      const token = localStorage.getItem('token');
      await axios.post(`${API_BASE}/api/customer`, editForm, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      await fetchCustomerInfo();
      setIsEditing(false);
      setSuccessMessage('Bilgiler başarıyla güncellendi!');
    } catch (error) {
      setError('Bilgiler güncellenirken hata oluştu');
      console.error('Error updating customer info:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    let v = value;
    if (name === 'name') {
      v = value.slice(0, 15);
    } else if (name === 'phone') {
      v = value.replace(/\D/g, '').slice(0, 10);
    } else if (name === 'nationalId') {
      v = value.replace(/\D/g, '').slice(0, 11);
    }
    setEditForm(prev => ({ ...prev, [name]: v }));
  };

  const handlePolicyFormChange = (e) => {
    const { name, value } = e.target;
    setPolicyForm(prev => ({ ...prev, [name]: value }));
  };

  // Coverage checkbox toggle
  const handleToggleCoverage = (coverageId) => {
    setSelectedCoverageIds((prev) =>
      prev.includes(coverageId) ? prev.filter(id => id !== coverageId) : [...prev, coverageId]
    );
  };

  const handleCardFormChange = (e) => {
    const { name, value, type, checked } = e.target;
    let v = type === 'checkbox' ? checked : value;
    if (type !== 'checkbox') {
      if (name === 'cardNumber') v = value.replace(/\D/g, '').slice(0, 19);
      if (name === 'expiryMonth') v = value.replace(/\D/g, '').slice(0, 2);
      if (name === 'expiryYear') v = value.replace(/\D/g, '').slice(0, 2);
      if (name === 'cvv') v = value.replace(/\D/g, '').slice(0, 4);
    }
    setCardForm(prev => ({ ...prev, [name]: v }));
  };

  // Toggle using a saved card
  const handleUseSavedCardToggle = (e) => {
    const checked = e.target.checked;
    setUseSavedCard(checked);
    if (!checked) {
      // clear selection and re-enable manual entry
      setSelectedSavedCardId('');
      setCardForm({ cardNumber: '', cardHolderName: '', expiryMonth: '', expiryYear: '', cvv: '', saveCard: true });
    } else {
      // when enabling, do not save card again
      setCardForm(prev => ({ ...prev, saveCard: false }));
    }
  };

  // When selecting a saved card, prefill the form and disable manual inputs
  const handleSelectSavedCardChange = (e) => {
    const val = e.target.value;
    setSelectedSavedCardId(val);
    const chosen = savedCards.find(c => String(c.id) === String(val));
    if (chosen) {
      setCardForm({
        cardNumber: chosen.cardNumber || '',
        cardHolderName: chosen.cardHolderName || '',
        expiryMonth: chosen.expiryMonth || '',
        expiryYear: chosen.expiryYear || '',
        cvv: '', // CVV typically not stored; ask user to enter if required
        saveCard: false
      });
    }
  };

  const handleClaimFormChange = (e) => {
    const { name, value } = e.target;
    setClaimForm(prev => ({ ...prev, [name]: value }));
  };

  // Load coverages when dialog opens
  useEffect(() => {
    if (showPolicyForm) {
      fetchCoverages(policyForm.type);
    }
  }, [showPolicyForm]);

  // Reset card selection state when dialog opens
  useEffect(() => {
    if (showPolicyForm) {
      setUseSavedCard(false);
      setSelectedSavedCardId('');
      setCardForm({ cardNumber: '', cardHolderName: '', expiryMonth: '', expiryYear: '', cvv: '', saveCard: true });
    }
  }, [showPolicyForm]);

  // When policy type changes, clear selected coverages and refetch
  useEffect(() => {
    if (showPolicyForm) {
      setSelectedCoverageIds([]);
      fetchCoverages(policyForm.type);
    }
  }, [policyForm.type]);

  // Auto-calculate premium from selected coverages' basePremium
  useEffect(() => {
    if (!showPolicyForm) return;
    const sum = availableCoverages
      .filter(c => selectedCoverageIds.includes(c.id))
      .reduce((acc, c) => {
        // basePremium might come as number or string
        const val = typeof c.basePremium === 'number' ? c.basePremium : parseFloat(c.basePremium);
        return acc + (isNaN(val) ? 0 : val);
      }, 0);
    setPolicyForm(prev => ({ ...prev, premium: sum ? sum.toFixed(2) : '' }));
  }, [selectedCoverageIds, availableCoverages, showPolicyForm]);

  const handleCreatePolicy = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      // Validate card only if manually entered and will be saved
      if (!useSavedCard && cardForm.saveCard) {
        const numOk = /^\d{12,19}$/.test(cardForm.cardNumber || '');
        const monthOk = /^\d{2}$/.test(cardForm.expiryMonth || '') && Number(cardForm.expiryMonth) >= 1 && Number(cardForm.expiryMonth) <= 12;
        const yearOk = /^\d{2}$/.test(cardForm.expiryYear || '');
        const cvvOk = /^\d{3,4}$/.test(cardForm.cvv || '');
        if (!numOk) { setError('Kart numarası 12-19 hane ve sadece rakam olmalıdır'); setLoading(false); return; }
        if (!monthOk) { setError('Son kullanma ayı 01-12 arasında ve 2 hane olmalıdır'); setLoading(false); return; }
        if (!yearOk) { setError('Son kullanma yılı 2 hane olmalıdır'); setLoading(false); return; }
        if (!cvvOk) { setError('CVV 3-4 hane olmalıdır'); setLoading(false); return; }
      }
      // Derive card info: if a saved card is selected, use it; otherwise use manual form
      const chosenSaved = useSavedCard ? savedCards.find(c => String(c.id) === String(selectedSavedCardId)) : null;
      const payload = {
        ...policyForm,
        coverageIds: selectedCoverageIds,
        cardNumber: (chosenSaved ? chosenSaved.cardNumber : cardForm.cardNumber) || undefined,
        cardHolderName: (chosenSaved ? chosenSaved.cardHolderName : cardForm.cardHolderName) || undefined,
        expiryMonth: (chosenSaved ? chosenSaved.expiryMonth : cardForm.expiryMonth) || undefined,
        expiryYear: (chosenSaved ? chosenSaved.expiryYear : cardForm.expiryYear) || undefined,
        cvv: cardForm.cvv || undefined,
        // only allow saving when not using a saved card
        saveCard: !useSavedCard && !!cardForm.saveCard
      };
      await axios.post(`${API_BASE}/api/policies`, payload, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      setShowPolicyForm(false);
      setPolicyForm({
        type: 'TRAFFIC',
        startDate: '',
        endDate: '',
        premium: ''
      });
      setSelectedCoverageIds([]);
      setCardForm({ cardNumber: '', cardHolderName: '', expiryMonth: '', expiryYear: '', cvv: '', saveCard: true });
      await fetchPolicies();
      await fetchSavedCards();
      setSuccessMessage('Poliçe başarıyla oluşturuldu!');
    } catch (error) {
      setError('Poliçe oluşturulurken hata oluştu');
      console.error('Error creating policy:', error);
    } finally {
      setLoading(false);
    }
  };

  // Allowed file types for claim evidence
  const ALLOWED_CLAIM_MIME = new Set(['image/jpeg', 'image/png', 'application/pdf']);
  const ALLOWED_CLAIM_EXT = ['.jpg', '.jpeg', '.png', '.pdf'];

  const handleClaimFilesChange = (e) => {
    const files = Array.from(e.target.files || []);
    // accumulate selections; de-duplicate by name+size+lastModified
    setClaimFiles(prev => {
      const combined = [...prev, ...files];
      const seen = new Set();
      const deduped = [];
      for (const f of combined) {
        const key = `${f.name}|${f.size}|${f.lastModified}`;
        if (!seen.has(key)) { seen.add(key); deduped.push(f); }
      }
      return deduped;
    });
    // reset input value so same file selection can be re-selected if needed
    e.target.value = '';
  };

  const handleRemoveSelectedClaimFile = (index) => {
    setClaimFiles(prev => prev.filter((_, i) => i !== index));
  };

  const handleClearSelectedClaimFiles = () => {
    setClaimFiles([]);
  };

  const handleCreateClaim = async () => {
    try {
      // Frontend validation: at least one file and all valid types
      if (!claimFiles || claimFiles.length === 0) {
        setError('En az 1 dosya yüklemelisiniz (JPG, PNG veya PDF).');
        return;
      }
      for (const f of claimFiles) {
        const name = (f.name || '').toLowerCase();
        const extOk = ALLOWED_CLAIM_EXT.some(ext => name.endsWith(ext));
        const mimeOk = f.type && ALLOWED_CLAIM_MIME.has(f.type);
        if (!(extOk || mimeOk)) {
          setError('Sadece JPG, PNG veya PDF dosyalarına izin verilir.');
          return;
        }
      }

      setLoading(true);
      const token = localStorage.getItem('token');
      const formData = new FormData();
      formData.append('policyId', selectedPolicy.id);
      formData.append('description', claimForm.description || '');
      claimFiles.forEach(file => formData.append('files', file));

      await axios.post(`${API_BASE}/api/claims`, formData, {
        headers: {
          'Authorization': `Bearer ${token}`
          // Do NOT set Content-Type; the browser will set multipart boundary
        }
      });
      setShowClaimForm(false);
      setClaimForm({
        description: ''
      });
      setClaimFiles([]);
      setSelectedPolicy(null);
      await fetchClaims(); // Hemen yenile
      setSuccessMessage('Hasar başvurusu başarıyla oluşturuldu!');
    } catch (error) {
      setError('Hasar başvurusu oluşturulurken hata oluştu');
      console.error('Error creating claim:', error);
    } finally {
      setLoading(false);
    }
  };

  const handlePayment = async (policyId) => {
    try {
      setLoading(true);
      
      const token = localStorage.getItem('token');
      const response = await axios.post(`${API_BASE}/api/policies/${policyId}/pay`, {}, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      setSuccessMessage('Ödeme başarıyla yapıldı!');
      await fetchPolicies();
      
    } catch (error) {
      console.error('Ödeme hatası:', error);
      setError('Ödeme yapılırken hata oluştu: ' + (error.response?.data || error.message));
    } finally {
      setLoading(false);
    }
  };

  const handleDeletePolicy = async (policyId) => {
    if (!window.confirm('Bu poliçeyi silmek istediğinizden emin misiniz?')) {
      return;
    }

    try {
      setLoading(true);

      const token = localStorage.getItem('token');

      // Delete on backend
      await axios.delete(`${API_BASE}/api/policies/${policyId}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      // Optimistic UI update
      setPolicies(prev => prev.filter(p => String(p.id) !== String(policyId)));
      setClaims(prev => prev.filter(c => String(c?.policyId ?? c?.policy?.id ?? '') !== String(policyId)));

      setSuccessMessage('Poliçe başarıyla silindi!');

      // Refresh policies and claims in background to stay consistent
      await Promise.all([
        fetchPolicies(),
        fetchClaims()
      ]);
    } catch (error) {
      console.error('Policy silme hatası:', error);
      setError('Poliçe silinirken hata oluştu: ' + (error.response?.data || error.message));
    } finally {
      setLoading(false);
    }
  };

  const openClaimForm = (policy) => {
    setSelectedPolicy(policy);
    setClaimForm({
      description: ''
    });
    setClaimFiles([]);
    setShowClaimForm(true);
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

  // Edit existing saved card
  const handleOpenEditCard = (card) => {
    setEditCardForm({
      id: card.id,
      cardHolderName: card.cardHolderName || '',
      cardNumber: card.cardNumber || '',
      expiryMonth: card.expiryMonth || '',
      expiryYear: card.expiryYear || '',
      isDefault: !!(card.isDefault || card.default)
    });
    setShowEditCardDialog(true);
  };

  const handleEditCardFormChange = (e) => {
    const { name, value, type, checked } = e.target;
    let v = type === 'checkbox' ? checked : value;
    if (type !== 'checkbox') {
      if (name === 'cardNumber') v = value.replace(/\D/g, '').slice(0, 19);
      if (name === 'expiryMonth') v = value.replace(/\D/g, '').slice(0, 2);
      if (name === 'expiryYear') v = value.replace(/\D/g, '').slice(0, 2);
    }
    setEditCardForm(prev => ({ ...prev, [name]: v }));
  };

  const handleCloseEditCardDialog = () => {
    setShowEditCardDialog(false);
  };

  const handleUpdateCardSubmit = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      const { id, cardHolderName, cardNumber, expiryMonth, expiryYear, isDefault } = editCardForm;
      await axios.put(`${API_BASE}/api/cards/${id}`, { cardHolderName, cardNumber, expiryMonth, expiryYear, isDefault }, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      setShowEditCardDialog(false);
      await fetchSavedCards();
      setSuccessMessage('Kart bilgileri güncellendi');
    } catch (e) {
      console.error('Kart güncellenemedi', e);
      setError('Kart güncellenirken hata oluştu');
    } finally {
      setLoading(false);
    }
  };

  // Handlers for policy detail card update
  const handleDetailToggleUseSavedCard = (e) => {
    const checked = e.target.checked;
    setDetailUseSavedCard(checked);
    if (checked) {
      // clear manual fields
      setDetailCardForm({ cardHolderName: '', cardNumber: '', expiryMonth: '', expiryYear: '', cvv: '' });
    }
  };

  const handleDetailSelectSavedCardChange = (e) => {
    setDetailSelectedSavedCardId(e.target.value);
  };

  const handleDetailCardChange = (e) => {
    const { name, value } = e.target;
    let v = value;
    if (name === 'cardNumber') v = value.replace(/\D/g, '').slice(0, 19);
    if (name === 'expiryMonth') v = value.replace(/\D/g, '').slice(0, 2);
    if (name === 'expiryYear') v = value.replace(/\D/g, '').slice(0, 2);
    if (name === 'cvv') v = value.replace(/\D/g, '').slice(0, 4);
    setDetailCardForm(prev => ({ ...prev, [name]: v }));
  };

  const handleUpdatePolicyCard = async () => {
    if (!policyDetail) return;
    // Validate manual entry if not using saved card
    if (!detailUseSavedCard) {
      const numOk = /^\d{12,19}$/.test(detailCardForm.cardNumber || '');
      const monthOk = /^\d{2}$/.test(detailCardForm.expiryMonth || '') && Number(detailCardForm.expiryMonth) >= 1 && Number(detailCardForm.expiryMonth) <= 12;
      const yearOk = /^\d{2}$/.test(detailCardForm.expiryYear || '');
      if (!numOk) { setError('Kart numarası 12-19 hane ve sadece rakam olmalıdır'); return; }
      if (!monthOk) { setError('Son kullanma ayı 01-12 arasında ve 2 hane olmalıdır'); return; }
      if (!yearOk) { setError('Son kullanma yılı 2 hane olmalıdır'); return; }
    } else {
      if (!detailSelectedSavedCardId) { setError('Lütfen bir kayıtlı kart seçin'); return; }
    }

    try {
      setLoading(true);
      setError('');
      const token = localStorage.getItem('token');
      const body = detailUseSavedCard
        ? { savedCardId: Number(detailSelectedSavedCardId) }
        : {
            cardNumber: detailCardForm.cardNumber,
            cardHolderName: detailCardForm.cardHolderName,
            expiryMonth: detailCardForm.expiryMonth,
            expiryYear: detailCardForm.expiryYear,
          };
      await axios.put(`${API_BASE}/api/policies/${policyDetail.id}/card`, body, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      // refresh detail
      await openPolicyDetail(policyDetail.id);
      setSuccessMessage('Kart bilgisi güncellendi');
    } catch (e) {
      console.error('Kart güncellenemedi', e);
      setError('Kart güncellenirken hata oluştu');
    } finally {
      setLoading(false);
    }
  };

  if (loading && !customerInfo) {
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
        <Container maxWidth="lg">
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', py: 2 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
              <Avatar sx={{ bgcolor: 'primary.main' }}>
                <PersonIcon />
              </Avatar>
              <Typography variant="h5" fontWeight="bold">
                Müşteri Paneli
              </Typography>
            </Box>
            <Typography variant="body2" color="text.secondary">
              Hoş geldiniz!
            </Typography>
          </Box>
        </Container>
      </Box>

      <Container maxWidth="lg" sx={{ py: 4 }}>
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

          {/* Card Detail Dialog */}
          <Dialog open={showCardDialog} onClose={handleCloseCardDialog} fullWidth maxWidth="xs">
            <DialogTitle>Kart Detayı</DialogTitle>
            <DialogContent dividers>
              {selectedCard && (
                <Stack spacing={1.5}>
                  <Typography variant="subtitle1" fontWeight="bold">
                    {selectedCard.cardHolderName || 'Kart Sahibi'}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Kart Numarası: **** **** **** {String(selectedCard.cardNumber).slice(-4)}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Son Kullanma: {selectedCard.expiryMonth}/{selectedCard.expiryYear}
                  </Typography>
                  {selectedCard.isDefault && (
                    <Chip label="Varsayılan" color="primary" size="small" sx={{ width: 'fit-content' }} />
                  )}
                </Stack>
              )}
            </DialogContent>
            <DialogActions>
              <Button onClick={handleCloseCardDialog}>Kapat</Button>
            </DialogActions>
          </Dialog>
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
                    <PaymentIcon />
                  </Avatar>
                  <Box>
                    <Typography variant="h4" fontWeight="bold">
                      {policies.filter(p => (p.isPaid === true || p.paid === true)).length}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      Ödenmiş Poliçe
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
                  <Avatar sx={{ bgcolor: 'info.main' }}>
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

        {/* Customer Information */}
        <Card sx={{ mb: 4 }}>
          <CardContent>
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 3 }}>
              <Typography variant="h6" fontWeight="bold">
                Kişisel Bilgiler
              </Typography>
              {!isEditing ? (
                <Button
                  variant="contained"
                  startIcon={<EditIcon />}
                  onClick={handleEdit}
                  size="small"
                >
                  Düzenle
                </Button>
              ) : (
                <Stack direction="row" spacing={1}>
                  <Button
                    variant="contained"
                    color="success"
                    startIcon={<SaveIcon />}
                    onClick={handleSave}
                    disabled={loading}
                    size="small"
                  >
                    {loading ? 'Kaydediliyor...' : 'Kaydet'}
                  </Button>
                  <Button
                    variant="outlined"
                    startIcon={<CancelIcon />}
                    onClick={handleCancel}
                    size="small"
                  >
                    İptal
                  </Button>
                </Stack>
              )}
            </Box>

            {customerInfo && (
              <Grid container spacing={3}>
                <Grid item xs={12} md={6}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                    <PersonIcon color="primary" />
                    <Box sx={{ flexGrow: 1 }}>
                      <Typography variant="body2" color="text.secondary">
                        Ad Soyad
                      </Typography>
                      {isEditing ? (
                        <TextField
                          fullWidth
                          name="name"
                          value={editForm.name}
                          onChange={handleInputChange}
                          size="small"
                          inputProps={{ maxLength: 15 }}
                        />
                      ) : (
                        <Typography variant="body1" fontWeight="medium">
                          {customerInfo.name || 'Belirtilmemiş'}
                        </Typography>
                      )}
                    </Box>
                  </Box>
                </Grid>

                <Grid item xs={12} md={6}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                    <PhoneIcon color="action" />
                    <Box sx={{ flexGrow: 1 }}>
                      <Typography variant="body2" color="text.secondary">
                        Telefon
                      </Typography>
                      {isEditing ? (
                        <TextField
                          fullWidth
                          name="phone"
                          value={editForm.phone}
                          onChange={handleInputChange}
                          size="small"
                          inputProps={{ maxLength: 10, inputMode: 'numeric', pattern: '[0-9]*' }}
                        />
                      ) : (
                        <Typography variant="body1" fontWeight="medium">
                          {customerInfo.phone || 'Belirtilmemiş'}
                        </Typography>
                      )}
                    </Box>
                  </Box>
                </Grid>

                <Grid item xs={12} md={6}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                    <BadgeIcon color="action" />
                    <Box sx={{ flexGrow: 1 }}>
                      <Typography variant="body2" color="text.secondary">
                        TC Kimlik
                      </Typography>
                      {isEditing ? (
                        <TextField
                          fullWidth
                          name="nationalId"
                          value={editForm.nationalId}
                          onChange={handleInputChange}
                          inputProps={{ maxLength: 11, inputMode: 'numeric', pattern: '[0-9]*' }}
                          size="small"
                        />
                      ) : (
                        <Typography variant="body1" fontWeight="medium">
                          {customerInfo.nationalId || 'Belirtilmemiş'}
                        </Typography>
                      )}
                    </Box>
                  </Box>
                </Grid>

                <Grid item xs={12}>
                  <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 2 }}>
                    <LocationIcon color="action" sx={{ mt: 1 }} />
                    <Box sx={{ flexGrow: 1 }}>
                      <Typography variant="body2" color="text.secondary">
                        Adres
                      </Typography>
                      {isEditing ? (
                        <TextField
                          fullWidth
                          name="address"
                          value={editForm.address}
                          onChange={handleInputChange}
                          multiline
                          rows={2}
                          size="small"
                        />
                      ) : (
                        <Typography variant="body1" fontWeight="medium">
                          {customerInfo.address || 'Belirtilmemiş'}
                        </Typography>
                      )}
                    </Box>
                  </Box>
                </Grid>
              </Grid>
            )}
          </CardContent>
        </Card>

        {/* Add Saved Card Dialog */}
        <Dialog open={showAddCardDialog} onClose={closeAddCardDialog} maxWidth="xs" fullWidth>
          <DialogTitle>Yeni Kart Ekle</DialogTitle>
          <DialogContent>
            <Grid container spacing={2} sx={{ mt: 0.5 }}>
              <Grid item xs={12}>
                <TextField
                  fullWidth
                  label="Kart Üzerindeki İsim"
                  name="cardHolderName"
                  value={addCardForm.cardHolderName}
                  onChange={handleAddCardFormChange}
                />
              </Grid>
              <Grid item xs={12}>
                <TextField
                  fullWidth
                  label="Kart Numarası"
                  name="cardNumber"
                  value={addCardForm.cardNumber}
                  onChange={handleAddCardFormChange}
                  inputProps={{ inputMode: 'numeric', maxLength: 19, pattern: '[0-9]*' }}
                />
              </Grid>
              <Grid item xs={6}>
                <TextField
                  fullWidth
                  label="Ay (MM)"
                  name="expiryMonth"
                  value={addCardForm.expiryMonth}
                  onChange={handleAddCardFormChange}
                  inputProps={{ inputMode: 'numeric', maxLength: 2, pattern: '[0-9]*' }}
                />
              </Grid>
              <Grid item xs={6}>
                <TextField
                  fullWidth
                  label="Yıl (YY)"
                  name="expiryYear"
                  value={addCardForm.expiryYear}
                  onChange={handleAddCardFormChange}
                  inputProps={{ inputMode: 'numeric', maxLength: 2, pattern: '[0-9]*' }}
                />
              </Grid>
              <Grid item xs={12}>
                <TextField
                  fullWidth
                  label="CVV"
                  name="cvv"
                  value={addCardForm.cvv}
                  onChange={handleAddCardFormChange}
                  inputProps={{ inputMode: 'numeric', maxLength: 4, pattern: '[0-9]*' }}
                />
              </Grid>
            </Grid>
          </DialogContent>
          <DialogActions>
            <Button onClick={closeAddCardDialog}>İptal</Button>
            <Button variant="contained" onClick={handleAddCardSubmit} disabled={loading}>
              {loading ? 'Ekleniyor...' : 'Ekle'}
            </Button>
          </DialogActions>
        </Dialog>

        {/* Edit Saved Card Dialog */}
        <Dialog open={showEditCardDialog} onClose={handleCloseEditCardDialog} maxWidth="xs" fullWidth>
          <DialogTitle>Kartı Düzenle</DialogTitle>
          <DialogContent>
            <Grid container spacing={2} sx={{ mt: 0.5 }}>
              <Grid item xs={12}>
                <TextField
                  fullWidth
                  label="Kart Üzerindeki İsim"
                  name="cardHolderName"
                  value={editCardForm.cardHolderName}
                  onChange={handleEditCardFormChange}
                />
              </Grid>
              <Grid item xs={12}>
                <TextField
                  fullWidth
                  label="Kart Numarası"
                  name="cardNumber"
                  value={editCardForm.cardNumber}
                  onChange={handleEditCardFormChange}
                  inputProps={{ inputMode: 'numeric' }}
                />
              </Grid>
              <Grid item xs={6}>
                <TextField
                  fullWidth
                  label="Ay (MM)"
                  name="expiryMonth"
                  value={editCardForm.expiryMonth}
                  onChange={handleEditCardFormChange}
                  inputProps={{ inputMode: 'numeric', maxLength: 2 }}
                />
              </Grid>
              <Grid item xs={6}>
                <TextField
                  fullWidth
                  label="Yıl (YY)"
                  name="expiryYear"
                  value={editCardForm.expiryYear}
                  onChange={handleEditCardFormChange}
                  inputProps={{ inputMode: 'numeric', maxLength: 2 }}
                />
              </Grid>
           
            </Grid>
          </DialogContent>
          <DialogActions>
            <Button onClick={handleCloseEditCardDialog}>İptal</Button>
            <Button variant="contained" onClick={handleUpdateCardSubmit} disabled={loading || !editCardForm.id}>
              {loading ? 'Güncelleniyor...' : 'Güncelle'}
            </Button>
          </DialogActions>
        </Dialog>

        {/* Policies Section */}
        <Card sx={{ mb: 4 }}>
          <CardContent>
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 3 }}>
              <Typography variant="h6" fontWeight="bold">
                Sigorta Poliçeleri
              </Typography>
              <Button
                variant="contained"
                startIcon={<AddIcon />}
                onClick={() => setShowPolicyForm(true)}
                size="small"
              >
                Yeni Poliçe
              </Button>
            </Box>

            {policies.length === 0 ? (
              <Box sx={{ textAlign: 'center', py: 4 }}>
                <DescriptionIcon sx={{ fontSize: 48, color: 'text.secondary', mb: 2 }} />
                <Typography variant="h6" color="text.secondary">
                  Henüz poliçeniz bulunmuyor
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  İlk poliçenizi oluşturmak için "Yeni Poliçe" butonunu kullanın
                </Typography>
              </Box>
            ) : (
              <Grid container spacing={2}>
                {policies.map((policy) => (
                  <Grid item xs={12} key={policy.id}>
                    <Card variant="outlined">
                      <CardContent>
                        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
                          <Typography variant="h6" fontWeight="bold">
                            {policy.type}
                          </Typography>
                          <Chip
                            label={getStatusText(policy.status)}
                            color={getStatusColor(policy.status)}
                            size="small"
                          />
                        </Box>

                        <Grid container spacing={2} sx={{ mb: 2 }}>
                          <Grid item xs={6} sm={3}>
                            <Typography variant="body2" color="text.secondary">
                              Başlangıç
                            </Typography>
                            <Typography variant="body1" fontWeight="medium">
                              {new Date(policy.startDate).toLocaleDateString('tr-TR')}
                            </Typography>
                          </Grid>
                          <Grid item xs={6} sm={3}>
                            <Typography variant="body2" color="text.secondary">
                              Bitiş
                            </Typography>
                            <Typography variant="body1" fontWeight="medium">
                              {new Date(policy.endDate).toLocaleDateString('tr-TR')}
                            </Typography>
                          </Grid>
                          <Grid item xs={6} sm={3}>
                            <Typography variant="body2" color="text.secondary">
                              Prim
                            </Typography>
                            <Typography variant="body1" fontWeight="bold" color="primary">
                              ₺{policy.premium}
                            </Typography>
                          </Grid>
                          <Grid item xs={6} sm={3}>
                            <Typography variant="body2" color="text.secondary">
                              Ödeme
                            </Typography>
                            <Chip
                              label={(policy.isPaid === true || policy.paid === true) ? 'Yapıldı' : 'Yapılmadı'}
                              color={(policy.isPaid === true || policy.paid === true) ? 'success' : 'default'}
                              size="small"
                            />
                          </Grid>
                        </Grid>

                        <Stack direction="row" spacing={1}>
                          <Button
                            variant="outlined"
                            startIcon={<InfoIcon />}
                            onClick={() => openPolicyDetail(policy.id)}
                            size="small"
                          >
                            Detaylar
                          </Button>
                          {policy.status === 'APPROVED' && !(policy.isPaid === true || policy.paid === true) && (
                            <Button
                              variant="contained"
                              color="success"
                              startIcon={<PaymentIcon />}
                              onClick={() => handlePayment(policy.id)}
                              disabled={loading}
                              size="small"
                            >
                              Ödeme Yap
                            </Button>
                          )}
                          {policy.status === 'ACTIVE' && (
                            <Button
                              variant="contained"
                              color="warning"
                              startIcon={<ReportIcon />}
                              onClick={() => openClaimForm(policy)}
                              disabled={loading}
                              size="small"
                            >
                              Hasar Başvurusu
                            </Button>
                          )}
                          <Button
                            variant="outlined"
                            color="error"
                            startIcon={<DeleteIcon />}
                            onClick={() => handleDeletePolicy(policy.id)}
                            disabled={loading}
                            size="small"
                          >
                            Sil
                          </Button>
                        </Stack>
                      </CardContent>
                    </Card>
                  </Grid>
                ))}
              </Grid>
            )}
          </CardContent>
        </Card>

        {/* Saved Cards Section */}
        <Card sx={{ mb: 4 }}>
          <CardContent>
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
              <Typography variant="h6" fontWeight="bold">
                Kayıtlı Kartlar
              </Typography>
              <Button variant="contained" size="small" startIcon={<AddIcon />} onClick={openAddCardDialog}>
                Yeni Kart Ekle
              </Button>
            </Box>
            {savedCards.length === 0 ? (
              <Box sx={{ textAlign: 'center', py: 3 }}>
                <CreditCardIcon sx={{ fontSize: 40, color: 'text.secondary', mb: 1 }} />
                <Typography variant="body2" color="text.secondary">
                  Kayıtlı kartınız bulunmuyor.
                </Typography>
              </Box>
            ) : (
              <List>
                {savedCards.map(card => (
                  <ListItem key={card.id} divider
                    secondaryAction={
                      <Stack direction="row" spacing={1}>
                        <Button size="small" variant="outlined" startIcon={<VisibilityIcon />} onClick={() => handleViewCard(card)}>
                          Görüntüle
                        </Button>
                        <Button size="small" variant="outlined" onClick={() => handleOpenEditCard(card)}>
                          Düzenle
                        </Button>
                        <Button size="small" color="error" variant="outlined" startIcon={<DeleteIcon />} onClick={() => handleDeleteCard(card.id)} disabled={loading}>
                          Sil
                        </Button>
                      </Stack>
                    }
                  >
                    <ListItemText
                      primary={`${card.cardHolderName || 'Kart'} • **** **** **** ${String(card.cardNumber).slice(-4)}`}
                      secondary={`SKT: ${card.expiryMonth}/${card.expiryYear}`}
                    />
                  </ListItem>
                ))}
              </List>
            )}
          </CardContent>
        </Card>

        {/* Claims Section */}
        <Card>
          <CardContent>
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 3 }}>
              <Typography variant="h6" fontWeight="bold">
                Hasar Başvuruları
              </Typography>
            </Box>

            {claims.length === 0 ? (
              <Box sx={{ textAlign: 'center', py: 4 }}>
                <ReportIcon sx={{ fontSize: 48, color: 'text.secondary', mb: 2 }} />
                <Typography variant="h6" color="text.secondary">
                  Henüz hasar başvurunuz bulunmuyor
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Hasar başvurusu yapmak için aktif poliçelerinizdeki "Hasar Başvurusu" butonunu kullanın
                </Typography>
              </Box>
            ) : (
              <Grid container spacing={2}>
                {claims.map((claim) => (
                  <Grid item xs={12} key={claim.id}>
                    <Card variant="outlined">
                      <CardContent>
                        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
                          <Typography variant="h6" fontWeight="bold">
                            Hasar Başvurusu #{claim.id}
                          </Typography>
                          <Chip
                            label={getClaimStatusText(claim.status)}
                            color={getClaimStatusColor(claim.status)}
                            size="small"
                          />
                        </Box>

                        <Grid container spacing={2} sx={{ mb: 2 }}>
                          <Grid item xs={12} md={6}>
                            <Typography variant="body2" color="text.secondary">
                              Poliçe Türü
                            </Typography>
                            <Typography variant="body1" fontWeight="medium">
                              {claim.policyType}
                            </Typography>
                          </Grid>
                          <Grid item xs={12} md={6}>
                            <Typography variant="body2" color="text.secondary">
                              Başvuru Tarihi
                            </Typography>
                            <Typography variant="body1" fontWeight="medium">
                              {new Date(claim.claimDate).toLocaleDateString('tr-TR')}
                            </Typography>
                          </Grid>
                          <Grid item xs={12}>
                            <Typography variant="body2" color="text.secondary">
                              Hasar Açıklaması
                            </Typography>
                            <Typography variant="body1" fontWeight="medium">
                              {claim.description}
                            </Typography>
                          </Grid>
                        </Grid>
                        {/* Actions */}
                        <Box sx={{ display: 'flex', gap: 1, justifyContent: 'flex-end' }}>
                          <Button
                            size="small"
                            variant="outlined"
                            startIcon={<AttachFileIcon />}
                            onClick={() => openClaimFilesDialog(claim)}
                          >
                            Dosyaları Gör / Ekle
                          </Button>
                        </Box>

                        {/* Durum Açıklaması */}
                        <Box sx={{ mt: 2, p: 2, bgcolor: 'grey.50', borderRadius: 1 }}>
                          <Typography variant="subtitle2" color="text.secondary" gutterBottom>
                            Durum Açıklaması
                          </Typography>
                          {claim.status === 'PENDING' && (
                            <Typography variant="body2" color="warning.main">
                              🔄 Başvurunuz admin tarafından incelenmeyi bekliyor. En kısa sürede size bilgi verilecek.
                            </Typography>
                          )}
                          {claim.status === 'IN_PROGRESS' && (
                            <Typography variant="body2" color="info.main">
                              ⏳ Başvurunuz admin tarafından inceleniyor. Bu süreçte ek bilgi istenebilir.
                            </Typography>
                          )}
                          {claim.status === 'APPROVED' && (
                            <Typography variant="body2" color="success.main">
                              ✅ Başvurunuz onaylandı! Tazminat işlemleriniz başlatıldı. Detaylar için müşteri hizmetleri ile iletişime geçin.
                            </Typography>
                          )}
                          {claim.status === 'REJECTED' && (
                            <Typography variant="body2" color="error.main">
                              ❌ Başvurunuz reddedildi. Red sebebi hakkında detaylı bilgi için müşteri hizmetleri ile iletişime geçin.
                            </Typography>
                          )}
                        </Box>
                      </CardContent>
                    </Card>
                  </Grid>
                ))}
              </Grid>
            )}
          </CardContent>
        </Card>

        {/* Policy Creation Dialog */}
        <Dialog open={showPolicyForm} onClose={() => setShowPolicyForm(false)} maxWidth="sm" fullWidth>
          <DialogTitle>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
              <Avatar sx={{ bgcolor: 'primary.main' }}>
                <AddIcon />
              </Avatar>
              <Typography variant="h6">Yeni Poliçe Oluştur</Typography>
            </Box>
          </DialogTitle>
          <form onSubmit={(e) => { e.preventDefault(); handleCreatePolicy(); }}>
            <DialogContent>
              <Grid container spacing={3}>
                <Grid item xs={12}>
                  <FormControl fullWidth>
                    <InputLabel>Poliçe Türü</InputLabel>
                    <Select
                      name="type"
                      value={policyForm.type}
                      onChange={handlePolicyFormChange}
                      label="Poliçe Türü"
                    >
                      <MenuItem value="TRAFFIC">Trafik</MenuItem>
                      <MenuItem value="CASCO">Kasko</MenuItem>
                      <MenuItem value="HEALTH">Sağlık</MenuItem>
                      <MenuItem value="HOME">Konut</MenuItem>
                      <MenuItem value="TRAVEL">Seyahat</MenuItem>
                      <MenuItem value="LIFE">Hayat</MenuItem>
                    </Select>
                  </FormControl>
                </Grid>
                <Grid item xs={12} md={6}>
                  <TextField
                    fullWidth
                    label="Başlangıç Tarihi"
                    type="date"
                    name="startDate"
                    value={policyForm.startDate}
                    onChange={handlePolicyFormChange}
                    InputLabelProps={{ shrink: true }}
                  />
                </Grid>
                <Grid item xs={12} md={6}>
                  <TextField
                    fullWidth
                    label="Bitiş Tarihi"
                    type="date"
                    name="endDate"
                    value={policyForm.endDate}
                    onChange={handlePolicyFormChange}
                    InputLabelProps={{ shrink: true }}
                  />
                </Grid>
                {/* Coverage selection */}
                <Grid item xs={12}>
                  <Box sx={{ p: 2, border: '1px solid', borderColor: 'grey.300', borderRadius: 1 }}>
                    <Typography variant="subtitle1" gutterBottom>
                      Teminat Seçimi
                    </Typography>
                    <Typography variant="body2" color="text.secondary" gutterBottom>
                      Poliçe tipine uygun teminatları seçin
                    </Typography>
                    <FormGroup>
                      {availableCoverages.map(cov => (
                        <FormControlLabel
                          key={cov.id}
                          control={
                            <Checkbox
                              checked={selectedCoverageIds.includes(cov.id)}
                              onChange={() => handleToggleCoverage(cov.id)}
                            />
                          }
                          label={`${cov.name} - ₺${(typeof cov.basePremium === 'number' ? cov.basePremium : parseFloat(cov.basePremium) || 0).toFixed(2)}${cov.coverageLimit ? ` • Limit: ${cov.coverageLimit}` : ''}`}
                        />
                      ))}
                      {availableCoverages.length === 0 && (
                        <Typography variant="body2" color="text.secondary">Bu tip için teminat bulunamadı.</Typography>
                      )}
                    </FormGroup>
                  </Box>
                </Grid>
                {/* Payment card info */}
                <Grid item xs={12}>
                  <Box sx={{ p: 2, border: '1px dashed', borderColor: 'grey.300', borderRadius: 1 }}>
                    <Typography variant="subtitle1" gutterBottom>
                      Ödeme Kartı Bilgileri
                    </Typography>
                    <Grid container spacing={2} sx={{ mb: 1 }}>
                      <Grid item xs={12} md={6} sx={{ display: 'flex', alignItems: 'center' }}>
                        <FormControlLabel
                          control={<Checkbox checked={useSavedCard} onChange={handleUseSavedCardToggle} />}
                          label="Kayıtlı kart kullan"
                        />
                      </Grid>
                      {useSavedCard && (
                        <Grid item xs={12} md={6}>
                          <FormControl fullWidth size="small">
                            <InputLabel id="saved-card-select-label">Kayıtlı Kart Seç</InputLabel>
                            <Select
                              labelId="saved-card-select-label"
                              value={selectedSavedCardId}
                              label="Kayıtlı Kart Seç"
                              onChange={handleSelectSavedCardChange}
                            >
                              {savedCards.map(c => (
                                <MenuItem key={c.id} value={String(c.id)}>
                                  {(c.cardHolderName || 'Kart') + ' • **** **** **** ' + String(c.cardNumber).slice(-4) + ' • ' + c.expiryMonth + '/' + c.expiryYear}
                                </MenuItem>
                              ))}
                              {savedCards.length === 0 && (
                                <MenuItem value="" disabled>Kayıtlı kart yok</MenuItem>
                              )}
                            </Select>
                          </FormControl>
                        </Grid>
                      )}
                    </Grid>
                    <Grid container spacing={2}>
                      <Grid item xs={12} md={6}>
                        <TextField
                          fullWidth
                          label="Kart Üzerindeki İsim"
                          name="cardHolderName"
                          value={cardForm.cardHolderName}
                          onChange={handleCardFormChange}
                          disabled={useSavedCard}
                        />
                      </Grid>
                      <Grid item xs={12} md={6}>
                        <TextField
                          fullWidth
                          label="Kart Numarası"
                          name="cardNumber"
                          value={cardForm.cardNumber}
                          onChange={handleCardFormChange}
                          inputProps={{ inputMode: 'numeric', maxLength: 19, pattern: '[0-9]*' }}
                          disabled={useSavedCard}
                        />
                      </Grid>
                      <Grid item xs={6} md={3}>
                        <TextField
                          fullWidth
                          label="Ay (MM)"
                          name="expiryMonth"
                          value={cardForm.expiryMonth}
                          onChange={handleCardFormChange}
                          inputProps={{ inputMode: 'numeric', maxLength: 2, pattern: '[0-9]*' }}
                          disabled={useSavedCard}
                        />
                      </Grid>
                      <Grid item xs={6} md={3}>
                        <TextField
                          fullWidth
                          label="Yıl (YY)"
                          name="expiryYear"
                          value={cardForm.expiryYear}
                          onChange={handleCardFormChange}
                          inputProps={{ inputMode: 'numeric', maxLength: 2, pattern: '[0-9]*' }}
                          disabled={useSavedCard}
                        />
                      </Grid>
                      <Grid item xs={12} md={3}>
                        <TextField
                          fullWidth
                          label="CVV"
                          name="cvv"
                          value={cardForm.cvv}
                          onChange={handleCardFormChange}
                          inputProps={{ inputMode: 'numeric', maxLength: 4, pattern: '[0-9]*' }}
                          // CVV is typically required even for saved cards
                          disabled={false}
                        />
                      </Grid>
                      <Grid item xs={12} md={3} sx={{ display: 'flex', alignItems: 'center' }}>
                        <FormControlLabel
                          control={<Checkbox checked={cardForm.saveCard && !useSavedCard} name="saveCard" onChange={handleCardFormChange} disabled={useSavedCard} />}
                          label="Kartı hesabıma kaydet"
                        />
                      </Grid>
                    </Grid>
                  
                  </Box>
                </Grid>
                <Grid item xs={12}>
                  <TextField
                    fullWidth
                    label="Prim (₺)"
                    type="number"
                    name="premium"
                    value={policyForm.premium}
                    onChange={handlePolicyFormChange}
                    InputProps={{ readOnly: true }}
                    helperText="Seçilen teminatların toplamı otomatik hesaplanır"
                  />
                </Grid>
              </Grid>
            </DialogContent>
            <DialogActions>
              <Button onClick={() => setShowPolicyForm(false)}>
                İptal
              </Button>
              <Button type="submit" variant="contained" disabled={loading}>
                {loading ? 'Oluşturuluyor...' : 'Oluştur'}
              </Button>
            </DialogActions>
          </form>
        </Dialog>

        {/* Claim Creation Dialog */}
        <Dialog open={showClaimForm} onClose={() => setShowClaimForm(false)} maxWidth="sm" fullWidth>
          <DialogTitle>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
              <Avatar sx={{ bgcolor: 'primary.main' }}>
                <ReportIcon />
              </Avatar>
              <Typography variant="h6">Hasar Başvurusu</Typography>
            </Box>
          </DialogTitle>
          <form onSubmit={(e) => { e.preventDefault(); handleCreateClaim(); }}>
            <DialogContent>
              <Grid container spacing={3}>
                <Grid item xs={12}>
                  <Box sx={{ p: 2, bgcolor: 'grey.50', borderRadius: 1, mb: 2 }}>
                    <Typography variant="subtitle2" color="text.secondary" gutterBottom>
                      Seçilen Poliçe
                    </Typography>
                    <Typography variant="h6" fontWeight="bold">
                      {selectedPolicy?.type} - {selectedPolicy?.premium}₺
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      {new Date(selectedPolicy?.startDate).toLocaleDateString('tr-TR')} - {new Date(selectedPolicy?.endDate).toLocaleDateString('tr-TR')}
                    </Typography>
                  </Box>
                </Grid>
                <Grid item xs={12}>
                  <TextField
                    fullWidth
                    label="Hasar Açıklaması"
                    multiline
                    rows={4}
                    name="description"
                    value={claimForm.description}
                    onChange={handleClaimFormChange}
                    required
                    placeholder="Hasarın detaylarını açıklayın..."
                  />
                </Grid>
                <Grid item xs={12}>
                  <Typography variant="subtitle2" gutterBottom>
                    Dosya Yükle (en az 1 adet) — İzin verilen türler: JPG, PNG, PDF
                  </Typography>
                  <input
                    type="file"
                    multiple
                    accept=".jpg,.jpeg,.png,.pdf,application/pdf,image/jpeg,image/png"
                    onChange={handleClaimFilesChange}
                  />
                  {/* Selected files preview and controls */}
                  {claimFiles && claimFiles.length > 0 ? (
                    <Box sx={{ mt: 1 }}>
                      <Typography variant="caption" color="text.secondary" display="block" gutterBottom>
                        Seçilen dosyalar ({claimFiles.length})
                      </Typography>
                      <List dense>
                        {claimFiles.map((f, idx) => (
                          <ListItem key={`${f.name}-${f.size}-${f.lastModified}`} divider secondaryAction={
                            <Button size="small" color="error" onClick={() => handleRemoveSelectedClaimFile(idx)}>Kaldır</Button>
                          }>
                            <ListItemText primary={f.name} secondary={`${(f.size/1024).toFixed(1)} KB`} />
                          </ListItem>
                        ))}
                      </List>
                      <Box sx={{ display:'flex', justifyContent:'flex-end' }}>
                        <Button size="small" onClick={handleClearSelectedClaimFiles}>Temizle</Button>
                      </Box>
                    </Box>
                  ) : (
                    <Typography variant="caption" color="text.secondary">Birden fazla dosya seçmek için Ctrl/Cmd ile tıklayın veya seçimleri art arda yapabilirsiniz.</Typography>
                  )}
                </Grid>
              </Grid>
            </DialogContent>
            <DialogActions>
              <Button onClick={() => setShowClaimForm(false)}>
                İptal
              </Button>
              <Button type="submit" variant="contained" disabled={loading}>
                {loading ? 'Gönderiliyor...' : 'Başvuru Gönder'}
              </Button>
            </DialogActions>
          </form>
        </Dialog>

        {/* Customer Claim Files Dialog */}
        <Dialog open={showClaimFilesDialog} onClose={closeClaimFilesDialog} maxWidth="sm" fullWidth>
          <DialogTitle>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
              <Avatar sx={{ bgcolor: 'secondary.main' }}>
                <AttachFileIcon />
              </Avatar>
              <Typography variant="h6">Başvuru Dosyaları {selectedClaimForFiles ? `#${selectedClaimForFiles.id}` : ''}</Typography>
            </Box>
          </DialogTitle>
          <DialogContent dividers>
            {/* Files List */}
            <Typography variant="subtitle2" color="text.secondary" gutterBottom>Yüklenmiş Dosyalar</Typography>
            {claimFilesList && claimFilesList.length > 0 ? (
              <List dense>
                {claimFilesList.map(file => (
                  <ListItem key={file.id} divider secondaryAction={
                    <Box sx={{ display: 'flex', gap: 1 }}>
                      <Button size="small" onClick={() => handleCustomerViewFile(file)}>
                        Görüntüle
                      </Button>
                      <Button size="small" startIcon={<DownloadIcon />} onClick={() => handleCustomerDownloadFile(file)}>
                        İndir
                      </Button>
                      <Tooltip title={(claimFilesList?.length || 0) <= 1 ? 'Son dosya silinemez' : 'Sil'}>
                        <span>
                          <Button
                            size="small"
                            color="error"
                            startIcon={<DeleteIcon />}
                            onClick={() => handleCustomerDeleteFile(file.id)}
                            disabled={(claimFilesList?.length || 0) <= 1}
                          >
                            Sil
                          </Button>
                        </span>
                      </Tooltip>
                    </Box>
                  }>
                    <ListItemText
                      primary={file.originalFilename}
                      secondary={`${new Date(file.createdAt).toLocaleString('tr-TR')} • ${(file.size / 1024).toFixed(1)} KB`}
                    />
                  </ListItem>
                ))}
              </List>
            ) : (
              <Typography variant="body2" color="text.secondary">Henüz dosya bulunmuyor.</Typography>
            )}

            <Divider sx={{ my: 2 }} />

            {/* Upload New Files */}
            <Typography variant="subtitle2" gutterBottom>Yeni Dosya Ekle</Typography>
            <Typography variant="caption" color="text.secondary" display="block" gutterBottom>
              İzin verilen türler: JPG, PNG, PDF. Maksimum 10MB/dosya.
            </Typography>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, flexWrap: 'wrap' }}>
              <Button component="label" variant="outlined" startIcon={<AttachFileIcon />}>Dosya Seç
                <input type="file" hidden multiple accept=".jpg,.jpeg,.png,.pdf,application/pdf,image/jpeg,image/png" onChange={handleCustomerUploadFilesChange} />
              </Button>
              <Button variant="contained" startIcon={<CloudUploadIcon />} disabled={uploading || uploadingFiles.length === 0} onClick={handleCustomerUploadToClaim}>
                {uploading ? 'Yükleniyor...' : `Yükle${uploadingFiles.length > 0 ? ` (${uploadingFiles.length})` : ''}`}
              </Button>
              {uploadingFiles.length > 0 && (
                <Typography variant="body2" color="text.secondary">Seçilen: {uploadingFiles.map(f => f.name).slice(0, 2).join(', ')}{uploadingFiles.length > 2 ? ` +${uploadingFiles.length - 2}` : ''}</Typography>
              )}
            </Box>
          </DialogContent>
          <DialogActions>
            <Button onClick={closeClaimFilesDialog}>Kapat</Button>
          </DialogActions>
        </Dialog>

        {/* Policy Detail Dialog */}
        <Dialog open={showPolicyDetail} onClose={() => setShowPolicyDetail(false)} maxWidth="sm" fullWidth>
          <DialogTitle>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
              <Avatar sx={{ bgcolor: 'info.main' }}>
                <InfoIcon />
              </Avatar>
              <Typography variant="h6">Poliçe Detayı</Typography>
            </Box>
          </DialogTitle>
          <DialogContent dividers>
            {policyDetail ? (
              <Box>
                <Grid container spacing={2} sx={{ mb: 1 }}>
                  <Grid item xs={6}>
                    <Typography variant="body2" color="text.secondary">Tür</Typography>
                    <Typography variant="subtitle1" fontWeight="bold">{policyDetail.type}</Typography>
                  </Grid>
                  <Grid item xs={6}>
                    <Typography variant="body2" color="text.secondary">Prim</Typography>
                    <Typography variant="subtitle1" fontWeight="bold">₺{policyDetail.premium}</Typography>
                  </Grid>
                  <Grid item xs={6}>
                    <Typography variant="body2" color="text.secondary">Başlangıç</Typography>
                    <Typography variant="body1">{new Date(policyDetail.startDate).toLocaleDateString('tr-TR')}</Typography>
                  </Grid>
                  <Grid item xs={6}>
                    <Typography variant="body2" color="text.secondary">Bitiş</Typography>
                    <Typography variant="body1">{new Date(policyDetail.endDate).toLocaleDateString('tr-TR')}</Typography>
                  </Grid>
                </Grid>
                <Divider sx={{ my: 2 }} />
                {/* Used Payment Card Info */}
                {policyDetail.usedCardLast4 ? (
                  <Box sx={{ mb: 2 }}>
                    <Typography variant="subtitle1" gutterBottom>Kullanılan Kart</Typography>
                    <Typography variant="body2" color="text.secondary">
                      {policyDetail.usedCardHolderName || 'Kart Sahibi'} • **** **** **** {policyDetail.usedCardLast4} • {policyDetail.usedCardExpiryMonth}/{policyDetail.usedCardExpiryYear}
                    </Typography>
                  </Box>
                ) : null}
                {/* Update Card Section */}
                <Box sx={{ mb: 2 }}>
                  <Divider sx={{ my: 2 }} />
                  <Typography variant="subtitle1" gutterBottom>Kartı Güncelle</Typography>
                  <FormControlLabel
                    control={<Switch checked={detailUseSavedCard} onChange={handleDetailToggleUseSavedCard} />}
                    label="Kayıtlı kart kullan"
                  />
                  {detailUseSavedCard ? (
                    <FormControl fullWidth size="small" sx={{ mt: 1 }}>
                      <InputLabel>Kayıtlı Kart</InputLabel>
                      <Select label="Kayıtlı Kart" value={detailSelectedSavedCardId} onChange={handleDetailSelectSavedCardChange}>
                        <MenuItem value="">Seçiniz</MenuItem>
                        {savedCards.map(c => (
                          <MenuItem key={c.id} value={c.id}>{c.cardHolderName} • **** **** **** {String(c.cardNumber).slice(-4)} • {c.expiryMonth}/{c.expiryYear}</MenuItem>
                        ))}
                      </Select>
                    </FormControl>
                  ) : (
                    <Grid container spacing={2} sx={{ mt: 1 }}>
                      <Grid item xs={12}>
                        <TextField label="Kart Sahibi" name="cardHolderName" value={detailCardForm.cardHolderName} onChange={handleDetailCardChange} fullWidth size="small" />
                      </Grid>
                      <Grid item xs={12}>
                        <TextField label="Kart Numarası" name="cardNumber" value={detailCardForm.cardNumber} onChange={handleDetailCardChange} fullWidth size="small" inputProps={{ inputMode: 'numeric' }} />
                      </Grid>
                      <Grid item xs={6}>
                        <TextField label="Ay (MM)" name="expiryMonth" value={detailCardForm.expiryMonth} onChange={handleDetailCardChange} fullWidth size="small" inputProps={{ inputMode: 'numeric' }} />
                      </Grid>
                      <Grid item xs={6}>
                        <TextField label="Yıl (YY)" name="expiryYear" value={detailCardForm.expiryYear} onChange={handleDetailCardChange} fullWidth size="small" inputProps={{ inputMode: 'numeric' }} />
                      </Grid>
                    </Grid>
                  )}
                  <Box sx={{ display: 'flex', justifyContent: 'flex-end', mt: 2 }}>
                    <Button variant="contained" onClick={handleUpdatePolicyCard}>Güncelle</Button>
                  </Box>
                </Box>
                <Divider sx={{ my: 2 }} />
                <Typography variant="subtitle1" gutterBottom>Seçilen Teminatlar</Typography>
                {policyDetail.coverages && policyDetail.coverages.length > 0 ? (
                  <List>
                    {policyDetail.coverages.map(c => (
                      <ListItem key={c.id} divider>
                        <ListItemText
                          primary={c.name}
                          secondary={`Prim: ₺${c.basePremium ?? 0}${c.limitText ? ` • Limit: ${c.limitText}` : ''}`}
                        />
                      </ListItem>
                    ))}
                  </List>
                ) : (
                  <Typography variant="body2" color="text.secondary">Teminat bulunmuyor.</Typography>
                )}
              </Box>
            ) : (
              <Typography variant="body2" color="text.secondary">Yükleniyor...</Typography>
            )}
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setShowPolicyDetail(false)}>Kapat</Button>
          </DialogActions>
        </Dialog>
      </Container>
    </Box>
  );
}

export default CustomerDashboard;
