import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { api, useLibrary, type Book } from "@/lib/library-store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";

export const Route = createFileRoute("/books")({
  head: () => ({
    meta: [
      { title: "Books — Maplewood Library" },
      { name: "description", content: "Manage the library's book catalog." },
    ],
  }),
  component: BooksPage,
});

function BookForm({ initial, onSubmit, submitLabel }: { initial?: Book; onSubmit: (data: Omit<Book, "id" | "created_at" | "copies_available"> & { copies_available?: number }) => void; submitLabel: string }) {
  const [title, setTitle] = useState(initial?.title ?? "");
  const [author, setAuthor] = useState(initial?.author ?? "");
  const [isbn, setIsbn] = useState(initial?.isbn ?? "");
  const [copies, setCopies] = useState(initial?.copies_total ?? 1);

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit({ title, author, isbn, copies_total: copies, copies_available: initial?.copies_available });
      }}
      className="space-y-4"
    >
      <div><Label>Title</Label><Input value={title} onChange={(e) => setTitle(e.target.value)} required /></div>
      <div><Label>Author</Label><Input value={author} onChange={(e) => setAuthor(e.target.value)} required /></div>
      <div><Label>ISBN</Label><Input value={isbn} onChange={(e) => setIsbn(e.target.value)} /></div>
      <div><Label>Total copies</Label><Input type="number" min={1} value={copies} onChange={(e) => setCopies(parseInt(e.target.value) || 1)} required /></div>
      <DialogFooter><Button type="submit">{submitLabel}</Button></DialogFooter>
    </form>
  );
}

function BooksPage() {
  const books = useLibrary(() => api.listBooks());
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Book | null>(null);
  const [query, setQuery] = useState("");

  const filtered = books.filter(
    (b) => b.title.toLowerCase().includes(query.toLowerCase()) || b.author.toLowerCase().includes(query.toLowerCase()),
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">Books</h1>
          <p className="text-sm text-muted-foreground mt-1">{books.length} titles in the catalog</p>
        </div>
        <div className="flex gap-2">
          <Input placeholder="Search title or author…" value={query} onChange={(e) => setQuery(e.target.value)} className="w-64" />
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild><Button>Add book</Button></DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>New book</DialogTitle></DialogHeader>
              <BookForm submitLabel="Create" onSubmit={(d) => { api.createBook(d); setOpen(false); }} />
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <div className="rounded-lg border border-border bg-card overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-secondary/60 text-left">
            <tr>
              <th className="px-4 py-3 font-medium">Title</th>
              <th className="px-4 py-3 font-medium">Author</th>
              <th className="px-4 py-3 font-medium">ISBN</th>
              <th className="px-4 py-3 font-medium">Availability</th>
              <th className="px-4 py-3"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {filtered.map((b) => (
              <tr key={b.id} className="hover:bg-secondary/30">
                <td className="px-4 py-3 font-medium">{b.title}</td>
                <td className="px-4 py-3 text-muted-foreground">{b.author}</td>
                <td className="px-4 py-3 font-mono text-xs text-muted-foreground">{b.isbn || "—"}</td>
                <td className="px-4 py-3">
                  <Badge variant={b.copies_available > 0 ? "default" : "secondary"}>
                    {b.copies_available} / {b.copies_total} available
                  </Badge>
                </td>
                <td className="px-4 py-3 text-right">
                  <Button variant="ghost" size="sm" onClick={() => setEditing(b)}>Edit</Button>
                  <Button variant="ghost" size="sm" onClick={() => { if (confirm(`Delete "${b.title}"?`)) api.deleteBook(b.id); }}>Delete</Button>
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr><td colSpan={5} className="px-4 py-12 text-center text-muted-foreground">No books found.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      <Dialog open={!!editing} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Edit book</DialogTitle></DialogHeader>
          {editing && (
            <BookForm
              initial={editing}
              submitLabel="Save"
              onSubmit={(d) => {
                const diff = d.copies_total - editing.copies_total;
                api.updateBook(editing.id, { ...d, copies_available: Math.max(0, editing.copies_available + diff) });
                setEditing(null);
              }}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
