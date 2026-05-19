import React from 'react';

interface Props {
  icon: React.ReactNode;
  iconBg: string;
  title: string;
  desc: string;
}

export default function ToolHeader({ icon, iconBg, title, desc }: Props) {
  return (
    <div className="flex items-start gap-4">
      <div className={`flex-shrink-0 rounded-xl p-3 ${iconBg}`}>{icon}</div>
      <div>
        <h1 className="text-xl font-bold text-slate-900">{title}</h1>
        <p className="mt-0.5 text-sm text-slate-500">{desc}</p>
      </div>
    </div>
  );
}
