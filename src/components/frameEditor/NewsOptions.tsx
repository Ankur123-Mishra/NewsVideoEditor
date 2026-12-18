import React, {useState} from 'react';
import {
  Image,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import {pickLogoFromGallery} from '../../services/gallery/mediaPicker';
import type {
  HeadlineMotion,
  ReporterDesign,
  ReporterWhen,
  ReporterWhere,
  StudioNewsExtras,
} from '../../types';
import {Colors, Radii, Spacing} from '../../constants/theme';
import {NewsAreaField} from './NewsAreaField';

interface NewsOptionsProps {
  news: StudioNewsExtras;
  headlineSeconds: number;
  onNewsChange: (patch: Partial<StudioNewsExtras>) => void;
  onSecondsChange: (seconds: number) => void;
  scrollerFocus?: boolean;
}

const MOTIONS: {id: HeadlineMotion; label: string}[] = [
  {id: 'slide', label: 'Slide'},
  {id: 'fade', label: 'Fade'},
  {id: 'zoom', label: 'Zoom'},
  {id: 'rise', label: 'Rise up'},
  {id: 'wipe', label: 'Wipe'},
  {id: 'typewriter', label: 'Typewriter'},
  {id: 'cut', label: 'No motion'},
];

const DESIGNS: {id: ReporterDesign; label: string}[] = [
  {id: 'tv_band', label: 'TV band'},
  {id: 'round', label: 'Round'},
  {id: 'glass', label: 'Glass'},
  {id: 'card', label: 'Card'},
  {id: 'press_badge', label: 'Press badge'},
  {id: 'one_line_dark', label: 'One line · dark'},
  {id: 'one_line_two_colours', label: 'One line · two colours'},
  {id: 'one_line_white_pill', label: 'One line · white pill'},
  {id: 'one_line_glass', label: 'One line · glass'},
  {id: 'one_line_no_box', label: 'One line · no box'},
  {id: 'name_band_no_photo', label: 'Name band · no photo'},
  {id: 'mic_pill_no_photo', label: 'Mic pill · no photo'},
  {id: 'glass_no_photo', label: 'Glass · no photo'},
  {id: 'ribbon_no_photo', label: 'Ribbon · no photo'},
];

const WHERES: {id: ReporterWhere; label: string}[] = [
  {id: 'middle_left', label: 'Middle left'},
  {id: 'middle_right', label: 'Middle right'},
  {id: 'top_left', label: 'Top left'},
  {id: 'top_right', label: 'Top right'},
];

const WHENS: {id: ReporterWhen; label: string}[] = [
  {id: 'first_8', label: 'First 8 sec'},
  {id: 'every_30', label: 'Every 30 sec'},
  {id: 'always', label: 'Always'},
];

const TOP_LABELS = [
  'ब्रेकिंग न्यूज़',
  'बड़ी खबर',
  'BREAKING NEWS',
  'LIVE UPDATE',
  'EXCLUSIVE',
  'आज की खबर',
];

function Chip({
  label,
  active,
  onPress,
}: {
  label: string;
  active: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable onPress={onPress} style={[styles.chip, active && styles.chipOn]}>
      <Text style={[styles.chipText, active && styles.chipTextOn]}>{label}</Text>
    </Pressable>
  );
}

function OptionRow({
  title,
  summary,
  open,
  onToggle,
  children,
}: {
  title: string;
  summary: string;
  open: boolean;
  onToggle: () => void;
  children: React.ReactNode;
}) {
  return (
    <View style={styles.optionCard}>
      <Pressable onPress={onToggle} style={styles.optionHead}>
        <Text style={styles.optionTitle}>{title}</Text>
        <Text style={styles.optionSummary} numberOfLines={1}>
          {summary}
        </Text>
        <Text style={styles.chevron}>{open ? '▴' : '▾'}</Text>
      </Pressable>
      {open ? <View style={styles.optionBody}>{children}</View> : null}
    </View>
  );
}

function CheckRow({
  label,
  checked,
  onPress,
}: {
  label: string;
  checked: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable onPress={onPress} style={styles.toggleRow}>
      <Text style={styles.toggleLabel}>{label}</Text>
      <View style={[styles.check, checked && styles.checkOn]}>
        {checked ? <Text style={styles.checkMark}>✓</Text> : null}
      </View>
    </Pressable>
  );
}

export function NewsOptions({
  news,
  onNewsChange,
  scrollerFocus = false,
}: NewsOptionsProps) {
  const [open, setOpen] = useState<string | null>(
    scrollerFocus ? 'scroller' : null,
  );
  const toggle = (id: string) => setOpen(cur => (cur === id ? null : id));
  const size = news.reporterSize ?? 100;

  return (
    <View>
      <OptionRow
        title="Motion"
        summary="How the words come in and change"
        open={open === 'motion'}
        onToggle={() => toggle('motion')}>
        <Text style={styles.sectionMini}>Text motion</Text>
        <View style={styles.chipWrap}>
          {MOTIONS.map(item => (
            <Chip
              key={item.id}
              label={item.label}
              active={news.headlineMotion === item.id}
              onPress={() => onNewsChange({headlineMotion: item.id})}
            />
          ))}
        </View>
        <Text style={styles.help}>
          Tap one to see it. Used when the headline comes in and when it changes.
        </Text>
      </OptionRow>

      <OptionRow
        title="Side headlines"
        summary="The list box beside the headline"
        open={open === 'side'}
        onToggle={() => toggle('side')}>
        <NewsAreaField
          label=""
          value={news.sideHeadlines ?? ''}
          onChangeText={sideHeadlines => onNewsChange({sideHeadlines})}
          minHeight={120}
          help="One news on each line. Left empty, the box shows the Headline."
        />
      </OptionRow>

      <OptionRow
        title="Location badge"
        summary="Moving place sign in the frame"
        open={open === 'location'}
        onToggle={() => toggle('location')}>
        <CheckRow
          label="Show location badge"
          checked={!!news.locationEnabled}
          onPress={() =>
            onNewsChange({locationEnabled: !news.locationEnabled})
          }
        />
        <TextInput
          style={styles.input}
          value={news.locationText}
          onChangeText={locationText => onNewsChange({locationText})}
          placeholder="नई दिल्ली"
          placeholderTextColor={Colors.textMuted}
          selectionColor={Colors.accent}
          cursorColor={Colors.accent}
        />
      </OptionRow>

      <OptionRow
        title="Reporter photo card"
        summary="Photo, name and card"
        open={open === 'reporter'}
        onToggle={() => toggle('reporter')}>
        <CheckRow
          label="Show reporter card"
          checked={!!news.reporterEnabled}
          onPress={() =>
            onNewsChange({reporterEnabled: !news.reporterEnabled})
          }
        />
        <Text style={styles.fieldLabel}>Reporter name</Text>
        <TextInput
          style={styles.input}
          value={news.reporterName}
          onChangeText={reporterName => onNewsChange({reporterName})}
          placeholder="संवाददाता: अपना नाम"
          placeholderTextColor={Colors.textMuted}
          selectionColor={Colors.accent}
          cursorColor={Colors.accent}
        />
        <Text style={styles.fieldLabel}>Place (optional)</Text>
        <TextInput
          style={styles.input}
          value={news.reporterPlace ?? ''}
          onChangeText={reporterPlace => onNewsChange({reporterPlace})}
          placeholder="लखनऊ"
          placeholderTextColor={Colors.textMuted}
          selectionColor={Colors.accent}
          cursorColor={Colors.accent}
        />
        <View style={styles.photoRow}>
          <View style={styles.photoCircle}>
            {news.reporterPhotoUri ? (
              <Image
                source={{uri: news.reporterPhotoUri}}
                style={styles.photoFill}
              />
            ) : null}
          </View>
          <Pressable
            style={styles.photoBtn}
            onPress={async () => {
              const photo = await pickLogoFromGallery();
              if (photo) {
                onNewsChange({
                  reporterPhotoUri: photo.uri,
                  reporterEnabled: true,
                });
              }
            }}>
            <Text style={styles.photoBtnText}>Add photo</Text>
          </Pressable>
        </View>
        <Text style={styles.fieldLabel}>Design</Text>
        <View style={styles.chipWrap}>
          {DESIGNS.map(item => (
            <Chip
              key={item.id}
              label={item.label}
              active={(news.reporterDesign ?? 'tv_band') === item.id}
              onPress={() => onNewsChange({reporterDesign: item.id})}
            />
          ))}
        </View>
        <Text style={styles.help}>
          No photo? Pick a “one line” or “no photo” design: it shows only the
          place and name.
        </Text>
        <View style={styles.stepRow}>
          <Text style={styles.stepLabel}>Size</Text>
          <View style={styles.stepControls}>
            <Pressable
              disabled={size <= 60}
              onPress={() => onNewsChange({reporterSize: size - 10})}
              style={[styles.stepBtn, size <= 60 && styles.disabled]}>
              <Text style={styles.stepBtnText}>−</Text>
            </Pressable>
            <Text style={styles.stepValue}>{size}%</Text>
            <Pressable
              disabled={size >= 160}
              onPress={() => onNewsChange({reporterSize: size + 10})}
              style={[styles.stepBtn, size >= 160 && styles.disabled]}>
              <Text style={styles.stepBtnText}>+</Text>
            </Pressable>
          </View>
        </View>
        <Text style={styles.fieldLabel}>Where</Text>
        <View style={styles.chipWrap}>
          {WHERES.map(item => (
            <Chip
              key={item.id}
              label={item.label}
              active={(news.reporterWhere ?? 'middle_left') === item.id}
              onPress={() =>
                onNewsChange({
                  reporterWhere: item.id,
                  reporterOffsetX: 0,
                  reporterOffsetY: 0,
                })
              }
            />
          ))}
        </View>
        <Text style={styles.help}>
          You can also tap the card on the preview, drag it anywhere and change
          its size there, like the LIVE sign.
        </Text>
        <Text style={styles.fieldLabel}>When</Text>
        <View style={styles.chipWrap}>
          {WHENS.map(item => (
            <Chip
              key={item.id}
              label={item.label}
              active={(news.reporterWhen ?? 'first_8') === item.id}
              onPress={() => onNewsChange({reporterWhen: item.id})}
            />
          ))}
        </View>
      </OptionRow>

      <View style={styles.moreRow}>
        <Text style={styles.moreLabel}>MORE OPTIONS</Text>
        <View style={styles.moreLine} />
      </View>

      <OptionRow
        title="Scroller"
        summary="Running news at the bottom"
        open={open === 'scroller'}
        onToggle={() => toggle('scroller')}>
        <NewsAreaField
          label=""
          value={news.scrollerText ?? ''}
          onChangeText={scrollerText =>
            onNewsChange({scrollerText, scrollerEnabled: true})
          }
          minHeight={118}
          autoFocus={scrollerFocus}
          placeholder="मुख्य मार्गों पर ट्रैफिक धीमा…"
        />
      </OptionRow>

      <OptionRow
        title="Labels"
        summary="Small tags on the news bar"
        open={open === 'labels'}
        onToggle={() => toggle('labels')}>
        <Text style={styles.fieldLabel}>Top label</Text>
        <TextInput
          style={styles.input}
          value={news.labelLeft}
          onChangeText={labelLeft => onNewsChange({labelLeft})}
          placeholder="ब्रेकिंग न्यूज़"
          placeholderTextColor={Colors.textMuted}
          selectionColor={Colors.accent}
          cursorColor={Colors.accent}
        />
        <View style={styles.chipWrap}>
          {TOP_LABELS.map(label => (
            <Chip
              key={label}
              label={label}
              active={news.labelLeft === label}
              onPress={() => onNewsChange({labelLeft: label, showTopLabel: true})}
            />
          ))}
        </View>
        <CheckRow
          label="Show top label"
          checked={news.showTopLabel !== false}
          onPress={() =>
            onNewsChange({showTopLabel: news.showTopLabel === false})
          }
        />
        <Text style={styles.fieldLabel}>Scroller label</Text>
        <TextInput
          style={styles.input}
          value={news.labelRight}
          onChangeText={labelRight => onNewsChange({labelRight})}
          placeholder="मुख्य समाचार"
          placeholderTextColor={Colors.textMuted}
          selectionColor={Colors.accent}
          cursorColor={Colors.accent}
        />
      </OptionRow>
    </View>
  );
}

const styles = StyleSheet.create({
  optionCard: {
    backgroundColor: '#161A22',
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.08)',
    marginBottom: Spacing.sm,
    overflow: 'hidden',
  },
  optionHead: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 16,
    gap: 10,
  },
  optionTitle: {
    color: Colors.textPrimary,
    fontSize: 16,
    fontWeight: '700',
  },
  optionSummary: {
    flex: 1,
    color: Colors.textMuted,
    fontSize: 13,
  },
  chevron: {
    color: Colors.textMuted,
    fontSize: 14,
  },
  optionBody: {
    paddingHorizontal: 16,
    paddingBottom: 16,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(255,255,255,0.06)',
    paddingTop: 12,
  },
  sectionMini: {
    color: Colors.textSecondary,
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 10,
  },
  help: {
    color: Colors.textMuted,
    fontSize: 13,
    lineHeight: 18,
    marginTop: 8,
    marginBottom: 8,
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 4,
  },
  chip: {
    borderRadius: 999,
    paddingVertical: 8,
    paddingHorizontal: 12,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  chipOn: {
    borderColor: Colors.accent,
    backgroundColor: 'rgba(225,29,46,0.16)',
  },
  chipText: {
    color: Colors.textSecondary,
    fontSize: 13,
    fontWeight: '600',
  },
  chipTextOn: {
    color: Colors.accentSoft,
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 8,
    marginBottom: 10,
  },
  stepLabel: {
    color: Colors.textPrimary,
    fontSize: 15,
    fontWeight: '600',
  },
  stepControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  stepBtn: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  disabled: {
    opacity: 0.3,
  },
  stepBtnText: {
    color: Colors.textPrimary,
    fontSize: 22,
    fontWeight: '500',
  },
  stepValue: {
    color: Colors.textPrimary,
    fontWeight: '800',
    minWidth: 52,
    textAlign: 'center',
    fontSize: 16,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
    marginTop: 4,
  },
  toggleLabel: {
    color: Colors.textPrimary,
    fontSize: 15,
    fontWeight: '600',
  },
  check: {
    width: 24,
    height: 24,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.25)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkOn: {
    backgroundColor: Colors.accent,
    borderColor: Colors.accent,
  },
  checkMark: {
    color: Colors.white,
    fontWeight: '800',
  },
  input: {
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderRadius: Radii.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.1)',
    color: Colors.textPrimary,
    paddingHorizontal: 12,
    paddingVertical: 12,
    fontSize: 15,
    marginBottom: 10,
  },
  photoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 12,
  },
  photoCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)',
    overflow: 'hidden',
    backgroundColor: 'rgba(255,255,255,0.04)',
  },
  photoFill: {
    width: '100%',
    height: '100%',
  },
  photoBtn: {
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  photoBtnText: {
    color: Colors.textPrimary,
    fontWeight: '700',
    fontSize: 14,
  },
  moreRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 8,
    marginBottom: 12,
  },
  moreLabel: {
    color: Colors.textMuted,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.1,
  },
  moreLine: {
    flex: 1,
    height: StyleSheet.hairlineWidth,
    backgroundColor: 'rgba(255,255,255,0.12)',
  },
  fieldLabel: {
    color: Colors.textMuted,
    fontSize: 13,
    marginBottom: 6,
    marginTop: 4,
  },
});
