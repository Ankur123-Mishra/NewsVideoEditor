import type {ReporterWhen, StudioNewsExtras} from '../../types';

export function splitNewsLines(text: string): string[] {
  return text
    .split('\n')
    .map(line => line.trim())
    .filter(Boolean);
}

export function reporterVisibleAt(
  when: ReporterWhen | undefined,
  time: number,
): boolean {
  if (!when || when === 'always') {
    return true;
  }
  if (when === 'first_8') {
    return time < 8;
  }
  return time % 30 < 8;
}

export function reporterShowRanges(
  when: ReporterWhen | undefined,
  duration: number,
): [number, number][] | undefined {
  if (!when || when === 'always') {
    return undefined;
  }
  if (when === 'first_8') {
    return [[0, Math.min(8, duration)]];
  }
  const ranges: [number, number][] = [];
  for (let start = 0; start < duration; start += 30) {
    ranges.push([start, Math.min(start + 8, duration)]);
  }
  return ranges;
}

export function reporterAnchor(
  news: Pick<
    StudioNewsExtras,
    'reporterWhere' | 'reporterOffsetX' | 'reporterOffsetY'
  >,
  canvasW: number,
  canvasH: number,
  cardW: number,
  cardH: number,
): {left: number; top: number} {
  const pad = Math.max(8, canvasW * 0.02);
  const where = news.reporterWhere ?? 'middle_left';
  let left = pad;
  let top = canvasH * 0.46;
  if (where === 'middle_right') {
    left = canvasW - cardW - pad;
    top = canvasH * 0.46;
  } else if (where === 'top_left') {
    left = pad;
    top = canvasH * 0.24;
  } else if (where === 'top_right') {
    left = canvasW - cardW - pad;
    top = canvasH * 0.24;
  }
  left += (news.reporterOffsetX ?? 0) * canvasW;
  top += (news.reporterOffsetY ?? 0) * canvasH;
  return {
    left: Math.max(0, Math.min(canvasW - cardW, left)),
    top: Math.max(0, Math.min(canvasH - cardH, top)),
  };
}

export function noPhotoDesign(design: StudioNewsExtras['reporterDesign']) {
  return (
    design === 'name_band_no_photo' ||
    design === 'mic_pill_no_photo' ||
    design === 'glass_no_photo' ||
    design === 'ribbon_no_photo' ||
    design === 'one_line_dark' ||
    design === 'one_line_two_colours' ||
    design === 'one_line_white_pill' ||
    design === 'one_line_glass' ||
    design === 'one_line_no_box'
  );
}
