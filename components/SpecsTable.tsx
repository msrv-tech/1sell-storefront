import React from 'react';
import { humanizeKey, renderAttributeValue } from '../lib/attribute-utils';

interface SpecsTableProps {
  attributes: Record<string, any>;
  title: string;
  className?: string;
  style?: React.CSSProperties;
}

const SpecsTable: React.FC<SpecsTableProps> = ({ 
  attributes, 
  title, 
  className = '', 
  style = {} 
}) => {
  if (!attributes || Object.keys(attributes).length === 0) {
    return null;
  }

  const attributeEntries = Object.entries(attributes)
    .map(([key, value]) => ({
      key,
      humanizedKey: humanizeKey(key),
      renderedValue: renderAttributeValue(value)
    }))
    .filter(entry => entry.renderedValue !== null);

  // Отладочная информация
  console.log('SpecsTable Debug:', {
    title,
    attributes,
    attributeEntries
  });

  if (attributeEntries.length === 0) {
    return null;
  }

  return (
    <div className={className} style={style}>
      <h3 style={{ 
        fontSize: 18, 
        fontWeight: 600, 
        marginBottom: 16, 
        color: '#111827' 
      }}>
        {title}
      </h3>
      
      {/* Десктопная версия - таблица */}
      <div className="hidden md:block">
        <table className="w-full border-collapse text-sm">
          <tbody>
            {attributeEntries.map(({ key, humanizedKey, renderedValue }) => (
              <tr key={key} className="border-b border-gray-200">
                <td className="py-3 font-medium text-gray-700 w-2/5 align-top">
                  {humanizedKey}
                </td>
                <td className="py-3 text-gray-600 align-top">
                  {Array.isArray(renderedValue) ? (
                    <div className="flex flex-wrap gap-1.5">
                      {renderedValue.map((item, index) => (
                        <span
                          key={index}
                          className="bg-gray-100 text-gray-700 px-2 py-1 rounded text-xs font-medium"
                        >
                          {item}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <span className="whitespace-pre-wrap">
                      {renderedValue}
                    </span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Мобильная версия - список */}
      <div className="block md:hidden">
        <div className="flex flex-col gap-3">
          {attributeEntries.map(({ key, humanizedKey, renderedValue }) => (
            <div key={key} className="p-3 bg-gray-50 rounded-lg border border-gray-200">
              <div className="text-sm font-medium text-gray-700 mb-1.5">
                {humanizedKey}
              </div>
              <div className="text-sm text-gray-600">
                {Array.isArray(renderedValue) ? (
                  <div className="flex flex-wrap gap-1.5">
                    {renderedValue.map((item, index) => (
                      <span
                        key={index}
                        className="bg-gray-200 text-gray-700 px-2 py-1 rounded text-xs font-medium"
                      >
                        {item}
                      </span>
                    ))}
                  </div>
                ) : (
                  <span className="whitespace-pre-wrap">
                    {renderedValue}
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default SpecsTable;
