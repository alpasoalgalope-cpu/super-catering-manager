"use client"

import React, { useMemo, useState } from "react"
import {
  Plus,
  Edit3,
  Trash2,
  Upload,
  Image as ImageIcon,
  ArrowUp,
  ArrowDown,
  Loader2,
  Check,
  X,
  Tag,
  Sparkles,
  ToggleLeft,
  ToggleRight,
  AlertCircle,
  Package,
} from "lucide-react"
import {
  StoreCatalogProduct,
  STORE_PRODUCT_CATEGORIES,
} from "@/types/online-sales"
import {
  saveCatalogProductAction,
  toggleCatalogProductActiveAction,
  reorderCatalogProductsAction,
  deleteCatalogProductAction,
  uploadCatalogProductImageAction,
} from "@/app/actions/store-catalog"

interface Props {
  initialProducts: StoreCatalogProduct[]
  onCatalogChange?: (products: StoreCatalogProduct[]) => void
}

const formatCurrency = (amount: number) =>
  new Intl.NumberFormat("es-AR", {
    style: "currency",
    currency: "ARS",
    maximumFractionDigits: 0,
  }).format(amount || 0)

export default function CatalogManager({ initialProducts, onCatalogChange }: Props) {
  const [products, setProducts] = useState<StoreCatalogProduct[]>(initialProducts || [])
  const [selectedCategory, setSelectedCategory] = useState<string>("ALL")
  const [editingProduct, setEditingProduct] = useState<Partial<StoreCatalogProduct> | null>(null)
  const [isNewModal, setIsNewModal] = useState(false)
  const [saving, setSaving] = useState(false)
  const [uploadingImage, setUploadingImage] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)

  const syncProducts = (next: StoreCatalogProduct[]) => {
    const sorted = [...next].sort((a, b) => {
      if ((a.sort_order ?? 100) !== (b.sort_order ?? 100)) {
        return (a.sort_order ?? 100) - (b.sort_order ?? 100)
      }
      return (a.name || "").localeCompare(b.name || "")
    })
    setProducts(sorted)
    onCatalogChange?.(sorted)
  }

  const allCategories = useMemo(() => {
    const set = new Set<string>(STORE_PRODUCT_CATEGORIES as unknown as string[])
    products.forEach((p) => {
      if (p.category) set.add(p.category)
    })
    return Array.from(set)
  }, [products])

  const filteredProducts = useMemo(() => {
    if (selectedCategory === "ALL") return products
    return products.filter((p) => p.category === selectedCategory)
  }, [products, selectedCategory])

  const openNewProduct = () => {
    setError(null)
    setIsNewModal(true)
    const maxSort = products.reduce((m, p) => Math.max(m, p.sort_order || 0), 100)
    setEditingProduct({
      name: "",
      description: "",
      category: selectedCategory !== "ALL" ? selectedCategory : "Postres",
      default_price: 4500,
      image_url: null,
      badge: "",
      is_active: true,
      sort_order: maxSort + 10,
      counts_for_commission: selectedCategory === "Viandas",
      legacy_slot: null,
    })
  }

  const openEditProduct = (p: StoreCatalogProduct) => {
    setError(null)
    setIsNewModal(false)
    setEditingProduct({ ...p })
  }

  const handleImageFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file || !editingProduct) return
    setError(null)
    setUploadingImage(true)
    try {
      const fd = new FormData()
      fd.append("file", file)
      fd.append("productId", editingProduct.id || editingProduct.name || "item")
      if (editingProduct.image_url) {
        fd.append("previousUrl", editingProduct.image_url)
      }
      const res = await uploadCatalogProductImageAction(fd)
      if (!res.success || !res.publicUrl) {
        setError(res.error || "No se pudo subir la imagen.")
      } else {
        setEditingProduct((prev) => (prev ? { ...prev, image_url: res.publicUrl! } : prev))
      }
    } catch (err: any) {
      setError(err?.message || "Error subiendo imagen.")
    } finally {
      setUploadingImage(false)
      e.target.value = ""
    }
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingProduct) return
    setError(null)

    if (!editingProduct.name?.trim()) {
      setError("Ingresá un nombre para el producto.")
      return
    }

    setSaving(true)
    try {
      const res = await saveCatalogProductAction({
        id: editingProduct.id,
        name: editingProduct.name.trim(),
        slug: editingProduct.slug,
        description: editingProduct.description || null,
        category: editingProduct.category || "Viandas",
        default_price: Number(editingProduct.default_price) || 0,
        image_url: editingProduct.image_url || null,
        badge: editingProduct.badge || null,
        is_active: editingProduct.is_active ?? true,
        sort_order: Number(editingProduct.sort_order) || 100,
        counts_for_commission: Boolean(editingProduct.counts_for_commission),
        legacy_slot: editingProduct.legacy_slot || null,
      })

      if (!res.success || !res.data) {
        setError(res.error || "No se pudo guardar el producto.")
        return
      }

      const saved = res.data
      const exists = products.some((p) => p.id === saved.id)
      const nextList = exists
        ? products.map((p) => (p.id === saved.id ? saved : p))
        : [...products, saved]

      syncProducts(nextList)
      setEditingProduct(null)
    } catch (err: any) {
      setError(err?.message || "Error guardando producto.")
    } finally {
      setSaving(false)
    }
  }

  const handleToggleActive = async (p: StoreCatalogProduct) => {
    setBusyId(p.id)
    const nextVal = !p.is_active
    const res = await toggleCatalogProductActiveAction(p.id, nextVal)
    if (res.success) {
      syncProducts(products.map((item) => (item.id === p.id ? { ...item, is_active: nextVal } : item)))
    } else {
      alert("Error cambiando estado: " + res.error)
    }
    setBusyId(null)
  }

  const handleMove = async (index: number, direction: -1 | 1) => {
    const targetIdx = index + direction
    if (targetIdx < 0 || targetIdx >= filteredProducts.length) return

    const a = filteredProducts[index]
    const b = filteredProducts[targetIdx]

    const fullCopy = [...products]
    const idxA = fullCopy.findIndex((p) => p.id === a.id)
    const idxB = fullCopy.findIndex((p) => p.id === b.id)
    if (idxA === -1 || idxB === -1) return

    const swapped = [...fullCopy]
    const temp = swapped[idxA]
    swapped[idxA] = swapped[idxB]
    swapped[idxB] = temp

    const renumbered = swapped.map((item, i) => ({
      ...item,
      sort_order: (i + 1) * 10,
    }))

    setProducts(renumbered)
    onCatalogChange?.(renumbered)
    await reorderCatalogProductsAction(renumbered.map((p) => p.id))
  }

  const handleDelete = async (p: StoreCatalogProduct) => {
    if (p.legacy_slot) {
      alert("Las 4 viandas base no se eliminan porque están vinculadas al esquema de producción. Podés editarlas o pausarlas.")
      return
    }
    if (!confirm(`¿Eliminar "${p.name}" del catálogo maestro?`)) return
    setBusyId(p.id)
    const res = await deleteCatalogProductAction(p.id)
    if (res.success) {
      syncProducts(products.filter((item) => item.id !== p.id))
    } else {
      alert("No se pudo eliminar: " + res.error)
    }
    setBusyId(null)
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-xl font-black uppercase italic text-slate-800 flex items-center gap-2">
            <Package className="w-5 h-5 text-indigo-600" />
            Catálogo Maestro de Tienda Online
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Administrá viandas, postres, snacks/chipá y sus fotos reales. Luego habilitás cuáles vender en cada tienda.
          </p>
        </div>

        <button
          type="button"
          onClick={openNewProduct}
          className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2.5 rounded-2xl text-xs font-black uppercase tracking-wider shadow-md transition cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4" /> Nuevo Producto
        </button>
      </div>

      {/* Category Filter Pills */}
      <div className="bg-white rounded-3xl p-3 border border-slate-100 shadow-sm flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setSelectedCategory("ALL")}
          className={`px-3.5 py-1.5 rounded-2xl text-xs font-black uppercase transition cursor-pointer ${
            selectedCategory === "ALL"
              ? "bg-slate-900 text-white shadow-xs"
              : "bg-slate-100 text-slate-600 hover:bg-slate-200"
          }`}
        >
          Todos ({products.length})
        </button>
        {allCategories.map((cat) => {
          const count = products.filter((p) => p.category === cat).length
          return (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`px-3.5 py-1.5 rounded-2xl text-xs font-black uppercase transition cursor-pointer ${
                selectedCategory === cat
                  ? "bg-indigo-600 text-white shadow-xs"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              {cat} ({count})
            </button>
          )
        })}
      </div>

      {/* Products Grid */}
      {filteredProducts.length === 0 ? (
        <div className="bg-white rounded-3xl border border-dashed border-slate-200 p-12 text-center space-y-3">
          <Package className="w-10 h-10 text-slate-300 mx-auto" />
          <p className="text-sm font-bold text-slate-600">
            No hay productos cargados en esta categoría.
          </p>
          <p className="text-xs text-slate-400">
            Si todavía no ejecutaste la migración SQL <code>039_store_catalog_and_extras.sql</code> en Supabase, correla primero para crear la tabla y el seed inicial.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredProducts.map((p, idx) => (
            <div
              key={p.id}
              className={`bg-white rounded-3xl border overflow-hidden shadow-sm flex flex-col transition ${
                p.is_active ? "border-slate-200" : "border-slate-200/70 opacity-65"
              }`}
            >
              {/* Photo */}
              <div className="relative h-44 bg-gradient-to-br from-slate-100 to-slate-200 overflow-hidden">
                {p.image_url ? (
                  <img
                    src={p.image_url}
                    alt={p.name}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center text-slate-400 gap-1.5">
                    <ImageIcon className="w-8 h-8 opacity-50" />
                    <span className="text-[11px] font-bold uppercase tracking-wider">Sin foto cargada</span>
                  </div>
                )}

                <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
                  <span className="px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider bg-slate-900/80 text-white backdrop-blur-xs">
                    {p.category}
                  </span>
                  {p.badge && (
                    <span className="px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider bg-indigo-600 text-white shadow-xs">
                      {p.badge}
                    </span>
                  )}
                </div>

                <div className="absolute top-3 right-3">
                  <span
                    className={`px-2.5 py-1 rounded-full text-[10px] font-black uppercase ${
                      p.is_active
                        ? "bg-emerald-500 text-white"
                        : "bg-slate-600 text-white"
                    }`}
                  >
                    {p.is_active ? "Activo" : "Pausado"}
                  </span>
                </div>
              </div>

              {/* Body */}
              <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                <div className="space-y-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-black text-slate-900 text-base leading-tight">
                      {p.name}
                    </h3>
                    <span className="font-black text-emerald-600 text-base whitespace-nowrap">
                      {formatCurrency(Number(p.default_price) || 0)}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 line-clamp-2">
                    {p.description || "Sin descripción"}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-bold">
                  {p.counts_for_commission ? (
                    <span className="px-2 py-0.5 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200">
                      Cuenta comisión RV
                    </span>
                  ) : (
                    <span className="px-2 py-0.5 rounded-lg bg-amber-50 text-amber-700 border border-amber-200">
                      Extra (sin comisión RV)
                    </span>
                  )}
                  {p.legacy_slot && (
                    <span className="px-2 py-0.5 rounded-lg bg-indigo-50 text-indigo-700 border border-indigo-200 uppercase">
                      Slot: {p.legacy_slot}
                    </span>
                  )}
                </div>

                {/* Actions */}
                <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => handleMove(idx, -1)}
                      disabled={idx === 0}
                      className="p-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 disabled:opacity-30 cursor-pointer"
                      title="Subir orden"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleMove(idx, 1)}
                      disabled={idx === filteredProducts.length - 1}
                      className="p-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 disabled:opacity-30 cursor-pointer"
                      title="Bajar orden"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleToggleActive(p)}
                      disabled={busyId === p.id}
                      className="p-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
                      title={p.is_active ? "Pausar producto" : "Activar producto"}
                    >
                      {p.is_active ? (
                        <ToggleRight className="w-4 h-4 text-emerald-600" />
                      ) : (
                        <ToggleLeft className="w-4 h-4 text-slate-400" />
                      )}
                    </button>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => openEditProduct(p)}
                      className="px-3 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-bold flex items-center gap-1 cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" /> Editar
                    </button>
                    {!p.legacy_slot && (
                      <button
                        type="button"
                        onClick={() => handleDelete(p)}
                        disabled={busyId === p.id}
                        className="p-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 cursor-pointer"
                        title="Eliminar producto"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create / Edit Modal */}
      {editingProduct && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white w-full max-w-2xl rounded-[2rem] shadow-2xl border border-slate-100 overflow-hidden my-8">
            <div className="p-6 bg-slate-900 text-white flex items-center justify-between">
              <div>
                <span className="text-[10px] font-black uppercase tracking-widest bg-indigo-500/30 text-indigo-300 px-2.5 py-0.5 rounded-full">
                  {isNewModal ? "Nuevo Artículo" : "Editar Artículo"}
                </span>
                <h3 className="text-lg font-black uppercase italic mt-1">
                  {editingProduct.name || "Producto del Catálogo"}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setEditingProduct(null)}
                className="p-2 text-slate-400 hover:text-white rounded-full hover:bg-white/10 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-6 space-y-5 max-h-[80vh] overflow-y-auto">
              {error && (
                <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-2xl text-rose-700 text-xs font-bold flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              {/* Photo uploader */}
              <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 flex flex-col sm:flex-row items-center gap-4">
                <div className="w-32 h-24 rounded-2xl bg-slate-200 overflow-hidden shrink-0 border border-slate-300 flex items-center justify-center">
                  {editingProduct.image_url ? (
                    <img
                      src={editingProduct.image_url}
                      alt="Preview"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <ImageIcon className="w-7 h-7 text-slate-400" />
                  )}
                </div>
                <div className="flex-1 space-y-2 text-center sm:text-left">
                  <div className="text-xs font-black uppercase text-slate-700">
                    Foto del Producto (Bucket: store-products)
                  </div>
                  <p className="text-[11px] text-slate-500">
                    JPG, PNG o WEBP hasta 5 MB. Se muestra en la Tienda Online pública.
                  </p>
                  <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 pt-1">
                    <label className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer transition">
                      {uploadingImage ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Upload className="w-3.5 h-3.5" />
                      )}
                      <span>{uploadingImage ? "Subiendo..." : "Subir / Reemplazar Foto"}</span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp,image/avif"
                        onChange={handleImageFileChange}
                        disabled={uploadingImage}
                        className="hidden"
                      />
                    </label>
                    {editingProduct.image_url && (
                      <button
                        type="button"
                        onClick={() =>
                          setEditingProduct((prev) => (prev ? { ...prev, image_url: null } : prev))
                        }
                        className="px-3 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 text-xs font-bold cursor-pointer"
                      >
                        Quitar foto
                      </button>
                    )}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-black uppercase text-slate-500 mb-1">
                    Nombre del Producto *
                  </label>
                  <input
                    type="text"
                    required
                    value={editingProduct.name || ""}
                    onChange={(e) =>
                      setEditingProduct((prev) => (prev ? { ...prev, name: e.target.value } : prev))
                    }
                    placeholder="Ej: Cuadrado Dulce 8x8 / Chipá 150g"
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-900 outline-none focus:border-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-black uppercase text-slate-500 mb-1">
                    Categoría *
                  </label>
                  <select
                    value={editingProduct.category || "Viandas"}
                    onChange={(e) => {
                      const cat = e.target.value
                      setEditingProduct((prev) =>
                        prev
                          ? {
                              ...prev,
                              category: cat,
                              counts_for_commission:
                                prev.legacy_slot ? true : cat === "Viandas",
                            }
                          : prev
                      )
                    }}
                    disabled={Boolean(editingProduct.legacy_slot)}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-900 outline-none focus:border-indigo-500 disabled:opacity-60"
                  >
                    {allCategories.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-black uppercase text-slate-500 mb-1">
                    Precio por Defecto (ARS) *
                  </label>
                  <input
                    type="number"
                    min={0}
                    step={100}
                    required
                    value={editingProduct.default_price ?? 0}
                    onChange={(e) =>
                      setEditingProduct((prev) =>
                        prev ? { ...prev, default_price: Number(e.target.value) } : prev
                      )
                    }
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-black text-emerald-700 outline-none focus:border-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-black uppercase text-slate-500 mb-1">
                    Badge / Etiqueta (opcional)
                  </label>
                  <input
                    type="text"
                    value={editingProduct.badge || ""}
                    onChange={(e) =>
                      setEditingProduct((prev) => (prev ? { ...prev, badge: e.target.value } : prev))
                    }
                    placeholder='Ej: "Apto Celíacos", "Nuevo", "Favorito"'
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-800 outline-none focus:border-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-black uppercase text-slate-500 mb-1">
                    Orden de Visualización
                  </label>
                  <input
                    type="number"
                    value={editingProduct.sort_order ?? 100}
                    onChange={(e) =>
                      setEditingProduct((prev) =>
                        prev ? { ...prev, sort_order: Number(e.target.value) } : prev
                      )
                    }
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-800 outline-none focus:border-indigo-500"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-black uppercase text-slate-500 mb-1">
                    Descripción para el Pasajero
                  </label>
                  <textarea
                    rows={3}
                    value={editingProduct.description || ""}
                    onChange={(e) =>
                      setEditingProduct((prev) =>
                        prev ? { ...prev, description: e.target.value } : prev
                      )
                    }
                    placeholder="Detalle de ingredientes, presentación, etc."
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium text-slate-800 outline-none focus:border-indigo-500"
                  />
                </div>
              </div>

              {/* Toggles */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="flex items-center justify-between p-3.5 rounded-2xl border border-slate-200 bg-slate-50 cursor-pointer">
                  <div>
                    <div className="text-xs font-black text-slate-800">
                      Cuenta para Comisión RV
                    </div>
                    <div className="text-[11px] text-slate-500">
                      Sí en viandas, No en postres/extras.
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={Boolean(editingProduct.counts_for_commission)}
                    onChange={(e) =>
                      setEditingProduct((prev) =>
                        prev ? { ...prev, counts_for_commission: e.target.checked } : prev
                      )
                    }
                    className="w-4 h-4 accent-indigo-600"
                  />
                </label>

                <label className="flex items-center justify-between p-3.5 rounded-2xl border border-slate-200 bg-slate-50 cursor-pointer">
                  <div>
                    <div className="text-xs font-black text-slate-800">
                      Producto Activo
                    </div>
                    <div className="text-[11px] text-slate-500">
                      Disponible para habilitar en tiendas.
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={Boolean(editingProduct.is_active)}
                    onChange={(e) =>
                      setEditingProduct((prev) =>
                        prev ? { ...prev, is_active: e.target.checked } : prev
                      )
                    }
                    className="w-4 h-4 accent-emerald-600"
                  />
                </label>
              </div>

              {editingProduct.legacy_slot && (
                <div className="p-3 bg-indigo-50 border border-indigo-200 rounded-xl text-[11px] font-bold text-indigo-800">
                  Vinculado al slot de vianda base: <span className="uppercase">{editingProduct.legacy_slot}</span> (mantiene sincronización directa con Ventas por Evento, Comisiones RV y Pedido a Graciela).
                </div>
              )}

              <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setEditingProduct(null)}
                  className="px-5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving || uploadingImage}
                  className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-black uppercase tracking-wider flex items-center gap-2 shadow-md cursor-pointer disabled:opacity-50"
                >
                  {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                  <span>Guardar Producto</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
