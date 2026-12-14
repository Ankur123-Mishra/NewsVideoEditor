# News Editor — Architecture

Offline React Native CLI (0.89) news video editor. No backend, no cloud.

## Stack

| Layer | Choice |
| --- | --- |
| UI | React Native + TypeScript |
| Navigation | React Navigation native stack |
| State | Redux Toolkit (`projects`, `editor`) |
| Persistence | AsyncStorage (project JSON) + `react-native-fs` (media files) |
| Media pick | `react-native-image-picker` |
| Preview | `react-native-video` + template-driven overlays |
| Export | `@wekor/ffmpeg-kit-react-native` (`video` package) + CameraRoll |
| Overlay capture assist | `react-native-view-shot` |

## Folder map

```
src/
  components/     UI building blocks (home, editor, templates)
  screens/        Home, Templates, VideoSelection, Editor, Projects, Export, Settings
  navigation/     Root stack
  templates/      Four local news frames + defaults
  services/       storage, gallery, permissions, rendering
  store/          Redux slices
  hooks/          Typed Redux hooks
  constants/      Theme + storage keys
  types/          Shared TypeScript contracts
  assets/         images, logos, fonts
```

## Template model

Templates are pure local data (`src/templates/newsTemplates.ts`). Layout rectangles are normalized 0–1 so the same frame scales for preview and FFmpeg export.

## Export pipeline

1. Resolve 720p / 1080p / original canvas size.
2. Build FFmpeg `filter_complex` from project state (video placement, banners, LIVE, headlines, scrolling ticker, logo).
3. Encode with platform H.264 (`h264_mediacodec` / `h264_videotoolbox`).
4. Write composition sidecar JSON next to the MP4.
5. Save MP4 into the device gallery via CameraRoll.

## Phases

1. Navigation, Home, 4 templates — done  
2. Gallery import + placement — done  
3. Headline / logo / ticker / graphics tools — done  
4. Local project CRUD — done  
5. Native FFmpeg export + gallery save — done  
