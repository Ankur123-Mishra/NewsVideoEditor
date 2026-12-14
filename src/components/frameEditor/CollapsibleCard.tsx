import React, {useState} from 'react';
import {Pressable, StyleSheet, Text, View} from 'react-native';
import {Colors, Radii, Spacing} from '../../constants/theme';

interface CollapsibleCardProps {
  title: string;
  value?: string;
  defaultOpen?: boolean;
  children: React.ReactNode;
}

export function CollapsibleCard({
  title,
  value,
  defaultOpen = false,
  children,
}: CollapsibleCardProps) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <View style={styles.card}>
      <Pressable style={styles.header} onPress={() => setOpen(o => !o)}>
        <Text style={styles.title}>{title}</Text>
        <View style={styles.right}>
          {value ? <Text style={styles.value}>{value}</Text> : null}
          <Text style={styles.chevron}>{open ? '⌃' : '⌄'}</Text>
        </View>
      </Pressable>
      {open ? <View style={styles.body}>{children}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: Spacing.md,
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg,
    paddingVertical: 18,
  },
  title: {
    color: Colors.textPrimary,
    fontSize: 17,
    fontWeight: '600',
  },
  right: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  value: {
    color: Colors.textSecondary,
    fontSize: 15,
  },
  chevron: {
    color: Colors.textPrimary,
    fontSize: 20,
    fontWeight: '700',
  },
  body: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.lg,
  },
});
