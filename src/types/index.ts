export type ChatType = 'private' | 'group' | 'supergroup' | 'channel' | 'unknown';

export interface Chat {
  chat_id: string;
  chat_type: ChatType;
  chat_name: string;
  count: number;
  last_text: string;
  last_date: string;
  last_out: boolean;
}

export interface MediaInfo {
  exists: boolean;
  type?: string;
  path?: string;
  size?: number;
  downloadable?: boolean;
  skipped?: boolean;
  reason?: string;
}

export interface Message {
  row_id?: number;
  message_id: number;
  chat_id: string;
  chat_type: ChatType;
  sender_id: string;
  sender_name: string;
  username: string;
  date: string;
  out: boolean;
  text: string;
  media: MediaInfo;
}

export interface MessagesPageResult {
  messages: Message[];
  has_more: boolean;
}

export interface Dialog {
  chat_id: string;
  type: string;
  name: string;
  username: string;
}

export interface WhitelistResponse {
  chats: Record<string, boolean>;
}

export type TabType = 'all' | 'private' | 'group' | 'channel';
