import type { Chat, Dialog, MediaInfo, Message, MessagesPageResult, WhitelistResponse } from '../types';

let   activeAccount = 'all';
export function setActiveAccount(slug: string) { activeAccount = slug; }
export function getActiveAccount() { return activeAccount; }

const BASE          = '/api.php';
const AUTH_BASE     = '/auth.php';
const ACCOUNTS_BASE = '/accounts.php';

function accountQs() {
  return activeAccount !== 'all' ? `&account=${encodeURIComponent(activeAccount)}` : '';
}

async function get<T>(action: string): Promise<T> {
  const res = await fetch(`${BASE}?action=${action}${accountQs()}`);
  if (!res.ok) throw new Error(res.statusText);
  return res.json();
}

export const auth = {
  check: () =>
    fetch(`${AUTH_BASE}?action=check`).then((r) => r.json()) as Promise<{ authenticated: boolean }>,

  login: (username: string, password: string) =>
    fetch(`${AUTH_BASE}?action=login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password }),
    }).then((r) => r.json()) as Promise<{ ok: boolean; error?: string }>,

  logout: () =>
    fetch(`${AUTH_BASE}?action=logout`).then((r) => r.json()) as Promise<{ ok: boolean }>,
};

export interface TgAccount {
  id: number;
  slug: string;
  phone: string;
  name: string;
  status: 'pending_code' | 'pending_2fa' | 'active' | 'error';
  error_msg: string | null;
  created_at: string;
}

export const accounts = {
  list: () =>
    fetch(`${ACCOUNTS_BASE}?action=list`).then((r) => r.json()) as Promise<TgAccount[]>,

  startAuth: (phone: string) =>
    fetch(`${ACCOUNTS_BASE}?action=start_auth`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phone }),
    }).then((r) => r.json()) as Promise<{ ok: boolean; slug: string; error?: string }>,

  authStatus: (slug: string) =>
    fetch(`${ACCOUNTS_BASE}?action=auth_status&slug=${slug}`).then((r) => r.json()) as Promise<{
      ipc: { step: string; message: string; ts: number };
      db: { status: string; name: string; error_msg: string | null };
    }>,

  submitInput: (slug: string, type: 'code' | 'password', value: string) =>
    fetch(`${ACCOUNTS_BASE}?action=submit_input`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ slug, type, value }),
    }).then((r) => r.json()) as Promise<{ ok: boolean }>,

  delete: (slug: string) =>
    fetch(`${ACCOUNTS_BASE}?action=delete`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ slug }),
    }).then((r) => r.json()) as Promise<{ ok: boolean }>,
};

export const api = {
  dates: () => get<string[]>('dates'),

  chats: (date: string) => get<Chat[]>(`chats&date=${date}`),

  messages: (date: string, chatId: string) =>
    get<Message[]>(`messages&date=${date}&chat=${encodeURIComponent(chatId)}`),

  messagesPage: (chatId: string, beforeId?: number) =>
    get<MessagesPageResult>(
      `messages_page&chat_id=${encodeURIComponent(chatId)}${beforeId != null ? `&before_id=${beforeId}` : ''}`,
    ),

  dialogs: () => get<Dialog[]>('dialogs'),

  whitelist: () => get<WhitelistResponse>('whitelist'),

  refreshDialogs: () => get<{ ok: boolean }>('refresh_dialogs'),

  queueDownload: (date: string, chatId: string, messageId: number) =>
    fetch(
      `${BASE}?action=queue_download&date=${date}&chat_id=${encodeURIComponent(chatId)}&message_id=${messageId}`,
    ).then((r) => r.json()),

  messageMedia: (chatId: string, messageId: number) =>
    get<{ media: MediaInfo | null }>(`message_media&chat_id=${encodeURIComponent(chatId)}&message_id=${messageId}`),

  deleteMessage: (chatId: string, rowId: number) =>
    fetch(`${BASE}?action=delete_message&chat_id=${encodeURIComponent(chatId)}&row_id=${rowId}`)
      .then((r) => r.json()) as Promise<{ ok: boolean; deleted: boolean }>,

  whitelistToggle: (chatId: string) =>
    fetch(`${BASE}?action=whitelist_toggle&chat_id=${encodeURIComponent(chatId)}`).then((r) => r.json()) as Promise<{
      action: 'added' | 'removed';
      chat_id: string;
    }>,
};

export const MEDIA_BASE = '/media.php';
