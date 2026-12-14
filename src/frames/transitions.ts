import type {TransitionId} from '../types';

export interface TransitionOption {
  id: TransitionId;
  label: string;
}

export const TRANSITIONS: TransitionOption[] = [
  {id: 'cut', label: 'Cut'},
  {id: 'fade', label: 'Fade'},
  {id: 'slide', label: 'Slide'},
  {id: 'push_up', label: 'Push up'},
  {id: 'zoom', label: 'Zoom'},
  {id: 'flash', label: 'Flash'},
  {id: 'dip_black', label: 'Dip to black'},
];

export function getTransitionLabel(id: TransitionId): string {
  return TRANSITIONS.find(t => t.id === id)?.label ?? 'Cut';
}
