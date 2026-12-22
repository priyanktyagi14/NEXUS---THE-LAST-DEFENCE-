import React from 'react';
import { useGame } from '../../state/GameContext';

interface GlitchTextProps {
  text: string;
  as?: 'h1' | 'h2' | 'h3' | 'span' | 'div';
  intense?: boolean;
  className?: string;
  style?: React.CSSProperties;
}

export const GlitchText: React.FC<GlitchTextProps> = ({
  text,
  as: Tag = 'span',
  intense = false,
  className = '',
  style,
}) => {
  const { state } = useGame();
  const active = !state.settings.reducedMotion;

  return (
    <Tag
      className={[
        active ? 'glitch-wrapper' : '',
        active && intense ? 'glitch-intense' : '',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      data-text={text}
      style={style}
    >
      {text}
    </Tag>
  );
};
