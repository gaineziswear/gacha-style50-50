import React, { useEffect, useState } from 'react';
import './PullAnimation.css';

export function PullAnimation({ rarity }) {
  const [flipped, setFlipped] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setFlipped(true), 150);
    return () => clearTimeout(t);
  }, []);

  return (
    <div className="pull-overlay">
      <div className={`card-flip ${flipped ? 'flipped' : ''} rarity-glow-${rarity}`}>
        <div className="card-inner">
          <div className="card-front">✦</div>
          <div className={`card-back rarity-back-${rarity}`}>{rarity}★</div>
        </div>
      </div>
      <p>Summoning...</p>
    </div>
  );
}
