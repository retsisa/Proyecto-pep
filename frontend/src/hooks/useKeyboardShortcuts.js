import { useEffect } from 'react';

export default function useKeyboardShortcuts(shortcuts) {
  useEffect(() => {
    const handler = (e) => {
      const ctrl = e.ctrlKey || e.metaKey;
      for (const s of shortcuts) {
        if (ctrl && s.key && e.key.toLowerCase() === s.key.toLowerCase()) {
          const needsShift = s.shift || false;
          if (e.shiftKey === needsShift) {
            e.preventDefault();
            s.action(e);
            return;
          }
        }
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [shortcuts]);
}
