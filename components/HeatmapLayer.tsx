// Dosya: components/HeatmapLayer.tsx
'use client';

import { useEffect, useRef } from 'react';
import { useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet.heat';

// Type definitions for leaflet.heat (if not available)
declare module 'leaflet' {
  namespace heatLayer {
    function heat(latlngs: [number, number, number][], options?: any): any;
  }
}

type Deprem = {
  id: string;
  enlem: number;
  boylam: number;
  buyukluk: number;
  derinlik: number;
  tarih: string;
};

type HeatmapLayerProps = {
  depremler: Deprem[];
  visible: boolean;
};

export default function HeatmapLayer({ depremler, visible }: HeatmapLayerProps) {
  const map = useMap();
  const heatLayerRef = useRef<L.Layer | null>(null);

  useEffect(() => {
    if (!visible || depremler.length === 0) {
      // Remove heat layer if not visible or no data
      if (heatLayerRef.current) {
        map.removeLayer(heatLayerRef.current);
        heatLayerRef.current = null;
      }
      return;
    }

    // Convert earthquake data to [lat, lng, intensity] format
    // Use magnitude (buyukluk) as intensity
    const heatPoints: [number, number, number][] = depremler
      .filter((deprem) => {
        // Validate coordinates
        return (
          typeof deprem.enlem === 'number' &&
          typeof deprem.boylam === 'number' &&
          !isNaN(deprem.enlem) &&
          !isNaN(deprem.boylam) &&
          deprem.enlem >= -90 &&
          deprem.enlem <= 90 &&
          deprem.boylam >= -180 &&
          deprem.boylam <= 180 &&
          typeof deprem.buyukluk === 'number' &&
          !isNaN(deprem.buyukluk) &&
          deprem.buyukluk > 0
        );
      })
      .map((deprem) => [
        deprem.enlem,
        deprem.boylam,
        deprem.buyukluk, // Intensity based on magnitude
      ]);

    if (heatPoints.length === 0) {
      return;
    }

    // Remove existing heat layer if it exists
    if (heatLayerRef.current) {
      map.removeLayer(heatLayerRef.current);
      heatLayerRef.current = null;
    }

    // Create heat layer using leaflet.heat
    // @ts-ignore - leaflet.heat doesn't have proper TypeScript definitions
    const heatLayer = (L as any).heatLayer(heatPoints, {
      radius: 25, // Radius of each "point" in pixels
      blur: 15, // Blur factor - higher means smoother gradients
      maxZoom: 18, // Maximum zoom level to render at
      gradient: {
        0.0: 'blue',
        0.2: 'cyan',
        0.4: 'lime',
        0.6: 'yellow',
        0.8: 'orange',
        1.0: 'red',
      }, // Color gradient from low to high intensity
      max: 10, // Maximum value for intensity normalization
      minOpacity: 0.05, // Minimum opacity for the heatmap
    });

    // Add heat layer to map
    heatLayer.addTo(map);
    heatLayerRef.current = heatLayer;

    // Cleanup function
    return () => {
      if (heatLayerRef.current) {
        map.removeLayer(heatLayerRef.current);
        heatLayerRef.current = null;
      }
    };
  }, [depremler, visible, map]);

  return null;
}
