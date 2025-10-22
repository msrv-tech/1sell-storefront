import React from 'react';
import { Offer } from '../lib/api';

interface OfferSelectorProps {
  offers: Offer[];
  selectedOfferId?: string;
  onOfferChange: (offer: Offer) => void;
  className?: string;
  style?: React.CSSProperties;
}

const OfferSelector: React.FC<OfferSelectorProps> = ({
  offers,
  selectedOfferId,
  onOfferChange,
  className = '',
  style = {}
}) => {
  if (!offers || offers.length === 0) {
    return null;
  }

  // Если только один офер, не показываем селектор
  if (offers.length === 1) {
    return null;
  }

  // Группируем оферы по атрибутам для отображения вариантов
  const groupedOffers = offers.reduce((acc, offer) => {
    const key = Object.entries(offer.attributes || {})
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([k, v]) => {
        // Извлекаем value_slug из объекта атрибута
        const value = typeof v === 'object' && v?.value_slug ? v.value_slug : String(v);
        return `${k}:${value}`;
      })
      .join('|');
    
    if (!acc[key]) {
      acc[key] = [];
    }
    acc[key].push(offer);
    return acc;
  }, {} as Record<string, Offer[]>);


  return (
    <div className={className} style={style}>
      <h3 style={{ 
        fontSize: 18, 
        fontWeight: 600, 
        marginBottom: 16, 
        color: '#111827' 
      }}>
        Варианты товара
      </h3>
      
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {Object.entries(groupedOffers).map(([key, offerGroup]) => {
          const firstOffer = offerGroup[0];
          const isSelected = offerGroup.some(offer => offer.id === selectedOfferId);
          
          return (
            <button
              key={key}
              onClick={() => onOfferChange(firstOffer)}
              style={{
                padding: 12,
                border: isSelected ? '2px solid #2563eb' : '1px solid #d1d5db',
                borderRadius: 8,
                backgroundColor: isSelected ? '#eff6ff' : 'white',
                cursor: 'pointer',
                textAlign: 'left',
                transition: 'all 0.2s'
              }}
              onMouseEnter={(e) => {
                if (!isSelected) {
                  (e.target as HTMLElement).style.borderColor = '#9ca3af';
                }
              }}
              onMouseLeave={(e) => {
                if (!isSelected) {
                  (e.target as HTMLElement).style.borderColor = '#d1d5db';
                }
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  {Object.entries(firstOffer.attributes || {}).map(([attrKey, attrValue]) => (
                    <div key={attrKey} style={{ fontSize: 14, marginBottom: 4 }}>
                      <span style={{ fontWeight: 500, color: '#374151' }}>
                        {attrKey.replace(/[_-]/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}:
                      </span>{' '}
                      <span style={{ color: '#6b7280' }}>
                        {Array.isArray(attrValue) 
                          ? attrValue.map(item => 
                              typeof item === 'object' && item?.value_label_ru 
                                ? item.value_label_ru 
                                : String(item)
                            ).join(', ')
                          : typeof attrValue === 'object' && attrValue?.value_label_ru
                            ? attrValue.value_label_ru
                            : String(attrValue)
                        }
                      </span>
                    </div>
                  ))}
                </div>
                {firstOffer.price && (
                  <div style={{ fontSize: 16, fontWeight: 600, color: '#111827' }}>
                    {firstOffer.price.amount.toLocaleString()} {firstOffer.price.currency}
                  </div>
                )}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default OfferSelector;
