// Pushes streak data to the iOS home screen widget (targets/widget) through the shared App Group.
// No-op on web/Android and when the native module isn't in the build (e.g. Expo Go).
import { Platform } from 'react-native';
import type { Streak } from './api';

const GROUP = 'group.app.outft.ios';

export function updateWidget(st: Streak, name: string) {
  if (Platform.OS !== 'ios') return;
  try {
    const { ExtensionStorage } = require('@bacons/apple-targets');
    const days = Array.from({ length: 7 }, (_, i) => {
      const ago = 6 - i;
      const startAgo = st.logged_today ? 0 : 1;
      return st.current > 0 && ago >= startAgo && ago < startAgo + st.current ? '1' : '0';
    }).join('');
    const s = new ExtensionStorage(GROUP);
    s.set('streak', st.current);
    s.set('longest', st.longest);
    s.set('loggedToday', st.logged_today ? 1 : 0);
    s.set('days', days);
    s.set('name', name);
    ExtensionStorage.reloadWidget();
  } catch (e) { /* module unavailable: ignore */ }
}
