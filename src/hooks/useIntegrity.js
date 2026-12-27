import { useEffect, useRef, useCallback } from 'react';
import { dataService } from '../services/dataService';

export function useIntegrity(userId, userName) {
  const tabSwitchCount = useRef(0);

  const logEvent = useCallback(async (eventType) => {
    if (!userId || userId === 'ADMIN') return;
    try {
      await dataService.logIntegrityEvent(userId, userName, eventType);
    } catch (err) {
      console.error('Integrity log error:', err);
    }
  }, [userId, userName]);

  useEffect(() => {
    if (!userId || userId === 'ADMIN') return;

    const handleVisibility = () => {
      if (document.hidden) {
        tabSwitchCount.current += 1;
        logEvent('tabSwitch');
      }
    };

    const handleFullscreen = () => {
      if (!document.fullscreenElement) {
        logEvent('fullscreenExit');
      }
    };

    document.addEventListener('visibilitychange', handleVisibility);
    document.addEventListener('fullscreenchange', handleFullscreen);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
      document.removeEventListener('fullscreenchange', handleFullscreen);
    };
  }, [userId, logEvent]);

  return { logEvent, getTabSwitchCount: () => tabSwitchCount.current };
}
