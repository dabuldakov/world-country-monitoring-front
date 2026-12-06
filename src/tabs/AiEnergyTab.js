import { useEffect, useMemo, useState } from 'react';
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Alert,
  Box,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  FormControl,
  InputLabel,
  MenuItem,
  Select,
  Stack,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from '@mui/material';

import { formatDate } from '../i18n/locales';
import { useApplicationContext } from '../provider/CountriesProvider';
import { fetchJurisdictionProfile, fetchJurisdictions } from '../rest/ComplianceService';

const ROLE_OPTIONS = [
  { value: 'all', key: 'roleAll' },
  { value: 'provider', key: 'roleProvider' },
  { value: 'deployer', key: 'roleDeployer' },
  { value: 'gpai_provider', key: 'roleGpaiProvider' },
];

const SEVERITY_COLORS = {
  critical: 'error',
  high: 'warning',
  medium: 'info',
  low: 'default',
};

const formatMoney = (value) => {
  if (value === null || value === undefined) {
    return '—';
  }
  return new Intl.NumberFormat('en', {
    style: 'currency',
    currency: 'EUR',
    maximumFractionDigits: 0,
  }).format(value);
};

export function AiEnergyTab() {
  const { locale, t } = useApplicationContext();
  const [jurisdictions, setJurisdictions] = useState([]);
  const [selectedCode, setSelectedCode] = useState('');
  const [profile, setProfile] = useState(null);
  const [role, setRole] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    fetchJurisdictions()
      .then((items) => {
        if (!active) {
          return;
        }
        setJurisdictions(items);
        setSelectedCode((current) => current || items[0]?.code || '');
      })
      .catch(() => {
        if (active) {
          setError(t('aiError'));
        }
      });
    return () => {
      active = false;
    };
  }, [t]);

  useEffect(() => {
    if (!selectedCode) {
      return undefined;
    }
    let active = true;
    setLoading(true);
    setError('');
    fetchJurisdictionProfile(selectedCode)
      .then((data) => {
        if (active) {
          setProfile(data);
        }
      })
      .catch(() => {
        if (active) {
          setError(t('aiError'));
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, [selectedCode, t]);

  const regime = profile?.regimes?.[0];

  const obligations = useMemo(() => {
    const all = profile?.regimes?.flatMap((item) => item.obligations) || [];
    return role === 'all' ? all : all.filter((item) => item.roles.includes(role));
  }, [profile, role]);

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', padding: 4 }}>
        <CircularProgress />
      </Box>
    );
  }

  if (error) {
    return <Alert severity="error">{error}</Alert>;
  }

  if (!profile || !regime) {
    return <Alert severity="info">{t('aiNoData')}</Alert>;
  }

  return (
    <Stack spacing={3}>
      <Stack direction="row" spacing={2} alignItems="center" flexWrap="wrap" useFlexGap>
        <FormControl size="small" sx={{ minWidth: 240 }}>
          <InputLabel id="jurisdiction-select-label">{t('aiJurisdiction')}</InputLabel>
          <Select
            labelId="jurisdiction-select-label"
            value={selectedCode}
            label={t('aiJurisdiction')}
            onChange={(event) => setSelectedCode(event.target.value)}
          >
            {jurisdictions.map((item) => (
              <MenuItem key={item.code} value={item.code}>
                {item.name} ({item.code})
              </MenuItem>
            ))}
          </Select>
        </FormControl>
        <ToggleButtonGroup
          size="small"
          exclusive
          value={role}
          onChange={(_event, value) => value && setRole(value)}
        >
          {ROLE_OPTIONS.map((option) => (
            <ToggleButton key={option.value} value={option.value}>
              {t(option.key)}
            </ToggleButton>
          ))}
        </ToggleButtonGroup>
      </Stack>

      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
          gap: 2,
        }}
      >
        <Card>
          <CardContent>
            <Typography variant="h4">{regime.obligation_count}</Typography>
            <Typography color="text.secondary">{t('aiObligations')}</Typography>
          </CardContent>
        </Card>
        <Card>
          <CardContent>
            <Typography variant="h4">{regime.deadlines.length}</Typography>
            <Typography color="text.secondary">{t('aiDeadlines')}</Typography>
          </CardContent>
        </Card>
        <Card>
          <CardContent>
            <Typography variant="h4">
              {formatMoney(regime.penalties[0]?.max_amount_eur)}
            </Typography>
            <Typography color="text.secondary">{t('aiPenalties')}</Typography>
          </CardContent>
        </Card>
      </Box>

      <Card>
        <CardContent>
          <Typography variant="h6">{t('aiEnergyTitle')}</Typography>
          <Typography color="text.secondary" sx={{ marginBottom: 1 }}>
            {t('aiEnergySoon')}
          </Typography>
          <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
            {[
              'aiEnergyElectricity',
              'aiEnergyCapacity',
              'aiEnergyGrid',
              'aiEnergyPpa',
            ].map((key) => (
              <Chip key={key} label={t(key)} variant="outlined" />
            ))}
          </Stack>
        </CardContent>
      </Card>

      <Box>
        <Typography variant="h6" gutterBottom>
          {t('aiObligations')}
        </Typography>
        {obligations.map((item) => (
          <Accordion key={item.key} disableGutters>
            <AccordionSummary expandIcon={<Typography component="span">▾</Typography>}>
              <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
                <Typography sx={{ fontWeight: 600 }}>{item.title}</Typography>
                {item.article && (
                  <Chip size="small" label={`${t('aiArticle')} ${item.article}`} />
                )}
                <Chip
                  size="small"
                  color={SEVERITY_COLORS[item.severity] || 'default'}
                  label={item.severity}
                />
                {item.roles.map((itemRole) => (
                  <Chip key={itemRole} size="small" variant="outlined" label={itemRole} />
                ))}
              </Stack>
            </AccordionSummary>
            <AccordionDetails>
              <Typography sx={{ marginBottom: 1 }}>{item.summary}</Typography>
              <Typography variant="body2" color="text.secondary">
                {t('aiAppliesFrom')}:{' '}
                {item.applies_from ? formatDate(item.applies_from, locale) : '—'}
              </Typography>
              {item.verification_status === 'draft' && (
                <Alert severity="warning" sx={{ marginTop: 1 }}>
                  {t('aiDraftWarning')}
                </Alert>
              )}
            </AccordionDetails>
          </Accordion>
        ))}
        {obligations.length === 0 && <Alert severity="info">{t('aiNoData')}</Alert>}
      </Box>

      <Box>
        <Typography variant="h6" gutterBottom>
          {t('aiDeadlines')}
        </Typography>
        <Stack spacing={1}>
          {regime.deadlines.map((deadline) => (
            <Card key={deadline.key} variant="outlined">
              <CardContent sx={{ paddingY: 1.5 }}>
                <Stack direction="row" spacing={2} alignItems="baseline">
                  <Typography sx={{ minWidth: 120, fontWeight: 600 }}>
                    {formatDate(deadline.due_date, locale)}
                  </Typography>
                  <div>
                    <Typography>{deadline.phase}</Typography>
                    {deadline.note && (
                      <Typography variant="body2" color="text.secondary">
                        {deadline.note}
                      </Typography>
                    )}
                  </div>
                </Stack>
              </CardContent>
            </Card>
          ))}
        </Stack>
      </Box>

      <Box>
        <Typography variant="h6" gutterBottom>
          {t('aiPenalties')}
        </Typography>
        <Stack spacing={1}>
          {regime.penalties.map((penalty) => (
            <Card key={penalty.key} variant="outlined">
              <CardContent sx={{ paddingY: 1.5 }}>
                <Typography sx={{ fontWeight: 600 }}>
                  {formatMoney(penalty.max_amount_eur)}
                  {penalty.max_percent_turnover
                    ? ` / ${penalty.max_percent_turnover}% ${t('aiTurnover')}`
                    : ''}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  {penalty.notes}
                </Typography>
              </CardContent>
            </Card>
          ))}
        </Stack>
      </Box>

      <Typography variant="caption" color="text.secondary">
        {t('aiSource')}:{' '}
        <a href={regime.source_url} target="_blank" rel="noreferrer">
          {regime.source_url}
        </a>
      </Typography>
    </Stack>
  );
}
