import type { ChatType } from './types';

export function avatarClass(type: ChatType | string): string {
  if (type === 'group' || type === 'supergroup') return 'group';
  if (type === 'channel') return 'channel';
  return 'private';
}

const UZ_MONTHS = ['Yanvar','Fevral','Mart','Aprel','May','Iyun','Iyul','Avgust','Sentabr','Oktabr','Noyabr','Dekabr'];
const UZ_DAYS   = ['Yak','Du','Se','Chor','Pay','Jum','Shan'];

export function fmtDate(d: string): string {
  const dt = new Date(d + 'T00:00:00');
  return `${dt.getDate()} ${UZ_MONTHS[dt.getMonth()]}, ${UZ_DAYS[dt.getDay()]}`;
}

export function fmtDateFull(d: string): string {
  const dt = new Date(d + 'T00:00:00');
  return `${dt.getDate()} ${UZ_MONTHS[dt.getMonth()]} ${dt.getFullYear()}`;
}

export function fmtDateDivider(d: string): string {
  const today     = new Date(); today.setHours(0,0,0,0);
  const yesterday = new Date(today); yesterday.setDate(today.getDate() - 1);
  const dt        = new Date(d + 'T00:00:00');
  if (dt.getTime() === today.getTime())     return 'Bugun';
  if (dt.getTime() === yesterday.getTime()) return 'Kecha';
  const y = dt.getFullYear() !== today.getFullYear() ? ` ${dt.getFullYear()}` : '';
  return `${dt.getDate()} ${UZ_MONTHS[dt.getMonth()]}${y}, ${UZ_DAYS[dt.getDay()]}`;
}

export function shortTime(d: string): string {
  return (d || '').slice(11, 16);
}

export function truncate(s: string, n: number): string {
  return s && s.length > n ? s.slice(0, n) + '…' : (s || '');
}

export function fmtSize(b?: number): string {
  if (!b) return '';
  if (b < 1024) return b + ' B';
  if (b < 1024 * 1024) return (b / 1024).toFixed(1) + ' KB';
  return (b / 1048576).toFixed(1) + ' MB';
}

export function mediaLabel(type?: string): string {
  const l: Record<string, string> = {
    photo: '🖼 Rasm', video: '🎬 Video', voice: '🎤 Ovozli xabar',
    audio: '🎵 Audio', sticker: '🎭 Sticker', document: '📄 Fayl', gif: '🎞 GIF',
  };
  return type ? (l[type] || '') : '';
}

export function mediaIcon(type?: string): string {
  const icons: Record<string, string> = {
    photo: '🖼', video: '🎬', voice: '🎤', audio: '🎵',
    sticker: '🎭', gif: '🎞', document: '📄',
  };
  return type ? (icons[type] || '📄') : '📄';
}
