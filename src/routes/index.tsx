import { createFileRoute, Link } from "@tanstack/react-router";
import { api, useLibrary } from "@/lib/library-store";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Dashboard — Maplewood Library" },
      { name: "description", content: "Overview of books, members, and active loans." },
    ],
  }),
  component: Dashboard,
});

function Stat({ label, value, to }: { label: string; value: number | string; to: string }) {
  return (
    <Link to={to} className="block rounded-lg border border-border bg-card p-6 hover:shadow-md transition-shadow">
      <div className="text-sm text-muted-foreground">{label}</div>
      <div className="mt-2 text-4xl font-serif font-bold text-primary">{value}</div>
    </Link>
  );
}

function Dashboard() {
  const books = useLibrary(() => api.listBooks());
  const members = useLibrary(() => api.listMembers());
  const active = useLibrary(() => api.activeLoans());

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-4xl font-bold">Welcome back</h1>
        <p className="mt-2 text-muted-foreground">A quiet morning at the library. Here's where things stand.</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Stat label="Books on shelf" value={books.length} to="/books" />
        <Stat label="Registered members" value={members.length} to="/members" />
        <Stat label="Active loans" value={active.length} to="/loans" />
      </div>

      <div className="rounded-lg border border-border bg-card p-6">
        <h2 className="text-xl font-bold mb-4">Currently borrowed</h2>
        {active.length === 0 ? (
          <p className="text-sm text-muted-foreground">No active loans right now.</p>
        ) : (
          <ul className="divide-y divide-border">
            {active.map((l) => {
              const book = books.find((b) => b.id === l.book_id);
              const member = members.find((m) => m.id === l.member_id);
              return (
                <li key={l.id} className="py-3 flex justify-between items-center">
                  <div>
                    <div className="font-medium">{book?.title ?? "Unknown book"}</div>
                    <div className="text-sm text-muted-foreground">borrowed by {member?.name ?? "?"}</div>
                  </div>
                  <div className="text-sm text-muted-foreground">
                    {new Date(l.borrowed_at).toLocaleDateString()}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
