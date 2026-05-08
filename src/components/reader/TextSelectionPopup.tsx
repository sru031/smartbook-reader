import { HIGHLIGHT_COLORS } from '../../types';
import type { HighlightColor } from '../../types';

interface Props {
  x: number;
  y: number;
  onColorSelect: (color: HighlightColor) => void;
}

export function TextSelectionPopup({ x, y, onColorSelect }: Props) {
  return (
    <div
      style={{
        position: 'fixed',
        left: `${x}px`,
        top: `${y}px`,
        display: 'flex',
        gap: '6px',
        padding: '8px 12px',
        background: 'var(--bg-primary)',
        border: '1px solid var(--border)',
        borderRadius: 'var(--radius)',
        boxShadow: '0 4px 12px var(--shadow)',
        zIndex: 1000,
      }}
    >
      {(Object.entries(HIGHLIGHT_COLORS) as [HighlightColor, string][]).map(([name, hex]) => (
        <button
          key={name}
          onClick={() => onColorSelect(name)}
          title={name}
          style={{
            width: '24px',
            height: '24px',
            borderRadius: '50%',
            backgroundColor: hex,
            border: '2px solid transparent',
            cursor: 'pointer',
            transition: 'transform 0.15s, border-color 0.15s',
          }}
          onMouseEnter={(e) => {
            (e.target as HTMLElement).style.transform = 'scale(1.2)';
            (e.target as HTMLElement).style.borderColor = 'var(--text-primary)';
          }}
          onMouseLeave={(e) => {
            (e.target as HTMLElement).style.transform = 'scale(1)';
            (e.target as HTMLElement).style.borderColor = 'transparent';
          }}
        />
      ))}
    </div>
  );
}
