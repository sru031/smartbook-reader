import { useEffect, useRef, useState } from 'react';
import { Trash2, Check, X, Pencil } from 'lucide-react';
import type { PageComment } from '../../types';
import styles from './CommentBubble.module.css';

interface NewProps {
  mode: 'new';
  screenX: number;
  screenY: number;
  onSubmit: (text: string) => void;
  onCancel: () => void;
}

interface ViewProps {
  mode: 'view';
  comment: PageComment;
  index: number;
  screenX: number;
  screenY: number;
  onClose: () => void;
  onDelete: (id: string) => void;
  onUpdate: (id: string, text: string) => void;
}

type Props = NewProps | ViewProps;

export function CommentBubble(props: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const [text, setText] = useState(props.mode === 'view' ? props.comment.text : '');
  const [isEditing, setIsEditing] = useState(props.mode === 'new');

  // Position bubble so it stays within viewport
  const [pos, setPos] = useState({ x: props.screenX + 16, y: props.screenY - 80 });

  useEffect(() => {
    if (!ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    let x = props.screenX + 16;
    let y = props.screenY - 80;
    if (x + rect.width > window.innerWidth - 8) x = props.screenX - rect.width - 16;
    if (y + rect.height > window.innerHeight - 8) y = window.innerHeight - rect.height - 8;
    if (y < 8) y = 8;
    setPos({ x, y });
  }, [props.screenX, props.screenY]);

  // Close on outside click (with delay so the triggering click doesn't close it)
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        if (props.mode === 'new') props.onCancel();
        else props.onClose();
      }
    };
    const t = setTimeout(() => document.addEventListener('mousedown', handler), 50);
    return () => { clearTimeout(t); document.removeEventListener('mousedown', handler); };
  }, []);

  const handleSubmit = () => {
    const trimmed = text.trim();
    if (!trimmed) return;
    if (props.mode === 'new') {
      props.onSubmit(trimmed);
    } else {
      props.onUpdate(props.comment.id, trimmed);
      setIsEditing(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) handleSubmit();
    if (e.key === 'Escape') {
      if (props.mode === 'new') props.onCancel();
      else { setIsEditing(false); setText(props.comment.text); }
    }
  };

  return (
    <div
      ref={ref}
      className={styles.bubble}
      style={{ left: pos.x, top: pos.y }}
      onClick={e => e.stopPropagation()}
    >
      {props.mode === 'view' && !isEditing && (
        <>
          <div className={styles.header}>
            <div className={styles.headerLeft}>
              <div className={styles.avatar}>{props.index + 1}</div>
              <div>
                <div className={styles.author}>You</div>
                <div className={styles.date}>
                  {new Date(props.comment.created_at).toLocaleString(undefined, {
                    month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit',
                  })}
                </div>
              </div>
            </div>
            <div className={styles.actions}>
              <button className={styles.actionBtn} onClick={() => setIsEditing(true)} title="Edit">
                <Pencil size={13} />
              </button>
              <button
                className={`${styles.actionBtn} ${styles.danger}`}
                onClick={() => props.onDelete(props.comment.id)}
                title="Delete"
              >
                <Trash2 size={13} />
              </button>
            </div>
          </div>
          <div className={styles.body}>{props.comment.text}</div>
        </>
      )}

      {(props.mode === 'new' || isEditing) && (
        <div className={styles.editArea}>
          {props.mode === 'new' && <div className={styles.newLabel}>Add comment</div>}
          <textarea
            className={styles.textarea}
            value={text}
            onChange={e => setText(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Type a comment… (⌘↵ to post)"
            autoFocus
            rows={3}
          />
          <div className={styles.editActions}>
            <button className={styles.postBtn} onClick={handleSubmit} disabled={!text.trim()}>
              <Check size={13} /> Post
            </button>
            <button
              className={styles.cancelBtn}
              onClick={() => {
                if (props.mode === 'new') props.onCancel();
                else { setIsEditing(false); setText(props.comment.text); }
              }}
            >
              <X size={13} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
