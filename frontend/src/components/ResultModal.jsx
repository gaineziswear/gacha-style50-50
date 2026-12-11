import React from 'react';

export function ResultModal({ results, onClose }) {
  return (
    <div className="modal-overlay">
      <div className="modal-content">
        <h2>Summon Results</h2>
        <div className="results-grid">
          {results.map((item, idx) => (
            <div key={idx} className={`result-card rarity-${item.rarity}`}>
              <div className="rarity-tag">{item.rarity}★</div>
              <div className="item-name">{item.name}</div>
              {item.rarity === 5 && (
                <span className={`featured-badge ${item.isFeatured ? 'win' : 'loss'}`}>
                  {item.isFeatured ? 'Featured!' : 'Standard (Next 5★ Guaranteed)'}
                </span>
              )}
            </div>
          ))}
        </div>
        <button onClick={onClose} className="primary">Confirm</button>
      </div>
    </div>
  );
}
