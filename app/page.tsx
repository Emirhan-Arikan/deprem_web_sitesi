// Dosya: src/app/page.tsx
'use client'; // Ana sayfa artık interaktif (filtreler) olduğu için client bileşeni olmalı

import { useState, useEffect } from 'react';
import { useSession, signOut } from 'next-auth/react';
import Link from 'next/link';
import FilterForm from '@/components/FilterForm';   // '@/' işareti 'src' klasörüne karşılık gelir
import DynamicMap from '@/components/DynamicMap';
import AnalyticsDeck from '@/components/AnalyticsDeck';
import StatsPanel from '@/components/StatsPanel';
import { Activity, Map as MapIcon, Filter } from 'lucide-react';

// API'den dönecek deprem verisinin tipi
type Deprem = {
  id: string;
  enlem: number;
  boylam: number;
  buyukluk: number;
  derinlik: number;
  tarih: string;
};

type DashboardStats = {
  totalEarthquakes: number;
  maxMagnitude: number | null;
  riskiestCity: string | null;
  mostActiveFault: string | null;
  trendByYear: { year: number | string; count: number }[];
  magnitudeDistribution: { range: string; value: number }[];
  cityDistribution: { name: string; value: number }[];
};

export default function Home() {
  const { data: session, status } = useSession();
  
  // 1. Durum (State) Tanımlamaları
  const [filters, setFilters] = useState({
    minBuyukluk: '4.0',
    maxBuyukluk: '',
    minYil: '',
    maxYil: '',
    sehir: 'Tümü',
  });
  const [depremler, setDepremler] = useState<Deprem[]>([]);
  const [sehirListesi, setSehirListesi] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isCitiesLoading, setIsCitiesLoading] = useState(true);
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [isStatsLoading, setIsStatsLoading] = useState(true);
  const [layerVisibility, setLayerVisibility] = useState({
    showEarthquakes: true,
    showFaultLines: true,
    showHeatmap: false,
  });
  const [lastUpdatedAt, setLastUpdatedAt] = useState<Date | null>(null);
  const [isCronRefreshing, setIsCronRefreshing] = useState(false);
  const [isRiskAnalysisMode, setIsRiskAnalysisMode] = useState(false);
  const [riskAnalysisResult, setRiskAnalysisResult] = useState<{
    name: string;
    distance: number;
    type: string | null;
  } | null>(null);
  const [isRiskAnalysisLoading, setIsRiskAnalysisLoading] = useState(false);

  const totalDeprem = stats?.totalEarthquakes ?? depremler.length;
  const maxMagnitude =
    stats?.maxMagnitude ??
    (depremler.length
      ? depremler.reduce((max, d) => Math.max(max, d.buyukluk), 0)
      : 0);
  const highMagnitudeCount =
    depremler.filter((d) => d.buyukluk >= 6).length;
  const avgMagnitude =
    stats?.totalEarthquakes && stats.totalEarthquakes > 0 && stats.maxMagnitude != null
      ? undefined
      : depremler.length
      ? depremler.reduce((sum, d) => sum + d.buyukluk, 0) /
        depremler.length
      : 0;

  // 2. Şehir Listesini Çek (Sadece 1 kez sayfa yüklenince)
  useEffect(() => {
    const fetchSehirler = async () => {
      setIsCitiesLoading(true);
      try {
        const response = await fetch('/api/sehirler');
        const data: string[] = await response.json();
        setSehirListesi(Array.isArray(data) ? data : []);
      } catch (error) {
        console.error("Şehir listesi çekilemedi:", error);
        setSehirListesi([]);
      } finally {
        setIsCitiesLoading(false);
      }
    };
    fetchSehirler();
  }, []); // [] -> "sadece bir kez çalış"

  // 2b. Dashboard istatistiklerini çek
  useEffect(() => {
    const fetchStats = async () => {
      setIsStatsLoading(true);
      try {
        const res = await fetch('/api/dashboard/stats');
        if (!res.ok) {
          throw new Error('Stats API yanıtı başarısız');
        }
        const data: DashboardStats = await res.json();
        setStats(data);
      } catch (error) {
        console.error('Dashboard stats çekilemedi:', error);
        setStats(null);
      } finally {
        setIsStatsLoading(false);
      }
    };
    fetchStats();
  }, []);

  // 2c. Canlı veri için periyodik cron çağrısı (10 dakikada bir)
  useEffect(() => {
    let isCancelled = false;

    const hitCronEndpoint = async () => {
      try {
        setIsCronRefreshing(true);
        const res = await fetch('/api/cron/update-earthquakes', {
          method: 'GET',
          cache: 'no-store',
        });
        if (!res.ok) return;

        if (!isCancelled) {
          setLastUpdatedAt(new Date());
        }
      } catch (error) {
        console.error('Cron update-earthquakes çağrısı başarısız:', error);
      } finally {
        if (!isCancelled) {
          setIsCronRefreshing(false);
        }
      }
    };

    // Sayfa ilk yüklendiğinde bir kez çalıştır
    hitCronEndpoint();

    // 10 dakikada bir tekrar et
    const intervalId = setInterval(hitCronEndpoint, 600_000);

    return () => {
      isCancelled = true;
      clearInterval(intervalId);
    };
  }, []);

  // 3. Deprem Verisini Çek (Filtreler her değiştiğinde)
  useEffect(() => {
    setIsLoading(true); // Yükleme animasyonunu başlat
    
    // Filtreleri URL parametresine çevir
    const params = new URLSearchParams();
    if (filters.minBuyukluk) {
      params.append('minBuyukluk', filters.minBuyukluk);
    }
    if (filters.maxBuyukluk) {
      params.append('maxBuyukluk', filters.maxBuyukluk);
    }
    if (filters.minYil) {
      params.append('minYil', filters.minYil);
    }
    if (filters.maxYil) {
      params.append('maxYil', filters.maxYil);
    }
    if (filters.sehir !== 'Tümü') {
      params.append('sehir', filters.sehir);
    }
    
    const queryString = params.toString();

    const fetchDepremler = async () => {
      try {
        const response = await fetch(`/api/depremler/filtrele?${queryString}`);
        if (!response.ok) {
          throw new Error('API yanıtı başarısız');
        }
        const data: Deprem[] = await response.json();
        setDepremler(data);
      } catch (error) {
        console.error("Deprem verisi çekilemedi:", error);
        setDepremler([]); // Hata olursa haritayı boşalt
      } finally {
        setIsLoading(false); // Yükleme bitti
      }
    };

    fetchDepremler();
  }, [filters]); // [filters] -> "filters state'i her değiştiğinde bu fonksiyonu tekrar çalıştır"

  // Risk Analysis Handler
  const handleRiskAnalysisClick = () => {
    if (!session) {
      alert('Risk analizi yapmak için giriş yapmalısınız. Lütfen giriş yapın.');
      return;
    }
    setIsRiskAnalysisMode(true);
  };

  const handleMapClickForRiskAnalysis = async (lat: number, lng: number) => {
    if (!session) {
      setIsRiskAnalysisMode(false);
      return;
    }

    setIsRiskAnalysisLoading(true);
    try {
      const response = await fetch('/api/analysis/fault-distance', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ lat, lng }),
      });

      if (!response.ok) {
        if (response.status === 401) {
          alert('Oturum süreniz dolmuş. Lütfen tekrar giriş yapın.');
          setIsRiskAnalysisMode(false);
          return;
        }
        const errorData = await response.json();
        throw new Error(errorData.error || 'API yanıtı başarısız');
      }

      const data = await response.json();
      setRiskAnalysisResult(data);
      setIsRiskAnalysisMode(false); // Exit risk analysis mode after getting result
    } catch (error) {
      console.error('Risk analizi hatası:', error);
      alert(`Risk analizi yapılamadı: ${(error as Error).message}`);
      setIsRiskAnalysisMode(false);
    } finally {
      setIsRiskAnalysisLoading(false);
    }
  };

  const closeRiskAnalysisModal = () => {
    setRiskAnalysisResult(null);
    setIsRiskAnalysisMode(false);
  };

  // 4. Arayüzü Çiz
  return (
    <main className="h-screen overflow-hidden bg-slate-950 text-slate-200">
      <div className="grid h-full grid-rows-[auto_minmax(0,1fr)_260px] grid-cols-[280px_minmax(0,1fr)340px] gap-4 p-4">
        {/* Header */}
        <header className="col-span-3 flex items-center justify-between rounded-xl border border-slate-800 bg-slate-900/80 px-4 py-3 shadow-lg backdrop-blur-md">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-orange-500/20 text-orange-400">
              <MapIcon className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Earthquake Command</p>
              <h1 className="text-xl font-semibold text-white">Türkiye Deprem ve Fay Haritası</h1>
            </div>
            <div className="ml-6 flex gap-2">
              <span className="flex items-center gap-1 rounded-full bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-300">
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
                </span>
                Canlı
              </span>
              {lastUpdatedAt && (
                <span className="rounded-full bg-slate-800 px-3 py-1 text-[11px] font-medium text-slate-300">
                  Son güncelleme:{' '}
                  {lastUpdatedAt.toLocaleTimeString('tr-TR', {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                  {isCronRefreshing ? ' (güncelleniyor...)' : ''}
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 rounded-lg border border-slate-800 bg-slate-900/70 px-3 py-2 text-sm text-slate-200">
              <Activity className="h-4 w-4 text-orange-400" />
              <span>{totalDeprem.toLocaleString('tr-TR')} kayıt</span>
            </div>
            {status === 'loading' ? (
              <span className="text-sm text-slate-400">Yükleniyor...</span>
            ) : session ? (
              <div className="flex items-center gap-2 rounded-full border border-slate-800 bg-slate-900/70 px-3 py-1">
                <span className="text-sm text-slate-200">
                  {session.user?.name || session.user?.email}
                </span>
                <button
                  onClick={() => signOut({ callbackUrl: '/' })}
                  className="rounded-full bg-orange-500 px-3 py-1 text-xs font-semibold text-white transition hover:bg-orange-600"
                >
                  Çıkış
                </button>
              </div>
            ) : (
              <div className="flex gap-2">
                <Link
                  href="/login"
                  className="rounded-full border border-orange-500/50 bg-orange-500/20 px-3 py-1 text-xs font-semibold text-orange-200 transition hover:bg-orange-500/30"
                >
                  Giriş
                </Link>
                <Link
                  href="/register"
                  className="rounded-full border border-slate-700 bg-slate-800 px-3 py-1 text-xs font-semibold text-white transition hover:border-orange-500/50 hover:bg-orange-500/10"
                >
                  Kayıt
                </Link>
              </div>
            )}
          </div>
        </header>

        {/* Sidebar Filters */}
        <aside className="row-span-1 row-start-2 col-start-1 h-full overflow-hidden">
          <FilterForm 
            filters={filters} 
            setFilters={setFilters} 
            sehirListesi={sehirListesi}
            layerVisibility={layerVisibility}
            setLayerVisibility={setLayerVisibility}
            onRiskAnalysisClick={handleRiskAnalysisClick}
            isAuthenticated={!!session}
          />
          {isCitiesLoading && (
            <div className="mt-2 rounded-lg border border-slate-800 bg-slate-900/80 px-3 py-2 text-xs text-slate-400">
              Şehirler yükleniyor...
            </div>
          )}
        </aside>

        {/* Map Widget */}
        <section className="row-start-2 col-start-2 h-full rounded-2xl border border-slate-800 bg-slate-900/70 shadow-xl backdrop-blur-md">
          <div className="flex items-center justify-between px-4 py-3">
            <div className="flex items-center gap-2 text-slate-300">
              <Filter className="h-4 w-4 text-orange-400" />
              <span className="text-sm font-semibold">Harita</span>
              <span className="rounded-full bg-slate-800 px-2 py-1 text-[11px] text-orange-300">Leaflet</span>
            </div>
            <div className="flex gap-2 text-[11px] text-slate-400">
              <span>Deprem: {layerVisibility.showEarthquakes ? 'Açık' : 'Kapalı'}</span>
              <span>|</span>
              <span>Fay: {layerVisibility.showFaultLines ? 'Açık' : 'Kapalı'}</span>
              <span>|</span>
              <span>Isı: {layerVisibility.showHeatmap ? 'Açık' : 'Kapalı'}</span>
              {isRiskAnalysisMode && (
                <>
                  <span>|</span>
                  <span className="text-orange-400 animate-pulse">Risk Modu Aktif</span>
                </>
              )}
            </div>
          </div>
          <div className="h-[calc(100%-52px)] overflow-hidden rounded-b-2xl">
            {isLoading ? (
              <div className="flex h-full w-full items-center justify-center bg-slate-900/70">
                <div className="rounded-2xl border border-slate-800 bg-slate-900/80 px-6 py-4 text-sm font-medium text-slate-400 shadow-lg backdrop-blur">
                  Depremler yükleniyor...
                </div>
              </div>
            ) : (
              <DynamicMap 
                depremler={depremler}
                showEarthquakes={layerVisibility.showEarthquakes}
                showFaultLines={layerVisibility.showFaultLines}
                showHeatmap={layerVisibility.showHeatmap}
                isRiskAnalysisMode={isRiskAnalysisMode}
                onMapClickForRiskAnalysis={handleMapClickForRiskAnalysis}
              />
            )}
          </div>
        </section>

        {/* Risk Analysis Modal */}
        {(riskAnalysisResult || isRiskAnalysisMode || isRiskAnalysisLoading) && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
            <div className="relative rounded-2xl border border-slate-700 bg-slate-900 p-6 shadow-2xl max-w-md w-full mx-4">
              {isRiskAnalysisLoading ? (
                <div className="text-center">
                  <div className="mb-4 inline-block h-8 w-8 animate-spin rounded-full border-4 border-orange-500 border-t-transparent"></div>
                  <p className="text-slate-300">Analiz yapılıyor...</p>
                </div>
              ) : isRiskAnalysisMode ? (
                <div className="text-center">
                  <p className="text-lg font-semibold text-white mb-2">Risk Analizi Modu</p>
                  <p className="text-slate-400 mb-4">Haritada bir konuma tıklayın</p>
                  <button
                    onClick={closeRiskAnalysisModal}
                    className="rounded-lg border border-slate-700 bg-slate-800 px-4 py-2 text-sm text-slate-300 hover:bg-slate-700 transition"
                  >
                    İptal
                  </button>
                </div>
              ) : riskAnalysisResult ? (
                <>
                  <button
                    onClick={closeRiskAnalysisModal}
                    className="absolute top-4 right-4 text-slate-400 hover:text-white transition"
                    aria-label="Kapat"
                  >
                    <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                  <div className="pr-8">
                    <h3 className="text-xl font-bold text-white mb-4">Risk Analizi Sonucu</h3>
                    <div className="space-y-3">
                      <div className="rounded-lg border border-slate-700 bg-slate-800/50 p-4">
                        <p className="text-xs font-semibold uppercase tracking-wide text-slate-400 mb-1">En Yakın Fay Hattı</p>
                        <p className="text-lg font-semibold text-orange-400">{riskAnalysisResult.name}</p>
                      </div>
                      <div className="rounded-lg border border-slate-700 bg-slate-800/50 p-4">
                        <p className="text-xs font-semibold uppercase tracking-wide text-slate-400 mb-1">Mesafe</p>
                        <p className="text-2xl font-bold text-white">
                          {riskAnalysisResult.distance.toLocaleString('tr-TR', { maximumFractionDigits: 2 })} m
                        </p>
                        <p className="text-sm text-slate-400 mt-1">
                          {(riskAnalysisResult.distance / 1000).toLocaleString('tr-TR', { maximumFractionDigits: 2 })} km
                        </p>
                      </div>
                      {riskAnalysisResult.type && (
                        <div className="rounded-lg border border-slate-700 bg-slate-800/50 p-4">
                          <p className="text-xs font-semibold uppercase tracking-wide text-slate-400 mb-1">Fay Tipi</p>
                          <p className="text-sm font-medium text-slate-300">{riskAnalysisResult.type}</p>
                        </div>
                      )}
                    </div>
                    <button
                      onClick={closeRiskAnalysisModal}
                      className="mt-6 w-full rounded-lg bg-orange-500 px-4 py-3 text-sm font-semibold text-white hover:bg-orange-600 transition"
                    >
                      Kapat
                    </button>
                  </div>
                </>
              ) : null}
            </div>
          </div>
        )}

        {/* Stats Panel */}
        <aside className="row-start-2 col-start-3 h-full">
          <StatsPanel 
            total={totalDeprem}
            maxMagnitude={maxMagnitude}
            riskyCity={stats?.riskiestCity ?? '—'}
          />
        </aside>

        {/* Analytics Deck */}
        <section className="col-span-3 row-start-3 rounded-xl border border-slate-800 bg-slate-900/80 p-4 shadow-xl backdrop-blur-md">
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2 text-slate-300">
              <Activity className="h-4 w-4 text-orange-400" />
              <span className="text-sm font-semibold">Analitik Görselleştirmeler</span>
            </div>
            <div className="flex gap-2 text-xs text-slate-400">
              <span>
                Ortalama:
                {depremler.length && avgMagnitude !== undefined
                  ? ` ${avgMagnitude.toFixed(1)}`
                  : ' —'}
              </span>
              <span className="text-orange-400">|</span>
              <span>6.0+ : {highMagnitudeCount}</span>
            </div>
          </div>
          <div className="h-full">
            <AnalyticsDeck
              trendByYear={stats?.trendByYear ?? []}
              cityDistribution={stats?.cityDistribution ?? []}
              magnitudeDistribution={stats?.magnitudeDistribution ?? []}
            />
          </div>
        </section>
      </div>
    </main>
  );
}