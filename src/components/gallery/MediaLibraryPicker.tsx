import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {
  ActivityIndicator,
  FlatList,
  Image,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import {
  CameraRoll,
  type PhotoIdentifier,
} from '@react-native-camera-roll/camera-roll';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {
  openAppPermissionSettings,
  requestMediaLibraryPermission,
} from '../../services/permissions/mediaPermissions';
import {
  openGalleryPicker,
  registerGalleryPicker,
  type GalleryPickerOptions,
  type PickedGalleryItem,
} from '../../services/gallery/galleryPickerController';
import {Colors, Radii, Spacing} from '../../constants/theme';

const PAGE_SIZE = 36;

type Session = {
  options: GalleryPickerOptions;
  resolve: (items: PickedGalleryItem[] | null) => void;
};

function isVideoNode(node: PhotoIdentifier['node']): boolean {
  const t = (node.type || '').toLowerCase();
  if (t.includes('video')) {
    return true;
  }
  const name = (node.image.filename || node.image.extension || '').toLowerCase();
  return /\.(mp4|mov|m4v|webm|mkv|3gp|avi)$/.test(name);
}

function toPickedItem(edge: PhotoIdentifier): PickedGalleryItem {
  const {node} = edge;
  const video = isVideoNode(node);
  return {
    uri: node.image.uri,
    type: video ? 'video' : 'photo',
    fileName:
      node.image.filename ??
      (video ? `video.${node.image.extension ?? 'mp4'}` : `photo.${node.image.extension ?? 'jpg'}`),
    duration: node.image.playableDuration ?? 0,
    width: node.image.width ?? 0,
    height: node.image.height ?? 0,
  };
}

function formatDuration(seconds: number): string {
  if (!seconds || seconds <= 0) {
    return '';
  }
  const s = Math.round(seconds);
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${r.toString().padStart(2, '0')}`;
}

export function MediaLibraryPickerHost() {
  const insets = useSafeAreaInsets();
  const {width} = useWindowDimensions();
  const [session, setSession] = useState<Session | null>(null);
  const [edges, setEdges] = useState<PhotoIdentifier[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasNext, setHasNext] = useState(false);
  const [cursor, setCursor] = useState<string | undefined>();
  const [limited, setLimited] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<Record<string, PhotoIdentifier>>({});
  const loadingRef = useRef(false);

  const visible = session !== null;
  const options = session?.options;
  const cols = width >= 700 ? 4 : 3;
  const gap = 2;
  const cell = (width - gap * (cols - 1)) / cols;

  useEffect(() => {
    registerGalleryPicker(next => {
      setSelected({});
      setEdges([]);
      setCursor(undefined);
      setHasNext(false);
      setLimited(false);
      setError(null);
      setSession(next);
    });
    return () => registerGalleryPicker(null);
  }, []);

  const assetType = useMemo(() => {
    if (!options) {
      return 'All' as const;
    }
    if (options.mediaType === 'video') {
      return 'Videos' as const;
    }
    if (options.mediaType === 'photo') {
      return 'Photos' as const;
    }
    return 'All' as const;
  }, [options]);

  const loadPage = useCallback(
    async (after?: string) => {
      if (!options || loadingRef.current) {
        return;
      }
      loadingRef.current = true;
      if (after) {
        setLoadingMore(true);
      } else {
        setLoading(true);
      }
      try {
        const page = await CameraRoll.getPhotos({
          first: PAGE_SIZE,
          after,
          assetType,
          groupTypes: 'All',
          includeSharedAlbums: true,
          include: [
            'filename',
            'fileSize',
            'fileExtension',
            'imageSize',
            'playableDuration',
          ],
        });
        setEdges(prev => (after ? [...prev, ...page.edges] : page.edges));
        setHasNext(page.page_info.has_next_page);
        setCursor(page.page_info.end_cursor);
        setLimited(Boolean(page.limited));
        setError(null);
      } catch (e) {
        setError(
          e instanceof Error
            ? e.message
            : 'Could not load media from your gallery.',
        );
      } finally {
        loadingRef.current = false;
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [assetType, options],
  );

  useEffect(() => {
    if (!session) {
      return;
    }
    let cancelled = false;
    (async () => {
      const allowed = await requestMediaLibraryPermission(
        session.options.mediaType,
      );
      if (cancelled) {
        return;
      }
      if (!allowed) {
        setError(
          'Media permission is required to show all videos and photos. Allow access in Settings.',
        );
        return;
      }
      await loadPage();
    })();
    return () => {
      cancelled = true;
    };
  }, [session, loadPage]);

  const closeWith = useCallback(
    (items: PickedGalleryItem[] | null) => {
      const resolve = session?.resolve;
      setSession(null);
      setSelected({});
      setEdges([]);
      resolve?.(items);
    },
    [session],
  );

  const selectionLimit = options?.selectionLimit ?? 1;
  const selectedList = useMemo(() => Object.values(selected), [selected]);
  const multi = selectionLimit !== 1;

  const toggleSelect = (edge: PhotoIdentifier) => {
    const id = edge.node.id || edge.node.image.uri;
    if (!multi) {
      closeWith([toPickedItem(edge)]);
      return;
    }
    setSelected(prev => {
      if (prev[id]) {
        const next = {...prev};
        delete next[id];
        return next;
      }
      if (selectionLimit > 0 && Object.keys(prev).length >= selectionLimit) {
        return prev;
      }
      return {...prev, [id]: edge};
    });
  };

  const confirmMulti = () => {
    closeWith(selectedList.map(toPickedItem));
  };

  const title =
    options?.title ??
    (options?.mediaType === 'video'
      ? 'Select video'
      : options?.mediaType === 'photo'
        ? 'Select photo'
        : 'Select media');

  return (
    <Modal
      visible={visible}
      animationType="slide"
      onRequestClose={() => closeWith(null)}>
      <View style={[styles.root, {paddingTop: insets.top}]}>
        <View style={styles.header}>
          <Pressable onPress={() => closeWith(null)} hitSlop={12}>
            <Text style={styles.headerAction}>Cancel</Text>
          </Pressable>
          <Text style={styles.headerTitle} numberOfLines={1}>
            {title}
          </Text>
          {multi ? (
            <Pressable
              onPress={confirmMulti}
              disabled={selectedList.length === 0}
              hitSlop={12}>
              <Text
                style={[
                  styles.headerAction,
                  styles.headerDone,
                  selectedList.length === 0 && styles.headerDisabled,
                ]}>
                Done ({selectedList.length})
              </Text>
            </Pressable>
          ) : (
            <View style={styles.headerSpacer} />
          )}
        </View>

        {limited ? (
          <Pressable style={styles.banner} onPress={openAppPermissionSettings}>
            <Text style={styles.bannerText}>
              Limited access — some videos may be hidden. Tap to allow all media
              in Settings.
            </Text>
          </Pressable>
        ) : null}

        {error ? (
          <View style={styles.center}>
            <Text style={styles.errorText}>{error}</Text>
            <Pressable
              style={styles.retryBtn}
              onPress={async () => {
                const allowed = await requestMediaLibraryPermission(
                  options?.mediaType ?? 'mixed',
                );
                if (!allowed) {
                  await openAppPermissionSettings();
                  return;
                }
                setError(null);
                await loadPage();
              }}>
              <Text style={styles.retryText}>Grant access</Text>
            </Pressable>
          </View>
        ) : loading && edges.length === 0 ? (
          <View style={styles.center}>
            <ActivityIndicator color={Colors.accentGold} />
            <Text style={styles.loadingText}>Loading gallery…</Text>
          </View>
        ) : edges.length === 0 ? (
          <View style={styles.center}>
            <Text style={styles.emptyText}>No media found on this device.</Text>
          </View>
        ) : (
          <FlatList
            data={edges}
            keyExtractor={(item, index) =>
              item.node.id || `${item.node.image.uri}-${index}`
            }
            numColumns={cols}
            columnWrapperStyle={{gap}}
            contentContainerStyle={{
              gap,
              paddingBottom: insets.bottom + 24,
            }}
            onEndReached={() => {
              if (hasNext && cursor && !loadingRef.current) {
                loadPage(cursor);
              }
            }}
            onEndReachedThreshold={0.4}
            removeClippedSubviews
            initialNumToRender={18}
            maxToRenderPerBatch={12}
            windowSize={5}
            ListFooterComponent={
              loadingMore ? (
                <ActivityIndicator
                  style={{marginVertical: 16}}
                  color={Colors.accentGold}
                />
              ) : undefined
            }
            renderItem={({item}) => {
              const id = item.node.id || item.node.image.uri;
              const isSelected = Boolean(selected[id]);
              const video = isVideoNode(item.node);
              const durationLabel = video
                ? formatDuration(item.node.image.playableDuration)
                : '';
              return (
                <Pressable
                  onPress={() => toggleSelect(item)}
                  style={{width: cell, height: cell}}>
                  <Image
                    source={{uri: item.node.image.uri}}
                    style={styles.thumb}
                    resizeMode="cover"
                    resizeMethod="resize"
                  />
                  {video ? (
                    <View style={styles.videoBadge}>
                      <Text style={styles.videoBadgeText}>
                        {durationLabel || 'VIDEO'}
                      </Text>
                    </View>
                  ) : null}
                  {isSelected ? (
                    <View style={styles.selectedOverlay}>
                      <View style={styles.check}>
                        <Text style={styles.checkText}>✓</Text>
                      </View>
                    </View>
                  ) : null}
                </Pressable>
              );
            }}
          />
        )}
      </View>
    </Modal>
  );
}

/** Kept for typed imports / tests — prefer mediaPicker helpers. */
export {openGalleryPicker};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Colors.border,
  },
  headerTitle: {
    flex: 1,
    textAlign: 'center',
    color: Colors.textPrimary,
    fontSize: 16,
    fontWeight: '700',
    marginHorizontal: Spacing.sm,
  },
  headerAction: {
    color: Colors.textSecondary,
    fontSize: 15,
    fontWeight: '600',
    minWidth: 64,
  },
  headerDone: {
    color: Colors.accentGold,
    textAlign: 'right',
  },
  headerDisabled: {
    opacity: 0.4,
  },
  headerSpacer: {
    minWidth: 64,
  },
  banner: {
    backgroundColor: Colors.surfaceMuted,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Colors.border,
  },
  bannerText: {
    color: Colors.warning,
    fontSize: 13,
    lineHeight: 18,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.xl,
    gap: Spacing.md,
  },
  loadingText: {
    color: Colors.textSecondary,
    marginTop: Spacing.sm,
  },
  emptyText: {
    color: Colors.textSecondary,
    textAlign: 'center',
  },
  errorText: {
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
  },
  retryBtn: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radii.lg,
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.md,
  },
  retryText: {
    color: Colors.accentGold,
    fontWeight: '700',
  },
  thumb: {
    width: '100%',
    height: '100%',
    backgroundColor: Colors.surfaceMuted,
  },
  videoBadge: {
    position: 'absolute',
    right: 6,
    bottom: 6,
    backgroundColor: 'rgba(0,0,0,0.7)',
    borderRadius: 4,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  videoBadgeText: {
    color: Colors.white,
    fontSize: 11,
    fontWeight: '700',
  },
  selectedOverlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(245, 197, 24, 0.28)',
    alignItems: 'flex-end',
    justifyContent: 'flex-start',
    padding: 6,
  },
  check: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: Colors.accentGold,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkText: {
    color: Colors.black,
    fontWeight: '800',
    fontSize: 13,
  },
});
