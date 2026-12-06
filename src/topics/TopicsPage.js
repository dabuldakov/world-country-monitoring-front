import { useEffect, useState } from 'react';
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Alert,
  Box,
  Chip,
  CircularProgress,
  Stack,
  Typography,
} from '@mui/material';

import { useApplicationContext } from '../provider/CountriesProvider';
import { fetchTopic, fetchTopics } from '../rest/ComplianceService';

const TOPIC_LABELS = {
  conformity: 'topicConformity',
  data_protection: 'topicDataProtection',
  documentation: 'topicDocumentation',
  governance: 'topicGovernance',
  human_oversight: 'topicHumanOversight',
  incident_reporting: 'topicIncidentReporting',
  market_monitoring: 'topicMarketMonitoring',
  prohibitions: 'topicProhibitions',
  registration: 'topicRegistration',
  risk_management: 'topicRiskManagement',
  security: 'topicSecurity',
  training: 'topicTraining',
  transparency: 'topicTransparency',
};

const SEVERITY_COLORS = {
  critical: 'error',
  high: 'warning',
  medium: 'info',
  low: 'default',
};

export function TopicsPage() {
  const { t } = useApplicationContext();
  const [topics, setTopics] = useState([]);
  const [selected, setSelected] = useState('');
  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    fetchTopics()
      .then((items) => {
        if (!active) {
          return;
        }
        setTopics(items);
        setSelected((current) => current || items[0]?.key || '');
      })
      .catch(() => {
        if (active) {
          setError(t('topicsError'));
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
  }, [t]);

  useEffect(() => {
    if (!selected) {
      return undefined;
    }
    let active = true;
    setDetail(null);
    setError('');
    fetchTopic(selected)
      .then((data) => {
        if (active) {
          setDetail(data);
        }
      })
      .catch(() => {
        if (active) {
          setError(t('topicsError'));
        }
      });
    return () => {
      active = false;
    };
  }, [selected, t]);

  const labelFor = (topic) => (TOPIC_LABELS[topic.key] ? t(TOPIC_LABELS[topic.key]) : topic.name);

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

  return (
    <Stack spacing={3}>
      <div>
        <Typography variant="h5">{t('topics')}</Typography>
        <Typography color="text.secondary">{t('topicsHint')}</Typography>
      </div>

      <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
        {topics.map((topic) => (
          <Chip
            key={topic.key}
            clickable
            color={selected === topic.key ? 'primary' : 'default'}
            variant={selected === topic.key ? 'filled' : 'outlined'}
            label={`${labelFor(topic)} (${topic.obligation_count})`}
            onClick={() => setSelected(topic.key)}
          />
        ))}
      </Stack>

      {detail && (
        <>
          <Typography variant="h6">
            {labelFor(detail.topic)} · {detail.total} {t('topicsObligations')}
          </Typography>

          {detail.jurisdictions.map((jurisdiction) => (
            <Box key={jurisdiction.code}>
              <Typography variant="subtitle1" gutterBottom>
                {jurisdiction.name} <Chip size="small" label={jurisdiction.code} />
              </Typography>
              {jurisdiction.obligations.map((item) => (
                <Accordion key={item.key} disableGutters>
                  <AccordionSummary expandIcon={<Typography component="span">▾</Typography>}>
                    <Stack
                      direction="row"
                      spacing={1}
                      alignItems="center"
                      flexWrap="wrap"
                      useFlexGap
                    >
                      <Typography sx={{ fontWeight: 600 }}>{item.title}</Typography>
                      {item.article && (
                        <Chip size="small" label={`${t('aiArticle')} ${item.article}`} />
                      )}
                      <Chip
                        size="small"
                        color={SEVERITY_COLORS[item.severity] || 'default'}
                        label={item.severity}
                      />
                    </Stack>
                  </AccordionSummary>
                  <AccordionDetails>
                    <Typography>{item.summary}</Typography>
                  </AccordionDetails>
                </Accordion>
              ))}
            </Box>
          ))}
        </>
      )}
    </Stack>
  );
}
