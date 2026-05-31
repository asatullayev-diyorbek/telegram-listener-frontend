import { useCallback, useEffect, useRef, useState } from 'react';
import { accounts as accountsApi, type TgAccount } from '../api';
import styles from './AccountsModal.module.css';

interface Props {
  open: boolean;
  onClose: () => void;
}

type AuthStep = 'phone' | 'code' | 'password' | 'done';

interface PendingAuth {
  slug: string;
  phone: string;
  step: AuthStep;
  error: string;
}

export default function AccountsModal({ open, onClose }: Props) {
  const [list,    setList]    = useState<TgAccount[]>([]);
  const [loading, setLoading] = useState(false);
  const [pending, setPending] = useState<PendingAuth | null>(null);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const load = useCallback(async () => {
    try { setList(await accountsApi.list()); } catch { /* ignore */ }
  }, []);

  useEffect(() => {
    if (open) { setLoading(true); load().finally(() => setLoading(false)); }
    else       { stopPoll(); setPending(null); }
  }, [open, load]);

  function stopPoll() {
    if (pollRef.current) { clearInterval(pollRef.current); pollRef.current = null; }
  }

  function startPoll(slug: string) {
    stopPoll();
    pollRef.current = setInterval(async () => {
      try {
        const res = await accountsApi.authStatus(slug);
        const step = res.ipc?.step;

        if (step === 'waiting_code') {
          setPending((p) => p ? { ...p, step: 'code', error: '' } : p);
        } else if (step === 'waiting_2fa') {
          setPending((p) => p ? { ...p, step: 'password', error: '' } : p);
        } else if (step === 'active' || res.db?.status === 'active') {
          stopPoll();
          setPending(null);
          load();
        } else if (step === 'error') {
          stopPoll();
          setPending((p) => p ? { ...p, error: res.ipc.message || 'Xato yuz berdi' } : p);
        }
      } catch { /* ignore */ }
    }, 2000);
  }

  async function handleStartAuth(phone: string) {
    const res = await accountsApi.startAuth(phone);
    if (!res.ok) throw new Error(res.error ?? 'Xato');
    const auth: PendingAuth = { slug: res.slug, phone, step: 'phone', error: '' };
    setPending(auth);
    startPoll(res.slug);
    // Move to "waiting" UI immediately
    setPending({ ...auth, step: 'code' }); // optimistic — will be confirmed by poll
  }

  async function handleSubmitCode(code: string) {
    if (!pending) return;
    await accountsApi.submitInput(pending.slug, 'code', code);
    setPending((p) => p ? { ...p, step: 'code', error: '' } : p);
  }

  async function handleSubmitPassword(password: string) {
    if (!pending) return;
    await accountsApi.submitInput(pending.slug, 'password', password);
    setPending((p) => p ? { ...p, step: 'password', error: '' } : p);
  }

  async function handleDelete(slug: string) {
    await accountsApi.delete(slug);
    load();
  }

  if (!open) return null;

  return (
    <>
      <div className={styles.overlay} onClick={onClose} />
      <div className={styles.modal}>
        <div className={styles.header}>
          <span className={styles.title}>Akkauntlar</span>
          <button className={styles.closeBtn} onClick={onClose}>✕</button>
        </div>

        <div className={styles.body}>
          {pending ? (
            <AuthFlow
              pending={pending}
              onSubmitCode={handleSubmitCode}
              onSubmitPassword={handleSubmitPassword}
              onCancel={() => { stopPoll(); setPending(null); }}
            />
          ) : (
            <>
              <AccountList list={list} loading={loading} onDelete={handleDelete} />
              <AddAccountForm onStart={handleStartAuth} />
            </>
          )}
        </div>
      </div>
    </>
  );
}

// ── Auth flow ──────────────────────────────────────────────────

function AuthFlow({ pending, onSubmitCode, onSubmitPassword, onCancel }: {
  pending: PendingAuth;
  onSubmitCode: (c: string) => Promise<void>;
  onSubmitPassword: (p: string) => Promise<void>;
  onCancel: () => void;
}) {
  const [value,   setValue]   = useState('');
  const [busy,    setBusy]    = useState(false);

  const isCode     = pending.step === 'code' || pending.step === 'phone';
  const isPassword = pending.step === 'password';

  async function handleSubmit() {
    if (!value.trim()) return;
    setBusy(true);
    try {
      if (isPassword) await onSubmitPassword(value.trim());
      else            await onSubmitCode(value.trim());
      setValue('');
    } catch { /* ignore */ }
    finally { setBusy(false); }
  }

  return (
    <div className={styles.authFlow}>
      <div className={styles.authIcon}>📱</div>
      <p className={styles.authPhone}>{pending.phone}</p>

      {pending.step === 'phone' && (
        <div className={styles.authWaiting}>
          <div className={styles.spinner} />
          <span>Kod yuborilmoqda…</span>
        </div>
      )}

      {isCode && pending.step !== 'phone' && (
        <>
          <p className={styles.authLabel}>Telegramga kelgan kodni kiriting</p>
          <input
            className={styles.authInput}
            type="text"
            inputMode="numeric"
            placeholder="12345"
            maxLength={10}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSubmit()}
            autoFocus
            disabled={busy}
          />
        </>
      )}

      {isPassword && (
        <>
          <p className={styles.authLabel}>2FA parolini kiriting</p>
          <input
            className={styles.authInput}
            type="password"
            placeholder="Parol"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSubmit()}
            autoFocus
            disabled={busy}
          />
        </>
      )}

      {pending.error && <p className={styles.authError}>{pending.error}</p>}

      <div className={styles.authActions}>
        <button className={styles.cancelBtn} onClick={onCancel} disabled={busy}>Bekor</button>
        {(isCode || isPassword) && pending.step !== 'phone' && (
          <button
            className={styles.confirmBtn}
            onClick={handleSubmit}
            disabled={busy || !value.trim()}
          >
            {busy ? <span className={styles.spinner} /> : 'Tasdiqlash'}
          </button>
        )}
      </div>
    </div>
  );
}

// ── Account list ───────────────────────────────────────────────

function AccountList({ list, loading, onDelete }: {
  list: TgAccount[];
  loading: boolean;
  onDelete: (slug: string) => void;
}) {
  const [confirmSlug, setConfirmSlug] = useState<string | null>(null);

  if (loading) return <div className={styles.listLoading}><div className={styles.spinner} /></div>;
  if (!list.length) return <p className={styles.emptyList}>Hech qanday akkaunt yo'q</p>;

  return (
    <div className={styles.accountList}>
      {list.map((acc) => (
        <div key={acc.slug} className={styles.accountRow}>
          <div className={styles.accAvatar}>
            {(acc.name || acc.phone).charAt(0).toUpperCase()}
          </div>
          <div className={styles.accInfo}>
            <span className={styles.accName}>{acc.name || acc.phone}</span>
            <span className={styles.accPhone}>{acc.phone}</span>
          </div>
          <StatusBadge status={acc.status} />
          {confirmSlug === acc.slug ? (
            <div className={styles.confirmRow}>
              <button className={styles.confirmYes} onClick={() => { onDelete(acc.slug); setConfirmSlug(null); }}>Ha</button>
              <button className={styles.confirmNo}  onClick={() => setConfirmSlug(null)}>Yo'q</button>
            </div>
          ) : (
            <button className={styles.deleteAccBtn} onClick={() => setConfirmSlug(acc.slug)} title="O'chirish">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <polyline points="3 6 5 6 21 6"/>
                <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/>
                <path d="M10 11v6M14 11v6M9 6V4h6v2"/>
              </svg>
            </button>
          )}
        </div>
      ))}
    </div>
  );
}

function StatusBadge({ status }: { status: TgAccount['status'] }) {
  const cfg: Record<string, { label: string; cls: string }> = {
    active:       { label: 'Faol',     cls: styles.statusActive   },
    pending_code: { label: 'Kod kutish', cls: styles.statusPending },
    pending_2fa:  { label: '2FA kutish', cls: styles.statusPending },
    error:        { label: 'Xato',     cls: styles.statusError    },
  };
  const { label, cls } = cfg[status] ?? { label: status, cls: '' };
  return <span className={`${styles.statusBadge} ${cls}`}>{label}</span>;
}

// ── Add account form ───────────────────────────────────────────

function AddAccountForm({ onStart }: { onStart: (phone: string) => Promise<void> }) {
  const [phone,   setPhone]   = useState('');
  const [busy,    setBusy]    = useState(false);
  const [error,   setError]   = useState('');

  async function handleSubmit() {
    if (!phone.trim()) return;
    setBusy(true); setError('');
    try {
      await onStart(phone.trim());
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Xato');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={styles.addForm}>
      <p className={styles.addTitle}>Yangi akkaunt qo'shish</p>
      <div className={styles.addRow}>
        <input
          className={styles.addInput}
          type="tel"
          placeholder="+998901234567"
          value={phone}
          onChange={(e) => { setPhone(e.target.value); setError(''); }}
          onKeyDown={(e) => e.key === 'Enter' && handleSubmit()}
          disabled={busy}
        />
        <button
          className={styles.addBtn}
          onClick={handleSubmit}
          disabled={busy || !phone.trim()}
        >
          {busy ? <span className={styles.spinner} /> : 'Qo\'shish'}
        </button>
      </div>
      {error && <p className={styles.addError}>{error}</p>}
    </div>
  );
}
