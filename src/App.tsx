import { useEffect, useState } from 'react';
import type { Chat, Message } from './types';
import { api, auth, accounts as accountsApi, setActiveAccount, type TgAccount } from './api';
import Header from './components/Header';
import Sidebar from './components/Sidebar';
import ChatPanel from './components/ChatPanel';
import SettingsPanel from './components/SettingsPanel';
import LoginPage from './components/LoginPage';
import AccountsModal from './components/AccountsModal';
import styles from './App.module.css';

export interface ChatEntry extends Chat { _date: string }

export default function App() {
  const [authed,        setAuthed]        = useState<boolean | null>(null);
  const [tgAccounts,    setTgAccounts]    = useState<TgAccount[]>([]);
  const [activeAccount, setActiveAcc]     = useState('all');
  const [chats,         setChats]         = useState<ChatEntry[]>([]);
  const [loading,       setLoading]       = useState(false);
  const [activeChat,    setActiveChat]    = useState<Chat | null>(null);
  const [messages,      setMessages]      = useState<Message[]>([]);
  const [msgLoading,    setMsgLoading]    = useState(false);
  const [settingsOpen,  setSettingsOpen]  = useState(false);
  const [accountsOpen,  setAccountsOpen]  = useState(false);
  const [lightboxSrc,   setLightboxSrc]   = useState<string | null>(null);

  useEffect(() => {
    auth.check().then((r) => {
      setAuthed(r.authenticated);
      if (r.authenticated) { loadAccounts(); loadAll(); }
    }).catch(() => setAuthed(false));
  }, []);

  async function loadAccounts() {
    try { setTgAccounts(await accountsApi.list()); } catch { /* ignore */ }
  }

  function handleAccountChange(slug: string) {
    setActiveAccount(slug);   // api module global
    setActiveAcc(slug);       // react state
    setActiveChat(null);
    setMessages([]);
    loadAll(slug);
  }

  async function loadAll(slug?: string) {
    if (slug !== undefined) setActiveAccount(slug); // keep api module in sync
    setLoading(true);
    try {
      const dates  = await api.dates();
      const groups = await Promise.all(dates.map((d) => api.chats(d).then((cs) => ({ date: d, chats: cs }))));
      const seen   = new Set<string>();
      const unique: ChatEntry[] = [];
      for (const g of groups) {
        for (const c of g.chats) {
          if (!seen.has(c.chat_id)) {
            seen.add(c.chat_id);
            unique.push({ ...c, _date: g.date });
          }
        }
      }
      setChats(unique);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }

  async function handleSelectChat(chat: ChatEntry) {
    setActiveChat(chat);
    setMsgLoading(true);
    try {
      const res = await api.messagesPage(chat.chat_id);
      setMessages(res.messages);
    } finally {
      setMsgLoading(false);
    }
  }

  async function handleLogout() {
    await auth.logout();
    setAuthed(false);
    setChats([]);
    setActiveChat(null);
    setMessages([]);
    setTgAccounts([]);
  }

  if (authed === null) return <div className={styles.boot} />;
  if (!authed) return <LoginPage onLogin={() => { setAuthed(true); loadAccounts(); loadAll(); }} />;

  return (
    <div className={styles.app}>
      <SettingsPanel open={settingsOpen} onClose={() => setSettingsOpen(false)} />
      <AccountsModal
        open={accountsOpen}
        onClose={() => { setAccountsOpen(false); loadAccounts(); }}
      />

      <Header
        accounts={tgAccounts.filter((a) => a.status === 'active')}
        activeAccount={activeAccount}
        onAccountChange={handleAccountChange}
        onSettingsOpen={() => setSettingsOpen(true)}
        onAccountsOpen={() => setAccountsOpen(true)}
        onLogout={handleLogout}
      />

      <div className={styles.body}>
        <Sidebar
          chats={chats}
          loading={loading}
          activeChatId={activeChat?.chat_id ?? null}
          onSelect={handleSelectChat}
        />

        <ChatPanel
          chat={activeChat}
          messages={messages}
          loading={msgLoading}
          onLightbox={setLightboxSrc}
          onPrepend={(older) => setMessages((prev) => [...older, ...prev])}
          onDelete={(rowId) => setMessages((prev) => prev.filter((m) => m.row_id !== rowId))}
        />
      </div>

      {lightboxSrc && (
        <div className="lightbox" onClick={() => setLightboxSrc(null)}>
          <img src={lightboxSrc} alt="" />
        </div>
      )}
    </div>
  );
}
