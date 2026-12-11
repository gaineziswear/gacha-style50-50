import React, { useState, useEffect, useCallback } from 'react';
import { PullAnimation } from './PullAnimation';
import { ResultModal } from './ResultModal';
import { ShopModal } from './ShopModal';
import { HistoryModal } from './HistoryModal';

export function GachaBanner({ token, user, onBalanceChange, onLogout }) {
  const [banner, setBanner] = useState(null);
  const [pity, setPity] = useState({ fiveStar: 0, fourStar: 0, guaranteed5050: false });
  const [pulling, setPulling] = useState(false);
  const [pendingAnimationRarity, setPendingAnimationRarity] = useState(3);
  const [results, setResults] = useState(null);
  const [error, setError] = useState('');
  const [showShop, setShowShop] = useState(false);
  const [showHistory, setShowHistory] = useState(false);

  const authHeaders = {
    Authorization: `Bearer ${token}`,
    'Content-Type': 'application/json',
  };

  const refreshPity = useCallback(
    async (bannerType = 'character') => {
      const res = await fetch(`/api/gacha/pity?bannerType=${bannerType}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) setPity(await res.json());
    },
    [token]
  );

  useEffect(() => {
    fetch('/api/banner/current')
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((data) => {
        setBanner(data.banner);
        return refreshPity(data.banner.type);
      })
      .catch(() => setError('No active banner available'));
  }, [refreshPity]);

  const handlePull = async (count) => {
    if (!banner || pulling) return;
    setError('');
    setPulling(true);
    try {
      const res = await fetch('/api/gacha/pull', {
        method: 'POST',
        headers: {
          ...authHeaders,
          'Idempotency-Key': crypto.randomUUID(),
        },
        body: JSON.stringify({
          bannerId: banner.id,
          pullType: count === 10 ? 'ten' : 'single',
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Pull failed');
        setPulling(false);
        return;
      }
      const highestRarity = Math.max(...data.results.map((r) => r.rarity));
      setPendingAnimationRarity(highestRarity);
      onBalanceChange(data.premiumCurrency);
      if (data.pity) setPity(data.pity);

      setTimeout(() => {
        setPulling(false);
        setResults(data.results);
      }, 1300);
    } catch {
      setError('Network error while summoning');
      setPulling(false);
    }
  };

  const daysLeft = banner
    ? Math.max(0, Math.ceil((new Date(banner.end_date) - Date.now()) / 86400000))
    : 0;

  return (
    <div className="banner-shell">
      <header className="top-bar">
        <div className="user-pill">Player: {user.username}</div>
        <div className="currency-pill">
          <span>Genesis Crystals: {user.premium_currency}</span>
          <button onClick={() => setShowShop(true)}>+ Top Up</button>
          <button onClick={() => setShowHistory(true)}>History</button>
          <button onClick={onLogout} className="secondary">Sign Out</button>
        </div>
      </header>

      {banner && (
        <main className="banner-card">
          <div className="banner-meta">
            <span className="badge">Limited Character Event</span>
            <span className="countdown">{daysLeft}d remaining</span>
          </div>
          <h1>{banner.name}</h1>
          <p className="subtitle">
            Featured 5★: {banner.featured_character_name} ({banner.element})
          </p>

          <div className="pity-display">
            <span>5★ Pity: {pity.fiveStar}/90</span>
            <span>4★ Pity: {pity.fourStar}/10</span>
            <span className={pity.guaranteed5050 ? 'guaranteed' : ''}>
              {pity.guaranteed5050 ? 'Next 5★: Guaranteed Featured' : 'Next 5★: 50/50'}
            </span>
          </div>

          {error && <div className="error-banner">{error}</div>}

          <div className="pull-buttons">
            <button onClick={() => handlePull(1)} disabled={pulling}>
              Wish ×1 (160)
            </button>
            <button onClick={() => handlePull(10)} disabled={pulling} className="primary">
              Wish ×10 (1,600)
            </button>
          </div>
        </main>
      )}

      {pulling && <PullAnimation rarity={pendingAnimationRarity} />}
      {results && <ResultModal results={results} onClose={() => setResults(null)} />}
      {showShop && (
        <ShopModal
          token={token}
          onClose={() => setShowShop(false)}
          onPurchased={(newBalance) => {
            onBalanceChange(newBalance);
            setShowShop(false);
          }}
        />
      )}
      {showHistory && <HistoryModal token={token} onClose={() => setShowHistory(false)} />}
    </div>
  );
}
