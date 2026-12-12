// The product photo a brand attaches to its brief. For the example brand it is a committed file
// under data/media/products/; every scene still for a deal of that brand is made from it, so the
// same product appears in every clip. A brand with no reference gets an unlabelled product.
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { z } from "zod";
import { normalizeText } from "../../shared/format";

export const PRODUCTS_FOLDER = path.join("media", "products");
const FILE_NAME = /^[A-Za-z0-9_-]{1,80}\.jpg$/;

const ProductSchema = z.object({
  brand: z.string().min(1),
  file: z.string().regex(FILE_NAME),
  /** What the product looks like, in English, for the scene description. */
  description: z.string().min(1).max(300),
  madeWith: z.string().optional(),
});
const ManifestSchema = z.object({ products: z.array(ProductSchema) });

export interface ProductReference {
  brand: string;
  file: string;
  description: string;
  /** The photo, as JPEG bytes. */
  image: Buffer;
}

const key = (brand: string) => normalizeText(brand).replace(/[^a-z0-9]/g, "");

export class ProductReferences {
  private readonly byBrand = new Map<string, ProductReference>();
  readonly dir: string;

  constructor(dataDir: string | null) {
    this.dir = dataDir ? path.join(dataDir, PRODUCTS_FOLDER) : "";
    const manifest = dataDir ? path.join(this.dir, "manifest.json") : "";
    if (!manifest || !existsSync(manifest)) return;
    try {
      for (const product of ManifestSchema.parse(JSON.parse(readFileSync(manifest, "utf8"))).products) {
        const file = path.join(this.dir, product.file);
        if (!existsSync(file)) continue;
        this.byBrand.set(key(product.brand), { brand: product.brand, file: product.file, description: product.description, image: readFileSync(file) });
      }
    } catch (error) {
      console.warn("[content] data/media/products/manifest.json could not be read: no product references.", error instanceof Error ? error.message.slice(0, 200) : error);
    }
  }

  find(brand: string): ProductReference | null {
    return this.byBrand.get(key(brand)) ?? null;
  }

  has(file: string): boolean {
    return [...this.byBrand.values()].some((product) => product.file === file);
  }
}
