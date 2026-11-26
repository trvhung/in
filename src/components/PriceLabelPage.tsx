import { Fragment, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Product, LabelTemplate } from '../types';
import { ProductList } from './ProductList';
import { PrintPreview } from './PrintPreview';
import { PrintLayout } from './PrintLayout';
import { Barcode } from './Barcode';
import { MultiSelectModal } from './MultiSelectModal';
import { LoyaltyLabel, DEFAULT_LOYALTY_PERCENTS } from './LoyaltyLabel';
import { SaleLabel2 } from './SaleLabel2';
import { useMasterProducts } from '../hooks/useMasterProducts';
import {
  Printer,
  Smartphone,
  CheckCircle2,
  RefreshCw,
  Database,
  ArrowLeft,
} from 'lucide-react';

const INITIAL_TEMPLATES: LabelTemplate[] = [
  {
    id: 'sale-70x40',
    name: 'Tem Sale (Mica 70x40mm)',
    width: '70mm',
    height: '40mm',
    columns: 1,
    description: 'Khổ cài mica kệ hàng 70x40mm',
    showName: true,
    showPrice: true,
    showComparePrice: true,
    showSku: true,
    showBarcodeText: false,
    showBarcode: false,
    bgColor: '#FFFFFF',
    customSaleLabel: false,
    saleLabelLine1: 'SALE',
    saleLabelLine2: '50%',
    saleLabelLine1Size: 11,
    saleLabelLine2Size: 24,
  },
  {
    id: 'sale2-70x38',
    name: 'Tem Sale 2 (70x38mm)',
    width: '70mm',
    height: '38mm',
    columns: 1,
    description: 'Ô EVENT xx% bên trái, SKU + tên bên phải, giá KM căn phải - khổ 70x38mm',
    showName: true,
    showPrice: true,
    showComparePrice: true,
    showSku: true,
    showBarcodeText: false,
    showBarcode: false,
    bgColor: '#FFFFFF',
    customSaleLabel: false,
    saleLabelLine1: 'EVENT',
    saleLabelLine2: '50%',
    saleLabelLine1Size: 20,
    saleLabelLine2Size: 34,
  },
  {
    id: 'loyalty-70x40',
    name: 'Tem Loyalty (Mica 70x40mm)',
    width: '70mm',
    height: '40mm',
    columns: 1,
    description: 'Giá đặc quyền thành viên Member / VIP / VVIP - khổ 70x40mm',
    showName: false,
    showPrice: true,
    showComparePrice: true,
    showSku: true,
    showBarcodeText: false,
    showBarcode: false,
    loyaltyPercents: { ...DEFAULT_LOYALTY_PERCENTS },
    loyaltyRounding: 1000,
  },
  {
    id: 'list-price',
    name: 'Tem Giá Niêm Yết (35x22mm)',
    width: '35mm',
    height: '22mm',
    columns: 1,
    description: 'Tem giá niêm yết khổ 35x22mm - Tên, SKU, Barcode lớn, Giá niêm yết',
    showName: true,
    showPrice: false,
    showComparePrice: true,
    showSku: true,
    showBarcodeText: false,
    showBarcode: true,
  },
];

export function PriceLabelPage() {
  const navigate = useNavigate();
  const [products, setProducts] = useState<Product[]>([]);
  const [activeProductId, setActiveProductId] = useState<string>('m1');
  const [templates, setTemplates] = useState<LabelTemplate[]>(INITIAL_TEMPLATES);
  const [activeTemplateId, setActiveTemplateId] = useState<string>('sale-70x40');
  const [isPrintLayoutOpen, setIsPrintLayoutOpen] = useState(false);
  const [isMultiSelectOpen, setIsMultiSelectOpen] = useState(false);

  // Master products from Sapo
  const {
    masterProducts,
    isLoading: isMasterLoading,
    lastUpdated: sapoLastUpdated,
    syncError: sapoSyncError,
    syncSapo,
  } = useMasterProducts();

  // Sapo sync states
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncSuccessMessage, setSyncSuccessMessage] = useState(false);

  const handleSyncSapo = async () => {
    setIsSyncing(true);
    setSyncSuccessMessage(false);

    try {
      const result = await syncSapo();
      setSyncSuccessMessage(true);

      // Auto-clear success message
      setTimeout(() => {
        setSyncSuccessMessage(false);
      }, 3000);
    } catch (err: any) {
      console.error('Sapo sync failed:', err);
    } finally {
      setIsSyncing(false);
    }
  };

  const activeProduct = products.find((p) => p.id === activeProductId) || null;
  const activeTemplate = templates.find((t) => t.id === activeTemplateId) || templates[0];

  const handleUpdateProduct = (id: string, updates: Partial<Product>) => {
    setProducts((prev) =>
      prev.map((p) => (p.id === id ? { ...p, ...updates } : p))
    );
  };

  const handleDeleteProduct = (id: string) => {
    setProducts((prev) => prev.filter((p) => p.id !== id));
    if (activeProductId === id) {
      const remaining = products.filter((p) => p.id !== id);
      if (remaining.length > 0) {
        setActiveProductId(remaining[0].id);
      }
    }
  };

  // Add single product from live search
  const handleAddProduct = (itemToAdd: Product) => {
    const existing = products.find((p) => p.sku === itemToAdd.sku);

    if (existing) {
      const newQty = existing.quantity === 0 ? 1 : existing.quantity + 1;
      handleUpdateProduct(existing.id, { quantity: newQty });
      setActiveProductId(existing.id);
    } else {
      setProducts((prev) => [{ ...itemToAdd, quantity: 1 }, ...prev]);
      setActiveProductId(itemToAdd.id);
    }
  };

  // Batch add products (from Excel upload)
  const handleAddProducts = (itemsToAdd: Product[]) => {
    setProducts((prev) => {
      const list = [...prev];
      for (const item of itemsToAdd) {
        const existing = list.find(
          (p) => p.sku === item.sku
        );
        if (existing) {
          existing.quantity = existing.quantity + 1;
        } else {
          list.push({ ...item, quantity: 1 });
        }
      }
      return list;
    });
    if (itemsToAdd.length > 0) {
      setActiveProductId(itemsToAdd[0].id);
    }
  };

  // Batch insert selected products from multi select modal
  const handleConfirmMultiSelectProducts = (selectedMasterProducts: Product[]) => {
    setProducts((prev) => {
      const list = [...prev];
      selectedMasterProducts.forEach((masterProd) => {
        const index = list.findIndex((p) => p.id === masterProd.id);
        if (index >= 0) {
          if (list[index].quantity === 0) {
            list[index].quantity = 1;
          }
        } else {
          list.push({
            ...masterProd,
            quantity: 1,
          });
        }
      });
      return list;
    });

    if (selectedMasterProducts.length > 0) {
      setActiveProductId(selectedMasterProducts[0].id);
    }
  };

  const handleUpdateTemplateOptions = (updates: Partial<LabelTemplate>) => {
    setTemplates((prev) =>
      prev.map((t) => (t.id === activeTemplateId ? { ...t, ...updates } : t))
    );
  };

  const printableLabels = products.flatMap((p) =>
    Array.from({ length: p.quantity }, () => p)
  );

  return (
    <>
      {/* Back button */}
      <div className="max-w-7xl mx-auto px-4 md:px-6 pt-3 no-print">
        <button
          onClick={() => navigate('/')}
          className="inline-flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-700 transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Quay lại
        </button>
      </div>

      <div className="min-h-screen bg-slate-50 text-slate-800 font-sans flex flex-col justify-between">
        {/* 1. INTERACTIVE SCREEN WORKSPACE */}
        <div className="flex-1 pb-16 no-print">

          {/* Upper Brand Nav */}
          <header className="bg-white border-b border-gray-200 sticky top-0 z-40">
            <div className="max-w-7xl mx-auto px-4 md:px-6 h-16 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="bg-blue-600 text-white p-2 rounded-xl shadow-md flex items-center justify-center">
                  <Printer className="w-5 h-5" />
                </div>
                <div>
                  <h1 className="font-bold text-gray-900 text-sm md:text-base leading-tight tracking-tight">
                    Elmich - Ứng dụng in tem mã vạch
                  </h1>
                </div>
              </div>

              <div className="flex items-center gap-2">
              </div>
            </div>
          </header>

          <main className="max-w-7xl mx-auto px-4 md:px-6 py-6 flex flex-col gap-6">

            {/* Sapo Integration Sync Panel */}
            <div className="bg-white border border-gray-200 rounded-2xl p-4 shadow-xs relative overflow-hidden transition-all duration-300">
              <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-blue-500 to-indigo-600"></div>

              <div className="flex items-start gap-3.5 text-left">
                <div className="w-10 h-10 rounded-xl bg-blue-50 flex items-center justify-center text-blue-600 shrink-0 border border-blue-100 mt-0.5">
                  <Database className={`w-5 h-5 ${isSyncing ? 'animate-spin' : ''}`} />
                </div>

                <div className="space-y-2 flex-1">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-gray-500">
                    <span className="text-gray-400">Lần cập nhật cuối:</span>
                    <strong className="text-gray-700 font-semibold">{sapoLastUpdated}</strong>
                    <span className="text-gray-300">|</span>
                    <span className="text-gray-400">Danh mục Sapo:</span>
                    <strong className="text-gray-700 font-semibold">{masterProducts.length} sản phẩm</strong>
                  </div>

                  <div className="flex items-center gap-3 pt-1">
                    <button
                      onClick={handleSyncSapo}
                      disabled={isSyncing}
                      className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all shadow-xs flex items-center gap-1.5 cursor-pointer ${
                        isSyncing
                          ? 'bg-blue-50 text-blue-400 border border-blue-100 cursor-not-allowed'
                          : 'bg-blue-600 hover:bg-blue-700 text-white active:scale-98'
                      }`}
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
                      {isSyncing ? 'Đang cập nhật...' : 'Cập nhật sản phẩm Sapo'}
                    </button>

                    {syncSuccessMessage && (
                      <span className="text-xs font-semibold text-green-600 flex items-center gap-1 animate-fade-in">
                        <CheckCircle2 className="w-4 h-4 text-green-500" />
                        Đồng bộ thành công!
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* TWO COLUMN GRID LAYOUT */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">

              {/* Left: Product details and list (8 cols) */}
              <div className="lg:col-span-8 flex flex-col gap-6">
                <ProductList
                  products={products}
                  onUpdateProduct={handleUpdateProduct}
                  onDeleteProduct={handleDeleteProduct}
                  onAddProduct={handleAddProduct}
                  onAddProducts={handleAddProducts}
                  onOpenMultiSelect={() => setIsMultiSelectOpen(true)}
                  activeProductId={activeProductId}
                  onSelectProduct={setActiveProductId}
                  masterProducts={masterProducts}
                />
              </div>

              {/* Right: Barcode label templates & preview (4 cols) */}
              <div className="lg:col-span-4 sticky top-24">
                <PrintPreview
                  products={products}
                  activeProduct={activeProduct}
                  activeTemplate={activeTemplate}
                  onChangeTemplate={setActiveTemplateId}
                  templates={templates}
                  onUpdateTemplateOptions={handleUpdateTemplateOptions}
                  onPrint={() => window.print()}
                />
              </div>

            </div>
          </main>
        </div>

        {/* 2. PHYSICAL PRINT BATCH PREVIEW MODAL */}
        {isPrintLayoutOpen && (
          <PrintLayout
            products={products}
            template={activeTemplate}
            onClose={() => setIsPrintLayoutOpen(false)}
          />
        )}

        {/* 3. MULTI SELECT PRODUCT CATALOG MODAL */}
        {isMultiSelectOpen && (
          <MultiSelectModal
            onClose={() => setIsMultiSelectOpen(false)}
            onAddSelectedProducts={handleConfirmMultiSelectProducts}
            alreadyStagedProductIds={products.map((p) => p.id)}
            masterProducts={masterProducts}
          />
        )}

        {/* 4. TRUE PHYSICAL PRINT SHEET */}
        <div className="hidden print-only bg-white text-black p-0 w-full">
          <div
            className="flex flex-wrap gap-0 bg-white"
            style={{
              justifyContent: 'flex-start',
            }}
          >
            {printableLabels.map((p, index) => {
              const sizeWidth = activeTemplate.width;
              const sizeHeight = activeTemplate.height;

              if (activeTemplate.id.startsWith('sale-')) {
                const discountPercent = p.price > 0 && p.comparePrice && p.comparePrice > p.price
                  ? Math.round(((p.comparePrice - p.price) / p.comparePrice) * 100)
                  : 50;
                const displayPrice = p.price > 0 ? p.price : (p.comparePrice || 0);
                const hasStrikeThrough = p.price > 0 && p.comparePrice && p.comparePrice > p.price;
                const saleLine1 = activeTemplate.customSaleLabel
                  ? (activeTemplate.saleLabelLine1 || 'SALE')
                  : 'SALE';
                const saleLine2 = activeTemplate.customSaleLabel
                  ? (activeTemplate.saleLabelLine2 || '50%')
                  : `${discountPercent}%`;
                const saleLine1Size = activeTemplate.saleLabelLine1Size || 11;
                const saleLine2Size = activeTemplate.saleLabelLine2Size || 24;

                return (
                  <div
                    key={index}
                    className="flex flex-col justify-between text-black transition-all overflow-hidden relative select-none text-left border border-gray-300"
                    style={{
                      width: sizeWidth,
                      height: sizeHeight,
                      pageBreakInside: 'avoid',
                      backgroundColor: activeTemplate.bgColor || '#FFFFFF',
                    }}
                  >
                    <div className="absolute top-0 left-0 bg-[#E30613] text-white flex flex-col items-center justify-center font-bold leading-none w-[67px] h-[67px] select-none">
                      <div
                        className="tracking-widest uppercase font-black leading-none"
                        style={{ fontSize: `${saleLine1Size}px` }}
                      >
                        {saleLine1}
                      </div>
                      <div
                        className="font-black mt-0.5 leading-none tracking-tighter"
                        style={{ fontSize: `${saleLine2Size}px` }}
                      >
                        {saleLine2}
                      </div>
                    </div>

                    <div className="flex-1 flex flex-col pt-1.5 pb-0.5">
                      {activeTemplate.showName && (
                        <div className="text-[12px] font-medium text-slate-900 leading-tight line-clamp-2 uppercase tracking-tight pl-[72px] pr-1">
                          {p.name}
                        </div>
                      )}

                      <div className="flex-1" />

                      <div className="flex justify-between items-end px-1">
                        {activeTemplate.showSku && (
                          <div className="text-[14px] font-medium text-slate-700 tracking-wide font-sans">
                            {p.sku}
                          </div>
                        )}
                        {activeTemplate.showComparePrice && hasStrikeThrough && (
                          <span className="text-[15px] text-slate-600 line-through font-medium tracking-tight">
                            {p.comparePrice!.toLocaleString('vi-VN')}
                          </span>
                        )}
                        {!activeTemplate.showSku && <div />}
                        {!hasStrikeThrough && activeTemplate.showComparePrice && <div />}
                      </div>

                      <div className="flex justify-center items-baseline">
                        {activeTemplate.showPrice && (
                          <>
                            <span className="text-[53px] font-semibold text-[#E30613] leading-none tracking-tighter">
                              {displayPrice.toLocaleString('vi-VN')}
                            </span>
                            <span className="text-[10px] font-semibold text-[#E30613] ml-0.5">VND</span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                );
              }

              if (activeTemplate.id.startsWith('loyalty-')) {
                return <Fragment key={index}><LoyaltyLabel product={p} template={activeTemplate} /></Fragment>;
              }

              if (activeTemplate.id.startsWith('sale2-')) {
                return <Fragment key={index}><SaleLabel2 product={p} template={activeTemplate} /></Fragment>;
              }

              if (activeTemplate.id === 'list-price') {
                return (
                  <div
                    key={index}
                    className="bg-white border border-gray-300 flex flex-col items-center text-center relative overflow-hidden select-none p-1"
                    style={{
                      width: sizeWidth,
                      height: sizeHeight,
                      pageBreakInside: 'avoid',
                    }}
                  >
                    {activeTemplate.showName && (
                      <div className="text-[8px] font-bold text-gray-900 leading-tight line-clamp-2 uppercase w-full text-center">
                        {p.name}
                      </div>
                    )}
                    {activeTemplate.showSku && (
                      <div className="text-[6px] font-medium text-gray-500 w-full text-center">
                        {p.sku}
                      </div>
                    )}

                    {activeTemplate.showBarcode !== false && (
                      <div className="flex-1 flex items-center justify-center w-full">
                        <Barcode
                          value={p.barcode || p.sku}
                          displayValue={activeTemplate.showBarcodeText}
                          height={24}
                          fontSize={6}
                        />
                      </div>
                    )}

                    {activeTemplate.showComparePrice && p.comparePrice && p.comparePrice > 0 && (
                      <div className="text-[14px] font-extrabold text-gray-900 w-full text-center leading-none">
                        {p.comparePrice.toLocaleString('vi-VN')}đ
                      </div>
                    )}
                  </div>
                );
              }

              return (
                <div
                  key={index}
                  className="bg-white border border-gray-400 p-2 flex flex-col justify-between text-center relative overflow-hidden select-none"
                  style={{
                    width: sizeWidth,
                    height: sizeHeight,
                    pageBreakInside: 'avoid',
                  }}
                >
                  {activeTemplate.showName && (
                    <div className="leading-tight font-bold text-gray-900 text-[10px] overflow-hidden line-clamp-2 uppercase">
                      {p.name}
                    </div>
                  )}

                  {activeTemplate.showSku && (
                    <div className="font-mono text-gray-600 font-bold text-[8px] tracking-wider mt-0.5">
                      SKU: {p.sku}
                    </div>
                  )}

                  {activeTemplate.showBarcode !== false ? (
                    <div className="flex-1 flex items-center justify-center my-0.5">
                      <Barcode
                        value={p.barcode || p.sku}
                        displayValue={activeTemplate.showBarcodeText}
                        height={32}
                        fontSize={8}
                      />
                    </div>
                  ) : (
                    <div className="flex-1 flex items-center justify-center text-[8px] text-gray-400 italic">
                      (Mã vạch ẩn)
                    </div>
                  )}

                  {(activeTemplate.showPrice || (activeTemplate.showComparePrice && p.comparePrice)) && (
                    <div className="font-black text-gray-900 text-[10px] border-t border-dashed border-gray-300 pt-0.5 mt-0.5 flex items-center justify-center gap-1">
                      {activeTemplate.showPrice && (
                        <span>{p.price === 0 ? '0đ' : p.price.toLocaleString('vi-VN') + 'đ'}</span>
                      )}
                      {activeTemplate.showComparePrice && p.comparePrice && p.comparePrice > 0 ? (
                        <span className="text-[8px] text-gray-400 line-through font-normal">
                          {p.comparePrice.toLocaleString('vi-VN')}đ
                        </span>
                      ) : null}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Footer */}
        <footer className="bg-white border-t border-gray-200 py-4 text-center text-xs text-gray-400 no-print">
          <div className="max-w-7xl mx-auto px-4 flex flex-col md:flex-row items-center justify-between gap-2">
            <span>Barcode Label Studio & Scanner © 2026</span>
            <div className="flex items-center gap-1 text-slate-500">
              <Smartphone className="w-3.5 h-3.5 text-blue-500" />
              <span>Mở ứng dụng trên điện thoại di động để sử dụng tính năng quét camera sau tốt nhất!</span>
            </div>
          </div>
        </footer>
      </div>
    </>
  );
}
