export interface RegisteredCreatorOption {
  id: string;
  username: string;
  displayName: string;
  platform: 'tiktok' | 'instagram' | 'youtube' | 'shopee';
}

export interface RegisteredPicOption {
  id: string;
  name: string;
  role: string;
}

export const registeredCreators: RegisteredCreatorOption[] = [
  { id: '1', username: 'beautyqueen', displayName: 'Beauty Queen', platform: 'tiktok' },
  { id: '2', username: 'techguru', displayName: 'Tech Guru', platform: 'instagram' },
  { id: '3', username: 'fashionista', displayName: 'Fashionista', platform: 'tiktok' },
  { id: '4', username: 'gamerpro', displayName: 'Gamer Pro', platform: 'shopee' },
  { id: '5', username: 'lifestyle', displayName: 'Lifestyle Daily', platform: 'instagram' },
  { id: 'KOL-001', username: 'sarahbeauty', displayName: 'Sarah Beauty', platform: 'instagram' },
  { id: 'KOL-002', username: 'techgurubudi', displayName: 'Tech Guru Budi', platform: 'youtube' },
  { id: 'KOL-003', username: 'fashionmaya', displayName: 'Fashionista Maya', platform: 'tiktok' },
  { id: 'KOL-004', username: 'foodiejkt', displayName: 'Foodie Jakarta', platform: 'tiktok' },
];

export const registeredPics: RegisteredPicOption[] = [
  { id: 'pic-1', name: 'Rina Wijaya', role: 'PIC Partnership' },
  { id: 'pic-2', name: 'Budi Santoso', role: 'PIC Acquisition' },
  { id: 'pic-3', name: 'Dina Pratama', role: 'PIC Operations' },
  { id: 'leader-1', name: 'Sari Kusuma', role: 'Team Leader' },
];

export const registeredCreatorSelectOptions = registeredCreators.map((c) => ({
  value: c.id,
  label: `@${c.username} — ${c.displayName} (${c.platform})`,
}));

export const registeredPicSelectOptions = registeredPics.map((p) => ({
  value: p.id,
  label: `${p.name} (${p.id} · ${p.role})`,
}));
