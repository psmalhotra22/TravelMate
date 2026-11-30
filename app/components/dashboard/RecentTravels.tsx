
import Link from "next/link";
import {
  ArrowUpRight,
  MapPin,
  Plus,
  Route,
} from "lucide-react";

export interface TravelRecord {
  id: string;
  date: string;
  from: string;
  to: string;
  distance: number;
  amount: number;
}

interface RecentTravelsProps {
  records?: TravelRecord[];
}

export default function RecentTravels({
  records = [],
}: RecentTravelsProps) {
  return (
    <section className="panel">
      <div className="panel-heading">
        <h3>Recent Travel Records</h3>

        <Link href="/travel/history">
          View all <ArrowUpRight size={14} />
        </Link>
      </div>

      {records.length === 0 ? (
        <div className="empty-state">
          <div className="stat-icon blue">
            <Route size={22} />
          </div>

          <h3>No travel records yet</h3>

          <p>
            Your daily journeys will appear here once you add them.
          </p>

          <Link href="/travel/add" className="primary-button">
            <Plus size={16} />
            Add Your First Travel
          </Link>
        </div>
      ) : (
        <div className="table-wrapper">
          <table className="travel-table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Journey</th>
                <th>Distance</th>
                <th>Amount</th>
              </tr>
            </thead>

            <tbody>
              {records.map((record) => (
                <tr key={record.id}>
                  <td>{record.date}</td>

                  <td>
                    <div className="journey-cell">
                      <MapPin size={14} />
                      {record.from} → {record.to}
                    </div>
                  </td>

                  <td>{record.distance} KM</td>

                  <td>
                    ₹{record.amount.toLocaleString("en-IN")}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
