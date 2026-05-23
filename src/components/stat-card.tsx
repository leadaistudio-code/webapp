export function StatCard({
  label,
  value,
  hint,
  icon,
  accent,
}: {
  label: string;
  value: React.ReactNode;
  hint?: string;
  icon?: React.ReactNode;
  accent?: string;
}) {
  return (
    <div className="spotlight conic-ring rounded-lg border border-border/70 bg-card/60 p-4 backdrop-blur-sm transition-transform duration-300 hover:-translate-y-1">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">{label}</p>
        {icon && (
          <span className="grid h-8 w-8 place-items-center rounded-md" style={{ backgroundColor: accent ? `${accent}22` : "var(--muted)", color: accent ?? "var(--muted-foreground)" }}>
            {icon}
          </span>
        )}
      </div>
      <p className="mt-2 text-3xl font-bold tracking-tight">{value}</p>
      {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}
