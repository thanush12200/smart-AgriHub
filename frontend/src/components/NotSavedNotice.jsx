import { useSyncExternalStore } from 'react';
import { browserStorage } from '../api/siteStorage';

export default function NotSavedNotice() {
  const onlyInMemory = useSyncExternalStore(browserStorage.subscribe, () => browserStorage.onlyInMemory);
  if (!onlyInMemory) return null;

  return (
    <p className="mt-4 rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900" role="status">
      This browser has no room left or does not allow websites to save. New entries are only kept until you close or reload this page.
    </p>
  );
}
