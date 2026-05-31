import { useState } from 'react';
import type { TabType } from '../types';
import type { ChatEntry } from '../App';
import { avatarClass, truncate, shortTime, fmtDate } from '../utils';
import styles from './Sidebar.module.css';

interface Props {
  chats: ChatEntry[];
  loading: boolean;
  activeChatId: string | null;
  onSelect: (chat: ChatEntry) => void;
}

export default function Sidebar({ chats, loading, activeChatId, onSelect }: Props) {
  const [tab,   setTab]   = useState<TabType>('all');
  const [query, setQuery] = useState('');

  const tabs: { id: TabType; label: string }[] = [
    { id: 'all',     label: 'Barchasi' },
    { id: 'private', label: 'Shaxsiy'  },
    { id: 'group',   label: 'Guruhlar' },
    { id: 'channel', label: 'Kanallar' },
  ];

  const filtered = chats.filter((c) => {
    if (tab === 'group'   && c.chat_type !== 'group' && c.chat_type !== 'supergroup') return false;
    if (tab === 'channel' && c.chat_type !== 'channel') return false;
    if (tab === 'private' && c.chat_type !== 'private') return false;
    if (query) {
      const q = query.toLowerCase();
      return (
        (c.chat_name || c.chat_id).toLowerCase().includes(q) ||
        (c.last_text || '').toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <aside className={styles.sidebar}>
      <div className={styles.tabs}>
        {tabs.map((t) => (
          <button
            key={t.id}
            className={`${styles.tab} ${tab === t.id ? styles.tabActive : ''}`}
            onClick={() => setTab(t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className={styles.search}>
        <div className={styles.searchWrap}>
          <svg className={styles.searchIcon} width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/>
          </svg>
          <input
            className={styles.searchInput}
            type="text"
            placeholder="Chatlarni qidiring…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          {query && <button className={styles.searchClear} onClick={() => setQuery('')}>✕</button>}
        </div>
      </div>

      <div className={styles.list}>
        {loading ? (
          <SkeletonList />
        ) : filtered.length === 0 ? (
          <EmptyState icon="🗂️" text={query ? 'Natija topilmadi' : 'Xabar yo\'q'} />
        ) : (
          filtered.map((c) => (
            <ChatRow
              key={c.chat_id}
              chat={c}
              active={activeChatId === c.chat_id}
              onSelect={() => onSelect(c)}
            />
          ))
        )}
      </div>
    </aside>
  );
}

function smartDate(entry: ChatEntry): string {
  const today     = new Date(); today.setHours(0, 0, 0, 0);
  const yesterday = new Date(today); yesterday.setDate(today.getDate() - 1);
  const dt        = new Date(entry._date + 'T00:00:00');

  if (dt.getTime() === today.getTime())     return shortTime(entry.last_date);
  if (dt.getTime() === yesterday.getTime()) return 'Kecha';
  return fmtDate(entry._date).split(',')[0]; // "31 May"
}

function ChatRow({ chat: c, active, onSelect }: { chat: ChatEntry; active: boolean; onSelect: () => void }) {
  const letter  = (c.chat_name || c.chat_id).charAt(0).toUpperCase();
  const aClass  = avatarClass(c.chat_type);
  const preview = truncate(c.last_text || '', 38);
  const date    = smartDate(c);

  return (
    <div className={`${styles.item} ${active ? styles.itemActive : ''}`} onClick={onSelect}>
      <div className={`${styles.avatar} ${styles[`av_${aClass}`]}`}>{letter}</div>
      <div className={styles.info}>
        <div className={styles.nameRow}>
          <span className={styles.name}>{c.chat_name || c.chat_id}</span>
          <span className={styles.time}>{date}</span>
        </div>
        <div className={styles.previewRow}>
          <span className={styles.preview}>
            {c.last_out && <span className={styles.tick}>✓ </span>}
            {preview}
          </span>
          <span className={styles.count}>{c.count}</span>
        </div>
      </div>
    </div>
  );
}

function SkeletonList() {
  return (
    <>
      {Array.from({ length: 7 }).map((_, i) => (
        <div key={i} className={styles.skeleton}>
          <div className={styles.skAvatar} />
          <div className={styles.skLines}>
            <div className={styles.skLine} style={{ width: `${55 + (i * 17) % 35}%` }} />
            <div className={styles.skLine} style={{ width: `${35 + (i * 11) % 40}%`, marginTop: 6 }} />
          </div>
        </div>
      ))}
    </>
  );
}

function EmptyState({ icon, text }: { icon: string; text: string }) {
  return (
    <div className={styles.empty}>
      <span className={styles.emptyIcon}>{icon}</span>
      <span className={styles.emptyText}>{text}</span>
    </div>
  );
}
