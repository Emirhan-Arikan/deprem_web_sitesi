// Dosya: src/app/page.tsx
'use client'; // Ana sayfa artık interaktif (filtreler) olduğu için client bileşeni olmalı

import { useState, useEffect } from 'react';
import FilterForm from '@/components/FilterForm';   // '@/' işareti 'src' klasörüne karşılık gelir
import DynamicMap from '@/components/DynamicMap';

// API'den dönecek deprem verisinin tipi
type Deprem = {
  id: string;
  enlem: number;
  boylam: number;
  buyukluk: number;
  derinlik: number;
  tarih: string;
};

export default function Home() {
  
  // 1. Durum (State) Tanımlamaları
  const [filters, setFilters] = useState({
    minBuyukluk: '4.0',
    yil: 'Tümü',
    sehir: 'Tümü',
  });
  const [depremler, setDepremler] = useState<Deprem[]>([]);
  const [sehirListesi, setSehirListesi] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // 2. Şehir Listesini Çek (Sadece 1 kez sayfa yüklenince)
  useEffect(() => {
    const fetchSehirler = async () => {
      try {
        const response = await fetch('/api/sehirler');
        const data: string[] = await response.json();
        setSehirListesi(data);
      } catch (error) {
        console.error("Şehir listesi çekilemedi:", error);
      }
    };
    fetchSehirler();
  }, []); // [] -> "sadece bir kez çalış"

  // 3. Deprem Verisini Çek (Filtreler her değiştiğinde)
  useEffect(() => {
    setIsLoading(true); // Yükleme animasyonunu başlat
    
    // Filtreleri URL parametresine çevir (örn: ?minBuyukluk=4.0&yil=2024)
    const params = new URLSearchParams();
    params.append('minBuyukluk', filters.minBuyukluk);
    
    if (filters.yil !== 'Tümü') {
      params.append('yil', filters.yil);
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

  // 4. Arayüzü Çiz
  return (
    <main className="min-h-screen bg-gray-800 text-white p-4">
      <h1 className="text-3xl font-bold text-center mb-4">
        Türkiye Deprem Filtreleme Haritası
      </h1>
      
      {/* Filtre Formu */}
      <FilterForm 
        filters={filters} 
        setFilters={setFilters} 
        sehirListesi={sehirListesi} 
      />
      
      {/* Harita (Yükleniyor durumu ile) */}
      <div className="w-full rounded-lg shadow-lg overflow-hidden">
        {isLoading && (
          <div style={{height: '80vh', display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
            <p>Depremler Yükleniyor...</p>
          </div>
        )}
        {!isLoading && (
          <DynamicMap depremler={depremler} />
        )}
      </div>
    </main>
  );
}