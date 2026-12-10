import { useState } from 'react';
import { useLanguage } from '../lib/i18n';
import { formatTzs } from '../lib/store-api';
import type { Product, UnitType } from '../lib/store-api';

type Props = {
  product: Product;
  onClose: () => void;
  onAdd: (unitType: UnitType, quantity: number) => void;
};

export default function QuantitySheet({ product, onClose, onAdd }: Props) {
  const { t } = useLanguage();
  const hasCarton = product.carton_price_tzs != null && product.pieces_per_carton > 1;
  const [unitType, setUnitType] = useState<UnitType>('piece');
  // Minimum order is always one carton's worth of pieces, even when buying
  // loose pieces — so the piece-unit minimum is pieces_per_carton, not 1.
  const minQuantity = unitType === 'carton' ? 1 : product.pieces_per_carton;
  const [quantity, setQuantity] = useState(minQuantity);

  function selectUnitType(next: UnitType) {
    setUnitType(next);
    setQuantity(next === 'carton' ? 1 : product.pieces_per_carton);
  }

  const unitPrice = unitType === 'carton' ? (product.carton_price_tzs as number) : product.price_tzs;
  const lineTotal = unitPrice * quantity;

  return (
    <div className="sheet-overlay" onClick={onClose}>
      <div className="sheet" onClick={(e) => e.stopPropagation()}>
        <div className="sheet-handle" />
        <div className="sheet-title">{product.name}</div>
        <div className="sheet-size">{product.size_liters}L</div>

        {hasCarton && (
          <div className="unit-toggle">
            <button
              type="button"
              className={`unit-toggle-option${unitType === 'piece' ? ' unit-toggle-selected' : ''}`}
              onClick={() => selectUnitType('piece')}
            >
              {t('sheet.byPiece')}
            </button>
            <button
              type="button"
              className={`unit-toggle-option${unitType === 'carton' ? ' unit-toggle-selected' : ''}`}
              onClick={() => selectUnitType('carton')}
            >
              {t('sheet.byCarton', { count: product.pieces_per_carton })}
            </button>
          </div>
        )}

        <p className="field-hint">
          {product.pieces_per_carton === 1
            ? t('sheet.minOrderOne')
            : t('sheet.minOrderMany', { count: product.pieces_per_carton })}
        </p>

        <div className="qty-stepper">
          <button
            type="button"
            className="qty-stepper-btn"
            onClick={() => setQuantity((q) => Math.max(minQuantity, q - 1))}
            disabled={quantity <= minQuantity}
          >
            −
          </button>
          <span className="qty-stepper-value">{quantity}</span>
          <button type="button" className="qty-stepper-btn" onClick={() => setQuantity((q) => q + 1)}>
            +
          </button>
        </div>

        <div className="sheet-total-row">
          <span>{t('sheet.total')}</span>
          <span>{formatTzs(lineTotal)}</span>
        </div>

        <button
          className="btn btn-primary btn-lg"
          onClick={() => {
            onAdd(unitType, quantity);
            onClose();
          }}
        >
          {t('sheet.addToCart')}
        </button>
      </div>
    </div>
  );
}
