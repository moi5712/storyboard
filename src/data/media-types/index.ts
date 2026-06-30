import { MediaType } from '../../types';
import { MediaLevelConfig, MediaTypeConfig } from './types';
import { MOVIE } from './movie';
import { TV } from './tv';
import { NOVEL } from './novel';
import { STAGE } from './stage';
import { GAME } from './game';

export type { MediaLevelConfig, MediaTypeConfig } from './types';

export { MOVIE, TV, NOVEL, STAGE, GAME };

/** 所有媒體類型設定，順序即下拉選單順序 */
export const MEDIA_TYPES: MediaTypeConfig[] = [MOVIE, TV, NOVEL, STAGE, GAME];

export const MEDIA_TYPE_OPTIONS: { value: MediaType; label: string }[] = MEDIA_TYPES.map(
  ({ id, selectLabel }) => ({ value: id, label: selectLabel }),
);

function toLevelConfig({ id: _id, selectLabel: _selectLabel, ...rest }: MediaTypeConfig): MediaLevelConfig {
  return rest;
}

export const MEDIA_LEVELS: Record<MediaType, MediaLevelConfig> = Object.fromEntries(
  MEDIA_TYPES.map((config) => [config.id, toLevelConfig(config)]),
) as Record<MediaType, MediaLevelConfig>;

export function getMediaTypeConfig(mediaType: MediaType): MediaTypeConfig {
  const config = MEDIA_TYPES.find((m) => m.id === mediaType);
  if (!config) return MOVIE;
  return config;
}
