import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useStore } from '../../context/StoreContext';
import {
  PRODUCT_BESTSELLER_TABS,
  PRODUCT_CATEGORIES,
  PRODUCT_FABRICS,
  PRODUCT_FIT_SCALES,
  PRODUCT_SUBCATEGORIES,
  Product,
} from '../../data/products';
import {
  createProductAdmin,
  fetchProductVariants,
  formatRupiah,
  updateProductAdmin,
  uploadProductImageAdmin,
} from '../../services/supabaseService';
import { generateAdminProductDescription } from '../../services/aiAssistantService';
import { MAX_IMAGE_SIZE_BYTES, formatBytes } from '../../utils/image';
import {
  AlertBanner,
  Button,
  ColorPickerField,
  CurrencyInputField,
  CustomSelect,
  InputField,
  TextareaField,
  getButtonClassName,
} from '../../components/ui';

interface SizeStockRow {
  size: string;
  stock: string;
}

const DEFAULT_SIZE_STOCKS: SizeStockRow[] = [
  { size: 'S', stock: '10' },
  { size: 'M', stock: '10' },
  { size: 'L', stock: '10' },
];

export const AdminProductFormPage: React.FC = () => {
  const { productId } = useParams<{ productId: string }>();
  const navigate = useNavigate();
  const { products, loadCatalog, showToast } = useStore();

  const isEdit = Boolean(productId);
  const existingProduct = isEdit ? products.find((p) => p.id === productId) : undefined;

  const [name, setName] = useState('');
  const [sku, setSku] = useState('');
  const [price, setPrice] = useState<number>(450000);
  const [category, setCategory] = useState<string>('women');
  const [subcategory, setSubcategory] = useState<string>('Dress & Setelan');
  const [fabric, setFabric] = useState<string>('Linen Organik');
  const [fitScale, setFitScale] = useState<string>('Pas Banget');
  const [bestsellerTab, setBestsellerTab] = useState<string>('');
  const [photos, setPhotos] = useState<string[]>([]);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);

  const [colorName, setColorName] = useState('');
  const [colorHex, setColorHex] = useState('#1A1A1A');
  const [sizeStocks, setSizeStocks] = useState<SizeStockRow[]>(DEFAULT_SIZE_STOCKS);
  const [modelInfo, setModelInfo] = useState('Model TB 170cm memakai Size S.');
  const [description, setDescription] = useState('');

  const [uploadingImg, setUploadingImg] = useState(false);
  const [compressionInfo, setCompressionInfo] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [aiDescError, setAiDescError] = useState<string | null>(null);
  const [generatingDesc, setGeneratingDesc] = useState(false);
  const [saving, setSaving] = useState(false);

  // Merge built-in options with any custom values already present on products in DB
  const categoryOptions = useMemo(() => {
    const map = new Map(PRODUCT_CATEGORIES.map((c) => [c.value, { value: c.value, label: c.label }]));
    products.forEach((p) => {
      if (p.category && !map.has(p.category)) {
        map.set(p.category, { value: p.category, label: p.category });
      }
    });
    return Array.from(map.values());
  }, [products]);

  const subcategoryOptions = useMemo(() => {
    const set = new Set<string>(PRODUCT_SUBCATEGORIES);
    products.forEach((p) => {
      if (p.subcategory) set.add(p.subcategory);
    });
    return Array.from(set).map((val) => ({ value: val, label: val }));
  }, [products]);

  const fabricOptions = useMemo(() => {
    const set = new Set<string>(PRODUCT_FABRICS);
    products.forEach((p) => {
      if (p.fabricType) set.add(p.fabricType);
    });
    return Array.from(set).map((val) => ({ value: val, label: val }));
  }, [products]);

  const fitScaleOptions = useMemo(() => {
    const set = new Set<string>(PRODUCT_FIT_SCALES);
    products.forEach((p) => {
      if (p.fitScale) set.add(p.fitScale);
    });
    return Array.from(set).map((val) => ({ value: val, label: val }));
  }, [products]);

  const bestsellerTabOptions = useMemo(() => {
    const set = new Set<string>(PRODUCT_BESTSELLER_TABS);
    products.forEach((p) => {
      if (p.bestsellerTab) set.add(p.bestsellerTab);
    });
    return [
      { value: '', label: 'Tidak Ditampilkan' },
      ...Array.from(set).map((val) => ({ value: val, label: val })),
    ];
  }, [products]);

  useEffect(() => {
    if (!existingProduct) return;
    setName(existingProduct.name);
    setSku(existingProduct.sku);
    setPrice(existingProduct.price);
    setCategory(existingProduct.category);
    setSubcategory(existingProduct.subcategory);
    setFabric(existingProduct.fabricType);
    setFitScale(existingProduct.fitScale);
    setBestsellerTab(existingProduct.bestsellerTab || '');

    const orderedPhotos = [
      existingProduct.image,
      ...existingProduct.gallery.filter((u) => u && u !== existingProduct.image),
    ].filter(Boolean);
    setPhotos(orderedPhotos);

    setColorName(existingProduct.colors[0]?.name || '');
    setColorHex(existingProduct.colors[0]?.hex || '#1A1A1A');
    setModelInfo(existingProduct.modelInfo);
    setDescription(existingProduct.description);

    let active = true;
    void fetchProductVariants(existingProduct.id).then((variantRows) => {
      if (!active) return;
      if (variantRows.length > 0) {
        const primaryColor = existingProduct.colors[0]?.name;
        const matched = primaryColor
          ? variantRows.filter((v) => v.color_name === primaryColor)
          : variantRows;
        const sourceRows = matched.length > 0 ? matched : variantRows;
        const stockBySize = new Map<string, number>();
        sourceRows.forEach((row) => {
          stockBySize.set(row.size, row.stock_qty);
        });
        const mergedRows: SizeStockRow[] = existingProduct.sizes.map((sz) => ({
          size: sz,
          stock: String(stockBySize.get(sz) ?? (existingProduct.disabledSizes?.includes(sz) ? 0 : 10)),
        }));
        sourceRows.forEach((row) => {
          if (!existingProduct.sizes.includes(row.size)) {
            mergedRows.push({ size: row.size, stock: String(row.stock_qty) });
          }
        });
        setSizeStocks(mergedRows.length > 0 ? mergedRows : DEFAULT_SIZE_STOCKS);
      } else {
        const fallbackRows: SizeStockRow[] = existingProduct.sizes.map((sz) => ({
          size: sz,
          stock: existingProduct.disabledSizes?.includes(sz) || !existingProduct.inStock ? '0' : '10',
        }));
        setSizeStocks(fallbackRows.length > 0 ? fallbackRows : DEFAULT_SIZE_STOCKS);
      }
    });

    return () => {
      active = false;
    };
  }, [existingProduct]);

  const handleUploadPhotos = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = e.target.files ? Array.from(e.target.files) : [];
    e.target.value = '';
    if (fileList.length === 0) return;

    for (const file of fileList) {
      if (!file.type.startsWith('image/')) {
        setUploadError('Semua file harus berupa gambar.');
        return;
      }
      if (file.size > MAX_IMAGE_SIZE_BYTES) {
        setUploadError(`File "${file.name}" melebihi batas maksimal 5 MB.`);
        return;
      }
    }

    setUploadError(null);
    setUploadingImg(true);

    const uploadedUrls: string[] = [];
    let totalOriginal = 0;
    let totalCompressed = 0;

    for (const file of fileList) {
      const res = await uploadProductImageAdmin(file);
      if (res.error || !res.url) {
        setUploadingImg(false);
        setUploadError(res.error || `Gagal mengupload "${file.name}".`);
        showToast(`Upload gagal: ${res.error || 'Cek bucket product-images'}`);
        if (uploadedUrls.length > 0) {
          setPhotos((prev) => [...prev, ...uploadedUrls]);
        }
        return;
      }
      uploadedUrls.push(res.url);
      totalOriginal += res.originalBytes || 0;
      totalCompressed += res.compressedBytes || 0;
    }

    setUploadingImg(false);
    setPhotos((prev) => [...prev, ...uploadedUrls]);

    if (totalOriginal > 0 && totalCompressed > 0) {
      setCompressionInfo(
        `${uploadedUrls.length} foto dikompresi WebP: ${formatBytes(totalOriginal)} → ${formatBytes(totalCompressed)}`
      );
    }
    showToast(`${uploadedUrls.length} foto berhasil di-upload!`);
  };

  const handleReorderPhotos = (fromIdx: number, toIdx: number) => {
    if (fromIdx === toIdx || fromIdx < 0 || toIdx < 0) return;
    setPhotos((prev) => {
      const next = [...prev];
      const [moved] = next.splice(fromIdx, 1);
      next.splice(toIdx, 0, moved);
      return next;
    });
  };

  const handleUpdateSizeRow = (index: number, field: 'size' | 'stock', value: string) => {
    setSizeStocks((prev) =>
      prev.map((row, idx) => (idx === index ? { ...row, [field]: value } : row))
    );
  };

  const handleAddSizeRow = () => {
    setSizeStocks((prev) => [...prev, { size: '', stock: '10' }]);
  };

  const handleRemoveSizeRow = (index: number) => {
    setSizeStocks((prev) => (prev.length <= 1 ? prev : prev.filter((_, idx) => idx !== index)));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (photos.length === 0) {
      setFormError('Upload minimal 1 foto produk terlebih dahulu.');
      return;
    }

    if (!colorName.trim()) {
      setFormError('Nama warna wajib diisi secara manual.');
      return;
    }

    const cleanedSizeMap = new Map<string, number>();
    sizeStocks.forEach((row) => {
      const sz = row.size.trim();
      if (!sz) return;
      const qty = Math.max(0, Number.parseInt(row.stock, 10) || 0);
      cleanedSizeMap.set(sz, qty);
    });

    const parsedSizeStocks = Array.from(cleanedSizeMap.entries()).map(([size, stock]) => ({
      size,
      stock,
    }));

    if (parsedSizeStocks.length === 0) {
      setFormError('Isi minimal 1 ukuran dan jumlah stoknya.');
      return;
    }

    const parsedSizes = parsedSizeStocks.map((row) => row.size);
    const totalStock = parsedSizeStocks.reduce((sum, row) => sum + row.stock, 0);
    const firstAvailable = parsedSizeStocks.find((row) => row.stock > 0) || parsedSizeStocks[0];

    const commonPayload = {
      sku: sku.trim().toUpperCase(),
      name: name.trim(),
      price: Math.max(0, Number(price) || 0),
      subtitle: '',
      category,
      subcategory,
      bestsellerTab: bestsellerTab ? bestsellerTab : undefined,
      image: photos[0],
      gallery: photos,
      badgeText: undefined,
      fitNote: '',
      fabricType: fabric,
      colors: [{ name: colorName.trim(), hex: colorHex }],
      sizes: parsedSizes,
      sizeStocks: parsedSizeStocks,
      defaultSize: firstAvailable.size,
      inStock: totalStock > 0,
      stockLabel: 'Ready stock — langsung bungkus & kirim dlm 1-2 hari',
      description: description.trim(),
      fabricDetails: existingProduct?.fabricDetails || [],
      careInstructions: existingProduct?.careInstructions || [],
      modelInfo: modelInfo.trim() || 'Lihat panduan ukuran Anti-Zonk.',
      fitScale,
      initialStock: firstAvailable.stock,
    };

    setSaving(true);
    let res: { error?: string };
    if (isEdit && productId) {
      res = await updateProductAdmin(productId, commonPayload);
    } else {
      const slugBase = name
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '');
      const newId = `${slugBase || 'produk'}-${Date.now().toString(36).slice(-4)}`;
      res = await createProductAdmin({ id: newId, ...commonPayload });
    }
    setSaving(false);

    if (res.error) {
      setFormError(`Gagal menyimpan produk: ${res.error}`);
      showToast(`Gagal menyimpan produk: ${res.error}`);
      return;
    }

    await loadCatalog();
    showToast(isEdit ? 'Perubahan produk disimpan!' : 'Produk baru berhasil ditambahkan!');
    navigate('/admin/products');
  };

  const handleGenerateAiDescription = async () => {
    if (!name.trim()) {
      const msg = 'Isi Nama Produk terlebih dahulu agar AI bisa membuat deskripsi yang akurat.';
      setAiDescError(msg);
      showToast(msg);
      return;
    }

    setAiDescError(null);
    setGeneratingDesc(true);
    const categoryLabel =
      categoryOptions.find((c) => c.value === category)?.label || category;
    const validSizesLabel = sizeStocks
      .map((r) => r.size.trim())
      .filter(Boolean)
      .join(', ');

    const res = await generateAdminProductDescription({
      name: name.trim(),
      sku: sku.trim().toUpperCase(),
      priceFormatted: formatRupiah(Math.max(0, Number(price) || 0)),
      category: categoryLabel,
      subcategory,
      fabric,
      fitScale,
      colorName: colorName.trim() || 'Sesuai foto',
      sizes: validSizesLabel || 'S, M, L',
      modelInfo: modelInfo.trim(),
    });
    setGeneratingDesc(false);

    if (res.error || !res.description) {
      setAiDescError(res.error || 'Gagal membuat deskripsi otomatis.');
      return;
    }

    setDescription(res.description);
    showToast('Deskripsi produk berhasil dibuat oleh AI!');
  };

  if (isEdit && !existingProduct && products.length > 0) {
    return (
      <div className="bg-surface-card border border-border-ecru rounded-2xl p-8 text-center space-y-4">
        <p className="text-sm text-primary">Produk dengan ID "{productId}" tidak ditemukan.</p>
        <Link
          to="/admin/products"
          className={getButtonClassName({ variant: 'outline', size: 'sm' })}
        >
          Kembali ke Daftar Produk
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-4xl space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-border-ecru pb-5">
        <div>
          <span className="font-label-uppercase text-[10px] uppercase tracking-widest text-secondary block mb-1">
            {isEdit ? `EDIT PRODUCT · ${existingProduct?.sku || productId}` : 'CREATE NEW PRODUCT'}
          </span>
          <h1 className="font-headline-sm text-2xl sm:text-3xl text-primary">
            {isEdit ? 'Edit Produk Atelier' : 'Tambah Produk Baru'}
          </h1>
        </div>
        <Link
          to="/admin/products"
          className={getButtonClassName({ variant: 'outline', size: 'sm' })}
        >
          ← Kembali
        </Link>
      </div>

      {formError && <AlertBanner variant="error">{formError}</AlertBanner>}

      <form
        onSubmit={handleSubmit}
        className="bg-surface-card border border-border-ecru rounded-2xl p-5 sm:p-8 space-y-6"
      >
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <InputField
            containerClassName="sm:col-span-2"
            label="Nama Produk"
            required
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Contoh: Kemeja Linen Atelier"
          />
          <InputField
            label="SKU"
            required
            type="text"
            value={sku}
            onChange={(e) => setSku(e.target.value)}
            placeholder="US-WN-010"
            className="uppercase font-mono"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <CurrencyInputField
            label="Harga (IDR)"
            required
            value={price}
            onValueChange={setPrice}
          />
          <CustomSelect
            label="Kategori"
            required
            value={category}
            onChange={setCategory}
            options={categoryOptions}
            allowCreate
            storageKey="urbanstore_custom_categories"
            createPlaceholder="Tambah kategori (Enter)..."
          />
          <CustomSelect
            label="Subkategori"
            required
            value={subcategory}
            onChange={setSubcategory}
            options={subcategoryOptions}
            allowCreate
            storageKey="urbanstore_custom_subcategories"
            createPlaceholder="Tambah subkategori (Enter)..."
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <CustomSelect
            label="Bahan (Fabric)"
            value={fabric}
            onChange={setFabric}
            options={fabricOptions}
            allowCreate
            storageKey="urbanstore_custom_fabrics"
            createPlaceholder="Tambah bahan baru (Enter)..."
          />
          <CustomSelect
            label="Skala Fit"
            value={fitScale}
            onChange={setFitScale}
            options={fitScaleOptions}
            allowCreate
            storageKey="urbanstore_custom_fit_scales"
            createPlaceholder="Tambah skala fit (Enter)..."
          />
          <CustomSelect
            label="Bestseller Tab (Opsional)"
            value={bestsellerTab}
            onChange={setBestsellerTab}
            options={bestsellerTabOptions}
            allowCreate
            storageKey="urbanstore_custom_bestseller_tabs"
            createPlaceholder="Tambah tab baru (Enter)..."
          />
        </div>

        {/* Single Photo Upload + Multi-Upload + Drag & Drop Reorder */}
        <div className="p-4 sm:p-5 bg-surface border border-border-ecru rounded-2xl space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="font-label-uppercase text-[10px] uppercase tracking-widest text-secondary block">
                Foto Produk (Maks 5 MB · Auto-compress WebP)
              </span>
              <p className="text-[11px] text-text-muted mt-0.5">
                Bisa pilih lebih dari satu foto. Geser (drag &amp; drop) kartu foto untuk mengubah urutan; foto pertama menjadi foto utama.
              </p>
            </div>
            <label
              className={getButtonClassName({
                variant: 'primary',
                size: 'sm',
                className: uploadingImg ? 'opacity-60 pointer-events-none' : '',
              })}
            >
              <span className="material-symbols-outlined text-[16px]">cloud_upload</span>
              {uploadingImg ? 'Mengupload Foto...' : 'Upload Foto Produk'}
              <input
                type="file"
                accept="image/*"
                multiple
                disabled={uploadingImg}
                onChange={(e) => void handleUploadPhotos(e)}
                className="hidden"
              />
            </label>
          </div>

          {uploadError && <AlertBanner variant="error">{uploadError}</AlertBanner>}
          {compressionInfo && <AlertBanner variant="success">{compressionInfo}</AlertBanner>}

          {photos.length > 0 ? (
            <div className="grid grid-cols-3 sm:grid-cols-5 md:grid-cols-6 gap-3 pt-1">
              {photos.map((url, idx) => {
                const isDragging = dragIndex === idx;
                const isDragTarget = dragOverIndex === idx && dragIndex !== idx;
                return (
                  <div
                    key={`${url}-${idx}`}
                    draggable
                    onDragStart={(e) => {
                      setDragIndex(idx);
                      e.dataTransfer.effectAllowed = 'move';
                      e.dataTransfer.setData('text/plain', String(idx));
                    }}
                    onDragOver={(e) => {
                      e.preventDefault();
                      e.dataTransfer.dropEffect = 'move';
                      if (dragOverIndex !== idx) setDragOverIndex(idx);
                    }}
                    onDragLeave={() => {
                      if (dragOverIndex === idx) setDragOverIndex(null);
                    }}
                    onDrop={(e) => {
                      e.preventDefault();
                      const raw = e.dataTransfer.getData('text/plain');
                      const fromIdx = dragIndex ?? (raw ? Number(raw) : -1);
                      handleReorderPhotos(fromIdx, idx);
                      setDragIndex(null);
                      setDragOverIndex(null);
                    }}
                    onDragEnd={() => {
                      setDragIndex(null);
                      setDragOverIndex(null);
                    }}
                    title="Geser untuk mengubah urutan foto"
                    className={`group relative aspect-[3/4] rounded-xl overflow-hidden bg-surface-card border transition-all cursor-grab active:cursor-grabbing ${
                      idx === 0
                        ? 'border-primary ring-2 ring-primary/15'
                        : 'border-border-ecru'
                    } ${isDragging ? 'opacity-45 scale-95' : ''} ${
                      isDragTarget ? 'ring-2 ring-secondary border-secondary scale-[1.03]' : ''
                    }`}
                  >
                    <img
                      src={url}
                      alt={`Foto produk ${idx + 1}`}
                      className="w-full h-full object-cover pointer-events-none select-none"
                    />
                    <span
                      className={`absolute bottom-1.5 left-1.5 px-2 py-0.5 rounded-full text-[9px] font-label-uppercase uppercase tracking-wider ${
                        idx === 0
                          ? 'bg-primary text-on-primary'
                          : 'bg-surface-card/90 text-primary border border-border-ecru'
                      }`}
                    >
                      {idx === 0 ? 'UTAMA' : `#${idx + 1}`}
                    </span>
                    <button
                      type="button"
                      onClick={() => setPhotos((prev) => prev.filter((_, i) => i !== idx))}
                      aria-label={`Hapus foto ${idx + 1}`}
                      className="absolute top-1.5 right-1.5 w-6 h-6 bg-error text-white rounded-full text-xs flex items-center justify-center shadow hover:opacity-90 cursor-pointer"
                    >
                      ×
                    </button>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="border border-dashed border-border-ecru rounded-xl p-6 text-center text-xs text-text-muted">
              Belum ada foto produk. Klik <strong>Upload Foto Produk</strong> di atas.
            </div>
          )}
        </div>

        {/* Manual Color Name + Direct Color Picker */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
          <InputField
            label="Nama Warna"
            required
            type="text"
            value={colorName}
            onChange={(e) => setColorName(e.target.value)}
            placeholder="Contoh: Olive Earth, Charcoal, Natural Cream"
          />
          <ColorPickerField
            label="Color Picker (Hex)"
            value={colorHex}
            onChange={setColorHex}
          />
        </div>

        {/* Separated Size & Per-Size Stock Rows */}
        <div className="p-4 sm:p-5 bg-surface border border-border-ecru rounded-2xl space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="font-label-uppercase text-[10px] uppercase tracking-widest text-secondary block">
                Ukuran &amp; Stok Per Ukuran
              </span>
              <p className="text-[11px] text-text-muted mt-0.5">
                Tentukan masing-masing ukuran dan jumlah stok awalnya secara terpisah.
              </p>
            </div>
            <Button type="button" variant="outline" size="sm" onClick={handleAddSizeRow}>
              <span className="material-symbols-outlined text-[15px]">add</span>
              Tambah Ukuran
            </Button>
          </div>

          <div className="space-y-2.5">
            {sizeStocks.map((row, idx) => (
              <div
                key={idx}
                className="grid grid-cols-12 gap-3 items-end bg-surface-card border border-border-ecru rounded-xl p-3"
              >
                <InputField
                  containerClassName="col-span-6 sm:col-span-6"
                  label={idx === 0 ? 'Ukuran' : undefined}
                  required
                  type="text"
                  value={row.size}
                  onChange={(e) => handleUpdateSizeRow(idx, 'size', e.target.value)}
                  placeholder="Contoh: S, M, L, 42, One Size"
                />
                <InputField
                  containerClassName="col-span-4 sm:col-span-4"
                  label={idx === 0 ? 'Stok' : undefined}
                  required
                  type="number"
                  min={0}
                  value={row.stock}
                  onChange={(e) => handleUpdateSizeRow(idx, 'stock', e.target.value)}
                  placeholder="0"
                />
                <div className="col-span-2 flex justify-end">
                  <Button
                    type="button"
                    variant="danger"
                    size="sm"
                    disabled={sizeStocks.length <= 1}
                    onClick={() => handleRemoveSizeRow(idx)}
                    aria-label={`Hapus baris ukuran ${row.size || idx + 1}`}
                  >
                    <span className="material-symbols-outlined text-[16px]">delete</span>
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </div>

        <InputField
          label="Info Model"
          type="text"
          value={modelInfo}
          onChange={(e) => setModelInfo(e.target.value)}
        />

        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-body-sm text-xs font-medium text-text-muted">
              Deskripsi Produk <span className="text-secondary">*</span>
            </span>
            <Button
              variant="outline"
              size="sm"
              disabled={generatingDesc}
              onClick={() => void handleGenerateAiDescription()}
            >
              <span className="material-symbols-outlined text-[15px] text-secondary">
                auto_awesome
              </span>
              {generatingDesc ? 'Membuat Deskripsi AI...' : 'Generate Deskripsi AI'}
            </Button>
          </div>

          {aiDescError && <AlertBanner variant="error">{aiDescError}</AlertBanner>}

          <TextareaField
            required
            rows={5}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Jelaskan siluet, material, dan keunggulan produk... atau klik Generate Deskripsi AI di atas."
            hint="Maksimal 3 paragraf ringkas berdasarkan data produk yang telah diisi."
          />
        </div>

        <div className="flex flex-wrap justify-end gap-3 pt-2 border-t border-border-ecru">
          <Link
            to="/admin/products"
            className={getButtonClassName({ variant: 'outline', size: 'md' })}
          >
            Batal
          </Link>
          <Button type="submit" variant="primary" size="md" disabled={saving || uploadingImg}>
            {saving
              ? 'Menyimpan...'
              : isEdit
              ? 'Simpan Perubahan Produk'
              : 'Simpan Produk ke Database'}
          </Button>
        </div>
      </form>
    </div>
  );
};
