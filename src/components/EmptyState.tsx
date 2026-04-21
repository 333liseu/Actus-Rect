import type { ReactNode } from "react";

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-16 px-8 gap-4 text-slate-500">
      <div className="w-14 h-14 rounded-2xl bg-slate-100 text-slate-500 flex items-center justify-center">
        {icon}
      </div>
      <div className="space-y-1">
        <h3 className="font-bold text-slate-800 text-base">{title}</h3>
        {description && <p className="text-sm text-slate-500 max-w-md">{description}</p>}
      </div>
      {action}
    </div>
  );
}
