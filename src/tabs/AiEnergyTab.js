import { useEffect, useMemo, useState } from 'react';
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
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
  MenuItem,
  Select,
  Stack,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from '@mui/material';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

import { formatDate } from '../i18n/locales';
import { useApplicationContext } from '../provider/CountriesProvider';
import {
  classifySystem,
  fetchCountryEnergy,
  fetchJurisdictionProfile,
  fetchJurisdictions,
} from '../rest/ComplianceService';

export const ROLE_OPTIONS = [
  { value: 'all', key: 'roleAll' },
  { value: 'provider', key: 'roleProvider' },
  { value: 'deployer', key: 'roleDeployer' },
  { value: 'gpai_provider', key: 'roleGpaiProvider' },
];

const CLASSIFY_ROLE_OPTIONS = ROLE_OPTIONS.filter((option) => option.value !== 'all');

export const SECTOR_OPTIONS = [
  { value: '', key: 'aiClassifySectorNone' },
  { value: 'biometrics', key: 'aiSectorBiometrics' },
  { value: 'critical_infrastructure', key: 'aiSectorCritical' },
  { value: 'education', key: 'aiSectorEducation' },
  { value: 'employment', key: 'aiSectorEmployment' },
  { value: 'essential_services', key: 'aiSectorEssential' },
  { value: 'law_enforcement', key: 'aiSectorLawEnforcement' },
  { value: 'migration', key: 'aiSectorMigration' },
  { value: 'justice', key: 'aiSectorJustice' },
];

export const FLAG_OPTIONS = [
  { field: 'interacts_with_people', key: 'aiFlagInteracts' },
  { field: 'generates_content', key: 'aiFlagGenerates' },
  { field: 'emotion_recognition', key: 'aiFlagEmotion' },
  { field: 'product_safety_component', key: 'aiFlagProductSafety' },
  { field: 'is_gpai', key: 'aiFlagGpai' },
  { field: 'systemic_risk', key: 'aiFlagSystemic' },
  { field: 'uses_prohibited_practice', key: 'aiFlagProhibited' },
];

const SEVERITY_COLORS = {
  critical: 'error',
  high: 'warning',
  medium: 'info',
  low: 'default',
};

export const RISK_COLORS = {
  prohibited: 'error',
  high: 'warning',
  limited: 'info',
  minimal: 'success',
  gpai: 'secondary',
  gpai_systemic: 'secondary',
};

export const RISK_LABELS = {
  prohibited: 'aiRiskProhibited',
  high: 'aiRiskHigh',
  limited: 'aiRiskLimited',
  minimal: 'aiRiskMinimal',
  gpai: 'aiRiskGpai',
  gpai_systemic: 'aiRiskGpaiSystemic',
};

const ENERGY_LABELS = {
  electricity_per_capita: 'aiEnergyElectricityPerCapita',
  share_electricity_renewables: 'aiEnergyRenewablesShare',
  energy_use_per_capita: 'aiEnergyUsePerCapita',
  data_centre_share_electricity: 'aiEnergyDataCentresShare',
};

const EMPTY_CLASSIFICATION = {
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

const formatEnergyValue = (value, unit) => {
  if (unit === '%') {
    return `${value.toFixed(2)}%`;
  }
  return `${new Intl.NumberFormat(undefined, { maximumFractionDigits: 0 }).format(value)} ${unit}`;
};

const formatCompact = (value) =>
  new Intl.NumberFormat(undefined, {
    notation: 'compact',
    maximumFractionDigits: 1,
  }).format(value);

function ObligationList({ items, locale, t }) {
  if (!items.length) {
    return <Alert severity="info">{t('aiNoData')}</Alert>;
  }

  return items.map((item) => (
    <Accordion key={item.key} disableGutters>
      <AccordionSummary expandIcon={<Typography component="span">▾</Typography>}>
        <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
          <Typography sx={{ fontWeight: 600 }}>{item.title}</Typography>
          {item.article && <Chip size="small" label={`${t('aiArticle')} ${item.article}`} />}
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
          {t('aiAppliesFrom')}: {item.applies_from ? formatDate(item.applies_from, locale) : '—'}
        </Typography>
        {item.evidence?.length > 0 && (
          <Box sx={{ marginTop: 1 }}>
            <Typography variant="subtitle2">{t('aiEvidence')}</Typography>
            <Box component="ul" sx={{ paddingInlineStart: 2, margin: 0 }}>
              {item.evidence.map((evidence) => (
                <li key={evidence.key}>
                  <Typography variant="body2">
                    {evidence.title} · {evidence.type}
                    {evidence.template ? ` · ${t('aiTemplateAvailable')}` : ''}
                  </Typography>
                </li>
              ))}
            </Box>
          </Box>
        )}
        {item.verification_status === 'draft' && (
          <Alert severity="warning" sx={{ marginTop: 1 }}>
            {t('aiDraftWarning')}
          </Alert>
        )}
      </AccordionDetails>
    </Accordion>
  ));
}

export function AiEnergyTab() {
  const { locale, selectedCountry, t } = useApplicationContext();
  const [jurisdictions, setJurisdictions] = useState([]);
  const [selectedCode, setSelectedCode] = useState('');
  const [profile, setProfile] = useState(null);
  const [role, setRole] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [classificationForm, setClassificationForm] = useState(EMPTY_CLASSIFICATION);
  const [classification, setClassification] = useState(null);
  const [classifying, setClassifying] = useState(false);
  const [classificationError, setClassificationError] = useState('');
  const [energy, setEnergy] = useState(null);
  const [energyKey, setEnergyKey] = useState('');
  const [regimeKey, setRegimeKey] = useState('all');
  const [search, setSearch] = useState('');

  useEffect(() => {
    let active = true;
    fetchJurisdictions()
      .then((items) => {
        if (!active) {
          return;
        }
        setJurisdictions(items);
        setSelectedCode((current) => {
          if (current) {
            return current;
          }
          return items.some((item) => item.code === 'EU') ? 'EU' : items[0]?.code || '';
        });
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

  useEffect(() => {
    let active = true;
    fetchCountryEnergy(selectedCountry)
      .then((data) => {
        if (active) {
          setEnergy(data);
        }
      })
      .catch(() => {
        if (active) {
          setEnergy(null);
        }
      });
    return () => {
      active = false;
    };
  }, [selectedCountry]);

  useEffect(() => {
    if (!energy?.indicators?.length) {
      return;
    }
    setEnergyKey((current) =>
      energy.indicators.some((indicator) => indicator.key === current)
        ? current
        : energy.indicators[0].key,
    );
  }, [energy]);

  useEffect(() => {
    setRegimeKey('all');
  }, [selectedCode]);

  const regimes = profile?.regimes || [];
  const allDeadlines = regimes.flatMap((item) =>
    item.deadlines.map((deadline) => ({
      ...deadline,
      regime: item.short_name || item.name,
    })),
  );
  const allPenalties = regimes.flatMap((item) =>
    item.penalties.map((penalty) => ({
      ...penalty,
      regime: item.short_name || item.name,
    })),
  );
  const obligationCount = regimes.reduce((sum, item) => sum + item.obligation_count, 0);
  const maxPenalty = regimes.reduce(
    (max, item) =>
      Math.max(max, ...item.penalties.map((penalty) => penalty.max_amount_eur || 0)),
    0,
  );

  const selectedEnergy = energy?.indicators?.find(
    (indicator) => indicator.key === energyKey,
  );

  const obligations = useMemo(() => {
    const all = (profile?.regimes || [])
      .filter((item) => regimeKey === 'all' || item.key === regimeKey)
      .flatMap((item) => item.obligations);
    const byRole = role === 'all' ? all : all.filter((item) => item.roles.includes(role));
    const query = search.trim().toLowerCase();
    if (!query) {
      return byRole;
    }
    return byRole.filter((item) =>
      [item.title, item.summary, item.key, item.article]
        .filter(Boolean)
        .some((field) => String(field).toLowerCase().includes(query)),
    );
  }, [profile, regimeKey, role, search]);

  const updateClassification = (field) => (event) => {
    const value = event.target.type === 'checkbox' ? event.target.checked : event.target.value;
    setClassificationForm((current) => ({ ...current, [field]: value }));
  };

  const runClassification = async () => {
    setClassifying(true);
    setClassificationError('');
    try {
      const payload = {
        ...classificationForm,
        sector: classificationForm.sector || null,
      };
      setClassification(await classifySystem(payload));
    } catch {
      setClassificationError(t('aiClassifyError'));
    } finally {
      setClassifying(false);
    }
  };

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

  if (!profile || regimes.length === 0) {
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
        <FormControl size="small" sx={{ minWidth: 220 }}>
          <InputLabel id="regime-select-label">{t('aiRegime')}</InputLabel>
          <Select
            labelId="regime-select-label"
            value={regimeKey}
            label={t('aiRegime')}
            onChange={(event) => setRegimeKey(event.target.value)}
          >
            <MenuItem value="all">{t('aiAllRegimes')}</MenuItem>
            {regimes.map((item) => (
              <MenuItem key={item.key} value={item.key}>
                {item.short_name || item.name}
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
        <TextField
          size="small"
          label={t('aiSearchObligations')}
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          sx={{ minWidth: 240 }}
        />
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
            <Typography variant="h4">{obligationCount}</Typography>
            <Typography color="text.secondary">{t('aiObligations')}</Typography>
          </CardContent>
        </Card>
        <Card>
          <CardContent>
            <Typography variant="h4">{allDeadlines.length}</Typography>
            <Typography color="text.secondary">{t('aiDeadlines')}</Typography>
          </CardContent>
        </Card>
        <Card>
          <CardContent>
            <Typography variant="h4">
              {formatMoney(maxPenalty)}
            </Typography>
            <Typography color="text.secondary">{t('aiPenalties')}</Typography>
          </CardContent>
        </Card>
      </Box>

      <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
        {regimes.map((item) => {
          const reviewed =
            (item.verification?.reviewed || 0) + (item.verification?.verified || 0);
          return (
            <Chip
              key={item.key}
              size="small"
              color={reviewed > 0 ? 'success' : 'default'}
              variant={reviewed > 0 ? 'filled' : 'outlined'}
              label={`${item.short_name || item.name}: ${reviewed}/${item.obligation_count} ${t('aiReviewed')}`}
            />
          );
        })}
      </Stack>

      <Card>
        <CardContent>
          <Typography variant="h6">{t('aiClassifyTitle')}</Typography>
          <Typography color="text.secondary" sx={{ marginBottom: 2 }}>
            {t('aiClassifyHint')}
          </Typography>

          <Stack direction="row" spacing={2} flexWrap="wrap" useFlexGap sx={{ marginBottom: 2 }}>
            <FormControl size="small" sx={{ minWidth: 220 }}>
              <InputLabel id="classify-role-label">{t('aiClassifyRole')}</InputLabel>
              <Select
                labelId="classify-role-label"
                value={classificationForm.role}
                label={t('aiClassifyRole')}
                onChange={updateClassification('role')}
              >
                {CLASSIFY_ROLE_OPTIONS.map((option) => (
                  <MenuItem key={option.value} value={option.value}>
                    {t(option.key)}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
            <FormControl size="small" sx={{ minWidth: 260 }}>
              <InputLabel id="classify-sector-label">{t('aiClassifySector')}</InputLabel>
              <Select
                labelId="classify-sector-label"
                value={classificationForm.sector}
                label={t('aiClassifySector')}
                onChange={updateClassification('sector')}
              >
                {SECTOR_OPTIONS.map((option) => (
                  <MenuItem key={option.value} value={option.value}>
                    {t(option.key)}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Stack>

          <Typography variant="subtitle2" gutterBottom>
            {t('aiClassifyFlags')}
          </Typography>
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
              gap: 0.5,
              marginBottom: 2,
            }}
          >
            {FLAG_OPTIONS.map((option) => (
              <FormControlLabel
                key={option.field}
                control={
                  <Checkbox
                    checked={classificationForm[option.field]}
                    onChange={updateClassification(option.field)}
                  />
                }
                label={t(option.key)}
              />
            ))}
          </Box>

          <Button variant="contained" onClick={runClassification} disabled={classifying}>
            {classifying ? t('aiClassifyRunning') : t('aiClassifyRun')}
          </Button>

          {classificationError && (
            <Alert severity="error" sx={{ marginTop: 2 }}>
              {classificationError}
            </Alert>
          )}

          {classification && (
            <Box sx={{ marginTop: 3 }}>
              <Stack
                direction="row"
                spacing={2}
                alignItems="center"
                flexWrap="wrap"
                useFlexGap
                sx={{ marginBottom: 1 }}
              >
                <Typography variant="h6">{t('aiClassifyResult')}</Typography>
                <Chip
                  color={RISK_COLORS[classification.risk_tier] || 'default'}
                  label={t(RISK_LABELS[classification.risk_tier] || classification.risk_tier)}
                />
                <Typography variant="caption" color="text.secondary">
                  {t('aiRulesVersion')}: {classification.rules_version}
                </Typography>
              </Stack>

              <Box component="ul" sx={{ paddingInlineStart: 2, marginBottom: 2 }}>
                {classification.rationale.map((reason) => (
                  <li key={reason}>
                    <Typography variant="body2">{reason}</Typography>
                  </li>
                ))}
              </Box>

              <Typography variant="subtitle1" gutterBottom>
                {t('aiObligations')} ({classification.obligation_count})
              </Typography>
              <ObligationList
                items={classification.obligations}
                locale={locale}
                t={t}
              />

              <Alert severity="info" sx={{ marginTop: 2 }}>
                {t('aiClassifyDisclaimer')}
              </Alert>
            </Box>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardContent>
          <Typography variant="h6">{t('aiEnergyTitle')}</Typography>
          <Typography color="text.secondary" sx={{ marginBottom: 2 }}>
            {t('aiEnergyHint')}
          </Typography>
          {energy?.indicators?.length ? (
            <>
              <ToggleButtonGroup
                size="small"
                exclusive
                value={energyKey}
                onChange={(_event, value) => value && setEnergyKey(value)}
                sx={{ marginBottom: 2, flexWrap: 'wrap' }}
              >
                {energy.indicators.map((indicator) => (
                  <ToggleButton key={indicator.key} value={indicator.key}>
                    {t(ENERGY_LABELS[indicator.key] || indicator.name)}
                  </ToggleButton>
                ))}
              </ToggleButtonGroup>

              {selectedEnergy && (
                <>
                  <Typography variant="h5">
                    {formatEnergyValue(selectedEnergy.latest.value, selectedEnergy.unit)}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    {selectedEnergy.latest.year} · {selectedEnergy.source}
                  </Typography>
                  <Box sx={{ height: 300, marginTop: 2 }}>
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={selectedEnergy.series}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="year" />
                        <YAxis width={70} tickFormatter={formatCompact} />
                        <Tooltip
                          formatter={(value) =>
                            formatEnergyValue(value, selectedEnergy.unit)
                          }
                        />
                        <Line
                          type="monotone"
                          dataKey="value"
                          dot={false}
                          strokeWidth={2}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </Box>
                </>
              )}
            </>
          ) : (
            <Alert severity="info">{t('aiEnergyNoCountryData')}</Alert>
          )}
          <Typography variant="caption" color="text.secondary" sx={{ display: 'block', marginTop: 1 }}>
            {t('aiEnergyMoreComing')}
          </Typography>
        </CardContent>
      </Card>

      <Box>
        <Typography variant="h6" gutterBottom>
          {t('aiObligations')}
        </Typography>
        <ObligationList items={obligations} locale={locale} t={t} />
      </Box>

      <Box>
        <Typography variant="h6" gutterBottom>
          {t('aiDeadlines')}
        </Typography>
        <Stack spacing={1}>
          {allDeadlines.map((deadline) => (
            <Card key={deadline.key} variant="outlined">
              <CardContent sx={{ paddingY: 1.5 }}>
                <Stack direction="row" spacing={2} alignItems="baseline">
                  <Typography sx={{ minWidth: 120, fontWeight: 600 }}>
                    {formatDate(deadline.due_date, locale)}
                  </Typography>
                  <div>
                    <Typography>
                      {deadline.phase} · {deadline.regime}
                    </Typography>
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
          {allPenalties.map((penalty) => (
            <Card key={penalty.key} variant="outlined">
              <CardContent sx={{ paddingY: 1.5 }}>
                <Typography sx={{ fontWeight: 600 }}>
                  {formatMoney(penalty.max_amount_eur)}
                  {penalty.max_percent_turnover
                    ? ` / ${penalty.max_percent_turnover}% ${t('aiTurnover')}`
                    : ''}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  {penalty.regime}: {penalty.notes}
                </Typography>
              </CardContent>
            </Card>
          ))}
        </Stack>
      </Box>

      <Box>
        {regimes.map((item) => (
          <Typography
            key={item.key}
            variant="caption"
            color="text.secondary"
            sx={{ display: 'block' }}
          >
            {t('aiSource')} ({item.short_name || item.name}):{' '}
            <a href={item.source_url} target="_blank" rel="noreferrer">
              {item.source_url}
            </a>
          </Typography>
        ))}
      </Box>
    </Stack>
  );
}
