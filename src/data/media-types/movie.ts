import { MediaTypeConfig } from './types';

export const MOVIE: MediaTypeConfig = {
  id: 'movie',
  selectLabel: '電影 / 短片',
  firstLevel: '幕 (Act)',
  secondLevel: '場 (Scene)',
  unit: '場',
  durationUnit: '分',
  timelineTotalLabel: '分鐘',
  typeLabel: '電影',
  defaultSceneTitle: '新場景',
};
