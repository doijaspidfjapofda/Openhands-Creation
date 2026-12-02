import type {
  Book,
  BookSource,
  PurchaseStatus,
  ReadingRequirement,
  ReadingStatus,
} from './types';

export type PurchaseFilter = PurchaseStatus | 'all' | 'owned';

export interface BookFilters {
  query?: string;
  source?: BookSource | 'all';
  requirement?: ReadingRequirement | 'all';
  purchase?: PurchaseFilter;
  reading?: ReadingStatus | 'all';
}

export function matchesPurchaseFilter(book: Book, filter: PurchaseFilter): boolean {
  if (filter === 'all') return true;
  if (filter === 'owned') {
    return (
      book.purchaseStatus === 'bought' ||
      book.purchaseStatus === 'borrowed' ||
      book.purchaseStatus === 'ebook'
    );
  }
  return book.purchaseStatus === filter;
}

export function filterBooks(books: Book[], filters: BookFilters): Book[] {
  const query = filters.query?.trim().toLowerCase() ?? '';
  return books.filter((book) => {
    if (query) {
      const haystack = `${book.title} ${book.author}`.toLowerCase();
      if (!haystack.includes(query)) return false;
    }
    if (filters.source && filters.source !== 'all' && book.source !== filters.source) return false;
    if (
      filters.requirement &&
      filters.requirement !== 'all' &&
      book.requirement !== filters.requirement
    ) {
      return false;
    }
    if (!matchesPurchaseFilter(book, filters.purchase ?? 'all')) return false;
    if (filters.reading && filters.reading !== 'all' && book.readingStatus !== filters.reading) {
      return false;
    }
    return true;
  });
}
