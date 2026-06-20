// Demo data layer using localStorage so the React frontend runs standalone in
// the Lovable preview. The shape mirrors the Django REST endpoints described
// in /backend/README.md — swap getStore() for `fetch(API_URL + ...)` to wire
// the React UI to the real Django backend.

export type Book = {
  id: string;
  title: string;
  author: string;
  isbn: string;
  copies_total: number;
  copies_available: number;
  created_at: string;
};

export type Member = {
  id: string;
  name: string;
  email: string;
  phone: string;
  created_at: string;
};

export type Loan = {
  id: string;
  book_id: string;
  member_id: string;
  borrowed_at: string;
  returned_at: string | null;
};

type Store = { books: Book[]; members: Member[]; loans: Loan[] };

const KEY = "library_store_v1";

const seed: Store = {
  books: [
    { id: "b1", title: "The Name of the Wind", author: "Patrick Rothfuss", isbn: "9780756404741", copies_total: 3, copies_available: 2, created_at: new Date().toISOString() },
    { id: "b2", title: "Project Hail Mary", author: "Andy Weir", isbn: "9780593135204", copies_total: 2, copies_available: 2, created_at: new Date().toISOString() },
    { id: "b3", title: "Pachinko", author: "Min Jin Lee", isbn: "9781455563937", copies_total: 1, copies_available: 0, created_at: new Date().toISOString() },
  ],
  members: [
    { id: "m1", name: "Ada Lovelace", email: "ada@example.com", phone: "555-0101", created_at: new Date().toISOString() },
    { id: "m2", name: "Grace Hopper", email: "grace@example.com", phone: "555-0102", created_at: new Date().toISOString() },
  ],
  loans: [
    { id: "l1", book_id: "b1", member_id: "m1", borrowed_at: new Date(Date.now() - 86400000 * 3).toISOString(), returned_at: null },
    { id: "l2", book_id: "b3", member_id: "m2", borrowed_at: new Date(Date.now() - 86400000 * 10).toISOString(), returned_at: null },
  ],
};

function read(): Store {
  if (typeof window === "undefined") return seed;
  const raw = window.localStorage.getItem(KEY);
  if (!raw) {
    window.localStorage.setItem(KEY, JSON.stringify(seed));
    return seed;
  }
  try { return JSON.parse(raw); } catch { return seed; }
}

function write(s: Store) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(KEY, JSON.stringify(s));
  window.dispatchEvent(new Event("library:change"));
}

const uid = () => Math.random().toString(36).slice(2, 10);

export const api = {
  // Books
  listBooks: (): Book[] => read().books,
  createBook: (data: Omit<Book, "id" | "created_at" | "copies_available"> & { copies_available?: number }) => {
    const s = read();
    const book: Book = {
      ...data,
      copies_available: data.copies_available ?? data.copies_total,
      id: uid(),
      created_at: new Date().toISOString(),
    };
    s.books.push(book);
    write(s);
    return book;
  },
  updateBook: (id: string, patch: Partial<Book>) => {
    const s = read();
    s.books = s.books.map((b) => (b.id === id ? { ...b, ...patch } : b));
    write(s);
  },
  deleteBook: (id: string) => {
    const s = read();
    s.books = s.books.filter((b) => b.id !== id);
    write(s);
  },

  // Members
  listMembers: (): Member[] => read().members,
  createMember: (data: Omit<Member, "id" | "created_at">) => {
    const s = read();
    const member: Member = { ...data, id: uid(), created_at: new Date().toISOString() };
    s.members.push(member);
    write(s);
    return member;
  },
  updateMember: (id: string, patch: Partial<Member>) => {
    const s = read();
    s.members = s.members.map((m) => (m.id === id ? { ...m, ...patch } : m));
    write(s);
  },
  deleteMember: (id: string) => {
    const s = read();
    s.members = s.members.filter((m) => m.id !== id);
    write(s);
  },

  // Loans
  listLoans: (): Loan[] => read().loans,
  activeLoans: (): Loan[] => read().loans.filter((l) => !l.returned_at),
  loansForMember: (memberId: string) => read().loans.filter((l) => l.member_id === memberId && !l.returned_at),
  borrow: (bookId: string, memberId: string): { ok: boolean; error?: string } => {
    const s = read();
    const book = s.books.find((b) => b.id === bookId);
    if (!book) return { ok: false, error: "Book not found" };
    if (book.copies_available <= 0) return { ok: false, error: "No copies available" };
    book.copies_available -= 1;
    s.loans.push({
      id: uid(),
      book_id: bookId,
      member_id: memberId,
      borrowed_at: new Date().toISOString(),
      returned_at: null,
    });
    write(s);
    return { ok: true };
  },
  returnLoan: (loanId: string): { ok: boolean; error?: string } => {
    const s = read();
    const loan = s.loans.find((l) => l.id === loanId);
    if (!loan) return { ok: false, error: "Loan not found" };
    if (loan.returned_at) return { ok: false, error: "Already returned" };
    loan.returned_at = new Date().toISOString();
    const book = s.books.find((b) => b.id === loan.book_id);
    if (book) book.copies_available += 1;
    write(s);
    return { ok: true };
  },
};

import { useEffect, useState } from "react";
// Returns an empty value on the server / first client render so SSR HTML
// matches pre-hydration output, then swaps to real data after mount.
export function useLibrary<T>(selector: () => T): T {
  const [val, setVal] = useState<T>(() => [] as unknown as T);
  useEffect(() => {
    const update = () => setVal(selector());
    update();
    window.addEventListener("library:change", update);
    window.addEventListener("storage", update);
    return () => {
      window.removeEventListener("library:change", update);
      window.removeEventListener("storage", update);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return val;
}
