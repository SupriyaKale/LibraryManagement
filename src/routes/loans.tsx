import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { api, useLibrary } from "@/lib/library-store";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { Toaster } from "@/components/ui/sonner";

export const Route = createFileRoute("/loans")({
  head: () => ({
    meta: [
      { title: "Loans — Maplewood Library" },
      { name: "description", content: "Record borrowings and returns." },
    ],
  }),
  component: LoansPage,
});

function LoansPage() {
  const loans = useLibrary(() => api.listLoans());
  const books = useLibrary(() => api.listBooks());
  const members = useLibrary(() => api.listMembers());
  const [open, setOpen] = useState(false);
  const [bookId, setBookId] = useState("");
  const [memberId, setMemberId] = useState("");

  const active = loans.filter((l) => !l.returned_at);
  const history = loans.filter((l) => l.returned_at).sort((a, b) => (b.returned_at! > a.returned_at! ? 1 : -1));
  const availableBooks = books.filter((b) => b.copies_available > 0);

  return (
    <div className="space-y-6">
      <Toaster />
      <div className="flex items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">Loans</h1>
          <p className="text-sm text-muted-foreground mt-1">{active.length} active · {history.length} returned</p>
        </div>
        <Dialog open={open} onOpenChange={(o) => { setOpen(o); if (!o) { setBookId(""); setMemberId(""); } }}>
          <DialogTrigger asChild><Button>Record borrowing</Button></DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>New loan</DialogTitle></DialogHeader>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const r = api.borrow(bookId, memberId);
                if (r.ok) { toast.success("Loan recorded"); setOpen(false); setBookId(""); setMemberId(""); }
                else toast.error(r.error ?? "Failed");
              }}
              className="space-y-4"
            >
              <div>
                <Label>Book</Label>
                <Select value={bookId} onValueChange={setBookId} required>
                  <SelectTrigger><SelectValue placeholder="Select a book" /></SelectTrigger>
                  <SelectContent>
                    {availableBooks.map((b) => (
                      <SelectItem key={b.id} value={b.id}>{b.title} — {b.author} ({b.copies_available} left)</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Member</Label>
                <Select value={memberId} onValueChange={setMemberId} required>
                  <SelectTrigger><SelectValue placeholder="Select a member" /></SelectTrigger>
                  <SelectContent>
                    {members.map((m) => (<SelectItem key={m.id} value={m.id}>{m.name}</SelectItem>))}
                  </SelectContent>
                </Select>
              </div>
              <DialogFooter><Button type="submit" disabled={!bookId || !memberId}>Borrow</Button></DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <Tabs defaultValue="active">
        <TabsList>
          <TabsTrigger value="active">Active ({active.length})</TabsTrigger>
          <TabsTrigger value="history">History ({history.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="active" className="mt-4">
          <div className="rounded-lg border border-border bg-card overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-secondary/60 text-left">
                <tr>
                  <th className="px-4 py-3 font-medium">Book</th>
                  <th className="px-4 py-3 font-medium">Member</th>
                  <th className="px-4 py-3 font-medium">Borrowed</th>
                  <th className="px-4 py-3"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {active.map((l) => {
                  const b = books.find((x) => x.id === l.book_id);
                  const m = members.find((x) => x.id === l.member_id);
                  const days = Math.floor((Date.now() - new Date(l.borrowed_at).getTime()) / 86400000);
                  return (
                    <tr key={l.id} className="hover:bg-secondary/30">
                      <td className="px-4 py-3 font-medium">{b?.title}</td>
                      <td className="px-4 py-3 text-muted-foreground">{m?.name}</td>
                      <td className="px-4 py-3 text-muted-foreground">
                        {new Date(l.borrowed_at).toLocaleDateString()} <Badge variant="secondary" className="ml-2">{days}d ago</Badge>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Button size="sm" onClick={() => { const r = api.returnLoan(l.id); if (r.ok) toast.success("Returned"); }}>Mark returned</Button>
                      </td>
                    </tr>
                  );
                })}
                {active.length === 0 && (
                  <tr><td colSpan={4} className="px-4 py-12 text-center text-muted-foreground">No active loans.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </TabsContent>

        <TabsContent value="history" className="mt-4">
          <div className="rounded-lg border border-border bg-card overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-secondary/60 text-left">
                <tr>
                  <th className="px-4 py-3 font-medium">Book</th>
                  <th className="px-4 py-3 font-medium">Member</th>
                  <th className="px-4 py-3 font-medium">Borrowed</th>
                  <th className="px-4 py-3 font-medium">Returned</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {history.map((l) => {
                  const b = books.find((x) => x.id === l.book_id);
                  const m = members.find((x) => x.id === l.member_id);
                  return (
                    <tr key={l.id}>
                      <td className="px-4 py-3 font-medium">{b?.title}</td>
                      <td className="px-4 py-3 text-muted-foreground">{m?.name}</td>
                      <td className="px-4 py-3 text-muted-foreground">{new Date(l.borrowed_at).toLocaleDateString()}</td>
                      <td className="px-4 py-3 text-muted-foreground">{new Date(l.returned_at!).toLocaleDateString()}</td>
                    </tr>
                  );
                })}
                {history.length === 0 && (
                  <tr><td colSpan={4} className="px-4 py-12 text-center text-muted-foreground">No returns yet.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
