// Dosya: src/components/Map.tsx
'use client'; 

import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import 'leaflet/dist/leaflet.css'; 
import L from 'leaflet'; 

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


// Tip tanımı: 'depremler' prop'unun nasıl görüneceğini belirtir
type Deprem = {
  id: string;
  enlem: number;
  boylam: number;
  buyukluk: number;
  derinlik: number;
  tarih: string;
};

// Bu bileşenin alacağı prop'ları tanımla
type MapProps = {
  depremler: Deprem[];
};

export default function Map({ depremler }: MapProps) {
  return (
    <MapContainer 
      center={[39.0, 35.0]} // Türkiye'ye ortala
      zoom={6} 
      style={{ height: '80vh', width: '100%' }} // Yüksekliği ayarla
    >
      <TileLayer
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
      />
      
      {depremler.map((deprem, index) => (
        // Bazı kayıtlar aynı id ile gelebileceği için index ile kombinleyip benzersiz key üretiyoruz
        <Marker key={`${deprem.id}-${index}`} position={[deprem.enlem, deprem.boylam]}>
          <Popup>
            <b>Büyüklük: {deprem.buyukluk}</b><br />
            Derinlik: {deprem.derinlik} km<br />
            Tarih: {new Date(deprem.tarih).toLocaleString('tr-TR')}
          </Popup>
        </Marker>
      ))}
    </MapContainer>
  );
}