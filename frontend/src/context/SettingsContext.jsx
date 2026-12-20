import { createContext, useContext, useEffect, useState } from 'react';

const KEY = 'chatx:settings';
const defaults = {
  theme: window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'chatx-dark' : 'chatx-light',
  sound: true,
  desktopNotifications: false,
  enterToSend: true,
  showPreviews: true,
};
const SettingsContext = createContext(null);

export function SettingsProvider({ children }) {
  const [settings, setSettings] = useState(() => {
    try {
      return { ...defaults, ...JSON.parse(localStorage.getItem(KEY) || '{}') };
    } catch {
      return defaults;
    }
  });

  useEffect(() => {
    localStorage.setItem(KEY, JSON.stringify(settings));
    document.documentElement.dataset.theme = settings.theme;
  }, [settings]);

  const update = (patch) => setSettings((s) => ({ ...s, ...patch }));
  const toggleTheme = () => update({ theme: settings.theme === 'chatx-dark' ? 'chatx-light' : 'chatx-dark' });

  return <SettingsContext.Provider value={{ settings, update, toggleTheme }}>{children}</SettingsContext.Provider>;
}

export const useSettings = () => useContext(SettingsContext);
