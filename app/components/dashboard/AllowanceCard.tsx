
import { Wallet, TrendingUp } from "lucide-react";

interface AllowanceCardProps {
  limit?: number;
  used?: number;
}

export default function AllowanceCard({
  limit = 3000,
  used = 0,
}: AllowanceCardProps) {
  const remaining = Math.max(0, limit - used);

  const percentage =
    limit > 0
      ? Math.min((used / limit) * 100, 100)
      : 0;

  return (
    <section className="panel allowance-card">
      <div className="panel-heading">
        <h3>Monthly Allowance</h3>

        <div className="stat-icon blue">
          <Wallet size={19} />
        </div>
      </div>

      <span className="stat-note">Remaining balance</span>

      <div className="allowance-amount">
        ₹{remaining.toLocaleString("en-IN")}
      </div>

      <div className="allowance-progress">
        <div style={{ width: `${percentage}%` }} />
      </div>

      <div className="allowance-row">
        <span>Monthly limit</span>
        <strong>₹{limit.toLocaleString("en-IN")}</strong>
      </div>

      <div className="allowance-row">
        <span>Used amount</span>
        <strong>₹{used.toLocaleString("en-IN")}</strong>
      </div>

      <div className="allowance-row">
        <span>Remaining</span>
        <strong className="remaining-amount">
          ₹{remaining.toLocaleString("en-IN")}
        </strong>
      </div>

      <div className="allowance-insight">
        <TrendingUp size={16} />
        <span>
          {percentage.toFixed(0)}% of your monthly allowance used
        </span>
      </div>
    </section>
  );
}
