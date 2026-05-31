import { useState } from 'react';
import type { Message, MediaInfo } from '../types';
import { api, MEDIA_BASE } from '../api';
import { fmtSize, mediaIcon } from '../utils';
import ConfirmModal from './ConfirmModal';
import styles from './MessageBubble.module.css';

interface Props {
  msg: Message;
  onLightbox: (src: string) => void;
  onDelete?: () => void;
}

function MediaContent({
  media,
  msg,
  onLightbox,
}: {
  media: MediaInfo;
  msg: Message;
  onLightbox: (src: string) => void;
}) {
  const [dlState, setDlState] = useState<'idle' | 'queued' | 'done'>('idle');
  const [currentMedia, setCurrentMedia] = useState<MediaInfo>(media);

  if (!currentMedia.exists) return null;

  if (currentMedia.downloadable) {
    const icon = mediaIcon(currentMedia.type);
    const size = fmtSize(currentMedia.size);

    const handleDownload = async () => {
      setDlState('queued');
      const date = (msg.date || '').slice(0, 10);
      try {
        await api.queueDownload(date, msg.chat_id, msg.message_id);
        const MAX = 72;
        for (let i = 0; i < MAX; i++) {
          await new Promise((r) => setTimeout(r, 2500));
          const res = await api.messageMedia(msg.chat_id, msg.message_id);
          if (res.media && !res.media.downloadable && res.media.path) {
            setCurrentMedia(res.media);
            setDlState('done');
            return;
          }
        }
      } catch {
        /* ignore */
      }
      setDlState('idle');
    };

    return (
      <div className={styles.mediaWrap}>
        <div className={styles.dlCard}>
          <span className={styles.dlIcon}>{icon}</span>
          <div className={styles.dlInfo}>
            <span className={styles.dlType}>{currentMedia.type}</span>
            {size && <span className={styles.dlSize}>{size}</span>}
          </div>
          <button
            className={styles.dlBtn}
            disabled={dlState === 'queued'}
            onClick={handleDownload}
          >
            {dlState === 'queued' ? '⏳ Navbatda…' : '📥 Yuklab olish'}
          </button>
        </div>
      </div>
    );
  }

  if (currentMedia.skipped) {
    const reason =
      currentMedia.reason === 'file_too_large'
        ? 'fayl juda katta (30MB+)'
        : currentMedia.reason;
    return (
      <div className={styles.mediaWrap}>
        <span className={styles.skipped}>⚠️ Media yuklanmadi: {reason}</span>
      </div>
    );
  }

  if (!currentMedia.path) return null;

  const url = `${MEDIA_BASE}?path=${encodeURIComponent(currentMedia.path)}`;
  const type = currentMedia.type || 'document';
  const size = fmtSize(currentMedia.size);

  if (type === 'photo') {
    return (
      <div className={styles.mediaWrap}>
        <img
          className={styles.img}
          src={url}
          loading="lazy"
          alt="photo"
          onClick={() => onLightbox(url)}
        />
      </div>
    );
  }

  if (type === 'video' || type === 'gif') {
    return (
      <div className={styles.mediaWrap}>
        <video
          className={styles.video}
          controls={type !== 'gif'}
          loop={type === 'gif'}
          autoPlay={type === 'gif'}
          muted={type === 'gif'}
          playsInline={type === 'gif'}
          preload={type === 'gif' ? undefined : 'none'}
        >
          <source src={url} />
        </video>
      </div>
    );
  }

  if (type === 'voice' || type === 'audio') {
    return (
      <div className={styles.mediaWrap}>
        <audio className={styles.audio} controls preload="none">
          <source src={url} />
        </audio>
      </div>
    );
  }

  if (type === 'sticker') {
    return (
      <div className={styles.mediaWrap}>
        <img
          className={styles.img}
          src={url}
          loading="lazy"
          style={{ maxWidth: 100, maxHeight: 100, background: 'transparent' }}
          alt="sticker"
          onClick={() => onLightbox(url)}
        />
      </div>
    );
  }

  const icon = mediaIcon(type);
  const name = currentMedia.path.split('/').pop() || type;
  return (
    <div className={styles.mediaWrap}>
      <a href={url} className={styles.file} download>
        <span className={styles.fileIcon}>{icon}</span>
        <div className={styles.fileInfo}>
          <span className={styles.fileName}>{name}</span>
          <span className={styles.fileSize}>{size}</span>
        </div>
      </a>
    </div>
  );
}

export default function MessageBubble({ msg, onLightbox, onDelete }: Props) {
  const [deleting,  setDeleting]  = useState(false);
  const [showModal, setShowModal] = useState(false);
  const time = (msg.date || '').slice(11, 16);

  async function confirmDelete() {
    setShowModal(false);
    setDeleting(true);
    try {
      await api.deleteMessage(msg.chat_id, msg.row_id!);
      onDelete?.();
    } catch {
      setDeleting(false);
    }
  }

  return (
    <>
      {showModal && (
        <ConfirmModal
          message="Xabar o'chirilsinmi?"
          onConfirm={confirmDelete}
          onCancel={() => setShowModal(false)}
        />
      )}
    <div className={`${styles.wrap} ${msg.out ? styles.out : styles.in} ${deleting ? styles.deleting : ''}`}>
      {onDelete && (
        <button
          className={`${styles.deleteBtn} ${msg.out ? styles.deleteBtnOut : styles.deleteBtnIn}`}
          onClick={() => setShowModal(true)}
          disabled={deleting}
          title="O'chirish"
        >
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="3 6 5 6 21 6"/>
            <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/>
            <path d="M10 11v6M14 11v6"/>
            <path d="M9 6V4h6v2"/>
          </svg>
        </button>
      )}
      <div className={styles.bubble}>
        {!msg.out && msg.sender_name && (
          <div className={styles.sender}>
            {msg.sender_name}
            {msg.username && <span className={styles.username}>@{msg.username}</span>}
          </div>
        )}

        {msg.text && <div className={styles.text}>{msg.text}</div>}

        {msg.media?.exists && (
          <MediaContent media={msg.media} msg={msg} onLightbox={onLightbox} />
        )}

        <div className={styles.footer}>
          <span className={styles.time}>{time}</span>
          {msg.out && <span className={styles.sent}>✓</span>}
        </div>
      </div>
    </div>
    </>
  );
}
