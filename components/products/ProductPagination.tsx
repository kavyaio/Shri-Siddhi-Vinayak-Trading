import Link from 'next/link';
import { ChevronLeft, ChevronRight, MoreHorizontal } from 'lucide-react';
import { buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface ProductPaginationProps {
  currentPage: number;
  totalPages: number;
  searchParams: {
    brand?: string;
    category?: string;
    search?: string;
    featured?: string;
    page?: string;
  };
}

function getVisiblePages(currentPage: number, totalPages: number) {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, index) => index + 1);
  }

  if (currentPage <= 4) {
    return [1, 2, 3, 4, 5, 'ellipsis', totalPages - 1, totalPages] as const;
  }

  if (currentPage >= totalPages - 3) {
    return [1, 2, 'ellipsis', totalPages - 4, totalPages - 3, totalPages - 2, totalPages - 1, totalPages] as const;
  }

  return [1, 'ellipsis', currentPage - 1, currentPage, currentPage + 1, 'ellipsis', totalPages] as const;
}

export function ProductPagination({
  currentPage,
  totalPages,
  searchParams,
}: ProductPaginationProps) {
  const createPageHref = (page: number) => {
    const params = new URLSearchParams();

    if (searchParams.brand) params.set('brand', searchParams.brand);
    if (searchParams.category) params.set('category', searchParams.category);
    if (searchParams.search) params.set('search', searchParams.search);
    if (searchParams.featured) params.set('featured', searchParams.featured);
    if (page > 1) params.set('page', String(page));

    const queryString = params.toString();
    return queryString ? `/products?${queryString}` : '/products';
  };

  const visiblePages = getVisiblePages(currentPage, totalPages);

  return (
    <nav
      aria-label="Products pagination"
      className="flex flex-wrap items-center justify-center gap-2"
    >
      <Link
        href={createPageHref(currentPage - 1)}
        aria-disabled={currentPage === 1}
        className={cn(
          buttonVariants({ variant: 'outline', size: 'sm' }),
          currentPage === 1 && 'pointer-events-none opacity-50'
        )}
      >
        <ChevronLeft className="h-4 w-4" />
        Prev
      </Link>

      {visiblePages.map((page, index) =>
        page === 'ellipsis' ? (
          <span
            key={`ellipsis-${index}`}
            className="flex h-9 w-9 items-center justify-center text-text-muted"
          >
            <MoreHorizontal className="h-4 w-4" />
          </span>
        ) : (
          <Link
            key={page}
            href={createPageHref(page)}
            aria-current={page === currentPage ? 'page' : undefined}
            className={cn(
              buttonVariants({ variant: page === currentPage ? 'default' : 'outline', size: 'sm' }),
              'min-w-9 px-3',
              page === currentPage && 'bg-navy text-white hover:bg-navy/90'
            )}
          >
            {page}
          </Link>
        )
      )}

      <Link
        href={createPageHref(currentPage + 1)}
        aria-disabled={currentPage === totalPages}
        className={cn(
          buttonVariants({ variant: 'outline', size: 'sm' }),
          currentPage === totalPages && 'pointer-events-none opacity-50'
        )}
      >
        Next
        <ChevronRight className="h-4 w-4" />
      </Link>
    </nav>
  );
}
