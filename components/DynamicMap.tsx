// Dosya: src/components/DynamicMap.tsx

import dynamic from 'next/dynamic';
import type { ComponentProps } from 'react';

// 'Map' bileşenini dinamik olarak import et ve SSR'ı (Server Side Rendering) kapat
const MapComponent = dynamic(() => import('./Map'), {
  ssr: false, // Burası çok önemli!
  loading: () => <p style={{height: '80vh', textAlign: 'center', paddingTop: '20%'}}>Harita Yükleniyor...</p>
});

// Map component'inin prop tiplerini al
type MapProps = ComponentProps<typeof MapComponent>;

// Dynamic import ile prop'ları geçirebilmek için wrapper
const DynamicMap = (props: MapProps) => {
  return <MapComponent {...props} />;
};

export default DynamicMap;