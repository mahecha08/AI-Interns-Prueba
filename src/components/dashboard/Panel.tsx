import type { ReactNode } from "react";

export function Panel({
  titulo,
  descripcion,
  children,
}: {
  titulo: string;
  descripcion?: string;
  children: ReactNode;
}) {
  return (
    <section className="min-w-0 rounded-xl border border-foreground/10 p-4 sm:p-5">
      <h2 className="text-lg font-semibold">{titulo}</h2>
      {descripcion && <p className="text-sm text-foreground/70">{descripcion}</p>}
      <div className="mt-4">{children}</div>
    </section>
  );
}
