import React, { useEffect, useState } from 'react';

export function HistoryModal({ token, onClose }) {
  const [history, setHistory] = useState([]);

  useEffect(() => {
    fetch('/api/gacha/history?limit=50', {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((r) => r.json())
      .then((d) => setHistory(d.history || []));
  }, [token]);

  return (
    <div className="modal-overlay">
      <div className="modal-content wide">
        <h2>Wish History</h2>
        <div className="history-list">
          {history.map((row) => (
            <div key={row.id} className={`history-row rarity-${row.rarity}`}>
              <span>{row.rarity}★</span>
              <span>{row.item_name}</span>
              <span>{new Date(row.created_at).toLocaleString()}</span>
            </div>
          ))}
        </div>
        <button onClick={onClose} className="secondary">Close</button>
      </div>
    </div>
  );
}
