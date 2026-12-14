import {Platform} from 'react-native';
import type {EditorProject, NewsTemplate, RectLayout} from '../../types';
import {toFilePath} from '../storage/fileStorage';

function abs(layout: RectLayout, w: number, h: number) {
  return {
    x: Math.round(layout.x * w),
    y: Math.round(layout.y * h),
    w: Math.round(layout.width * w),
    h: Math.round(layout.height * h),
  };
}

function escapeDrawtext(text: string): string {
  return text
    .replace(/\\/g, '\\\\')
    .replace(/:/g, '\\:')
    .replace(/'/g, '')
    .replace(/%/g, '')
    .replace(/\n/g, ' ')
    .replace(/;/g, ',')
    .slice(0, 180);
}

function hexToFFmpegColor(hex: string, fallback = 'black'): string {
  const cleaned = (hex || '').trim();
  const match = cleaned.match(/^#?([0-9a-fA-F]{6})([0-9a-fA-F]{2})?$/);
  if (!match) {
    return fallback;
  }
  const rgb = match[1].toUpperCase();
  if (match[2]) {
    return `0x${rgb}${match[2].toUpperCase()}`;
  }
  return `0x${rgb}`;
}

export function buildExportCommand(args: {
  project: EditorProject;
  template: NewsTemplate;
  width: number;
  height: number;
  outputPath: string;
}): {command: string; fallbackCommand: string; hasLogo: boolean} {
  const {project, template, width, height, outputPath} = args;
  const videoPath = toFilePath(project.video!.uri);
  const duration = Math.max(project.video?.duration || 8, 1);
  const L = template.layout;
  const videoRect = abs(L.videoArea, width, height);
  const bannerRect = abs(L.breakingBannerArea, width, height);
  const liveRect = abs(L.liveIndicatorArea, width, height);
  const headlineRect = abs(L.headlineArea, width, height);
  const secondaryRect = abs(L.secondaryHeadlineArea, width, height);
  const locationRect = abs(L.locationArea, width, height);
  const tickerRect = abs(L.tickerArea, width, height);
  const logoRect = abs(L.logoArea, width, height);

  const bg = hexToFFmpegColor(project.background.framePrimary, '0x0B1220');
  const fit = project.videoPlacement.fitMode;
  const scaleFilter =
    fit === 'fit'
      ? `scale=${videoRect.w}:${videoRect.h}:force_original_aspect_ratio=decrease,pad=${videoRect.w}:${videoRect.h}:(ow-iw)/2:(oh-ih)/2`
      : `scale=${videoRect.w}:${videoRect.h}:force_original_aspect_ratio=increase,crop=${videoRect.w}:${videoRect.h}`;

  const filters: string[] = [];
  filters.push(
    `color=c=${bg}:s=${width}x${height}:d=${duration.toFixed(3)}[bg]`,
  );
  filters.push(`[0:v]${scaleFilter},setsar=1[vid]`);
  filters.push(
    `[bg][vid]overlay=${videoRect.x}:${videoRect.y}:shortest=1[base0]`,
  );

  let current = 'base0';
  let step = 1;

  const pushBoxText = (
    enabled: boolean,
    rect: {x: number; y: number; w: number; h: number},
    boxColor: string,
    text: string,
    textColor: string,
    fontSize: number,
  ) => {
    if (!enabled || !text.trim()) {
      return;
    }
    const next = `base${step++}`;
    const fc = hexToFFmpegColor(boxColor, '0xC8102E');
    const tc = hexToFFmpegColor(textColor, 'white');
    const label = escapeDrawtext(text);
    const fs = Math.max(12, Math.round(fontSize * (width / 390)));
    filters.push(
      `[${current}]drawbox=x=${rect.x}:y=${rect.y}:w=${rect.w}:h=${rect.h}:color=${fc}:t=fill,` +
        `drawtext=text='${label}':fontsize=${fs}:fontcolor=${tc}:` +
        `x=${rect.x + 12}:y=${rect.y + Math.max(4, Math.round((rect.h - fs) / 2))}[${next}]`,
    );
    current = next;
  };

  if (project.graphics.showBreakingBanner) {
    pushBoxText(
      true,
      bannerRect,
      project.graphics.bannerBackgroundColor,
      project.graphics.breakingText,
      project.graphics.bannerTextColor,
      14,
    );
  }

  if (project.graphics.showLiveIndicator) {
    pushBoxText(
      true,
      liveRect,
      '#DC2626',
      project.graphics.liveText,
      '#FFFFFF',
      14,
    );
  }

  if (project.headlines.location.visible) {
    pushBoxText(
      true,
      locationRect,
      project.headlines.location.backgroundColor,
      project.headlines.location.text,
      project.headlines.location.color,
      project.headlines.location.fontSize,
    );
  }

  if (project.headlines.secondary.visible) {
    pushBoxText(
      true,
      secondaryRect,
      project.headlines.secondary.backgroundColor,
      project.headlines.secondary.text,
      project.headlines.secondary.color,
      project.headlines.secondary.fontSize,
    );
  }

  if (project.headlines.main.visible) {
    pushBoxText(
      true,
      headlineRect,
      project.headlines.main.backgroundColor ||
        project.background.headlineBackground,
      project.headlines.main.text,
      project.headlines.main.color,
      project.headlines.main.fontSize,
    );
  }

  if (project.ticker.visible) {
    const tickerText = escapeDrawtext(
      project.ticker.messages.map(m => m.text).join('   |   ') + '   |   ',
    );
    const next = `base${step++}`;
    const tbg = hexToFFmpegColor(
      project.ticker.backgroundColor || project.background.tickerBackground,
      '0x111827',
    );
    const ttc = hexToFFmpegColor(project.ticker.textColor, 'white');
    const fs = Math.max(14, Math.round(project.ticker.fontSize * (width / 390)));
    const speed = Math.max(40, project.ticker.speed);
    filters.push(
      `[${current}]drawbox=x=0:y=${tickerRect.y}:w=${width}:h=${tickerRect.h}:color=${tbg}:t=fill,` +
        `drawtext=text='${tickerText}${tickerText}':fontsize=${fs}:fontcolor=${ttc}:` +
        `y=${tickerRect.y + Math.max(4, Math.round((tickerRect.h - fs) / 2))}:` +
        `x='w-mod(t*${speed}\\,w+tw)'[${next}]`,
    );
    current = next;
  }

  const hasLogo = Boolean(project.logo.visible && project.logo.uri);
  if (hasLogo) {
    const next = `base${step++}`;
    const lw = Math.round(project.logo.width * (width / 390));
    const lh = Math.round(project.logo.height * (width / 390));
    const lx = logoRect.x + Math.round(project.logo.offsetX);
    const ly = logoRect.y + Math.round(project.logo.offsetY);
    filters.push(`[1:v]scale=${lw}:${lh}[logo]`);
    filters.push(`[${current}][logo]overlay=${lx}:${ly}[${next}]`);
    current = next;
  }

  const inputs = [`-i "${videoPath}"`];
  if (hasLogo && project.logo.uri) {
    inputs.push(`-i "${toFilePath(project.logo.uri)}"`);
  }

  const filterComplex = filters.join(';');
  const vcodec =
    Platform.OS === 'ios' ? 'h264_videotoolbox' : 'h264_mediacodec';

  const build = (codec: string) =>
    [
      '-y',
      ...inputs,
      `-filter_complex "${filterComplex}"`,
      `-map "[${current}]"`,
      '-map 0:a?',
      `-c:v ${codec}`,
      '-b:v 5M',
      '-c:a aac',
      '-b:a 128k',
      '-shortest',
      `"${outputPath}"`,
    ].join(' ');

  return {
    command: build(vcodec),
    fallbackCommand: build(Platform.OS === 'ios' ? 'mpeg4' : 'mpeg4'),
    hasLogo,
  };
}
