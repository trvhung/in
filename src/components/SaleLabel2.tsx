import { LabelTemplate, Product } from '../types';

const RED = '#C8373A';

interface SaleLabel2Props {
  product: Product;
  template: LabelTemplate;
  className?: string;
}

// Tem Sale 2: ô EVENT xx% bên trái, SKU + tên bên phải, giá gạch + giá KM căn phải phía dưới
export function SaleLabel2({ product, template, className = '' }: SaleLabel2Props) {
  const hasStrikeThrough = product.price > 0 && !!product.comparePrice && product.comparePrice > product.price;
  const discountPercent = hasStrikeThrough
    ? Math.round(((product.comparePrice! - product.price) / product.comparePrice!) * 100)
    : 50;
  const displayPrice = product.price > 0 ? product.price : product.comparePrice || 0;
  const line1 = template.customSaleLabel ? template.saleLabelLine1 || 'EVENT' : 'EVENT';
  const line2 = template.customSaleLabel ? template.saleLabelLine2 || '50%' : `${discountPercent}%`;

  return (
    <div
      className={`text-black flex overflow-hidden relative select-none border border-gray-300 p-[2mm] gap-[2.5mm] ${className}`}
      style={{
        width: template.width,
        height: template.height,
        pageBreakInside: 'avoid',
        backgroundColor: template.bgColor || '#FFFFFF',
      }}
    >
      <div
        className="text-white flex flex-col items-center justify-center leading-none shrink-0 w-[25mm] h-[26mm]"
        style={{ backgroundColor: RED }}
      >
        <div className="font-medium uppercase tracking-tight" style={{ fontSize: `${template.saleLabelLine1Size || 20}px` }}>
          {line1}
        </div>
        <div className="font-medium tracking-tighter mt-[3px]" style={{ fontSize: `${template.saleLabelLine2Size || 34}px` }}>
          {line2}
        </div>
      </div>

      <div className="flex-1 min-w-0 flex flex-col">
        {template.showSku && (
          <div className="text-[14px] font-semibold text-gray-800 leading-none tracking-wide mt-[1px]">{product.sku}</div>
        )}
        {template.showName && (
          <div className="text-[10.5px] font-medium text-gray-800 uppercase leading-[1.2] line-clamp-2 mt-[5px]">
            {product.name}
          </div>
        )}

        <div className="flex-1" />

        {template.showComparePrice && hasStrikeThrough && (
          <div
            className="text-right text-[14px] font-medium text-gray-800 line-through leading-none"
            style={{ marginBottom: template.showPrice ? 30 : 2 }}
          >
            {product.comparePrice!.toLocaleString('vi-VN')}
          </div>
        )}
      </div>

      {template.showPrice && (
        <div className="absolute right-[2mm] bottom-[1.5mm] flex items-baseline leading-none whitespace-nowrap">
          <span className="text-[34px] font-medium tracking-tight" style={{ color: RED }}>
            {displayPrice.toLocaleString('vi-VN')}
          </span>
          <span className="text-[11px] font-semibold text-gray-800 ml-[3px]">VNĐ</span>
        </div>
      )}
    </div>
  );
}
