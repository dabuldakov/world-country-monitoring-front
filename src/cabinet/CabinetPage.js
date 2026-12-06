import { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Checkbox,
  Chip,
  CircularProgress,
  FormControl,
  FormControlLabel,
  InputLabel,
  LinearProgress,
  MenuItem,
  Select,
  Stack,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from '@mui/material';

import { useApplicationContext } from '../provider/CountriesProvider';
import * as cabinet from '../rest/CabinetService';
import {
  FLAG_OPTIONS,
  RISK_COLORS,
  RISK_LABELS,
  ROLE_OPTIONS,
  SECTOR_OPTIONS,
} from '../tabs/AiEnergyTab';

const EMPTY_AUTH = { email: '', password: '', organization_name: '' };
const EMPTY_SYSTEM = {
  name: '',
  purpose: '',
  role: 'provider',
  sector: '',
  product_safety_component: false,
  interacts_with_people: false,
  generates_content: false,
  emotion_recognition: false,
  uses_prohibited_practice: false,
  is_gpai: false,
  systemic_risk: false,
};
const SYSTEM_ROLE_OPTIONS = ROLE_OPTIONS.filter((option) => option.value !== 'all');
const STATUS_OPTIONS = ['todo', 'in_progress', 'blocked', 'done', 'not_applicable'];
const STATUS_LABELS = {
  todo: 'statusTodo',
  in_progress: 'statusInProgress',
  blocked: 'statusBlocked',
  done: 'statusDone',
  not_applicable: 'statusNotApplicable',
};

export function CabinetPage() {
  const { t } = useApplicationContext();
  const [token, setTokenState] = useState(() => cabinet.getToken());
  const [account, setAccount] = useState(null);
  const [systems, setSystems] = useState([]);
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(Boolean(token));
  const [error, setError] = useState('');
  const [authMode, setAuthMode] = useState('login');
  const [authForm, setAuthForm] = useState(EMPTY_AUTH);
  const [authBusy, setAuthBusy] = useState(false);
  const [systemForm, setSystemForm] = useState(EMPTY_SYSTEM);
  const [systemBusy, setSystemBusy] = useState(false);
  const [documentsByItem, setDocumentsByItem] = useState({});

  const resetSession = useCallback(() => {
    cabinet.clearToken();
    setTokenState(null);
    setAccount(null);
    setSystems([]);
    setSelected(null);
  }, []);

  const loadAccount = useCallback(
    async (activeToken) => {
      setLoading(true);
      setError('');
      try {
        const [me, list] = await Promise.all([
          cabinet.fetchMe(activeToken),
          cabinet.fetchSystems(activeToken),
        ]);
        setAccount(me);
        setSystems(list);
      } catch (err) {
        if (err.status === 401) {
          resetSession();
        } else {
          setError(t('cabinetError'));
        }
      } finally {
        setLoading(false);
      }
    },
    [resetSession, t],
  );

  useEffect(() => {
    if (token) {
      loadAccount(token);
    }
  }, [token, loadAccount]);

  const submitAuth = async (event) => {
    event.preventDefault();
    setAuthBusy(true);
    setError('');
    try {
      const response =
        authMode === 'register'
          ? await cabinet.register(authForm)
          : await cabinet.login({ email: authForm.email, password: authForm.password });
      cabinet.setToken(response.token);
      setAuthForm(EMPTY_AUTH);
      setTokenState(response.token);
    } catch (err) {
      setError(err.message || t('cabinetError'));
    } finally {
      setAuthBusy(false);
    }
  };

  const handleLogout = async () => {
    try {
      await cabinet.logout(token);
    } catch {
      // the local token is cleared regardless
    }
    resetSession();
  };

  const loadSystem = async (activeToken, id) => {
    const detail = await cabinet.fetchSystem(activeToken, id);
    const withTemplates = detail.items.filter((item) => item.templates?.length);
    const lists = await Promise.all(
      withTemplates.map((item) =>
        cabinet.fetchDocuments(activeToken, item.id).catch(() => []),
      ),
    );
    const documents = {};
    withTemplates.forEach((item, index) => {
      documents[item.id] = lists[index];
    });
    setSelected(detail);
    setDocumentsByItem(documents);
  };

  const submitSystem = async (event) => {
    event.preventDefault();
    if (!systemForm.name.trim()) {
      return;
    }
    setSystemBusy(true);
    setError('');
    try {
      const created = await cabinet.createSystem(token, {
        ...systemForm,
        sector: systemForm.sector || null,
      });
      setSystemForm(EMPTY_SYSTEM);
      await loadSystem(token, created.id);
      setSystems(await cabinet.fetchSystems(token));
    } catch {
      setError(t('cabinetError'));
    } finally {
      setSystemBusy(false);
    }
  };

  const openSystem = async (id) => {
    setError('');
    try {
      await loadSystem(token, id);
    } catch {
      setError(t('cabinetError'));
    }
  };

  const generateDocument = async (item, template) => {
    setError('');
    try {
      const created = await cabinet.createDocument(token, item.id, template.key);
      setDocumentsByItem((current) => ({
        ...current,
        [item.id]: [created, ...(current[item.id] || [])],
      }));
    } catch {
      setError(t('cabinetError'));
    }
  };

  const downloadDocument = (doc) => {
    const blob = new Blob([doc.content], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${doc.title.replace(/[^a-z0-9]+/gi, '-').toLowerCase()}.md`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const changeStatus = async (item, status) => {
    setError('');
    try {
      await cabinet.updateComplianceItem(token, item.id, { status });
      const [detail, list] = await Promise.all([
        cabinet.fetchSystem(token, selected.id),
        cabinet.fetchSystems(token),
      ]);
      setSelected(detail);
      setSystems(list);
    } catch {
      setError(t('cabinetError'));
    }
  };

  const updateAuthField = (field) => (event) =>
    setAuthForm((current) => ({ ...current, [field]: event.target.value }));

  const updateSystemField = (field) => (event) => {
    const value = event.target.type === 'checkbox' ? event.target.checked : event.target.value;
    setSystemForm((current) => ({ ...current, [field]: value }));
  };

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', padding: 4 }}>
        <CircularProgress />
      </Box>
    );
  }

  if (!token || !account) {
    return (
      <Card sx={{ maxWidth: 560, margin: '0 auto' }}>
        <CardContent>
          <Typography variant="h5" gutterBottom>
            {t('cabinet')}
          </Typography>
          <Typography color="text.secondary" gutterBottom>
            {t('cabinetNoAuth')}
          </Typography>

          {error && (
            <Alert severity="error" sx={{ marginBottom: 2 }}>
              {error}
            </Alert>
          )}

          <ToggleButtonGroup
            size="small"
            exclusive
            value={authMode}
            onChange={(_event, value) => value && setAuthMode(value)}
            sx={{ marginBottom: 2 }}
          >
            <ToggleButton value="login">{t('cabinetLogin')}</ToggleButton>
            <ToggleButton value="register">{t('cabinetRegister')}</ToggleButton>
          </ToggleButtonGroup>

          <Box component="form" onSubmit={submitAuth}>
            <Stack spacing={2}>
              {authMode === 'register' && (
                <TextField
                  label={t('cabinetOrganization')}
                  value={authForm.organization_name}
                  onChange={updateAuthField('organization_name')}
                  required
                />
              )}
              <TextField
                label={t('cabinetEmail')}
                type="email"
                value={authForm.email}
                onChange={updateAuthField('email')}
                required
              />
              <TextField
                label={t('cabinetPassword')}
                type="password"
                value={authForm.password}
                onChange={updateAuthField('password')}
                required
                helperText={t('cabinetPasswordHint')}
              />
              <Button variant="contained" type="submit" disabled={authBusy}>
                {authMode === 'register' ? t('cabinetCreateAccount') : t('cabinetSignIn')}
              </Button>
            </Stack>
          </Box>
        </CardContent>
      </Card>
    );
  }

  if (selected) {
    return (
      <Stack spacing={2}>
        <Box>
          <Button onClick={() => setSelected(null)}>← {t('cabinetBack')}</Button>
        </Box>

        {error && <Alert severity="error">{error}</Alert>}

        <Stack direction="row" spacing={2} alignItems="center" flexWrap="wrap" useFlexGap>
          <Typography variant="h5">{selected.name}</Typography>
          <Chip
            color={RISK_COLORS[selected.risk_tier] || 'default'}
            label={t(RISK_LABELS[selected.risk_tier] || selected.risk_tier)}
          />
          <Typography variant="body2" color="text.secondary">
            {t('cabinetProgress')}: {selected.progress.done}/{selected.progress.total}
          </Typography>
        </Stack>

        {selected.classification && (
          <Card variant="outlined">
            <CardContent>
              <Typography variant="subtitle1" gutterBottom>
                {t('aiClassifyResult')}
              </Typography>
              <Box component="ul" sx={{ paddingInlineStart: 2, margin: 0 }}>
                {selected.classification.rationale.map((reason) => (
                  <li key={reason}>
                    <Typography variant="body2">{reason}</Typography>
                  </li>
                ))}
              </Box>
              <Typography variant="caption" color="text.secondary">
                {t('aiRulesVersion')}: {selected.classification.rules_version}
              </Typography>
            </CardContent>
          </Card>
        )}

        <Typography variant="h6">{t('cabinetChecklist')}</Typography>
        <Stack spacing={1}>
          {selected.items.map((item) => (
            <Card key={item.id} variant="outlined">
              <CardContent>
                <Stack
                  direction={{ xs: 'column', md: 'row' }}
                  spacing={2}
                  alignItems={{ md: 'center' }}
                  justifyContent="space-between"
                >
                  <div>
                    <Typography sx={{ fontWeight: 600 }}>{item.obligation.title}</Typography>
                    <Typography variant="body2" color="text.secondary">
                      {item.obligation.article ? `${t('aiArticle')} ${item.obligation.article} · ` : ''}
                      {item.obligation.severity}
                    </Typography>
                  </div>
                  <FormControl size="small" sx={{ minWidth: 190 }}>
                    <InputLabel>{t('cabinetStatus')}</InputLabel>
                    <Select
                      value={item.status}
                      label={t('cabinetStatus')}
                      onChange={(event) => changeStatus(item, event.target.value)}
                    >
                      {STATUS_OPTIONS.map((status) => (
                        <MenuItem key={status} value={status}>
                          {t(STATUS_LABELS[status])}
                        </MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                </Stack>

                {item.templates?.length > 0 && (
                  <Stack
                    direction="row"
                    spacing={1}
                    flexWrap="wrap"
                    useFlexGap
                    sx={{ marginTop: 1 }}
                  >
                    {item.templates.map((template) => (
                      <Button
                        key={template.key}
                        size="small"
                        variant="outlined"
                        onClick={() => generateDocument(item, template)}
                      >
                        + {template.title}
                      </Button>
                    ))}
                  </Stack>
                )}

                {(documentsByItem[item.id] || []).map((doc) => (
                  <Card key={doc.id} variant="outlined" sx={{ marginTop: 1 }}>
                    <CardContent>
                      <Stack
                        direction="row"
                        justifyContent="space-between"
                        alignItems="center"
                        spacing={2}
                      >
                        <Typography variant="subtitle2">{doc.title}</Typography>
                        <Button size="small" onClick={() => downloadDocument(doc)}>
                          {t('cabinetDownload')}
                        </Button>
                      </Stack>
                      <Box
                        component="pre"
                        sx={{
                          whiteSpace: 'pre-wrap',
                          fontFamily: 'inherit',
                          fontSize: 13,
                          maxHeight: 220,
                          overflow: 'auto',
                          margin: 0,
                        }}
                      >
                        {doc.content}
                      </Box>
                    </CardContent>
                  </Card>
                ))}
              </CardContent>
            </Card>
          ))}
        </Stack>
      </Stack>
    );
  }

  return (
    <Stack spacing={3}>
      {error && <Alert severity="error">{error}</Alert>}

      <Stack
        direction="row"
        justifyContent="space-between"
        alignItems="center"
        flexWrap="wrap"
        useFlexGap
      >
        <div>
          <Typography variant="h5">{account.organization.name}</Typography>
          <Typography variant="body2" color="text.secondary">
            {account.user.email}
          </Typography>
        </div>
        <Button variant="outlined" onClick={handleLogout}>
          {t('cabinetLogout')}
        </Button>
      </Stack>

      <Card>
        <CardContent>
          <Typography variant="h6" gutterBottom>
            {t('cabinetNewSystem')}
          </Typography>
          <Box component="form" onSubmit={submitSystem}>
            <Stack spacing={2}>
              <Stack direction={{ xs: 'column', md: 'row' }} spacing={2}>
                <TextField
                  label={t('cabinetSystemName')}
                  value={systemForm.name}
                  onChange={updateSystemField('name')}
                  required
                  fullWidth
                />
                <TextField
                  label={t('cabinetSystemPurpose')}
                  value={systemForm.purpose}
                  onChange={updateSystemField('purpose')}
                  fullWidth
                />
              </Stack>

              <Stack direction={{ xs: 'column', md: 'row' }} spacing={2}>
                <FormControl fullWidth>
                  <InputLabel id="cabinet-role-label">{t('aiClassifyRole')}</InputLabel>
                  <Select
                    labelId="cabinet-role-label"
                    value={systemForm.role}
                    label={t('aiClassifyRole')}
                    onChange={updateSystemField('role')}
                  >
                    {SYSTEM_ROLE_OPTIONS.map((option) => (
                      <MenuItem key={option.value} value={option.value}>
                        {t(option.key)}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
                <FormControl fullWidth>
                  <InputLabel id="cabinet-sector-label">{t('aiClassifySector')}</InputLabel>
                  <Select
                    labelId="cabinet-sector-label"
                    value={systemForm.sector}
                    label={t('aiClassifySector')}
                    onChange={updateSystemField('sector')}
                  >
                    {SECTOR_OPTIONS.map((option) => (
                      <MenuItem key={option.value} value={option.value}>
                        {t(option.key)}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Stack>

              <Box
                sx={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
                  gap: 0.5,
                }}
              >
                {FLAG_OPTIONS.map((option) => (
                  <FormControlLabel
                    key={option.field}
                    control={
                      <Checkbox
                        checked={systemForm[option.field]}
                        onChange={updateSystemField(option.field)}
                      />
                    }
                    label={t(option.key)}
                  />
                ))}
              </Box>

              <Button variant="contained" type="submit" disabled={systemBusy}>
                {systemBusy ? t('cabinetCreating') : t('cabinetCreate')}
              </Button>
            </Stack>
          </Box>
        </CardContent>
      </Card>

      <Box>
        <Typography variant="h6" gutterBottom>
          {t('cabinetMySystems')}
        </Typography>
        {systems.length === 0 ? (
          <Alert severity="info">{t('cabinetEmptySystems')}</Alert>
        ) : (
          <Stack spacing={1}>
            {systems.map((system) => (
              <Card
                key={system.id}
                variant="outlined"
                sx={{ cursor: 'pointer' }}
                onClick={() => openSystem(system.id)}
              >
                <CardContent>
                  <Stack
                    direction="row"
                    spacing={2}
                    alignItems="center"
                    flexWrap="wrap"
                    useFlexGap
                  >
                    <Typography sx={{ fontWeight: 600 }}>{system.name}</Typography>
                    <Chip
                      size="small"
                      color={RISK_COLORS[system.risk_tier] || 'default'}
                      label={t(RISK_LABELS[system.risk_tier] || system.risk_tier)}
                    />
                    <Typography variant="body2" color="text.secondary">
                      {system.progress.done}/{system.progress.total}
                    </Typography>
                  </Stack>
                  <LinearProgress
                    variant="determinate"
                    value={
                      system.progress.total
                        ? (system.progress.done / system.progress.total) * 100
                        : 0
                    }
                    sx={{ marginTop: 1 }}
                  />
                </CardContent>
              </Card>
            ))}
          </Stack>
        )}
      </Box>
    </Stack>
  );
}
