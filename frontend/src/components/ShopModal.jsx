import React, { useEffect, useState } from 'react';

export function ShopModal({ token, onClose, onPurchased }) {
  const [packages, setPackages] = useState([]);
  const [buyingId, setBuyingId] = useState(null);

  useEffect(() => {
    fetch('/api/shop/packages', {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((r) => r.json())
      .then((d) => setPackages(d.packages || []));
  }, [token]);

  const buy = async (pkgId) => {
    setBuyingId(pkgId);
    const res = await fetch('/api/shop/purchase', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
        'Idempotency-Key': crypto.randomUUID(),
      },
      body: JSON.stringify({ packageId: pkgId }),
    });
    const data = await res.json();
    setBuyingId(null);
    if (res.ok) onPurchased(data.premiumCurrency);
  };

  return (
    <div className="modal-overlay">
      <div className="modal-content">
        <h2>Genesis Crystal Shop</h2>
        <div className="shop-grid">
          {packages.map((pkg) => (
            <div key={pkg.id} className="shop-card">
              <h3>{pkg.name}</h3>
              <p>{pkg.crystals} Crystals</p>
              {pkg.first_time_bonus_available && (
                <span className="bonus-tag">2× First-Time Bonus!</span>
              )}
              <button onClick={() => buy(pkg.id)} disabled={buyingId === pkg.id}>
                ${pkg.price_usd}
              </button>
            </div>
          ))}
        </div>
        <button onClick={onClose} className="secondary">Close</button>
      </div>
    </div>
  );
}
