import { PropsWithChildren } from 'react';
import { KeyboardAvoidingView, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, spacing } from '@/src/theme';
export function Screen({ children }: PropsWithChildren) {
  // Android draws edge to edge, so the window no longer shrinks for the keyboard: the padding does it.
  return (
    <KeyboardAvoidingView style={styles.safe} behavior="padding">
      <SafeAreaView style={styles.safe} edges={['top']}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">{children}</ScrollView>
      </SafeAreaView>
    </KeyboardAvoidingView>
  );
}
export function Divider() { return <View style={styles.divider} />; }
const styles = StyleSheet.create({ safe: { flex: 1, backgroundColor: colors.canvas }, content: { padding: spacing.lg, gap: spacing.lg, paddingBottom: 40 }, divider: { height: 1, backgroundColor: colors.line } });
