// Switches the game to borderless, so the widget can show over it; needs the client open.
import { useState } from 'react';
import { setBorderless } from '../../../core/lcu/windowMode.ts';
import { useService, useStore } from '../../../shared/hooks/services.tsx';
import { useT } from '../../../shared/i18n/useT.ts';
import { ToastController } from '../../../shared/ui/overlays/ToastController.ts';
import { ClientService } from '../../client/index.ts';

export function BorderlessButton() {
  const t = useT();
  const client = useService(ClientService);
  const { lcu } = useStore(client.store);
  const toast = useService(ToastController);
  const [busy, setBusy] = useState(false);
  const apply = async () => {
    setBusy(true);
    const result = await setBorderless(client.lcu).catch(() => 'failed' as const);
    setBusy(false);
    toast.show(t(`borderless.${result}`), { error: result === 'failed' });
  };
  return (
    <button className="btn" disabled={busy || !lcu.connected} title={lcu.connected ? undefined : t('borderless.offline')} onClick={() => { void apply(); }}>
      {t('borderless.set')}
    </button>
  );
}
