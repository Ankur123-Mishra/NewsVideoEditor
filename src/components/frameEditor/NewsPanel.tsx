import React from 'react';
import {Pressable, StyleSheet, Text, View} from 'react-native';
import type {StudioNewsExtras} from '../../types';
import {Colors, Spacing} from '../../constants/theme';
import {NewsOptions} from './NewsOptions';

interface NewsPanelProps {
  headlineText: string;
  tickerText: string;
  news: StudioNewsExtras;
  headlineSeconds: number;
  onOpenEditor: (focus: 'headline' | 'ticker' | 'scroller') => void;
  onNewsChange: (patch: Partial<StudioNewsExtras>) => void;
  onSecondsChange: (seconds: number) => void;
}

export function NewsPanel({
  headlineText,
  tickerText,
  news,
  headlineSeconds,
  onOpenEditor,
  onNewsChange,
  onSecondsChange,
}: NewsPanelProps) {
  return (
    <View>
      <Pressable onPress={() => onOpenEditor('headline')} style={styles.box}>
        <Text style={styles.boxText}>
          {headlineText.trim() || 'Tap to write headlines'}
        </Text>
      </Pressable>
      <Text style={styles.help}>
        Write one news on each line. They show one after another.
      </Text>

      <Text style={styles.tickerLabel}>Ticker</Text>
      <Pressable onPress={() => onOpenEditor('ticker')} style={styles.box}>
        <Text style={styles.boxText}>
          {tickerText.trim() || 'Tap to write ticker lines'}
        </Text>
      </Pressable>

      <Text style={styles.tickerLabel}>Scroller</Text>
      <Pressable onPress={() => onOpenEditor('scroller')} style={styles.box}>
        <Text style={styles.boxText}>
          {(news.scrollerText ?? '').trim() || 'Tap to write bottom running news'}
        </Text>
      </Pressable>

      <View style={{height: Spacing.sm}} />
      <NewsOptions
        news={news}
        headlineSeconds={headlineSeconds}
        onNewsChange={onNewsChange}
        onSecondsChange={onSecondsChange}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    backgroundColor: '#12151C',
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.1)',
    paddingHorizontal: 16,
    paddingVertical: 16,
    minHeight: 88,
  },
  boxText: {
    color: Colors.textPrimary,
    fontSize: 18,
    lineHeight: 26,
    fontWeight: '500',
  },
  help: {
    color: Colors.textMuted,
    fontSize: 14,
    lineHeight: 20,
    marginTop: 10,
    marginBottom: 16,
  },
  tickerLabel: {
    color: Colors.textMuted,
    fontSize: 16,
    fontWeight: '600',
    marginTop: 14,
    marginBottom: 10,
  },
});
