import React, {useMemo} from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {RouteProp, useNavigation, useRoute} from '@react-navigation/native';
import {NewsAreaField} from '../../components/frameEditor/NewsAreaField';
import {NewsOptions} from '../../components/frameEditor/NewsOptions';
import {useAppDispatch, useAppSelector} from '../../hooks/redux';
import {
  DEFAULT_NEWS,
  setHeadlineLines,
  setHeadlineSeconds,
  setNews,
} from '../../store/slices/frameEditorSlice';
import {
  selectActiveProject,
  upsertLocalProject,
} from '../../store/slices/projectsSlice';
import type {RootStackParamList, StudioNewsExtras} from '../../types';
import {Colors, Spacing} from '../../constants/theme';
import {createId} from '../../utils/id';

type Route = RouteProp<RootStackParamList, 'NewsTextEditor'>;

export function NewsTextEditorScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation();
  const route = useRoute<Route>();
  const dispatch = useAppDispatch();
  const editor = useAppSelector(s => s.frameEditor);
  const news = {...DEFAULT_NEWS, ...(editor.news ?? {})};
  const project = useAppSelector(selectActiveProject);
  const isTemplate = editor.studioKind === 'template';
  const focus = route.params?.focus ?? 'headline';

  const headlineText = useMemo(() => {
    if (isTemplate) {
      return project?.headlines.main.text ?? '';
    }
    return editor.headlines.top.map(item => item.text).join('\n');
  }, [editor.headlines.top, isTemplate, project?.headlines.main.text]);

  const tickerText = useMemo(() => {
    if (isTemplate) {
      return (project?.ticker.messages ?? []).map(item => item.text).join('\n');
    }
    return editor.headlines.bottom.map(item => item.text).join('\n');
  }, [editor.headlines.bottom, isTemplate, project?.ticker.messages]);

  const patchProject = (patch: Partial<NonNullable<typeof project>>) => {
    if (!project) {
      return;
    }
    dispatch(
      upsertLocalProject({
        ...project,
        ...patch,
        updatedAt: new Date().toISOString(),
      }),
    );
  };

  const onHeadlineChange = (text: string) => {
    if (isTemplate) {
      if (!project) {
        return;
      }
      patchProject({
        headlines: {
          ...project.headlines,
          main: {...project.headlines.main, text},
        },
      });
      return;
    }
    dispatch(setHeadlineLines({position: 'top', text}));
  };

  const onTickerChange = (text: string) => {
    if (isTemplate) {
      if (!project) {
        return;
      }
      const lines = text.split('\n');
      patchProject({
        ticker: {
          ...project.ticker,
          messages: lines.map((line, i) => ({
            id: project.ticker.messages[i]?.id ?? createId('t'),
            text: line,
          })),
        },
      });
      return;
    }
    dispatch(setHeadlineLines({position: 'bottom', text}));
  };

  const onNewsChange = (patch: Partial<StudioNewsExtras>) => {
    dispatch(setNews(patch));
    if (!isTemplate || !project) {
      return;
    }
    const next = {...news, ...patch};
    patchProject({
      headlines: {
        ...project.headlines,
        location: {
          ...project.headlines.location,
          text: next.locationText || project.headlines.location.text,
          visible: next.locationEnabled,
        },
        secondary: {
          ...project.headlines.secondary,
          text: next.labelRight || project.headlines.secondary.text,
        },
      },
      ticker: {
        ...project.ticker,
        visible: next.scrollerEnabled,
        speed: next.scrollerSpeed,
      },
      graphics: {
        ...project.graphics,
        breakingText: next.labelLeft || project.graphics.breakingText,
        showBreakingBanner: next.showTopLabel !== false,
      },
    });
  };

  return (
    <KeyboardAvoidingView
      style={styles.root}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={[styles.screen, {paddingTop: insets.top + 8}]}>
        <View style={styles.top}>
          <Text style={styles.kicker}>Headline</Text>
          <Pressable
            onPress={() => navigation.goBack()}
            style={styles.doneBtn}>
            <Text style={styles.doneText}>✓ Done</Text>
          </Pressable>
        </View>

        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={[
            styles.content,
            {paddingBottom: insets.bottom + 24},
          ]}>
          <NewsAreaField
            label="Headline"
            value={headlineText}
            onChangeText={onHeadlineChange}
            placeholder="यहाँ पर मुख्य हेडलाइन लिखें"
            autoFocus={focus === 'headline'}
            help="Write one news on each line. They show one after another."
          />

          <NewsAreaField
            label="Ticker"
            value={tickerText}
            onChangeText={onTickerChange}
            placeholder="टिकर की खबर लिखें"
            autoFocus={focus === 'ticker'}
            minHeight={96}
          />

          <NewsOptions
            news={news}
            headlineSeconds={editor.headlineSeconds}
            onNewsChange={onNewsChange}
            onSecondsChange={sec => dispatch(setHeadlineSeconds(sec))}
            scrollerFocus={focus === 'scroller'}
          />
        </ScrollView>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#0C0E13',
  },
  screen: {
    flex: 1,
    backgroundColor: '#0C0E13',
  },
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg,
    marginBottom: 6,
  },
  kicker: {
    color: Colors.textMuted,
    fontSize: 16,
    fontWeight: '600',
  },
  doneBtn: {
    backgroundColor: Colors.accent,
    borderRadius: 999,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  doneText: {
    color: Colors.white,
    fontSize: 15,
    fontWeight: '800',
  },
  content: {
    paddingHorizontal: Spacing.lg,
    paddingTop: 8,
  },
});
