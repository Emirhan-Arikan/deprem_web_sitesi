// Dosya: src/components/FilterForm.tsx
'use client';

// Tip tanımları
type Filters = {
  minBuyukluk: string;
  yil: string;
  sehir: string;
};

type FilterFormProps = {
  filters: Filters;
  setFilters: (filters: Filters) => void;
  sehirListesi: string[];
};

// Yıl listesi (dinamik de yapılabilir ama şimdilik yeterli)
const yillar = ['Tümü', '2025', '2024', '2023', '2022', '2021', '2020','2019','2018','2017','2016','2015','2014','2013','2012','2011','2010','2009','2008','2007','2006','2005','2004','2003','2002','2001','2000'];

export default function FilterForm({ filters, setFilters, sehirListesi }: FilterFormProps) {
  
  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setFilters({
      ...filters,
      [e.target.name]: e.target.value,
    });
  };

  return (
    <form className="flex flex-col md:flex-row flex-wrap gap-4 p-4 bg-gray-900 text-white rounded-lg shadow-md mb-4">
      {/* Büyüklük Filtresi */}
      <div className="flex flex-col">
        <label htmlFor="minBuyukluk" className="text-sm font-medium mb-1">
          Min. Büyüklük: {filters.minBuyukluk}
        </label>
        <input
          type="range"
          id="minBuyukluk"
          name="minBuyukluk"
          min="1"
          max="9"
          step="0.1"
          value={filters.minBuyukluk}
          onChange={handleChange}
          className="w-full md:w-48 cursor-pointer"
        />
      </div>

      {/* Yıl Filtresi */}
      <div className="flex flex-col">
        <label htmlFor="yil" className="text-sm font-medium mb-1">Yıl</label>
        <select
          id="yil"
          name="yil"
          value={filters.yil}
          onChange={handleChange}
          className="p-2 rounded bg-gray-700 border border-gray-600 focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          {yillar.map(y => (
            <option key={y} value={y}>{y}</option>
          ))}
        </select>
      </div>

      {/* Şehir Filtresi */}
      <div className="flex flex-col">
        <label htmlFor="sehir" className="text-sm font-medium mb-1">Şehir</label>
        <select
          id="sehir"
          name="sehir"
          value={filters.sehir}
          onChange={handleChange}
          className="p-2 rounded bg-gray-700 border border-gray-600 focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="Tümü">Tüm Türkiye</option>
          {sehirListesi.map(s => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
      </div>
    </form>
  );
}