import React, {useMemo, useRef} from 'react';
import {
  Image,
  PanResponder,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import type {StudioNewsExtras} from '../../types';
import {Colors} from '../../constants/theme';
import {noPhotoDesign, reporterAnchor} from './newsTiming';

interface ReporterCardProps {
  news: StudioNewsExtras;
  canvasW: number;
  canvasH: number;
  interactive?: boolean;
  onMove?: (offsetX: number, offsetY: number) => void;
}

export function ReporterCard({
  news,
  canvasW,
  canvasH,
  interactive = false,
  onMove,
}: ReporterCardProps) {
  const scale = (news.reporterSize ?? 100) / 100;
  const design = news.reporterDesign ?? 'tv_band';
  const showPhoto = !!news.reporterPhotoUri && !noPhotoDesign(design);
  const name = news.reporterName.trim() || 'Reporter';
  const place = news.reporterPlace.trim();
  const photo = Math.round(34 * scale);
  const cardW = Math.round(
    (design.startsWith('one_line') || design.includes('pill') || !showPhoto
      ? 148
      : 168) * scale,
  );
  const cardH = Math.round((showPhoto ? 46 : 32) * scale);
  const start = useRef({x: 0, y: 0, ox: 0, oy: 0});
  const newsRef = useRef(news);
  newsRef.current = news;
  const sizeRef = useRef({cardW, cardH, canvasW, canvasH});
  sizeRef.current = {cardW, cardH, canvasW, canvasH};
  
  const pan = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => interactive,
        onMoveShouldSetPanResponder: () => interactive,
        onPanResponderGrant: evt => {
          start.current = {
            x: evt.nativeEvent.pageX,
            y: evt.nativeEvent.pageY,
            ox: newsRef.current.reporterOffsetX ?? 0,
            oy: newsRef.current.reporterOffsetY ?? 0,
          };
        },
        onPanResponderMove: evt => {
          const {canvasW: w, canvasH: h} = sizeRef.current;
          const dx = (evt.nativeEvent.pageX - start.current.x) / Math.max(1, w);
          const dy = (evt.nativeEvent.pageY - start.current.y) / Math.max(1, h);
          onMove?.(start.current.ox + dx, start.current.oy + dy);
        },
      }),
    [interactive, onMove],
  );

  const pos = reporterAnchor(news, canvasW, canvasH, cardW, cardH);
  const look = designLook(design);

  return (
    <View
      {...(interactive ? pan.panHandlers : {})}
      pointerEvents={interactive ? 'auto' : 'none'}
      style={[
        styles.card,
        look.wrap,
        {
          left: pos.left,
          top: pos.top,
          minWidth: cardW,
          minHeight: cardH,
          borderRadius: look.radius * scale,
          paddingHorizontal: 6 * scale,
          paddingVertical: 4 * scale,
        },
      ]}>
      {showPhoto ? (
        <Image
          source={{uri: news.reporterPhotoUri!}}
          style={{
            width: photo,
            height: photo,
            borderRadius: design === 'round' ? photo / 2 : 6,
            backgroundColor: '#333',
          }}
        />
      ) : design === 'mic_pill_no_photo' ? (
        <Text style={[styles.mic, {fontSize: 12 * scale}]}>🎙</Text>
      ) : null}
      <View style={styles.copy}>
        <Text
          numberOfLines={1}
          style={[
            styles.name,
            look.name,
            {fontSize: Math.max(9, 11 * scale)},
          ]}>
          {name}
        </Text>
        {place ? (
          <Text
            numberOfLines={1}
            style={[
              styles.place,
              look.place,
              {fontSize: Math.max(8, 9 * scale)},
            ]}>
            {place}
          </Text>
        ) : null}
      </View>
    </View>
  );
}

function designLook(design: StudioNewsExtras['reporterDesign']) {
  switch (design) {
    case 'round':
      return {
        radius: 22,
        wrap: {backgroundColor: 'rgba(8,10,16,0.78)'},
        name: {color: '#FFFFFF'},
        place: {color: Colors.accentSoft},
      };
    case 'glass':
    case 'glass_no_photo':
    case 'one_line_glass':
      return {
        radius: 12,
        wrap: {
          backgroundColor: 'rgba(255,255,255,0.16)',
          borderWidth: 1,
          borderColor: 'rgba(255,255,255,0.28)',
        },
        name: {color: '#FFFFFF'},
        place: {color: '#E8EEF8'},
      };
    case 'card':
      return {
        radius: 8,
        wrap: {
          backgroundColor: '#11151C',
          borderWidth: 1,
          borderColor: Colors.accent,
        },
        name: {color: '#FFFFFF'},
        place: {color: Colors.accentSoft},
      };
    case 'press_badge':
      return {
        radius: 4,
        wrap: {backgroundColor: '#C40018'},
        name: {color: '#FFFFFF'},
        place: {color: Colors.accentSoft},
      };
    case 'one_line_white_pill':
      return {
        radius: 16,
        wrap: {backgroundColor: '#FFFFFF'},
        name: {color: '#111111'},
        place: {color: '#C40018'},
      };
    case 'one_line_two_colours':
      return {
        radius: 4,
        wrap: {backgroundColor: '#0B1A33'},
        name: {color: '#FFFFFF'},
        place: {color: Colors.accentSoft},
      };
    case 'one_line_no_box':
      return {
        radius: 0,
        wrap: {backgroundColor: 'transparent'},
        name: {color: '#FFFFFF'},
        place: {color: Colors.accentSoft},
      };
    case 'ribbon_no_photo':
      return {
        radius: 2,
        wrap: {backgroundColor: '#8B1020'},
        name: {color: '#FFFFFF'},
        place: {color: Colors.accentSoft},
      };
    case 'name_band_no_photo':
    case 'one_line_dark':
    case 'mic_pill_no_photo':
      return {
        radius: design === 'mic_pill_no_photo' ? 16 : 4,
        wrap: {backgroundColor: 'rgba(10,12,18,0.86)'},
        name: {color: '#FFFFFF'},
        place: {color: Colors.accentSoft},
      };
    case 'tv_band':
    default:
      return {
        radius: 4,
        wrap: {backgroundColor: 'rgba(196,0,24,0.92)'},
        name: {color: '#FFFFFF'},
        place: {color: Colors.white},
      };
  }
}

const styles = StyleSheet.create({
  card: {
    position: 'absolute',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    maxWidth: '70%',
  },
  copy: {
    flexShrink: 1,
  },
  name: {
    fontWeight: '800',
  },
  place: {
    fontWeight: '600',
    marginTop: 1,
  },
  mic: {
    marginRight: 2,
  },
});
