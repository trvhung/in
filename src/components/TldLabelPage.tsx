import { Fragment, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Download, Eye, FileSpreadsheet, Upload, X } from 'lucide-react';
import { DEFAULT_TLD_GAP, TldItem, downloadTldPDF, downloadTldTemplate, parseTldFile } from '../utils/generateTldPDF';

const PREVIEW_LIMIT = 6;

/** Xem trước tem 60×45mm (4px = 1mm) xoay 90° thành tem dọc 45×60mm, bố cục khớp với PDF */
function TldLabelPreview({ sku }: { sku: string }) {
  // 40pt ≈ 56px; thu nhỏ ước lượng để vừa 54mm (216px) như trong PDF
  const fontSize = Math.min(56, 216 / (sku.length * 0.64));

  return (
    <div className="bg-white border border-gray-300 rounded-md relative overflow-hidden shrink-0" style={{ width: 180, height: 240 }}>
      <div
        className="absolute flex items-center justify-center"
        style={{ width: 240, height: 180, left: -30, top: 30, transform: 'rotate(90deg)' }}
      >
        <div
          className="font-bold text-black whitespace-nowrap leading-none"
          style={{ fontFamily: 'Helvetica, Arial, sans-serif', fontSize }}
        >
          {sku}
        </div>
      </div>
    </div>
  );
}

export function TldLabelPage() {
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [fileName, setFileName] = useState('');
  const [items, setItems] = useState<TldItem[]>([]);
  const [gap, setGap] = useState(DEFAULT_TLD_GAP);
  const [error, setError] = useState('');

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    setError('');
    try {
      const list = await parseTldFile(file);
      if (list.length === 0) {
        setError('Không tìm thấy SKU nào trong file (cần cột "SKU" và "Số lượng").');
        setItems([]);
      } else {
        setItems(list);
      }
      setFileName(file.name);
    } catch (err) {
      console.error('Parse failed:', err);
      setError('Không đọc được file. Vui lòng dùng file Excel (.xlsx, .xls) hoặc .csv.');
      setItems([]);
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleClear = () => {
    setItems([]);
    setFileName('');
    setError('');
  };

  const handleDownload = () => {
    try {
      downloadTldPDF(items, gap);
    } catch (err) {
      console.error('Download failed:', err);
      alert('Có lỗi khi tạo file. Vui lòng thử lại.');
    }
  };

  const total = items.reduce((sum, item) => sum + item.quantity, 0);
  const previewLabels: string[] = [];
  for (const item of items) {
    for (let i = 0; i < item.quantity && previewLabels.length < PREVIEW_LIMIT; i++) previewLabels.push(item.sku);
    if (previewLabels.length >= PREVIEW_LIMIT) break;
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 font-sans">
      {/* Back button */}
      <div className="max-w-7xl mx-auto px-4 md:px-6 pt-3">
        <button
          onClick={() => navigate('/')}
          className="inline-flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-700 transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Quay lại
        </button>
      </div>

      <div className="max-w-2xl mx-auto px-4 py-10">
        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6">
          <h2 className="text-lg font-bold text-gray-800 mb-6 flex items-center gap-2">
            <Download className="w-5 h-5 text-sky-600" />
            Tạo Tem Sản Phẩm TLD
          </h2>

          {/* Upload */}
          <div className="mb-4">
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-sm font-medium text-gray-600">File danh sách SKU</label>
              <button
                onClick={downloadTldTemplate}
                className="inline-flex items-center gap-1 text-xs text-sky-600 hover:text-sky-700 cursor-pointer"
              >
                <FileSpreadsheet className="w-3.5 h-3.5" />
                Tải file mẫu
              </button>
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept=".xlsx,.xls,.csv,.txt"
              className="hidden"
              onChange={(e) => handleFile(e.target.files?.[0])}
            />
            {fileName ? (
              <div className="flex items-center justify-between gap-2 bg-gray-50 border border-gray-200 rounded-xl py-2.5 px-3 text-sm">
                <div className="flex items-center gap-2 min-w-0">
                  <FileSpreadsheet className="w-4 h-4 text-sky-600 shrink-0" />
                  <span className="truncate">{fileName}</span>
                  <span className="text-xs text-gray-400 shrink-0">({items.length} SKU)</span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    className="text-xs text-sky-600 hover:text-sky-700 cursor-pointer"
                  >
                    Đổi file
                  </button>
                  <button onClick={handleClear} className="text-gray-400 hover:text-gray-600 cursor-pointer" title="Xoá">
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ) : (
              <button
                onClick={() => fileInputRef.current?.click()}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  handleFile(e.dataTransfer.files?.[0]);
                }}
                className="w-full border-2 border-dashed border-gray-300 hover:border-sky-400 hover:bg-sky-50/40 rounded-xl py-8 px-4 flex flex-col items-center gap-2 text-sm text-gray-500 transition-colors cursor-pointer"
              >
                <Upload className="w-6 h-6 text-gray-400" />
                <span>Chọn hoặc kéo thả file Excel / CSV</span>
                <span className="text-xs text-gray-400">Cột "SKU" và "Số lượng" (số tem cần in cho mỗi SKU)</span>
              </button>
            )}
            {error && <div className="text-xs text-red-600 mt-1.5">{error}</div>}
          </div>

          {/* Danh sách SKU đã đọc */}
          {items.length > 0 && (
            <div className="mb-4 max-h-48 overflow-y-auto border border-gray-200 rounded-xl">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 text-xs text-gray-500 sticky top-0">
                  <tr>
                    <th className="text-left font-medium py-1.5 px-3">SKU</th>
                    <th className="text-right font-medium py-1.5 px-3">Số lượng</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((item, i) => (
                    <tr key={i} className="border-t border-gray-100">
                      <td className="py-1.5 px-3 font-mono">{item.sku}</td>
                      <td className="py-1.5 px-3 text-right">{item.quantity}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Gap */}
          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-600 mb-1.5">Khoảng cách 2 tem (mm)</label>
            <input
              type="number"
              min={0}
              step={0.5}
              value={gap}
              onChange={(e) => setGap(Math.max(0, parseFloat(e.target.value) || 0))}
              className="w-full bg-white border border-gray-200 rounded-xl py-2.5 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>

          {/* Preview */}
          {items.length > 0 && (
            <div className="mb-6">
              <div className="flex items-center gap-1.5 mb-2">
                <Eye className="w-3.5 h-3.5 text-gray-400" />
                <span className="text-xs text-gray-500 font-medium">Xem trước</span>
                <span className="text-[10px] text-gray-400">
                  — tem dọc 45×60mm, mỗi trang PDF 1 hàng 2 tem ({(90 + gap).toFixed(1).replace(/\.0$/, '')}×60mm)
                </span>
              </div>
              <div className="bg-gray-50 border border-dashed border-gray-300 rounded-lg p-4 flex flex-col items-center gap-3">
                {Array.from({ length: Math.ceil(previewLabels.length / 2) }, (_, row) => (
                  <div key={row} className="flex" style={{ gap: gap * 4 }}>
                    {previewLabels.slice(row * 2, row * 2 + 2).map((sku, i) => (
                      <Fragment key={`${sku}-${i}`}><TldLabelPreview sku={sku} /></Fragment>
                    ))}
                  </div>
                ))}
              </div>
              {total > PREVIEW_LIMIT && (
                <div className="text-xs text-gray-400 text-center mt-1.5">
                  … và {total - PREVIEW_LIMIT} tem khác
                </div>
              )}
            </div>
          )}

          {/* Download button */}
          <button
            onClick={handleDownload}
            disabled={total === 0}
            className={`w-full py-3 px-4 rounded-xl font-semibold text-sm flex items-center justify-center gap-2 transition-all shadow-sm ${
              total === 0
                ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                : 'bg-sky-600 hover:bg-sky-700 text-white active:scale-[0.98] cursor-pointer'
            }`}
          >
            <Download className="w-4 h-4" />
            Tải PDF ({total} tem)
          </button>
        </div>
      </div>
    </div>
  );
}
