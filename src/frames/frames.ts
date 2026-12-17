import type {ImageRequireSource} from 'react-native';
import type {FrameId, RectLayout} from '../types';

export interface FrameDefinition {
  id: FrameId;
  name: string;
  subtitle: string;
  /** Local frame video (green-screen slots are covered by the user's clips). */
  source: ImageRequireSource;
  /** Still of the frame at rest, used in the picker so each design is visible. */
  poster: ImageRequireSource;
  /** Native aspect ratio (width / height) of the frame video. */
  aspectRatio: number;
  /** Clip slots as normalized (0-1) rectangles inside the frame video. */
  slots: RectLayout[];
  /** White headline bars of the frame (normalized 0-1). */
  headlineBars: {top: RectLayout; bottom: RectLayout};
}

const FRAME_ASPECT = 16 / 9;

export const FRAMES: FrameDefinition[] = [
  {
    id: 'frame_1',
    name: 'Headline Frame',
    subtitle: '1 clip · headline + ticker',
    source: require('../assets/videoFrem/frame1_breaking_headline.mp4'),
    poster: require('../assets/videoFrem/frame1_poster.jpg'),
    aspectRatio: FRAME_ASPECT,
    slots: [{x: 0.0483, y: 0.1799, width: 0.9045, height: 0.6255}],
    headlineBars: {
      top: {x: 0.2005, y: 0.0481, width: 0.6002, height: 0.1151},
      bottom: {x: 0.0495, y: 0.818, width: 0.7524, height: 0.1151},
    },
  },
  {
    id: 'frame_2',
    name: 'Single Frame',
    subtitle: '1 clip · plain breaking',
    source: require('../assets/videoFrem/frame2_breaking_single.mp4'),
    poster: require('../assets/videoFrem/frame2_poster.jpg'),
    aspectRatio: FRAME_ASPECT,
    slots: [{x: 0.0483, y: 0.1799, width: 0.9045, height: 0.6255}],
    headlineBars: {
      top: {x: 0.2005, y: 0.0481, width: 0.6002, height: 0.1151},
      bottom: {x: 0.0495, y: 0.818, width: 0.7524, height: 0.1151},
    },
  },
  {
    id: 'frame_3',
    name: 'Double Frame',
    subtitle: '2 clips · side by side',
    source: require('../assets/videoFrem/frame3_breaking_double.mp4'),
    poster: require('../assets/videoFrem/frame3_poster.jpg'),
    aspectRatio: FRAME_ASPECT,
    slots: [
      {x: 0.0483, y: 0.1799, width: 0.4446, height: 0.5209},
      {x: 0.5071, y: 0.1799, width: 0.4446, height: 0.5209},
    ],
    headlineBars: {
      top: {x: 0.2005, y: 0.0481, width: 0.6002, height: 0.1151},
      bottom: {x: 0.0495, y: 0.818, width: 0.7524, height: 0.1151},
    },
  },
  {
    id: 'frame_4',
    name: 'Triple Frame',
    subtitle: '3 clips · side by side',
    source: require('../assets/videoFrem/frame4_breaking_triple.mp4'),
    poster: require('../assets/videoFrem/frame4_poster.jpg'),
    aspectRatio: FRAME_ASPECT,
    slots: [
      {x: 0.0483, y: 0.1841, width: 0.2936, height: 0.6046},
      {x: 0.3443, y: 0.1841, width: 0.3031, height: 0.6046},
      {x: 0.6533, y: 0.1841, width: 0.2983, height: 0.6046},
    ],
    headlineBars: {
      top: {x: 0.2005, y: 0.0481, width: 0.6002, height: 0.1151},
      bottom: {x: 0.0495, y: 0.8117, width: 0.7524, height: 0.1151},
    },
  },
];

export const DEFAULT_FRAME_ID: FrameId = 'frame_1';

export function getFrame(id: FrameId): FrameDefinition {
  return FRAMES.find(f => f.id === id) ?? FRAMES[0];
}
