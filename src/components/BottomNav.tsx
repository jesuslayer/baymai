import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Link, usePathname } from 'expo-router';
import { colors } from '@/src/theme';
import { useT } from '@/src/i18n';

export function BottomNav() {
  const path = usePathname();
  const { t } = useT();
  const items: [string, string][] = [
    ['/', t('nav.assistant')],
    ['/vault', t('nav.vault')],
    ['/settings', t('nav.settings')],
  ];
  return (
    <View style={styles.nav}>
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
  nav: { flexDirection: 'row', backgroundColor: colors.paper, borderTopWidth: 1, borderTopColor: colors.line, paddingVertical: 12 },
  item: { flex: 1, alignItems: 'center' },
  label: { color: colors.muted, fontSize: 12, fontWeight: '600' },
  active: { color: colors.accent },
});
