import { useApplicationContext } from '../provider/CountriesProvider';

export function EconomicButton({ activeGroup, setActiveGroup }) {
  const { t } = useApplicationContext();

  return (
    <div>
      <button
        style={{
          padding: '6px 16px',
          background: activeGroup === 'economic' ? '#1976d2' : '#e0e0e0',
          color: activeGroup === 'economic' ? '#fff' : '#333',
          border: 'none',
          borderRadius: 4,
          cursor: 'pointer',
          fontWeight: 500,
        }}
        onClick={() => setActiveGroup('economic')}
      >
        {t('economic')}
      </button>
    </div>
  );
}

export function SocialButton({ activeGroup, setActiveGroup }) {
  const { t } = useApplicationContext();

  return (
    <div>
      <button
        style={{
          padding: '6px 16px',
          background: activeGroup === 'social' ? '#1976d2' : '#e0e0e0',
          color: activeGroup === 'social' ? '#fff' : '#333',
          border: 'none',
          borderRadius: 4,
          cursor: 'pointer',
          fontWeight: 500,
        }}
        onClick={() => setActiveGroup('social')}
      >
        {t('social')}
      </button>
    </div>
  );
}

export function AiEnergyButton({ activeGroup, setActiveGroup }) {
  const { t } = useApplicationContext();

  return (
    <div>
      <button
        style={{
          padding: '6px 16px',
          background: activeGroup === 'ai' ? '#1976d2' : '#e0e0e0',
          color: activeGroup === 'ai' ? '#fff' : '#333',
          border: 'none',
          borderRadius: 4,
          cursor: 'pointer',
          fontWeight: 500,
        }}
        onClick={() => setActiveGroup('ai')}
      >
        {t('aiEnergy')}
      </button>
    </div>
  );
}

export function CabinetButton({ activeGroup, setActiveGroup }) {
  const { t } = useApplicationContext();

  return (
    <div>
      <button
        style={{
          padding: '6px 16px',
          background: activeGroup === 'cabinet' ? '#1976d2' : '#e0e0e0',
          color: activeGroup === 'cabinet' ? '#fff' : '#333',
          border: 'none',
          borderRadius: 4,
          cursor: 'pointer',
          fontWeight: 500,
        }}
        onClick={() => setActiveGroup('cabinet')}
      >
        {t('cabinet')}
      </button>
    </div>
  );
}

export function TopicsButton({ activeGroup, setActiveGroup }) {
  const { t } = useApplicationContext();

  return (
    <div>
      <button
        style={{
          padding: '6px 16px',
          background: activeGroup === 'topics' ? '#1976d2' : '#e0e0e0',
          color: activeGroup === 'topics' ? '#fff' : '#333',
          border: 'none',
          borderRadius: 4,
          cursor: 'pointer',
          fontWeight: 500,
        }}
        onClick={() => setActiveGroup('topics')}
      >
        {t('topics')}
      </button>
    </div>
  );
}
