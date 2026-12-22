// ============================================================
// CONFIGURACIÓN CENTRALIZADA — MODO OPERATIVO DEL NEGOCIO
// ============================================================
// Cambiando BUSINESS_MODE a 'local' se restaura el menú completo
// de cocina propia, IVA, compras de materia prima y RRHH sin
// haber eliminado tablas, rutas ni datos históricos.
// ============================================================

export type BusinessMode = 'fazon' | 'local'

export const BUSINESS_MODE: BusinessMode = 'fazon'
export const IS_FAZON_MODE = BUSINESS_MODE === 'fazon'

// ID oficial del producto Agua sin Gas en public.productos
export const FAZON_WATER_PRODUCT_ID = '2e452d5b-9d90-47a7-ae2e-134cc55ef7bd'

// Packs estándar para carga rápida de bebidas (ej. packs de 12 botellas)
export const FAZON_DEFAULT_PACK_SIZE = 12

// Filtro de productos de stock activos en Modo Fazón (solo bebidas / aguas / hielo)
export function isFazonStockProduct(product: {
  id?: string
  nombre?: string | null
  familias?: { nombre?: string | null } | null
}): boolean {
  if (!IS_FAZON_MODE) return true
  if (product.id === FAZON_WATER_PRODUCT_ID) return true
  const familyName = (product.familias?.nombre || '').toLowerCase()
  const prodName = (product.nombre || '').toLowerCase()
  return /bebida/i.test(familyName) || /agua|bebida|hielo|gaseosa|sin alcohol/i.test(prodName)
}

// Normalización sin acentos para comparar nombres de rubros de caja
function normalizeText(value?: string | null): string {
  return (value || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
}

// Rubros (conceptos y subconceptos) activos en Caja simplificada — Modo Fazón
// Ingresos: Ventas / Recaudación (MP y Transferencias) y Rendimientos MP
// Egresos: Tercerización (Graciela), Bebidas sin Alcohol, Logística, Marketing / Comisiones,
//          Comisiones MP, Ingresos Brutos, Administración y Monotributo.
const FAZON_ACTIVE_SUBCONCEPTS_NORMALIZED = new Set([
  // Ingresos
  'ventas',
  'ventas / recaudacion',
  'mercado pago',
  'transferencias',
  'rendimientos mp',
  // Egresos operativos
  'tercerizacion (graciela)',
  'tercerizacion',
  'bebidas sin alcohol',
  'logistica',
  'marketing',
  'comisiones agencias / coord.',
  'comisiones agencias',
  'comisiones mp',
  'ingresos brutos',
  'monotributo',
  'honorarios / salario',
  'contadores',
  'abogados',
])

const FAZON_ACTIVE_CONCEPTS_NORMALIZED = new Set([
  'ventas',
  'tercerizacion',
  'materia prima', // contiene "Bebidas sin Alcohol"
  'egr. varios',   // contiene Logistica, Marketing, Comisiones Agencias / Coord., Comisiones MP
  'impuestos',     // contiene Ingresos Brutos y Monotributo
  'administracion',
])

export function isFazonActiveSubconcept(subconceptName?: string | null): boolean {
  if (!IS_FAZON_MODE) return true
  return FAZON_ACTIVE_SUBCONCEPTS_NORMALIZED.has(normalizeText(subconceptName))
}

export function isFazonActiveConcept(
  conceptName?: string | null,
  conceptSubconcepts?: { name?: string | null }[]
): boolean {
  if (!IS_FAZON_MODE) return true
  if (conceptSubconcepts && conceptSubconcepts.length > 0) {
    return conceptSubconcepts.some((s) => isFazonActiveSubconcept(s.name))
  }
  return FAZON_ACTIVE_CONCEPTS_NORMALIZED.has(normalizeText(conceptName))
}
