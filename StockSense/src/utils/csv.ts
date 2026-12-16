import { Product } from '../types';

export interface CsvImportResult {
  products: Omit<Product, 'id' | 'businessId' | 'createdAt' | 'updatedAt'>[];
  errors: string[];
}

function splitCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

/**
 * Parses CSV text into product records for bulk import.
 * Expected headers (case-insensitive):
 * name, sku, barcode, category, quantity, purchasePrice, sellingPrice, minThreshold, maxThreshold, safetyStock, supplierName, leadTimeDays, unit
 */
export function parseProductsCsv(
  csvText: string,
  defaultSupplierId = 'sup-1',
  defaultSupplierName = 'General Wholesale'
): CsvImportResult {
  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  if (lines.length < 2) {
    return {
      products: [],
      errors: ['CSV must contain a header row and at least one product row.'],
    };
  }

  const headers = splitCsvLine(lines[0]).map((h) => h.toLowerCase().replace(/\s+/g, ''));
  const colIndex = (names: string[]) =>
    headers.findIndex((h) => names.some((n) => h === n.toLowerCase()));

  const idxName = colIndex(['name', 'productname']);
  const idxSku = colIndex(['sku']);
  const idxBarcode = colIndex(['barcode', 'ean', 'upc']);
  const idxCategory = colIndex(['category']);
  const idxQty = colIndex(['quantity', 'qty', 'stock']);
  const idxPurchase = colIndex(['purchaseprice', 'costprice', 'cost']);
  const idxSelling = colIndex(['sellingprice', 'price', 'mrp']);
  const idxMin = colIndex(['minthreshold', 'minstock', 'min']);
  const idxMax = colIndex(['maxthreshold', 'maxstock', 'max']);
  const idxSafety = colIndex(['safetystock', 'safety']);
  const idxSupplier = colIndex(['suppliername', 'supplier']);
  const idxLead = colIndex(['leadtimedays', 'leadtime']);
  const idxUnit = colIndex(['unit']);

  if (idxName === -1 || idxSku === -1) {
    return {
      products: [],
      errors: ['Missing required CSV columns: "name" and "sku".'],
    };
  }

  const products: Omit<Product, 'id' | 'businessId' | 'createdAt' | 'updatedAt'>[] = [];
  const errors: string[] = [];

  for (let rowIdx = 1; rowIdx < lines.length; rowIdx++) {
    const cols = splitCsvLine(lines[rowIdx]);
    const name = cols[idxName] ?? '';
    const sku = cols[idxSku] ?? '';

    if (!name || !sku) {
      errors.push(`Row ${rowIdx + 1}: Missing product name or SKU.`);
      continue;
    }

    const num = (idx: number, fallback: number) => {
      if (idx === -1 || !cols[idx]) return fallback;
      const parsed = Number(cols[idx]);
      return Number.isFinite(parsed) && parsed >= 0 ? parsed : fallback;
    };

    products.push({
      name,
      sku,
      barcode: idxBarcode !== -1 && cols[idxBarcode] ? cols[idxBarcode] : `890${Date.now().toString().slice(-7)}${rowIdx}`,
      category: idxCategory !== -1 && cols[idxCategory] ? cols[idxCategory] : 'General',
      quantity: Math.floor(num(idxQty, 0)),
      purchasePrice: num(idxPurchase, 10),
      sellingPrice: num(idxSelling, 15),
      minThreshold: Math.floor(num(idxMin, 10)),
      maxThreshold: Math.floor(num(idxMax, 100)),
      safetyStock: Math.floor(num(idxSafety, 5)),
      supplierId: defaultSupplierId,
      supplierName: idxSupplier !== -1 && cols[idxSupplier] ? cols[idxSupplier] : defaultSupplierName,
      leadTimeDays: Math.max(1, Math.floor(num(idxLead, 3))),
      unit: idxUnit !== -1 && cols[idxUnit] ? cols[idxUnit] : 'units',
    });
  }

  return { products, errors };
}

export const SAMPLE_PRODUCT_CSV = `name,sku,barcode,category,quantity,purchasePrice,sellingPrice,minThreshold,maxThreshold,safetyStock,supplierName,leadTimeDays,unit
Organic Green Tea 100g,BEV-101,8901234560101,Beverages,42,120,180,15,90,8,FreshLeaf Distributors,4,packs
Vitamin D3 Tablets 60s,PHM-205,8901234560205,Pharmacy,12,180,295,20,100,10,MedCore Pharma Supply,3,bottles`;
