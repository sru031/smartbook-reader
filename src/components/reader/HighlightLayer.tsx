import type { Highlight, PositionData } from '../../types';
import { HIGHLIGHT_COLORS } from '../../types';

interface Props {
  highlights: Highlight[];
  scale: number;
}

export function HighlightLayer({ highlights, scale }: Props) {
  return (
    <div style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, pointerEvents: 'none' }}>
      {highlights.map(h => {
        const posData: PositionData = JSON.parse(h.position_data);
        return posData.rects.map((rect, i) => (
          <div
            key={`${h.id}-${i}`}
            style={{
              position: 'absolute',
              left: `${rect.x * scale}px`,
              top: `${rect.y * scale}px`,
              width: `${rect.width * scale}px`,
              height: `${rect.height * scale}px`,
              backgroundColor: HIGHLIGHT_COLORS[h.color],
              opacity: 0.35,
              mixBlendMode: 'multiply',
              borderRadius: '2px',
              pointerEvents: 'auto',
              cursor: 'pointer',
            }}
            title={h.text_content}
          />
        ));
      })}
    </div>
  );
}
