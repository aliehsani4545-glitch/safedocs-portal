import { LucideIcon } from 'lucide-react';

interface PageHeaderProps {
  icon: LucideIcon;
  title: string;
  description: string;
  iconColor?: string;
}

export default function PageHeader({ icon: Icon, title, description, iconColor = 'text-brand-600' }: PageHeaderProps) {
  return (
    <div className="flex items-start gap-4 mb-6">
      <div className={`p-2.5 rounded-xl bg-slate-100 dark:bg-slate-700 ${iconColor}`}>
        <Icon size={22} />
      </div>
      <div>
        <h1 className="page-title">{title}</h1>
        <p className="page-subtitle">{description}</p>
      </div>
    </div>
  );
}
