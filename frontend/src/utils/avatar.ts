import { isSafeImageSrc } from './image';

const DEFAULT_AVATAR_SRC = '/telfresh-default-image.svg';

export function getAvatarSrc(avatar?: string | null): string {
  return isSafeImageSrc(avatar) ? avatar.trim() : DEFAULT_AVATAR_SRC;
}

export const FALLBACK_AVATAR_SRC = DEFAULT_AVATAR_SRC;
