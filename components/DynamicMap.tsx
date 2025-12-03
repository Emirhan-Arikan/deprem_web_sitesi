// Dosya: src/components/DynamicMap.tsx

import dynamic from 'next/dynamic';

// 'Map' bileşenini dinamik olarak import et ve SSR'ı (Server Side Rendering) kapat
const DynamicMap = dynamic(() => import('./Map'), {
  ssr: false, // Burası çok önemli!
  loading: () => <p style={{height: '80vh', textAlign: 'center', paddingTop: '20%'}}>Harita Yükleniyor...</p>
});

export default DynamicMap;