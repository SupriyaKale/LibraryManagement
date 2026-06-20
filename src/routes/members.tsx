import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { api, useLibrary, type Member } from "@/lib/library-store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";

export const Route = createFileRoute("/members")({
  head: () => ({
    meta: [
      { title: "Members — Maplewood Library" },
      { name: "description", content: "Manage library members." },
    ],
  }),
  component: MembersPage,
});

function MemberForm({ initial, onSubmit, submitLabel }: { initial?: Member; onSubmit: (d: Omit<Member, "id" | "created_at">) => void; submitLabel: string }) {
  const [name, setName] = useState(initial?.name ?? "");
  const [email, setEmail] = useState(initial?.email ?? "");
  const [phone, setPhone] = useState(initial?.phone ?? "");
  return (
    <form onSubmit={(e) => { e.preventDefault(); onSubmit({ name, email, phone }); }} className="space-y-4">
      <div><Label>Name</Label><Input value={name} onChange={(e) => setName(e.target.value)} required /></div>
      <div><Label>Email</Label><Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required /></div>
      <div><Label>Phone</Label><Input value={phone} onChange={(e) => setPhone(e.target.value)} /></div>
      <DialogFooter><Button type="submit">{submitLabel}</Button></DialogFooter>
    </form>
  );
}

function MembersPage() {
  const members = useLibrary(() => api.listMembers());
  const loans = useLibrary(() => api.activeLoans());
  const books = useLibrary(() => api.listBooks());
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Member | null>(null);
  const [viewing, setViewing] = useState<Member | null>(null);

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">Members</h1>
          <p className="text-sm text-muted-foreground mt-1">{members.length} registered members</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild><Button>Add member</Button></DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>New member</DialogTitle></DialogHeader>
            <MemberForm submitLabel="Create" onSubmit={(d) => { api.createMember(d); setOpen(false); }} />
          </DialogContent>
        </Dialog>
      </div>

      <div className="rounded-lg border border-border bg-card overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-secondary/60 text-left">
            <tr>
              <th className="px-4 py-3 font-medium">Name</th>
              <th className="px-4 py-3 font-medium">Email</th>
              <th className="px-4 py-3 font-medium">Phone</th>
              <th className="px-4 py-3 font-medium">Books out</th>
              <th className="px-4 py-3"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {members.map((m) => {
              const count = loans.filter((l) => l.member_id === m.id).length;
              return (
                <tr key={m.id} className="hover:bg-secondary/30">
                  <td className="px-4 py-3 font-medium">{m.name}</td>
                  <td className="px-4 py-3 text-muted-foreground">{m.email}</td>
                  <td className="px-4 py-3 text-muted-foreground">{m.phone || "—"}</td>
                  <td className="px-4 py-3">{count}</td>
                  <td className="px-4 py-3 text-right">
                    <Button variant="ghost" size="sm" onClick={() => setViewing(m)}>View loans</Button>
                    <Button variant="ghost" size="sm" onClick={() => setEditing(m)}>Edit</Button>
                    <Button variant="ghost" size="sm" onClick={() => { if (confirm(`Delete ${m.name}?`)) api.deleteMember(m.id); }}>Delete</Button>
                  </td>
                </tr>
              );
            })}
            {members.length === 0 && (
              <tr><td colSpan={5} className="px-4 py-12 text-center text-muted-foreground">No members yet.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      <Dialog open={!!editing} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Edit member</DialogTitle></DialogHeader>
          {editing && <MemberForm initial={editing} submitLabel="Save" onSubmit={(d) => { api.updateMember(editing.id, d); setEditing(null); }} />}
        </DialogContent>
      </Dialog>

      <Dialog open={!!viewing} onOpenChange={(o) => !o && setViewing(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>{viewing?.name} — current loans</DialogTitle></DialogHeader>
          {viewing && (() => {
            const ls = loans.filter((l) => l.member_id === viewing.id);
            if (ls.length === 0) return <p className="text-sm text-muted-foreground">No active loans.</p>;
            return (
              <ul className="divide-y divide-border">
                {ls.map((l) => {
                  const b = books.find((x) => x.id === l.book_id);
                  return (
                    <li key={l.id} className="py-3 flex justify-between">
                      <span className="font-medium">{b?.title}</span>
                      <span className="text-sm text-muted-foreground">since {new Date(l.borrowed_at).toLocaleDateString()}</span>
                    </li>
                  );
                })}
              </ul>
            );
          })()}
        </DialogContent>
      </Dialog>
    </div>
  );
}
