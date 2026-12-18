import React, {useState} from 'react';
import {StyleSheet, Text, TextInput, View} from 'react-native';
import {Colors} from '../../constants/theme';

interface NewsAreaFieldProps {
  label: string;
  value: string;
  onChangeText: (text: string) => void;
  help?: string;
  placeholder?: string;
  minHeight?: number;
  autoFocus?: boolean;
}

export function NewsAreaField({
  label,
  value,
  onChangeText,
  help,
  placeholder,
  minHeight = 118,
  autoFocus = false,
}: NewsAreaFieldProps) {
  const [focused, setFocused] = useState(false);
  return (
    <View style={styles.group}>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <TextInput
        style={[
          styles.input,
          {minHeight},
          focused && styles.inputFocus,
        ]}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={Colors.textMuted}
        selectionColor={Colors.accent}
        cursorColor={Colors.accent}
        multiline
        textAlignVertical="top"
        autoFocus={autoFocus}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
      />
      {help ? <Text style={styles.help}>{help}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  group: {
    marginBottom: 16,
  },
  label: {
    color: Colors.textMuted,
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 8,
  },
  input: {
    backgroundColor: '#1A1E27',
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.08)',
    paddingHorizontal: 14,
    paddingVertical: 12,
    color: Colors.textPrimary,
    fontSize: 17,
    lineHeight: 24,
  },
  inputFocus: {
    borderColor: Colors.accent,
    borderWidth: 2,
  },
  help: {
    color: Colors.textMuted,
    fontSize: 14,
    lineHeight: 20,
    marginTop: 8,
  },
});
