// Dosya: src/components/Map.tsx
'use client'; 

import { MapContainer, TileLayer, Popup, useMap, ScaleControl, CircleMarker } from 'react-leaflet';
import { useEffect, useState, useMemo } from 'react';
import 'leaflet/dist/leaflet.css'; 
import L from 'leaflet';
import type { GeoJSON } from 'geojson';
import HeatmapLayer from './HeatmapLayer'; 

// --- YENİ ÇÖZÜM (CDN KULLANIMI) ---
// İkonları 'import' etmek yerine, internetteki genel (public)
// linklerini doğrudan L.Icon.Default'a atıyoruz.
// Bu, Next.js'in dosya bulma (bundling) sorununu %100 çözer.

// leaflet.css dosyasının içinde tanımlı olan varsayılan yolu sıfırlıyoruz
delete (L.Icon.Default.prototype as any)._getIconUrl;

L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});
// --- YENİ ÇÖZÜM SONU ---


// Tip tanımları
type Deprem = {
  id: string;
  enlem: number;
  boylam: number;
  buyukluk: number;
  derinlik: number;
  tarih: string;
};

type FayHattiGeoJSON = GeoJSON.FeatureCollection<GeoJSON.MultiLineString, {
  id: number;
  name: string;
  type: string | null;
}>;

type MapProps = {
  depremler: Deprem[];
  showEarthquakes?: boolean;
  showFaultLines?: boolean;
  showHeatmap?: boolean;
  isRiskAnalysisMode?: boolean;
  onMapClickForRiskAnalysis?: (lat: number, lng: number) => void;
};

// Renk paleti: Type / slip_type'a göre neon tonları (dark theme + heat-line hissi)
function getFaultLineColor(type: string | null | undefined): string {
  if (!type) return '#f59e0b'; // Amber - bilinmeyen

  const typeLower = type.toLowerCase();

  // Strike-slip / Doğrultu atımlı -> neon pembe / magenta
  if (
    typeLower.includes('strike-slip') ||
    typeLower.includes('doğrultu') ||
    typeLower.includes('dogrultu')
  ) {
    return '#d946ef';
  }

  // Thrust / Reverse / Bindirme -> parlak camgöbeği / elektrik mavisi
  if (
    typeLower.includes('thrust') ||
    typeLower.includes('reverse') ||
    typeLower.includes('bindirme')
  ) {
    return '#06b6d4';
  }

  // Normal / diğer -> parlak turuncu / amber
  return '#f59e0b';
}

// Ana / ikincil fay için taban kalınlık
function getBaseFaultWeight(type: string | null | undefined): number {
  if (!type) return 3;
  const t = type.toLowerCase();
  // Strike-slip ve thrust ana fay gibi davransın
  if (
    t.includes('strike-slip') ||
    t.includes('doğrultu') ||
    t.includes('dogrultu') ||
    t.includes('thrust') ||
    t.includes('reverse') ||
    t.includes('bindirme')
  ) {
    return 4.5; // Ana fay: 4–5px
  }
  return 2.5; // İkincil fay: 2–3px
}

// Catmull–Rom spline ile koordinatları yumuşat
function smoothLineCoords(coords: number[][], segmentsPerSpan = 8): number[][] {
  if (coords.length <= 2) return coords;

  const result: number[][] = [];

  const interpolate = (p0: number[], p1: number[], p2: number[], p3: number[], t: number) => {
    const t2 = t * t;
    const t3 = t2 * t;
    const x =
      0.5 *
      ((2 * p1[0]) +
        (-p0[0] + p2[0]) * t +
        (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 +
        (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3);
    const y =
      0.5 *
      ((2 * p1[1]) +
        (-p0[1] + p2[1]) * t +
        (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 +
        (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3);
    return [x, y];
  };

  for (let i = 0; i < coords.length - 1; i++) {
    const p0 = coords[i - 1] || coords[i];
    const p1 = coords[i];
    const p2 = coords[i + 1];
    const p3 = coords[i + 2] || coords[i + 1];

    for (let j = 0; j < segmentsPerSpan; j++) {
      const t = j / segmentsPerSpan;
      result.push(interpolate(p0, p1, p2, p3, t));
    }
  }

  // Son noktayı da ekle
  result.push(coords[coords.length - 1]);
  return result;
}

// MultiLineString GeoJSON'u komple yumuşat
function smoothFayGeoJson(geoJson: FayHattiGeoJSON): FayHattiGeoJSON {
  return {
    ...geoJson,
    features: geoJson.features.map((feature) => {
      if (feature.geometry.type !== 'MultiLineString') return feature;
      const coords = feature.geometry.coordinates;
      const smoothed = coords.map((line) => smoothLineCoords(line, 10));
      return {
        ...feature,
        geometry: {
          ...feature.geometry,
          coordinates: smoothed,
        },
      };
    }),
  };
}

// Harita SVG'sine tek seferlik gradient + glow tanımı ekle
function ensureFaultLineDefs(map: L.Map) {
  const pane = map.getPanes().overlayPane;
  if (!pane) return;

  const svg = pane.querySelector('svg');
  if (!svg) return;

  if (svg.querySelector('#fault-heat-gradient')) {
    return;
  }

  const svgns = 'http://www.w3.org/2000/svg';
  const defs = document.createElementNS(svgns, 'defs');

  const gradient = document.createElementNS(svgns, 'linearGradient');
  gradient.setAttribute('id', 'fault-heat-gradient');
  gradient.setAttribute('x1', '0%');
  gradient.setAttribute('y1', '0%');
  gradient.setAttribute('x2', '100%');
  gradient.setAttribute('y2', '0%');

  const stop1 = document.createElementNS(svgns, 'stop');
  stop1.setAttribute('offset', '0%');
  stop1.setAttribute('stop-color', '#ef4444'); // kırmızı

  const stop2 = document.createElementNS(svgns, 'stop');
  stop2.setAttribute('offset', '50%');
  stop2.setAttribute('stop-color', '#f97316'); // turuncu

  const stop3 = document.createElementNS(svgns, 'stop');
  stop3.setAttribute('offset', '100%');
  stop3.setAttribute('stop-color', '#facc15'); // sarı

  gradient.appendChild(stop1);
  gradient.appendChild(stop2);
  gradient.appendChild(stop3);

  defs.appendChild(gradient);
  svg.prepend(defs);
}

// Map click handler component for risk analysis
function MapClickHandler({
  isActive,
  onMapClick,
}: {
  isActive: boolean;
  onMapClick: (lat: number, lng: number) => void;
}) {
  const map = useMap();

  useEffect(() => {
    if (!isActive) {
      // Reset cursor style when not in risk analysis mode
      const mapContainer = map.getContainer();
      if (mapContainer) {
        mapContainer.style.cursor = '';
      }
      return;
    }

    // Set crosshair cursor when in risk analysis mode
    const mapContainer = map.getContainer();
    if (mapContainer) {
      mapContainer.style.cursor = 'crosshair';
    }

    // Handle map click
    const handleClick = (e: L.LeafletMouseEvent) => {
      const { lat, lng } = e.latlng;
      onMapClick(lat, lng);
    };

    map.on('click', handleClick);

    return () => {
      map.off('click', handleClick);
      // Reset cursor on cleanup
      if (mapContainer) {
        mapContainer.style.cursor = '';
      }
    };
  }, [map, isActive, onMapClick]);

  return null;
}

// Fay hatlarını render eden component
function FaultLinesLayer({ 
  geoJson, 
  visible 
}: { 
  geoJson: FayHattiGeoJSON | null; 
  visible: boolean;
}) {
  const map = useMap();

  useEffect(() => {
    let geoJsonLayer: L.GeoJSON | null = null;

    if (geoJson && visible && geoJson.features.length > 0) {
      const smoothedGeoJson = smoothFayGeoJson(geoJson);
      // SVG gradient & glow tanımlarını ekle
      ensureFaultLineDefs(map);

      // Özel pane oluştur (deprem markerlarından daha alt katmanda)
      // Pane'i sadece bir kez oluştur, yoksa oluştur
      let faultLinesPane = map.getPane('faultLinesPane');
      if (!faultLinesPane) {
        faultLinesPane = map.createPane('faultLinesPane');
        if (faultLinesPane) {
          // Deprem noktalarının üzerinde net görünmesi için yüksek z-index
          faultLinesPane.style.zIndex = '650';
        }
      }

      const computeStyle = (feature: any, zoom: number): L.PathOptions => {
        const type = feature?.properties?.type as string | null | undefined;
        const baseWeight = getBaseFaultWeight(type);
        // Zoom'a göre kalınlığı ölçekle (6–10 arası tipik)
        const z = Math.max(4, Math.min(zoom, 12));
        const zoomFactor = 0.6 + ((z - 6) / 6) * 0.8; // zoom artınca kalınlaşıyor
        const weight = baseWeight * zoomFactor;

        return {
          color: getFaultLineColor(type),
          weight,
          opacity: 0.9,
          fillOpacity: 0,
          className: 'fault-line-glow',
        };
      };

      // GeoJSON layer oluştur
      // NOT: L.geoJSON otomatik olarak GeoJSON formatını (lon, lat) Leaflet formatına (lat, lon) çevirir
      // PostGIS'den gelen veri SRID 4326 (WGS84) olmalı ve doğru formatta olmalı
      geoJsonLayer = L.geoJSON(smoothedGeoJson as any, {
        pane: 'faultLinesPane',
        style: (feature) => computeStyle(feature, map.getZoom()),
        onEachFeature: (feature, layer) => {
          const name = feature.properties?.name || 'İsimsiz Fay Hattı';
          const type = feature.properties?.type || 'Bilinmiyor';
          
          // Popup içeriği
          const popupContent = `
            <div style="font-family: Arial, sans-serif;">
              <b style="font-size: 14px;">${name}</b><br/>
              <span style="color: #666; font-size: 12px;">Tip: ${type}</span>
            </div>
          `;
          
          layer.bindPopup(popupContent);
          
          // Hover efekti: mouseover ve mouseout event'leri
          layer.on({
            mouseover: (e) => {
              const layer = e.target;
              const type = feature.properties?.type;
              
              // Cursor'ı pointer yap
              if (layer._path) {
                (layer._path as HTMLElement).style.cursor = 'pointer';
              }
              
              const baseWeight = getBaseFaultWeight(type);
              layer.setStyle({
                weight: baseWeight * 1.8, // Hover'da daha kalın
                opacity: 1.0,
                color: getFaultLineColor(type),
              });
              
              // Popup'ı göster (opsiyonel - sadece hover'da)
              // layer.openPopup();
            },
            mouseout: (e) => {
              const layer = e.target;
              const type = feature.properties?.type;
              
              // Cursor'ı varsayılana döndür
              if (layer._path) {
                (layer._path as HTMLElement).style.cursor = '';
              }
              
              // Orijinal stile geri dön
              layer.setStyle(computeStyle(feature, map.getZoom()));
            },
          });
        },
      });

      // Haritaya ekle
      geoJsonLayer.addTo(map);

      // Zoom değişiminde kalınlığı yeniden hesapla
      const handleZoom = () => {
        if (!geoJsonLayer) return;
        const currentZoom = map.getZoom();
        geoJsonLayer.setStyle((feature: any) =>
          computeStyle(feature, currentZoom)
        );
      };

      map.on('zoomend', handleZoom);

      // Cleanup içinde listener'ı kaldır
      return () => {
        map.off('zoomend', handleZoom);
        if (geoJsonLayer) {
          map.removeLayer(geoJsonLayer);
        }
      };
    }

    // visible false veya veri yoksa sadece layer'ı temizle
    return () => {
      if (geoJsonLayer) {
        map.removeLayer(geoJsonLayer);
      }
    };
  }, [geoJson, visible, map]);

  return null;
}

export default function Map({ 
  depremler, 
  showEarthquakes = true, 
  showFaultLines = true,
  showHeatmap = false,
  isRiskAnalysisMode = false,
  onMapClickForRiskAnalysis
}: MapProps) {
  const [fayHatlari, setFayHatlari] = useState<FayHattiGeoJSON | null>(null);
  const [isLoadingFaultLines, setIsLoadingFaultLines] = useState(false);

  // DEBUG: Deprem verilerini logla (sadece development modunda)
  useEffect(() => {
    if (process.env.NODE_ENV === 'development') {
      console.log('Map Component - Deprem verileri:', {
        depremlerCount: depremler.length,
        showEarthquakes,
        firstDeprem: depremler[0] || null,
      });
    }
  }, [depremler, showEarthquakes]);

  // Fay hatlarını API'den çek
  useEffect(() => {
    const fetchFayHatlari = async () => {
      setIsLoadingFaultLines(true);
      try {
        const response = await fetch('/api/fay-hatlari');
        if (!response.ok) {
          throw new Error('Fay hatları API yanıtı başarısız');
        }
        const data: FayHattiGeoJSON = await response.json();
        setFayHatlari(data);
      } catch (error) {
        console.error("Fay hatları çekilemedi:", error);
        setFayHatlari(null);
      } finally {
        setIsLoadingFaultLines(false);
      }
    };

    fetchFayHatlari();
  }, []);

  // Geçerli deprem markerlarını filtrele (koordinatlar geçerli olmalı)
  const validDepremler = useMemo(() => {
    return depremler.filter(deprem => {
      const isValid = 
        typeof deprem.enlem === 'number' && 
        typeof deprem.boylam === 'number' &&
        !isNaN(deprem.enlem) && 
        !isNaN(deprem.boylam) &&
        deprem.enlem >= -90 && deprem.enlem <= 90 &&
        deprem.boylam >= -180 && deprem.boylam <= 180;
      
      if (!isValid && process.env.NODE_ENV === 'development') {
        console.warn('Geçersiz deprem koordinatları:', deprem);
      }
      
      return isValid;
    });
  }, [depremler]);

  // DEBUG: Geçerli deprem sayısını logla (sadece development modunda)
  useEffect(() => {
    if (process.env.NODE_ENV === 'development' && validDepremler.length !== depremler.length) {
      console.warn(`Geçersiz koordinatlar filtrelendi: ${depremler.length - validDepremler.length} kayıt`);
    }
  }, [validDepremler.length, depremler.length]);

  return (
    <MapContainer 
      center={[39.0, 35.0]} // Türkiye'ye ortala
      zoom={6}
      minZoom={6} // Minimum zoom seviyesi - kullanıcı daha fazla zoom out yapamaz
      maxZoom={18} // Maximum zoom seviyesi
      maxBounds={[[34.0, 25.0], [43.0, 46.0]]} // Türkiye sınırları: [GüneyBatı, KuzeyDoğu]
      maxBoundsViscosity={1.0} // Sert sınır - kullanıcı bu alanın dışına çıkamaz
      style={{ height: '100%', width: '100%' }} // Yüksekliği kapsayıcıdan al
    >
      <TileLayer
        url="https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png"
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
      />
      
      {/* Scale Control - Bottom Right */}
      <ScaleControl 
        position="bottomright" 
        metric={true} 
        imperial={false}
      />
      
      {/* Fay Hatları Layer - Bağımsız toggle */}
      <FaultLinesLayer geoJson={fayHatlari} visible={showFaultLines} />
      
      {/* Heatmap Layer */}
      <HeatmapLayer depremler={depremler} visible={showHeatmap} />
      
      {/* Map Click Handler for Risk Analysis */}
      {isRiskAnalysisMode && onMapClickForRiskAnalysis && (
        <MapClickHandler
          isActive={isRiskAnalysisMode}
          onMapClick={onMapClickForRiskAnalysis}
        />
      )}
      
      {/* Deprem Markerları - Bağımsız toggle, Üst katmanda render edilmeli */}
      {showEarthquakes && validDepremler.length > 0 && (
        <>
          {validDepremler.map((deprem, index) => {
            // DEBUG: İlk birkaç marker'ı logla (sadece development modunda)
            if (process.env.NODE_ENV === 'development' && index < 3) {
              console.log(`Rendering marker ${index}:`, {
                id: deprem.id,
                position: [deprem.enlem, deprem.boylam],
                buyukluk: deprem.buyukluk,
              });
            }
            
            const mag = deprem.buyukluk;
            let fillColor = '#10b981'; // default < 4
            let radius = 4;
            let className: string | undefined;

            if (mag < 4) {
              fillColor = '#10b981'; // yeşil/teal
              radius = 4;
            } else if (mag >= 4 && mag < 5.5) {
              fillColor = '#fbbf24'; // amber
              radius = 6;
            } else if (mag >= 5.5 && mag < 7) {
              fillColor = '#f97316'; // turuncu
              radius = 8;
            } else {
              fillColor = '#db2777'; // koyu pembe/kırmızı
              radius = 10;
              className = 'quake-marker-extreme';
            }

            return (
              <CircleMarker
                key={`${deprem.id}-${index}`} 
                center={[deprem.enlem, deprem.boylam]}
                radius={radius}
                pathOptions={{
                  color: '#ffffff', // stroke rengi - light base üzerinde kontrast
                  fillColor,
                  fillOpacity: 0.7,
                  weight: 1,
                }}
                className={className}
              >
                <Popup>
                  <b>Büyüklük: {deprem.buyukluk}</b><br />
                  Derinlik: {deprem.derinlik} km<br />
                  Tarih: {new Date(deprem.tarih).toLocaleString('tr-TR')}
                </Popup>
              </CircleMarker>
            );
          })}
        </>
      )}
      
      {/* DEBUG: Eğer showEarthquakes true ama marker yoksa uyarı göster (sadece development modunda) */}
      {process.env.NODE_ENV === 'development' && showEarthquakes && validDepremler.length === 0 && depremler.length > 0 && (
        <div style={{
          position: 'absolute',
          top: '10px',
          left: '50%',
          transform: 'translateX(-50%)',
          background: 'rgba(255, 0, 0, 0.8)',
          color: 'white',
          padding: '10px',
          borderRadius: '5px',
          zIndex: 10000,
          fontSize: '12px'
        }}>
          Uyarı: {depremler.length} deprem verisi var ama geçerli koordinat yok!
        </div>
      )}
    </MapContainer>
  );
}