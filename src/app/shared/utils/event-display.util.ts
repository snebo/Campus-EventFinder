import { EventSummary } from '../models/event.model';

const CATEGORY_LABELS: Record<string, string> = {
  academic: 'ACADEMIC',
  entertainment: 'ENTERTAINMENT',
  sports: 'SPORTS',
  professional: 'PROFESSIONAL',
  cultural: 'CULTURAL',
  food: 'FOOD',
  tech: 'TECH',
  music: 'MUSIC',
  business: 'BUSINESS',
  arts: 'ARTS',
  other: 'OTHER',
};

export function formatEventDate(event: EventSummary): string {
  if (event.date) {
    return new Date(`${event.date}T12:00:00`).toLocaleDateString('en-US', {
      month: 'long',
      day: '2-digit',
      year: 'numeric',
    });
  }
  return event.dateLabel ?? '';
}

export function formatEventDateTime(event: EventSummary): string {
  const date = formatEventDate(event);
  if (event.timeLabel) {
    const start = event.timeLabel.split(' - ')[0]?.trim();
    return start ? `${date} • ${start}` : date;
  }
  return date;
}

export function formatScheduleTime(timeLabel?: string): string {
  if (!timeLabel) {
    return '';
  }

  const start = timeLabel.split(' - ')[0]?.trim() ?? timeLabel;
  const match = start.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)?$/i);
  if (!match) {
    return start;
  }

  let hours = Number.parseInt(match[1], 10);
  const minutes = match[2];
  const meridiem = match[3]?.toUpperCase();

  if (meridiem === 'PM' && hours < 12) {
    hours += 12;
  }
  if (meridiem === 'AM' && hours === 12) {
    hours = 0;
  }

  return `${hours.toString().padStart(2, '0')}:${minutes}`;
}

export function formatScheduleShortDate(event: EventSummary): string {
  if (event.date) {
    const formatted = new Date(`${event.date}T12:00:00`).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
    });
    return formatted.replace('.', '').toUpperCase();
  }
  return event.dateLabel ?? '';
}

export function formatScheduleDetailLine(event: EventSummary): string {
  const parts: string[] = [];
  if (event.location) {
    parts.push(event.location);
  }
  const time = formatScheduleTime(event.timeLabel);
  if (time) {
    parts.push(time);
  }
  return parts.join(' • ');
}

export function getCategoryLabel(category?: string): string {
  if (!category) {
    return 'EVENT';
  }
  return CATEGORY_LABELS[category] ?? category.toUpperCase();
}
