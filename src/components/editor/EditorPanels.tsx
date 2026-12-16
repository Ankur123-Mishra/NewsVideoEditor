import React, {useState, type ReactNode} from 'react';
import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import type {EditorProject, EditorTool, TextAlign, VideoFitMode} from '../../types';
import {AppButton} from '../common/AppButton';
import {ColorSwatchRow} from './ColorSwatchRow';
import {pickLogoFromGallery, pickVideoFromGallery} from '../../services/gallery/mediaPicker';
import {createId} from '../../utils/id';
import {Colors, Radii, Spacing, Typography} from '../../constants/theme';

interface EditorPanelsProps {
  tool: EditorTool;
  project: EditorProject;
  onChange: (patch: Partial<EditorProject>) => void;
  onTogglePlay: () => void;
  isPlaying: boolean;
}

function FieldLabel({children}: {children: ReactNode}) {
  return <Text style={styles.label}>{children}</Text>;
}

export function EditorPanels({
  tool,
  project,
  onChange,
  onTogglePlay,
  isPlaying,
}: EditorPanelsProps) {
  const [headlineDraft, setHeadlineDraft] = useState(project.headlines.main.text);
  const [tickerDraft, setTickerDraft] = useState('');

  if (tool === 'video') {
    const slotCount = Math.max(1, project.slotVideos?.length ?? 1);
    return (
      <ScrollView style={styles.panel} contentContainerStyle={styles.pad}>
        {Array.from({length: slotCount}, (_, slot) => {
          const current =
            project.slotVideos?.[slot] ?? (slot === 0 ? project.video : null);
          return (
            <View key={`edit_slot_${slot}`} style={{marginBottom: Spacing.md}}>
              <FieldLabel>
                {slotCount > 1 ? `Video slot ${slot + 1}` : 'Source video'}
              </FieldLabel>
              <Text style={styles.hint} numberOfLines={1}>
                {current?.fileName ?? 'No video'}
              </Text>
              <View style={styles.row}>
                <AppButton
                  title="Import / Replace"
                  onPress={async () => {
                    const video = await pickVideoFromGallery();
                    if (!video) {
                      return;
                    }
                    const nextSlots = [...(project.slotVideos ?? [])];
                    while (nextSlots.length < slotCount) {
                      nextSlots.push(null);
                    }
                    nextSlots[slot] = video;
                    onChange({
                      slotVideos: nextSlots,
                      video: slot === 0 ? video : project.video ?? nextSlots[0],
                    });
                  }}
                  style={styles.flex}
                />
              </View>
            </View>
          );
        })}
        <FieldLabel>Fit mode</FieldLabel>
        <View style={styles.row}>
          {(['fit', 'fill', 'crop'] as VideoFitMode[]).map(mode => (
            <AppButton
              key={mode}
              title={mode.toUpperCase()}
              variant={project.videoPlacement.fitMode === mode ? 'primary' : 'secondary'}
              onPress={() =>
                onChange({
                  videoPlacement: {...project.videoPlacement, fitMode: mode},
                })
              }
              style={styles.flex}
            />
          ))}
        </View>
        <FieldLabel>Scale ({project.videoPlacement.scale.toFixed(2)})</FieldLabel>
        <View style={styles.row}>
          <AppButton
            title="−"
            variant="secondary"
            onPress={() =>
              onChange({
                videoPlacement: {
                  ...project.videoPlacement,
                  scale: Math.max(0.5, +(project.videoPlacement.scale - 0.1).toFixed(2)),
                },
              })
            }
            style={styles.flex}
          />
          <AppButton
            title="+"
            variant="secondary"
            onPress={() =>
              onChange({
                videoPlacement: {
                  ...project.videoPlacement,
                  scale: Math.min(2.5, +(project.videoPlacement.scale + 0.1).toFixed(2)),
                },
              })
            }
            style={styles.flex}
          />
        </View>
        <FieldLabel>Position</FieldLabel>
        <View style={styles.row}>
          <AppButton
            title="Left"
            variant="ghost"
            onPress={() =>
              onChange({
                videoPlacement: {
                  ...project.videoPlacement,
                  offsetX: project.videoPlacement.offsetX - 8,
                },
              })
            }
            style={styles.flex}
          />
          <AppButton
            title="Right"
            variant="ghost"
            onPress={() =>
              onChange({
                videoPlacement: {
                  ...project.videoPlacement,
                  offsetX: project.videoPlacement.offsetX + 8,
                },
              })
            }
            style={styles.flex}
          />
          <AppButton
            title="Up"
            variant="ghost"
            onPress={() =>
              onChange({
                videoPlacement: {
                  ...project.videoPlacement,
                  offsetY: project.videoPlacement.offsetY - 8,
                },
              })
            }
            style={styles.flex}
          />
          <AppButton
            title="Down"
            variant="ghost"
            onPress={() =>
              onChange({
                videoPlacement: {
                  ...project.videoPlacement,
                  offsetY: project.videoPlacement.offsetY + 8,
                },
              })
            }
            style={styles.flex}
          />
        </View>
      </ScrollView>
    );
  }

  if (tool === 'headline') {
    return (
      <ScrollView style={styles.panel} contentContainerStyle={styles.pad}>
        <FieldLabel>Top label (बड़ी खबर)</FieldLabel>
        <TextInput
          style={styles.input}
          value={project.graphics.breakingText}
          onChangeText={breakingText =>
            onChange({
              graphics: {...project.graphics, breakingText},
            })
          }
          placeholderTextColor={Colors.textMuted}
          placeholder="बड़ी खबर"
          multiline
        />
        <FieldLabel>Main headline</FieldLabel>
        <TextInput
          style={styles.input}
          value={headlineDraft}
          onChangeText={setHeadlineDraft}
          onEndEditing={() =>
            onChange({
              headlines: {
                ...project.headlines,
                main: {...project.headlines.main, text: headlineDraft},
              },
            })
          }
          placeholderTextColor={Colors.textMuted}
          placeholder="Enter headline"
        />
        <AppButton
          title="Apply Headline"
          onPress={() =>
            onChange({
              headlines: {
                ...project.headlines,
                main: {...project.headlines.main, text: headlineDraft},
              },
            })
          }
        />
        <FieldLabel>Ticker side label (ताज़ा समाचार)</FieldLabel>
        <TextInput
          style={styles.input}
          value={project.headlines.secondary.text}
          onChangeText={text =>
            onChange({
              headlines: {
                ...project.headlines,
                secondary: {...project.headlines.secondary, text},
              },
            })
          }
          placeholderTextColor={Colors.textMuted}
        />
        <FieldLabel>Location</FieldLabel>
        <TextInput
          style={styles.input}
          value={project.headlines.location.text}
          onChangeText={text =>
            onChange({
              headlines: {
                ...project.headlines,
                location: {...project.headlines.location, text},
              },
            })
          }
          placeholderTextColor={Colors.textMuted}
        />
        <FieldLabel>Font size ({project.headlines.main.fontSize})</FieldLabel>
        <View style={styles.row}>
          <AppButton
            title="A−"
            variant="secondary"
            onPress={() =>
              onChange({
                headlines: {
                  ...project.headlines,
                  main: {
                    ...project.headlines.main,
                    fontSize: Math.max(12, project.headlines.main.fontSize - 1),
                  },
                },
              })
            }
            style={styles.flex}
          />
          <AppButton
            title="A+"
            variant="secondary"
            onPress={() =>
              onChange({
                headlines: {
                  ...project.headlines,
                  main: {
                    ...project.headlines.main,
                    fontSize: Math.min(28, project.headlines.main.fontSize + 1),
                  },
                },
              })
            }
            style={styles.flex}
          />
        </View>
        <FieldLabel>Text color</FieldLabel>
        <ColorSwatchRow
          value={project.headlines.main.color}
          onChange={color =>
            onChange({
              headlines: {
                ...project.headlines,
                main: {...project.headlines.main, color},
              },
            })
          }
        />
        <FieldLabel>Background color</FieldLabel>
        <ColorSwatchRow
          value={project.headlines.main.backgroundColor}
          onChange={backgroundColor =>
            onChange({
              headlines: {
                ...project.headlines,
                main: {...project.headlines.main, backgroundColor},
              },
            })
          }
        />
        <FieldLabel>Alignment</FieldLabel>
        <View style={styles.row}>
          {(['left', 'center', 'right'] as TextAlign[]).map(align => (
            <AppButton
              key={align}
              title={align}
              variant={project.headlines.main.align === align ? 'primary' : 'ghost'}
              onPress={() =>
                onChange({
                  headlines: {
                    ...project.headlines,
                    main: {...project.headlines.main, align},
                  },
                })
              }
              style={styles.flex}
            />
          ))}
        </View>
      </ScrollView>
    );
  }

  if (tool === 'ticker') {
    return (
      <ScrollView style={styles.panel} contentContainerStyle={styles.pad}>
        <FieldLabel>Ticker messages</FieldLabel>
        {project.ticker.messages.map(msg => (
          <View key={msg.id} style={styles.tickerRow}>
            <Text style={styles.tickerText} numberOfLines={1}>
              {msg.text}
            </Text>
            <AppButton
              title="Del"
              variant="danger"
              onPress={() =>
                onChange({
                  ticker: {
                    ...project.ticker,
                    messages: project.ticker.messages.filter(m => m.id !== msg.id),
                  },
                })
              }
              style={styles.delBtn}
            />
          </View>
        ))}
        <TextInput
          style={styles.input}
          value={tickerDraft}
          onChangeText={setTickerDraft}
          placeholder="New ticker message"
          placeholderTextColor={Colors.textMuted}
        />
        <AppButton
          title="Add Message"
          onPress={() => {
            if (!tickerDraft.trim()) {
              return;
            }
            onChange({
              ticker: {
                ...project.ticker,
                messages: [
                  ...project.ticker.messages,
                  {id: createId('t'), text: tickerDraft.trim()},
                ],
              },
            });
            setTickerDraft('');
          }}
        />
        <FieldLabel>Speed ({project.ticker.speed})</FieldLabel>
        <View style={styles.row}>
          <AppButton
            title="Slower"
            variant="secondary"
            onPress={() =>
              onChange({
                ticker: {
                  ...project.ticker,
                  speed: Math.max(20, project.ticker.speed - 10),
                },
              })
            }
            style={styles.flex}
          />
          <AppButton
            title="Faster"
            variant="secondary"
            onPress={() =>
              onChange({
                ticker: {
                  ...project.ticker,
                  speed: Math.min(140, project.ticker.speed + 10),
                },
              })
            }
            style={styles.flex}
          />
        </View>
        <FieldLabel>Text color</FieldLabel>
        <ColorSwatchRow
          value={project.ticker.textColor}
          onChange={textColor =>
            onChange({ticker: {...project.ticker, textColor}})
          }
        />
        <FieldLabel>Background</FieldLabel>
        <ColorSwatchRow
          value={project.ticker.backgroundColor}
          onChange={backgroundColor =>
            onChange({ticker: {...project.ticker, backgroundColor}})
          }
        />
      </ScrollView>
    );
  }

  if (tool === 'logo') {
    return (
      <ScrollView style={styles.panel} contentContainerStyle={styles.pad}>
        <AppButton
          title="Import Logo (PNG/JPG)"
          onPress={async () => {
            const logo = await pickLogoFromGallery();
            if (logo) {
              onChange({
                logo: {
                  ...project.logo,
                  uri: logo.uri,
                  localPath: logo.localPath,
                  visible: true,
                },
              });
            }
          }}
        />
        <FieldLabel>Size ({project.logo.width}px)</FieldLabel>
        <View style={styles.row}>
          <AppButton
            title="Smaller"
            variant="secondary"
            onPress={() =>
              onChange({
                logo: {
                  ...project.logo,
                  width: Math.max(28, project.logo.width - 8),
                  height: Math.max(28, project.logo.height - 8),
                },
              })
            }
            style={styles.flex}
          />
          <AppButton
            title="Larger"
            variant="secondary"
            onPress={() =>
              onChange({
                logo: {
                  ...project.logo,
                  width: Math.min(120, project.logo.width + 8),
                  height: Math.min(120, project.logo.height + 8),
                },
              })
            }
            style={styles.flex}
          />
        </View>
        <FieldLabel>Position offset</FieldLabel>
        <View style={styles.row}>
          <AppButton
            title="←"
            variant="ghost"
            onPress={() =>
              onChange({
                logo: {...project.logo, offsetX: project.logo.offsetX - 6},
              })
            }
            style={styles.flex}
          />
          <AppButton
            title="→"
            variant="ghost"
            onPress={() =>
              onChange({
                logo: {...project.logo, offsetX: project.logo.offsetX + 6},
              })
            }
            style={styles.flex}
          />
          <AppButton
            title="↑"
            variant="ghost"
            onPress={() =>
              onChange({
                logo: {...project.logo, offsetY: project.logo.offsetY - 6},
              })
            }
            style={styles.flex}
          />
          <AppButton
            title="↓"
            variant="ghost"
            onPress={() =>
              onChange({
                logo: {...project.logo, offsetY: project.logo.offsetY + 6},
              })
            }
            style={styles.flex}
          />
        </View>
        <AppButton
          title="Remove Logo"
          variant="danger"
          onPress={() =>
            onChange({
              logo: {...project.logo, uri: null, localPath: null, visible: false},
            })
          }
        />
      </ScrollView>
    );
  }

  if (tool === 'graphics') {
    return (
      <ScrollView style={styles.panel} contentContainerStyle={styles.pad}>
        <AppButton
          title={
            project.graphics.showBreakingBanner
              ? 'Disable Breaking Banner'
              : 'Enable Breaking Banner'
          }
          variant="secondary"
          onPress={() =>
            onChange({
              graphics: {
                ...project.graphics,
                showBreakingBanner: !project.graphics.showBreakingBanner,
              },
            })
          }
        />
        <FieldLabel>Banner text</FieldLabel>
        <TextInput
          style={styles.input}
          value={project.graphics.breakingText}
          onChangeText={breakingText =>
            onChange({graphics: {...project.graphics, breakingText}})
          }
          placeholderTextColor={Colors.textMuted}
        />
        <FieldLabel>Banner color</FieldLabel>
        <ColorSwatchRow
          value={project.graphics.bannerBackgroundColor}
          onChange={bannerBackgroundColor =>
            onChange({graphics: {...project.graphics, bannerBackgroundColor}})
          }
        />
        <AppButton
          title={
            project.graphics.showLiveIndicator
              ? 'Hide LIVE Indicator'
              : 'Show LIVE Indicator'
          }
          variant="secondary"
          onPress={() =>
            onChange({
              graphics: {
                ...project.graphics,
                showLiveIndicator: !project.graphics.showLiveIndicator,
              },
            })
          }
        />
        <FieldLabel>LIVE label</FieldLabel>
        <TextInput
          style={styles.input}
          value={project.graphics.liveText}
          onChangeText={liveText =>
            onChange({graphics: {...project.graphics, liveText}})
          }
          placeholderTextColor={Colors.textMuted}
        />
      </ScrollView>
    );
  }

  if (tool === 'background') {
    return (
      <ScrollView style={styles.panel} contentContainerStyle={styles.pad}>
        <FieldLabel>Frame primary</FieldLabel>
        <ColorSwatchRow
          value={project.background.framePrimary}
          onChange={framePrimary =>
            onChange({background: {...project.background, framePrimary}})
          }
        />
        <FieldLabel>Frame accent</FieldLabel>
        <ColorSwatchRow
          value={project.background.frameAccent}
          onChange={frameAccent =>
            onChange({background: {...project.background, frameAccent}})
          }
        />
        <FieldLabel>Headline background</FieldLabel>
        <ColorSwatchRow
          value={project.background.headlineBackground}
          onChange={headlineBackground =>
            onChange({
              background: {...project.background, headlineBackground},
              headlines: {
                ...project.headlines,
                main: {...project.headlines.main, backgroundColor: headlineBackground},
              },
            })
          }
        />
        <FieldLabel>Ticker background</FieldLabel>
        <ColorSwatchRow
          value={project.background.tickerBackground}
          onChange={tickerBackground =>
            onChange({
              background: {...project.background, tickerBackground},
              ticker: {...project.ticker, backgroundColor: tickerBackground},
            })
          }
        />
      </ScrollView>
    );
  }

  // preview tool
  return (
    <ScrollView style={styles.panel} contentContainerStyle={styles.pad}>
      <Text style={styles.hint}>
        Play the full composition with video, logo, headlines, and scrolling
        ticker in their final positions.
      </Text>
      <AppButton
        title={isPlaying ? 'Pause Preview' : 'Play Complete Preview'}
        onPress={onTogglePlay}
      />
      <AppButton
        title="Reset Playback"
        variant="ghost"
        onPress={() => {
          onTogglePlay();
          Alert.alert('Preview', 'Toggle play to restart continuous preview.');
        }}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  panel: {
    flex: 1,
  },
  pad: {
    padding: Spacing.lg,
    paddingBottom: Spacing.xxl,
  },
  label: {
    ...Typography.caption,
    color: Colors.textMuted,
    marginTop: Spacing.md,
    marginBottom: Spacing.xs,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  hint: {
    ...Typography.body,
    color: Colors.textSecondary,
    marginBottom: Spacing.md,
  },
  input: {
    backgroundColor: Colors.surfaceMuted,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radii.md,
    color: Colors.textPrimary,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    marginBottom: Spacing.sm,
  },
  row: {
    flexDirection: 'row',
    gap: Spacing.sm,
    marginBottom: Spacing.sm,
  },
  flex: {
    flex: 1,
  },
  tickerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    marginBottom: Spacing.sm,
  },
  tickerText: {
    flex: 1,
    color: Colors.textPrimary,
    backgroundColor: Colors.surfaceMuted,
    padding: Spacing.sm,
    borderRadius: Radii.sm,
  },
  delBtn: {
    minWidth: 64,
  },
});
