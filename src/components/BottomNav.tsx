import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Link, usePathname } from 'expo-router';
import { colors } from '@/src/theme';
export function BottomNav() {
  const path = usePathname();
  return <View style={styles.nav}>{[['/', 'Asistente'], ['/vault', 'Expediente'], ['/settings', 'Ajustes']].map(([href, label]) => <Link key={href} href={href as any} asChild><Pressable style={styles.item}><Text style={[styles.label, path === href && styles.active]}>{label}</Text></Pressable></Link>)}</View>;
}
const styles = StyleSheet.create({ nav: { flexDirection: 'row', backgroundColor: colors.paper, borderTopWidth: 1, borderTopColor: colors.line, paddingVertical: 12 }, item: { flex: 1, alignItems: 'center' }, label: { color: colors.muted, fontSize: 12, fontWeight: '600' }, active: { color: colors.accent } });
