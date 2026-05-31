import { useCallback, useEffect, useRef, useState } from 'react';
import type { Chat, Message } from '../types';
import { api } from '../api';
import { avatarClass, fmtDateDivider } from '../utils';
import MessageBubble from './MessageBubble';
import styles from './ChatPanel.module.css';

interface Props {
  chat: Chat | null;
  messages: Message[];
  loading: boolean;
  onLightbox: (src: string) => void;
  onPrepend: (msgs: Message[]) => void;
  onDelete: (rowId: number) => void;
}

export default function ChatPanel({ chat, messages, loading, onLightbox, onPrepend, onDelete }: Props) {
  const [query,       setQuery]       = useState('');
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore,     setHasMore]     = useState(false);
  const scrollRef  = useRef<HTMLDivElement>(null);
  const isInitRef  = useRef(true);

  // Scroll to bottom on new chat open
  useEffect(() => {
    setQuery('');
    setHasMore(false);
    isInitRef.current = true;
  }, [chat?.chat_id]);

  // After initial messages load — scroll to bottom
  useEffect(() => {
    if (loading || !isInitRef.current) return;
    isInitRef.current = false;
    // Set has_more based on whether we have exactly 30 messages
    setHasMore(messages.length >= 30);
    requestAnimationFrame(() => {
      if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    });
  }, [loading]);

  const loadMore = useCallback(async () => {
    if (!chat || loadingMore || !hasMore) return;
    const oldestRowId = messages[0]?.row_id;
    if (!oldestRowId) return;

    setLoadingMore(true);
    const el = scrollRef.current;
    const prevHeight = el ? el.scrollHeight : 0;

    try {
      const res = await api.messagesPage(chat.chat_id, oldestRowId);
      if (res.messages.length === 0) { setHasMore(false); return; }
      onPrepend(res.messages);
      setHasMore(res.has_more);
      // Preserve scroll position
      requestAnimationFrame(() => {
        if (el) el.scrollTop = el.scrollHeight - prevHeight;
      });
    } finally {
      setLoadingMore(false);
    }
  }, [chat, messages, loadingMore, hasMore, onPrepend]);

  const onScroll = useCallback(() => {
    if (!scrollRef.current) return;
    if (scrollRef.current.scrollTop < 80) loadMore();
  }, [loadMore]);

  const filtered = query
    ? messages.filter(
        (m) =>
          (m.text || '').toLowerCase().includes(query.toLowerCase()) ||
          (m.sender_name || '').toLowerCase().includes(query.toLowerCase()),
      )
    : messages;

  if (!chat) {
    return (
      <div className={styles.panel}>
        <div className={styles.emptyWrap}>
          <div className={styles.emptyBubble}>
            <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
              <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
            </svg>
          </div>
          <p className={styles.emptyTitle}>Chat tanlang</p>
          <p className={styles.emptySub}>Chap paneldan chatni bosing</p>
        </div>
      </div>
    );
  }

  const aClass = avatarClass(chat.chat_type);

  return (
    <div className={styles.panel}>
      {/* Header */}
      <div className={styles.chatHeader}>
        <div className={`${styles.avatar} ${styles[`av_${aClass}`]}`}>
          {(chat.chat_name || chat.chat_id).charAt(0).toUpperCase()}
        </div>
        <div className={styles.headerInfo}>
          <div className={styles.headerName}>{chat.chat_name || chat.chat_id}</div>
          <div className={styles.headerSub}>{chat.count} ta xabar</div>
        </div>
        <span className={`${styles.typeBadge} ${styles[`badge_${chat.chat_type}`]}`}>
          {labelFor(chat.chat_type)}
        </span>
      </div>

      {/* Search */}
      <div className={styles.msgSearchBar}>
        <div className={styles.searchWrap}>
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/>
          </svg>
          <input
            className={styles.searchInput}
            type="text"
            placeholder="Xabarlarni qidiring…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          {query && <button className={styles.clearBtn} onClick={() => setQuery('')}>✕</button>}
        </div>
      </div>

      {/* Messages */}
      <div className={styles.messages} ref={scrollRef} onScroll={query ? undefined : onScroll}>
        {loading ? (
          <MessageSkeleton />
        ) : (
          <>
            {/* Load more indicator */}
            {loadingMore && (
              <div className={styles.loadingMore}>
                <div className={styles.loadingDots}><span/><span/><span/></div>
              </div>
            )}
            {!loadingMore && hasMore && !query && (
              <div className={styles.scrollHint}>Yuqoriga aylantiring…</div>
            )}

            {filtered.length === 0 ? (
              <div className={styles.emptyWrap}>
                <p className={styles.emptyTitle}>{query ? 'Topilmadi' : 'Xabar yo\'q'}</p>
              </div>
            ) : (
              renderWithDividers(filtered, onLightbox, onDelete)
            )}
          </>
        )}
      </div>
    </div>
  );
}

function labelFor(type: string): string {
  const m: Record<string, string> = { private:'Shaxsiy', group:'Guruh', supergroup:'Supergroup', channel:'Kanal' };
  return m[type] || type;
}

function renderWithDividers(
  messages: Message[],
  onLightbox: (src: string) => void,
  onDelete: (rowId: number) => void,
) {
  const items: React.ReactNode[] = [];
  let lastDay = '';

  messages.forEach((msg) => {
    const day = (msg.date || '').slice(0, 10);
    if (day !== lastDay) {
      items.push(
        <div key={`div-${day}-${msg.row_id ?? msg.message_id}`} className={styles.dateDivider}>
          <span>{fmtDateDivider(day)}</span>
        </div>,
      );
      lastDay = day;
    }
    items.push(
      <MessageBubble
        key={`${msg.row_id ?? msg.message_id}`}
        msg={msg}
        onLightbox={onLightbox}
        onDelete={msg.row_id ? () => onDelete(msg.row_id!) : undefined}
      />,
    );
  });

  return items;
}

function MessageSkeleton() {
  return (
    <div className={styles.skeletonWrap}>
      {[68, 45, 82, 55, 70, 40, 60].map((w, i) => (
        <div key={i} className={`${styles.skMsg} ${i % 3 === 2 ? styles.skOut : ''}`}>
          <div className={styles.skBubble} style={{ width: `${w}%` }} />
        </div>
      ))}
    </div>
  );
}
