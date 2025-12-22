// Dosya: src/components/FilterForm.tsx
'use client';

// Tip tanımları
type Filters = {
  minBuyukluk: string;
  maxBuyukluk: string;
  minYil: string;
  maxYil: string;
  sehir: string;
};

type LayerVisibility = {
  showEarthquakes: boolean;
  showFaultLines: boolean;
  showHeatmap: boolean;
};

type FilterFormProps = {
  filters: Filters;
  setFilters: (filters: Filters) => void;
  sehirListesi: string[];
  layerVisibility: LayerVisibility;
  setLayerVisibility: (visibility: LayerVisibility) => void;
  onRiskAnalysisClick: () => void;
  isAuthenticated: boolean;
};

export default function FilterForm({ 
  filters, 
  setFilters, 
  sehirListesi,
  layerVisibility,
  setLayerVisibility,
  onRiskAnalysisClick,
  isAuthenticated
}: FilterFormProps) {
  
  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setFilters({
      ...filters,
      [e.target.name]: e.target.value,
    });
  };

  const handleNumberChange = (key: keyof Filters, value: string) => {
    // Kullanıcının alanı geçici olarak tamamen silmesine izin ver
    setFilters({
      ...filters,
      [key]: value,
    });
  };

  const clampValue = (value: string, min: number, max: number): string => {
    const num = Number(value.replace(',', '.'));
    if (Number.isNaN(num)) return '';
    const clamped = Math.min(max, Math.max(min, num));
    return clamped.toString();
  };

  const handleMagnitudeBlur = (key: 'minBuyukluk' | 'maxBuyukluk') => {
    const raw = filters[key];
    if (raw === '' || raw == null) {
      // Boş bırakılırsa filtre uygulanmaz, state'i boş bırak
      return;
    }
    const clamped = clampValue(raw, 0, 10);
    setFilters({
      ...filters,
      [key]: clamped,
    });
  };

  const handleYearBlur = (key: 'minYil' | 'maxYil') => {
    const raw = filters[key];
    if (raw === '' || raw == null) {
      return;
    }
    const clamped = clampValue(raw, 2000, 2025);
    setFilters({
      ...filters,
      [key]: clamped,
    });
  };

  const handleLayerToggle = (layer: keyof LayerVisibility) => {
    setLayerVisibility({
      ...layerVisibility,
      [layer]: !layerVisibility[layer],
    });
  };

  return (
    <form className="flex h-full max-h-full flex-col gap-4 overflow-y-auto rounded-xl border border-slate-700 bg-slate-800/80 p-5 text-slate-200 shadow-xl backdrop-blur-md">
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-orange-500/20 text-orange-400">
          ⚡
        </div>
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Kontrol Paneli</p>
          <h2 className="text-lg font-semibold text-white">Filtreler</h2>
        </div>
      </div>

      <div className="space-y-4">
        <div className="rounded-lg border border-slate-700/80 bg-slate-900/60 p-4">
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wide text-slate-400">
            <span>Büyüklük</span>
            <span className="text-orange-400">
              {filters.minBuyukluk || '0.0'} - {filters.maxBuyukluk || '10.0'}
            </span>
          </div>
          <div className="mt-3 space-y-3">
            <div className="grid grid-cols-[1fr_auto] items-center gap-3">
              <div>
                <label htmlFor="minBuyukluk" className="text-xs text-slate-400">Min</label>
                <input
                  type="range"
                  id="minBuyukluk"
                  name="minBuyukluk"
                  min="0"
                  max="10"
                  step="0.1"
                  value={filters.minBuyukluk}
                  onChange={handleChange}
                  className="mt-1 w-full accent-orange-500 [--tw-range-thumb-size:14px] [--tw-range-track-height:6px]"
                />
              </div>
              <input
                type="number"
                step="0.1"
                value={filters.minBuyukluk ?? ''}
                onChange={(e) => handleNumberChange('minBuyukluk', e.target.value)}
                onBlur={() => handleMagnitudeBlur('minBuyukluk')}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.currentTarget.blur();
                  }
                }}
                className="mt-6 w-20 rounded-md border border-slate-700 bg-slate-800 px-2 py-1 text-sm text-white outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-500/40"
              />
            </div>
            <div className="grid grid-cols-[1fr_auto] items-center gap-3">
              <div>
                <label htmlFor="maxBuyukluk" className="text-xs text-slate-400">Max</label>
                <input
                  type="range"
                  id="maxBuyukluk"
                  name="maxBuyukluk"
                  min="0"
                  max="10"
                  step="0.1"
                  value={filters.maxBuyukluk || '10'}
                  onChange={handleChange}
                  className="mt-1 w-full accent-orange-500 [--tw-range-thumb-size:14px] [--tw-range-track-height:6px]"
                />
              </div>
              <input
                type="number"
                step="0.1"
                value={filters.maxBuyukluk ?? ''}
                onChange={(e) => handleNumberChange('maxBuyukluk', e.target.value)}
                onBlur={() => handleMagnitudeBlur('maxBuyukluk')}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.currentTarget.blur();
                  }
                }}
                className="mt-6 w-20 rounded-md border border-slate-700 bg-slate-800 px-2 py-1 text-sm text-white outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-500/40"
              />
            </div>
          </div>
        </div>

        <div className="rounded-lg border border-slate-700/80 bg-slate-900/60 p-4">
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wide text-slate-400">
            <span>Tarih (Yıl)</span>
            <span className="text-orange-400">
              {filters.minYil || '2000'} - {filters.maxYil || '2025'}
            </span>
          </div>
          <div className="mt-3 space-y-3">
            <div className="grid grid-cols-[1fr_auto] items-center gap-3">
              <div>
                <label htmlFor="minYil" className="text-xs text-slate-400">Başlangıç</label>
                <input
                  type="range"
                  id="minYil"
                  name="minYil"
                  min="2000"
                  max="2025"
                  value={filters.minYil || '2000'}
                  onChange={handleChange}
                  className="mt-1 w-full accent-orange-500 [--tw-range-thumb-size:14px] [--tw-range-track-height:6px]"
                />
              </div>
              <input
                type="number"
                value={filters.minYil ?? ''}
                onChange={(e) => handleNumberChange('minYil', e.target.value)}
                onBlur={() => handleYearBlur('minYil')}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.currentTarget.blur();
                  }
                }}
                className="mt-6 w-24 rounded-md border border-slate-700 bg-slate-800 px-2 py-1 text-sm text-white outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-500/40"
              />
            </div>
            <div className="grid grid-cols-[1fr_auto] items-center gap-3">
              <div>
                <label htmlFor="maxYil" className="text-xs text-slate-400">Bitiş</label>
                <input
                  type="range"
                  id="maxYil"
                  name="maxYil"
                  min="2000"
                  max="2025"
                  value={filters.maxYil || '2025'}
                  onChange={handleChange}
                  className="mt-1 w-full accent-orange-500 [--tw-range-thumb-size:14px] [--tw-range-track-height:6px]"
                />
              </div>
              <input
                type="number"
                value={filters.maxYil ?? ''}
                onChange={(e) => handleNumberChange('maxYil', e.target.value)}
                onBlur={() => handleYearBlur('maxYil')}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.currentTarget.blur();
                  }
                }}
                className="mt-6 w-24 rounded-md border border-slate-700 bg-slate-800 px-2 py-1 text-sm text-white outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-500/40"
              />
            </div>
          </div>
        </div>

        <div className="rounded-lg border border-slate-700/80 bg-slate-900/60 p-4">
          <label htmlFor="sehir" className="text-xs font-semibold uppercase tracking-wide text-slate-400">Şehir</label>
          <select
            id="sehir"
            name="sehir"
            value={filters.sehir}
            onChange={handleChange}
            className="relative z-30 mt-2 w-full rounded-lg border border-slate-700 bg-slate-900/90 px-3 py-2 text-sm text-white outline-none transition focus:border-orange-500 focus:ring-2 focus:ring-orange-500/40"
          >
            <option value="Tümü">Tüm Türkiye</option>
            {sehirListesi.map(s => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Layer Visibility Kontrolleri */}
      <div className="mt-auto grid grid-cols-1 gap-3">
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Katmanlar</p>

        <button
          type="button"
          role="switch"
          aria-checked={layerVisibility.showEarthquakes}
          onClick={() => handleLayerToggle('showEarthquakes')}
          className={`flex items-center justify-between rounded-lg border px-3 py-3 text-left shadow-sm transition ${
            layerVisibility.showEarthquakes 
              ? 'border-orange-500/60 bg-orange-500/10' 
              : 'border-slate-700 bg-slate-900/60'
          }`}
        >
          <div>
            <p className="text-sm font-semibold text-white">Depremler</p>
            <p className="text-xs text-slate-400">Deprem noktalarını göster</p>
          </div>
          <span
            className={`relative inline-flex h-6 w-11 items-center rounded-full transition ${
              layerVisibility.showEarthquakes ? 'bg-orange-500' : 'bg-slate-600'
            }`}
          >
            <span
              className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition ${
                layerVisibility.showEarthquakes ? 'translate-x-5' : 'translate-x-1'
              }`}
            />
          </span>
        </button>

        <button
          type="button"
          role="switch"
          aria-checked={layerVisibility.showFaultLines}
          onClick={() => handleLayerToggle('showFaultLines')}
          className={`flex items-center justify-between rounded-lg border px-3 py-3 text-left shadow-sm transition ${
            layerVisibility.showFaultLines 
              ? 'border-orange-500/60 bg-orange-500/10' 
              : 'border-slate-700 bg-slate-900/60'
          }`}
        >
          <div>
            <p className="text-sm font-semibold text-white">Fay Hatları</p>
            <p className="text-xs text-slate-400">Fay hattı katmanını göster</p>
          </div>
          <span
            className={`relative inline-flex h-6 w-11 items-center rounded-full transition ${
              layerVisibility.showFaultLines ? 'bg-orange-500' : 'bg-slate-600'
            }`}
          >
            <span
              className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition ${
                layerVisibility.showFaultLines ? 'translate-x-5' : 'translate-x-1'
              }`}
            />
          </span>
        </button>

        <button
          type="button"
          role="switch"
          aria-checked={layerVisibility.showHeatmap}
          onClick={() => handleLayerToggle('showHeatmap')}
          className={`flex items-center justify-between rounded-lg border px-3 py-3 text-left shadow-sm transition ${
            layerVisibility.showHeatmap 
              ? 'border-orange-500/60 bg-orange-500/10' 
              : 'border-slate-700 bg-slate-900/60'
          }`}
        >
          <div>
            <p className="text-sm font-semibold text-white">Isı Haritası</p>
            <p className="text-xs text-slate-400">Deprem yoğunluğu ısı haritası</p>
          </div>
          <span
            className={`relative inline-flex h-6 w-11 items-center rounded-full transition ${
              layerVisibility.showHeatmap ? 'bg-orange-500' : 'bg-slate-600'
            }`}
          >
            <span
              className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition ${
                layerVisibility.showHeatmap ? 'translate-x-5' : 'translate-x-1'
              }`}
            />
          </span>
        </button>
      </div>

      {/* Risk Analysis Button */}
      <div className="mt-4">
        <button
          type="button"
          onClick={onRiskAnalysisClick}
          className={`w-full rounded-lg border px-4 py-3 text-sm font-semibold text-white shadow-sm transition ${
            isAuthenticated
              ? 'border-orange-500/60 bg-orange-500/20 hover:bg-orange-500/30 hover:border-orange-500/80'
              : 'border-slate-700 bg-slate-900/60 text-slate-400 cursor-not-allowed'
          }`}
          disabled={!isAuthenticated}
          title={!isAuthenticated ? 'Risk analizi için giriş yapmalısınız' : 'Haritada bir konum seçerek en yakın fay hattına olan mesafeyi öğrenin'}
        >
          <div className="flex items-center justify-center gap-2">
            <span>📍</span>
            <span>Risk Analizi Yap</span>
          </div>
          {!isAuthenticated && (
            <p className="mt-1 text-xs font-normal text-slate-500">
              Giriş yapmalısınız
            </p>
          )}
        </button>
      </div>
    </form>
  );
}