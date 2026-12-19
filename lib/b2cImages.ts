import type { FishSpecies } from '@/lib/types';

export const B2C_BUYER_AVATAR = '/images/b2c/avatar-buyer.png';

const FARM_COVER_LIST = [
  '/images/b2c/farm-berkah.jpg',
  '/images/b2c/farm-sidoarjo.png',
  '/images/b2c/farm-gresik.png',
] as const;

export function getB2CFarmImage(index = 0): string {
  return FARM_COVER_LIST[Math.abs(index) % FARM_COVER_LIST.length];
}

export function getB2CProductImage(
  species?: FishSpecies | string | null,
  fallbackUrl?: string | null
): string {
  switch (species) {
    case 'Bandeng':
      return '/images/b2c/fish-bandeng.png';
    case 'Nila':
      return '/images/b2c/fish-nila.png';
    case 'Udang Vaname':
      return '/images/b2c/fish-udang.png';
    case 'Lele':
      return '/images/b2c/fish-patin.png';
    default:
      if (fallbackUrl && fallbackUrl.startsWith('/')) {
        return fallbackUrl;
      }
      return '/images/b2c/fish-bandeng.png';
  }
}

export function getFirstName(fullName?: string | null): string {
  const cleaned = (fullName || '').trim();
  if (!cleaned) return 'Pembeli';
  return cleaned.split(/\s+/)[0];
}
