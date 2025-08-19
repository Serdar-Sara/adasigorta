import { useEffect, useState } from 'react';
import axios from 'axios';
import {
  Box,
  Card,
  CardContent,
  Typography,
  TextField,
  MenuItem,
  Button,
  Grid,
  Snackbar,
  Alert,
  Switch,
  FormControlLabel,
  Divider,
  Chip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions
} from '@mui/material';

// Consistent API base (same approach as AdminDashboard)
const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:8080';

const POLICY_TYPES = [
  'TRAFFIC',
  'CASCO',
  'HEALTH',
  'HOME',
  'TRAVEL',
  'LIFE'
];

export default function CoveragesPage() {
  const [coverages, setCoverages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [filterType, setFilterType] = useState('');
  const [snack, setSnack] = useState({ open: false, message: '', severity: 'success' });
  const [includeInactive, setIncludeInactive] = useState(false);

  const [form, setForm] = useState({
    name: '',
    description: '',
    policyType: '',
    basePremium: '',
    coverageLimit: '',
    active: true,
  });

  // Edit Dialog State
  const [editOpen, setEditOpen] = useState(false);
  const [selected, setSelected] = useState(null);
  const [editForm, setEditForm] = useState({
    name: '', description: '', policyType: '', basePremium: '', coverageLimit: '', active: true
  });
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const fetchCoverages = async (type = '') => {
    setLoading(true);
    try {
      const params = {};
      if (type) params.type = type;
      if (includeInactive) params.includeInactive = true;
      const token = localStorage.getItem('token');
      const { data } = await axios.get(`${API_BASE}/api/coverages`, { 
        params,
        headers: { 'Authorization': `Bearer ${token}` }
      });
      setCoverages(data);
    } catch (e) {
      setSnack({ open: true, severity: 'error', message: 'Teminatlar alınamadı' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCoverages(filterType);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filterType, includeInactive]);

  const onChange = (e) => {
    const { name, value } = e.target;
    setForm((f) => ({ ...f, [name]: value }));
  };

  const onToggleActive = (e) => {
    setForm((f) => ({ ...f, active: e.target.checked }));
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    if (!form.name || !form.policyType || !form.basePremium || !form.coverageLimit) {
      setSnack({ open: true, severity: 'warning', message: 'Zorunlu alanları doldurun' });
      return;
    }
    try {
      const payload = {
        name: form.name,
        description: form.description || '',
        policyType: form.policyType,
        basePremium: form.basePremium,
        coverageLimit: form.coverageLimit,
        active: form.active,
      };
      const token = localStorage.getItem('token');
      await axios.post(`${API_BASE}/api/coverages`, payload, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      setSnack({ open: true, severity: 'success', message: 'Teminat oluşturuldu' });
      setForm({ name: '', description: '', policyType: '', basePremium: '', coverageLimit: '', active: true });
      fetchCoverages(filterType);
    } catch (e) {
      const msg = e.response?.data || 'Kayıt sırasında hata';
      setSnack({ open: true, severity: 'error', message: String(msg) });
    }
  };

  return (
    <Box>
      <Typography variant="h4" fontWeight="bold" gutterBottom>
        {/*Teminatlar*/}
      </Typography>

      <Grid container spacing={3}>
        <Grid item xs={12} md={5}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Yeni Teminat Ekle
              </Typography>
              <Box component="form" onSubmit={onSubmit} sx={{ display: 'grid', gap: 2 }}>
                <TextField label="Ad" name="name" value={form.name} onChange={onChange} required fullWidth />
                <TextField label="Açıklama" name="description" value={form.description} onChange={onChange} fullWidth multiline minRows={2} />
                <TextField select label="Poliçe Tipi" name="policyType" value={form.policyType} onChange={onChange} required fullWidth>
                  {POLICY_TYPES.map((t) => (
                    <MenuItem key={t} value={t}>{t}</MenuItem>
                  ))}
                </TextField>
                <TextField label="Prim (basePremium)" name="basePremium" type="number" inputProps={{ step: '0.01' }} value={form.basePremium} onChange={onChange} required fullWidth />
                <TextField label="Limit (coverageLimit)" name="coverageLimit" type="number" inputProps={{ step: '0.01' }} value={form.coverageLimit} onChange={onChange} required fullWidth />
                <FormControlLabel control={<Switch checked={form.active} onChange={onToggleActive} />} label="Aktif" />
                <Button type="submit" variant="contained">Kaydet</Button>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} md={7}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 2, flexWrap: 'wrap' }}>
                <Typography variant="h6" sx={{ flex: 1 }}>Teminat Listesi</Typography>
                <TextField select size="small" label="Poliçe Tipi" value={filterType} onChange={(e) => setFilterType(e.target.value)} sx={{ minWidth: 180 }}>
                  <MenuItem value="">Tümü</MenuItem>
                  {POLICY_TYPES.map((t) => (
                    <MenuItem key={t} value={t}>{t}</MenuItem>
                  ))}
                </TextField>
                <FormControlLabel
                  control={<Switch checked={includeInactive} onChange={(e)=>setIncludeInactive(e.target.checked)} />}
                  label="Pasifleri göster"
                />
              </Box>

              <Divider sx={{ mb: 2 }} />

              <Box
                sx={{
                  display: 'grid',
                  gap: 2,
                  gridTemplateColumns: {
                    xs: '1fr',
                    sm: 'repeat(2, 1fr)',
                    md: 'repeat(3, 1fr)'
                  }
                }}
              >
                {coverages.map((c) => (
                  <Card
                    key={`${c.policyType}-${c.id || c.name}`}
                    variant="outlined"
                    sx={{ height: '100%', cursor: 'pointer' }}
                    onClick={() => {
                      setSelected(c);
                      setEditForm({
                        name: c.name || '',
                        description: c.description || '',
                        policyType: c.policyType || '',
                        basePremium: String(c.basePremium ?? ''),
                        coverageLimit: String(c.coverageLimit ?? ''),
                        active: Boolean(c.active)
                      });
                      setEditOpen(true);
                    }}
                  >
                    <CardContent>
                      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 2 }}>
                        <Box>
                          <Typography variant="subtitle1" fontWeight="bold">{c.name}</Typography>
                          <Typography variant="body2" color="text.secondary">{c.description}</Typography>
                          <Box sx={{ display: 'flex', gap: 1, mt: 1 }}>
                            <Chip label={c.policyType} size="small" />
                            <Chip label={`Prim: ${c.basePremium}`} size="small" color="primary" variant="outlined" />
                            <Chip label={`Limit: ${c.coverageLimit}`} size="small" color="secondary" variant="outlined" />
                            <Chip label={c.active ? 'Aktif' : 'Pasif'} size="small" color={c.active ? 'success' : 'default'} />
                          </Box>
                        </Box>
                      </Box>
                    </CardContent>
                  </Card>
                ))}
                {!loading && coverages.length === 0 && (
                  <Typography variant="body2" color="text.secondary">Kayıt bulunamadı</Typography>
                )}
                {loading && (
                  <Typography variant="body2" color="text.secondary">Yükleniyor...</Typography>
                )}
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      <Snackbar open={snack.open} autoHideDuration={3000} onClose={() => setSnack((s) => ({ ...s, open: false }))}>
        <Alert onClose={() => setSnack((s) => ({ ...s, open: false }))} severity={snack.severity} sx={{ width: '100%' }}>
          {snack.message}
        </Alert>
      </Snackbar>

      {/* Edit Dialog */}
      <Dialog open={editOpen} onClose={() => setEditOpen(false)} fullWidth maxWidth="sm">
        <DialogTitle>Teminatı Düzenle</DialogTitle>
        <DialogContent>
          <Box sx={{ display: 'grid', gap: 2, mt: 1 }}>
            <TextField label="Ad" name="name" value={editForm.name} onChange={(e)=>setEditForm(f=>({...f,[e.target.name]:e.target.value}))} required fullWidth />
            <TextField label="Açıklama" name="description" value={editForm.description} onChange={(e)=>setEditForm(f=>({...f,[e.target.name]:e.target.value}))} fullWidth multiline minRows={2} />
            <TextField select label="Poliçe Tipi" name="policyType" value={editForm.policyType} onChange={(e)=>setEditForm(f=>({...f,[e.target.name]:e.target.value}))} required fullWidth>
              {POLICY_TYPES.map((t) => (
                <MenuItem key={t} value={t}>{t}</MenuItem>
              ))}
            </TextField>
            <TextField label="Prim (basePremium)" name="basePremium" type="number" inputProps={{ step: '0.01' }} value={editForm.basePremium} onChange={(e)=>setEditForm(f=>({...f,[e.target.name]:e.target.value}))} required fullWidth />
            <TextField label="Limit (coverageLimit)" name="coverageLimit" type="number" inputProps={{ step: '0.01' }} value={editForm.coverageLimit} onChange={(e)=>setEditForm(f=>({...f,[e.target.name]:e.target.value}))} required fullWidth />
            <FormControlLabel control={<Switch checked={!!editForm.active} onChange={(e)=>setEditForm(f=>({...f, active: e.target.checked}))} />} label="Aktif" />
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setEditOpen(false)}>Kapat</Button>
          <Button color="error" disabled={deleting} onClick={async()=>{
            if (!selected?.id) { setSnack({open:true,severity:'error',message:'Kayıt ID bulunamadı'}); return; }
            try {
              setDeleting(true);
              const token = localStorage.getItem('token');
              await axios.delete(`${API_BASE}/api/coverages/${selected.id}`, { headers: { 'Authorization': `Bearer ${token}` } });
              setSnack({ open: true, severity: 'success', message: 'Teminat silindi' });
              setEditOpen(false);
              fetchCoverages(filterType);
            } catch (e) {
              const msg = e.response?.data || 'Silme sırasında hata';
              setSnack({ open: true, severity: 'error', message: String(msg) });
            } finally { setDeleting(false); }
          }}>Sil</Button>
          <Button variant="contained" disabled={saving} onClick={async()=>{
            if (!selected?.id) { setSnack({open:true,severity:'error',message:'Kayıt ID bulunamadı'}); return; }
            if (!editForm.name || !editForm.policyType || !editForm.basePremium || !editForm.coverageLimit) {
              setSnack({ open: true, severity: 'warning', message: 'Zorunlu alanları doldurun' });
              return;
            }
            try {
              setSaving(true);
              const token = localStorage.getItem('token');
              const payload = {
                name: editForm.name,
                description: editForm.description || '',
                policyType: editForm.policyType,
                basePremium: Number(editForm.basePremium),
                coverageLimit: Number(editForm.coverageLimit),
                active: !!editForm.active,
              };
              await axios.put(`${API_BASE}/api/coverages/${selected.id}`, payload, { headers: { 'Authorization': `Bearer ${token}` } });
              setSnack({ open: true, severity: 'success', message: 'Teminat güncellendi' });
              setEditOpen(false);
              fetchCoverages(filterType);
            } catch (e) {
              const msg = e.response?.data || 'Güncelleme sırasında hata';
              setSnack({ open: true, severity: 'error', message: String(msg) });
            } finally { setSaving(false); }
          }}>Kaydet</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
