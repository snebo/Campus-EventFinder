export type HomeFilterId = 'today' | 'academic' | 'raves' | 'arts';

export interface HomeFilterChip {
  id: HomeFilterId;
  label: string;
  date?: 'today';
  category?: string;
}

export const HOME_FILTER_CHIPS: HomeFilterChip[] = [
  { id: 'today', label: 'Today', date: 'today' },
  { id: 'academic', label: 'Academic', category: 'academic' },
  { id: 'raves', label: 'Raves', category: 'entertainment' },
  { id: 'arts', label: 'Arts', category: 'cultural' },
];
