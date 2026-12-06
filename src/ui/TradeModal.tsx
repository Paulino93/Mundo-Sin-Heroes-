import React, { useState } from 'react';
import type { Item } from '../engine/types';
import {
  getRegionDialogue,
  getRegionTradeCatalog,
  getSellPriceInRegion,
  type MacroRegion,
  type TradeOffer
} from '../engine/macro';
import { CloseSigil, WaxSealMoodle } from './Sigils';

interface TradeModalProps {
  npcName: string;
  region: MacroRegion;
  playerCoins: number;
  playerInventory: Item[];
  onBuyOffer: (offer: TradeOffer) => void;
  onSellItem: (itemId: string) => void;
  onClose: () => void;
}

export function TradeModal({
  npcName,
  region,
  playerCoins,
  playerInventory,
  onBuyOffer,
  onSellItem,
  onClose
}: TradeModalProps) {
  const [tab, setTab] = useState<'buy' | 'sell'>('buy');
  const catalog = getRegionTradeCatalog(region, npcName);
  const sellable = playerInventory.filter((it) => it.id !== 'coins');
  const dialogue = getRegionDialogue(region);

  const condLabel =
    region.condition === 'brote_arcano'
      ? 'Brote del Eclipse'
      : region.condition.charAt(0).toUpperCase() + region.condition.slice(1);

  return (
    <div
      onPointerDown={(e) => e.stopPropagation()}
      style={{
        position: 'absolute',
        inset: 0,
        background: 'rgba(4, 3, 8, 0.84)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 14,
        pointerEvents: 'auto'
      }}
    >
      <div
        className="eclipse-parchment"
        style={{
          width: '100%',
          maxWidth: 448,
          maxHeight: '86vh',
          overflowY: 'auto',
          padding: '16px 18px 28px'
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
          <div>
            <div className="eclipse-font-display gold-ink" style={{ fontSize: 15, fontWeight: 700 }}>
              {npcName}
            </div>
            <div className="eclipse-tabular" style={{ fontSize: 12.5, color: '#a8a0b4', marginTop: 2 }}>
              {region.name} ({condLabel}) ·{' '}
              <span style={{ color: '#f2da99' }}>Tú: {playerCoins} mon.</span> ·{' '}
              <span style={{ color: '#b4d6ea' }}>Arcas: {region.coins} mon.</span>
            </div>
          </div>

          <button className="wax-seal-btn" onClick={onClose} aria-label="Cerrar trueque">
            <WaxSealMoodle severity="seal" size={38}>
              <CloseSigil size={14} />
            </WaxSealMoodle>
          </button>
        </div>

        <p
          style={{
            margin: '10px 0 12px',
            padding: '8px 10px',
            background: 'rgba(255, 248, 228, 0.03)',
            borderLeft: '2px solid rgba(212, 192, 142, 0.45)',
            fontSize: 14.5,
            fontStyle: 'italic',
            lineHeight: 1.4,
            color: '#ebe0c8'
          }}
        >
          “{dialogue}”
        </p>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
          <button
            className={`talisman-btn ${tab === 'buy' ? 'is-amber' : ''}`}
            onClick={() => setTab('buy')}
          >
            Puesto ({catalog.reduce((s, o) => s + o.stock, 0)})
          </button>
          <button
            className={`talisman-btn ${tab === 'sell' ? 'is-lunar' : ''}`}
            onClick={() => setTab('sell')}
          >
            Vender ({sellable.length})
          </button>
        </div>

        {tab === 'buy' ? (
          <div style={{ display: 'grid', gap: 7, marginTop: 12 }}>
            {catalog.map((offer) => {
              const outOfStock = offer.stock <= 0;
              const canBuy = !outOfStock && playerCoins >= offer.buyPrice;
              return (
                <div key={offer.item.id} className="eclipse-item-row">
                  <div>
                    <div style={{ fontSize: 15, color: outOfStock ? '#7c7588' : '#f2e6cb' }}>
                      {offer.item.name}{' '}
                      <span
                        className="eclipse-tabular"
                        style={{ fontSize: 12.5, color: outOfStock ? '#c96279' : '#b8cfdf' }}
                      >
                        {outOfStock ? '(agotado)' : `×${offer.stock}`}
                      </span>
                      {offer.tag && !outOfStock && (
                        <span
                          style={{
                            marginLeft: 6,
                            fontSize: 11,
                            color: '#d9c082',
                            fontStyle: 'italic'
                          }}
                        >
                          · {offer.tag}
                        </span>
                      )}
                    </div>
                    <div className="eclipse-tabular" style={{ fontSize: 12, color: '#9c95a6' }}>
                      {offer.item.weight} kg
                      {offer.item.healthRestore ? ` · +${offer.item.healthRestore} salud` : ''}
                      {offer.item.hungerRestore ? ` · -${offer.item.hungerRestore} hambre` : ''}
                      {offer.item.magicRestore ? ` · -${offer.item.magicRestore} eclipse` : ''}
                      {offer.item.energyRestore ? ` · +${offer.item.energyRestore} aliento` : ''}
                    </div>
                  </div>

                  <button
                    className="eclipse-mini-btn eclipse-tabular"
                    disabled={!canBuy}
                    onClick={() => onBuyOffer(offer)}
                    style={{ opacity: canBuy ? 1 : 0.34 }}
                  >
                    {outOfStock ? 'Vacío' : `${offer.buyPrice} mon.`}
                  </button>
                </div>
              );
            })}
          </div>
        ) : (
          <div style={{ display: 'grid', gap: 7, marginTop: 12 }}>
            {sellable.length === 0 ? (
              <div style={{ fontSize: 14, fontStyle: 'italic', color: '#7e788a', padding: 8 }}>
                No llevas bienes para trocar en tu mochila.
              </div>
            ) : (
              sellable.map((it) => {
                const { price, bonus } = getSellPriceInRegion(it, region);
                const merchantCanPay = region.coins >= price;
                return (
                  <div key={it.id} className="eclipse-item-row">
                    <div>
                      <div style={{ fontSize: 15, color: '#f2e6cb' }}>
                        {it.name} ×{it.qty}
                      </div>
                      <div className="eclipse-tabular" style={{ fontSize: 12, color: '#9c95a6' }}>
                        {(it.weight * it.qty).toFixed(1)} kg
                        {bonus && <span style={{ color: '#f2cf7e' }}> · {bonus}</span>}
                        {!merchantCanPay && <span style={{ color: '#d67488' }}> · arcas insuficientes</span>}
                      </div>
                    </div>

                    <button
                      className="eclipse-mini-btn eclipse-tabular"
                      disabled={!merchantCanPay}
                      onClick={() => onSellItem(it.id)}
                      style={{ opacity: merchantCanPay ? 1 : 0.36 }}
                    >
                      +{price} mon.
                    </button>
                  </div>
                );
              })
            )}
          </div>
        )}
      </div>
    </div>
  );
}
