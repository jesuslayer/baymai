import { useEffect, useState } from 'react';
import { Keyboard, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Link, usePathname } from 'expo-router';
import { colors } from '@/src/theme';
import { useT } from '@/src/i18n';

export function BottomNav() {
  const path = usePathname();
  const { t } = useT();
  const { bottom } = useSafeAreaInsets();
  const [typing, setTyping] = useState(false);
  useEffect(() => {
    const subs = [
      Keyboard.addListener('keyboardDidShow', () => setTyping(true)),
      Keyboard.addListener('keyboardDidHide', () => setTyping(false)),
    ];
    return () => subs.forEach(s => s.remove());
  }, []);
  const items: [string, string][] = [
    ['/', t('nav.assistant')],
    ['/vault', t('nav.vault')],
    ['/settings', t('nav.settings')],
  ];
  if (typing) return null; // leave the room to the text being written
  return (
    <View style={[styles.nav, { paddingBottom: bottom }]}>
      {items.map(([href, label]) => (
        <Link key={href} href={href as any} asChild>
          <Pressable style={styles.item}>
            <Text style={[styles.label, path === href && styles.active]}>{label}</Text>
          </Pressable>
        </Link>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  nav: { flexDirection: 'row', backgroundColor: colors.paper, borderTopWidth: 1, borderTopColor: colors.line, },
  item: { flex: 1, alignItems: 'center', justifyContent: 'center', minHeight: 48 },
  label: { color: colors.muted, fontSize: 14, fontWeight: '600' },
  active: { color: colors.accent },
});
