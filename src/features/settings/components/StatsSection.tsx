// The patch statistics in use, and a button to read or download new ones.
import { useState } from 'react';
import { errorMessage } from '../../../platform/index.ts';
import { useService, useStore } from '../../../shared/hooks/services.tsx';
import { useT, useTranslator } from '../../../shared/i18n/useT.ts';
import { ToastController } from '../../../shared/ui/overlays/ToastController.ts';
import { StatsService } from '../../stats/index.ts';

export function StatsSection() {
  const t = useT();
  const { lang } = useTranslator();
  const service = useService(StatsService);
  const { stats } = useStore(service.store);
  const toast = useService(ToastController);
  const [busy, setBusy] = useState(false);
  const update = async () => {
    setBusy(true);
    try {
      const loaded = await service.update();
      toast.show(t(loaded ? 'stats.loaded' : 'stats.notFound'), { error: !loaded });
    } catch (e) { toast.show(t('update.failed', { error: errorMessage(e) }), { error: true }); } finally { setBusy(false); }
  };
  return (
    <section className="panel">
      <h2>{t('stats.title')}</h2>
      <p>{stats ? t('stats.info', {
        patch: stats.patch, matches: stats.matches.toLocaleString(lang), platforms: stats.platforms.join(', '), date: new Date(stats.builtAt).toLocaleDateString(lang),
      }) : t('stats.none')}</p>
      <p className="muted small">{t('stats.hint')}</p>
      <div className="row-actions">
        <button className="btn" disabled={busy} onClick={() => { void update(); }}>{t(service.downloadable ? 'stats.download' : 'stats.reload')}</button>
      </div>
    </section>
  );
}
