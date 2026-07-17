import { Metadata } from 'next';
import { createClient } from '@/lib/supabase/server';
import { ProductGrid } from '@/components/products/ProductGrid';
import { ProductFilter } from '@/components/products/ProductFilter';
import { ProductPagination } from '@/components/products/ProductPagination';
import { getMergedBrands, getMergedCategories } from '@/lib/constants';
import type { ProductWithRelations, Brand, Category } from '@/types';

export const metadata: Metadata = {
  title: 'All Products',
  description: 'Browse our complete catalog of industrial tools, power tools, welding accessories, safety equipment, and more.',
};

const PRODUCTS_PER_PAGE = 12;

interface Props {
  searchParams: Promise<{
    brand?: string;
    category?: string;
    search?: string;
    featured?: string;
    page?: string;
  }>;
}

export default async function ProductsPage({ searchParams }: Props) {
  const params = await searchParams;
  const supabase = await createClient();
  const requestedPage = Number.parseInt(params.page || '1', 10);
  const currentPage = Number.isFinite(requestedPage) && requestedPage > 0 ? requestedPage : 1;

  const [brandRes, categoryRes, brandsRes, categoriesRes] = await Promise.all([
    params.brand
      ? supabase.from('brands').select('id').eq('slug', params.brand).single()
      : Promise.resolve({ data: null, error: null }),
    params.category
      ? supabase.from('categories').select('id').eq('slug', params.category).single()
      : Promise.resolve({ data: null, error: null }),
    supabase.from('brands').select('*').order('name'),
    supabase.from('categories').select('*').is('parent_id', null).order('name'),
  ]);

  const brandId = brandRes.data?.id;
  const categoryId = categoryRes.data?.id;
  let countQuery = supabase
    .from('products')
    .select('id', { count: 'exact', head: true })
    .eq('is_available', true);

  if (brandId) {
    countQuery = countQuery.eq('brand_id', brandId);
  }

  if (categoryId) {
    countQuery = countQuery.eq('category_id', categoryId);
  }

  if (params.search) {
    countQuery = countQuery.ilike('name', `%${params.search}%`);
  }

  if (params.featured === 'true') {
    countQuery = countQuery.eq('is_featured', true);
  }

  const countRes = await countQuery;

  const totalProducts = countRes.count || 0;
  const totalPages = Math.max(1, Math.ceil(totalProducts / PRODUCTS_PER_PAGE));
  const safeCurrentPage = Math.min(currentPage, totalPages);
  const from = (safeCurrentPage - 1) * PRODUCTS_PER_PAGE;
  const to = from + PRODUCTS_PER_PAGE - 1;

  let productsQuery = supabase
    .from('products')
    .select(`
      *,
      brand:brands(id, name, slug, logo_url),
      category:categories(id, name, slug)
    `)
    .eq('is_available', true)
    .order('created_at', { ascending: false })
    .range(from, to);

  if (brandId) {
    productsQuery = productsQuery.eq('brand_id', brandId);
  }

  if (categoryId) {
    productsQuery = productsQuery.eq('category_id', categoryId);
  }

  if (params.search) {
    productsQuery = productsQuery.ilike('name', `%${params.search}%`);
  }

  if (params.featured === 'true') {
    productsQuery = productsQuery.eq('is_featured', true);
  }

  const productsRes = await productsQuery;

  const products = (productsRes.data || []) as ProductWithRelations[];
  const brands = getMergedBrands(brandsRes.data || []) as Brand[];
  const categories = getMergedCategories(categoriesRes.data || []) as Category[];

  return (
    <div className="min-h-screen bg-bg pt-24 pb-16">
      <div className="mx-auto max-w-7xl px-4 lg:px-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="font-[var(--font-heading)] text-3xl font-extrabold text-text-dark sm:text-4xl">
            All <span className="text-navy">Products</span>
          </h1>
          <p className="mt-2 text-text-muted">
            {totalProducts} products available
          </p>
        </div>

        {/* Filters */}
        <ProductFilter
          brands={brands}
          categories={categories}
          currentBrand={params.brand}
          currentCategory={params.category}
          currentSearch={params.search}
        />

        {/* Grid */}
        <div className="mt-8">
          <ProductGrid products={products} />
        </div>

        {totalProducts > PRODUCTS_PER_PAGE && (
          <div className="mt-10">
            <ProductPagination
              currentPage={safeCurrentPage}
              totalPages={totalPages}
              searchParams={params}
            />
          </div>
        )}
      </div>
    </div>
  );
}
