
import type { LucideIcon } from "lucide-react";

interface StatsCardProps {
  title: string;
  value: string;
  description: string;
  icon: LucideIcon;
  color: "blue" | "green" | "purple" | "orange";
}

export default function StatsCard({
  title,
  value,
  description,
  icon: Icon,
  color,
}: StatsCardProps) {
  return (
    <article className="stat-card">
      <div className="stat-top">
        <span>{title}</span>

        <div className={`stat-icon ${color}`}>
          <Icon size={20} />
        </div>
      </div>

      <h2>{value}</h2>

      <span className="stat-note">{description}</span>
    </article>
  );
}
