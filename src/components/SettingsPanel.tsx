import { useEffect, useState } from 'react';
import type { Dialog } from '../types';
import { api } from '../api';
import { avatarClass } from '../utils';
import styles from './SettingsPanel.module.css';

interface Props {
  open: boolean;
  onClose: () => void;
}

export default function SettingsPanel({ open, onClose }: Props) {
  const [dialogs, setDialogs] = useState<Dialog[]>([]);
  const [whitelist, setWhitelist] = useState<Set<string>>(new Set());
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [toggling, setToggling] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (open) loadSettings();
  }, [open]);

  async function loadSettings() {
    setLoading(true);
    try {
      const [dlgs, wl] = await Promise.all([api.dialogs(), api.whitelist()]);
      setDialogs(dlgs);
      setWhitelist(
        new Set(Object.entries(wl.chats || {}).filter(([, v]) => v).map(([k]) => k)),
      );
    } catch { /* ignore */ }
    finally { setLoading(false); }
  }

  async function handleRefresh() {
    setRefreshing(true);
    try {
      await api.refreshDialogs();
      await new Promise((r) => setTimeout(r, 1500));
      await loadSettings();
    } finally { setRefreshing(false); }
  }

  async function handleToggle(chatId: string) {
    setToggling((prev) => new Set([...prev, chatId]));
    try {
      const res = await api.whitelistToggle(chatId);
      const added = res.action === 'added';
      setWhitelist((prev) => {
        const next = new Set(prev);
        if (added) next.add(chatId); else next.delete(chatId);
        return next;
      });
    } catch { /* ignore */ }
    finally {
      setToggling((prev) => { const n = new Set(prev); n.delete(chatId); return n; });
    }
  }

  const filtered = query
    ? dialogs.filter((d) =>
        (d.name || d.chat_id).toLowerCase().includes(query.toLowerCase()) ||
        (d.username || '').toLowerCase().includes(query.toLowerCase()),
      )
    : dialogs;

  return (
    <>
      <div className={`${styles.overlay} ${open ? styles.overlayOpen : ''}`} onClick={onClose} />
      <div className={`${styles.panel} ${open ? styles.panelOpen : ''}`}>

        <div className={styles.header}>
          <span className={styles.title}>Monitoring sozlamalari</span>
          <button
            className={`${styles.iconBtn} ${refreshing ? styles.spinning : ''}`}
            title="Ro'yxatni yangilash"
            disabled={refreshing}
            onClick={handleRefresh}
          >↻</button>
          <button className={styles.iconBtn} title="Yopish" onClick={onClose}>✕</button>
        </div>

        <div className={styles.search}>
          <div className={styles.searchWrap}>
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/>
            </svg>
            <input
              className={styles.searchInput}
              type="text"
              placeholder="Guruh yoki kanal qidiring…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
        </div>

        <div className={styles.hint}>Yoqilgan chatlardan xabarlar saqlanadi</div>

        <div className={styles.list}>
          {loading ? (
            <SkeletonList />
          ) : filtered.length === 0 ? (
            <div className={styles.emptyWrap}>
              <span className={styles.emptyIcon}>🗂️</span>
              <span className={styles.emptyText}>Dialoglar topilmadi</span>
              <span className={styles.emptySub}>Botni qayta ishga tushiring</span>
            </div>
          ) : (
            filtered.map((d) => {
              const enabled = whitelist.has(d.chat_id);
              const aClass  = avatarClass(d.type as never);
              const letter  = (d.name || d.chat_id).charAt(0).toUpperCase();
              const sub     = [d.type, d.username ? '@' + d.username : ''].filter(Boolean).join(' · ');
              const busy    = toggling.has(d.chat_id);

              return (
                <div key={d.chat_id} className={styles.item}>
                  <div className={`avatar sm ${aClass}`}>{letter}</div>
                  <div className={styles.itemInfo}>
                    <div className={styles.itemName}>{d.name || d.chat_id}</div>
                    <div className={styles.itemSub}>{sub}</div>
                  </div>
                  <label className="toggle">
                    <input
                      type="checkbox"
                      checked={enabled}
                      disabled={busy}
                      onChange={() => handleToggle(d.chat_id)}
                    />
                    <span className="toggle-slider" />
                  </label>
                </div>
              );
            })
          )}
        </div>
      </div>
    </>
  );
}

function SkeletonList() {
  return (
    <>
      {Array.from({ length: 8 }).map((_, i) => (
        <div key={i} style={{ display:'flex', alignItems:'center', gap:10, padding:'9px 14px', borderBottom:'1px solid rgba(255,255,255,.03)' }}>
          <div style={{ width:36, height:36, borderRadius:'50%', background:'var(--hover)', animation:'shimmer 1.4s ease-in-out infinite', flexShrink:0 }} />
          <div style={{ flex:1 }}>
            <div style={{ height:10, borderRadius:5, background:'var(--hover)', width:`${50+(i*19)%35}%`, animation:'shimmer 1.4s ease-in-out infinite' }} />
            <div style={{ height:8, borderRadius:5, background:'var(--hover)', width:`${30+(i*13)%30}%`, marginTop:6, animation:'shimmer 1.4s ease-in-out infinite' }} />
          </div>
        </div>
      ))}
    </>
  );
}
