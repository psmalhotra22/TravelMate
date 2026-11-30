
"use client";

import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Search,
  CalendarDays,
  MapPin,
  Route,
  Pencil,
  Trash2,
  X,
  Save,
  IndianRupee,
  Filter,
  ReceiptText,
} from "lucide-react";

const STORAGE_KEY = "travelmate_records_v1";
const RATE_PER_KM = 5;

interface TravelRecord {
  id: string;
  date: string;
  from: string;
  to: string;
  purpose: string;
  distance: number;
  travelMode: string;
  notes: string;
  amount: number;
  eligibleAmount: number;
  createdAt: string;
}

const formatCurrency = (amount: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);

const formatDate = (date: string) => {
  if (!date) return "-";

  return new Date(`${date}T00:00:00`).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

export default function TravelHistoryPage() {
  const [records, setRecords] = useState<TravelRecord[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);

  const [search, setSearch] = useState("");
  const [selectedMonth, setSelectedMonth] = useState("all");

  const [editingRecord, setEditingRecord] = useState<TravelRecord | null>(
    null
  );

  const [successMessage, setSuccessMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      try {
        const stored = localStorage.getItem(STORAGE_KEY);

        if (stored) {
          const parsed: unknown = JSON.parse(stored);

          if (Array.isArray(parsed)) {
            setRecords(parsed as TravelRecord[]);
          }
        }
      } catch (error) {
        console.error("Unable to load travel records:", error);
        setErrorMessage("Unable to load travel records.");
      }

      setIsLoaded(true);
    });

    return () => cancelAnimationFrame(frame);
  }, []);

  const saveRecords = (updatedRecords: TravelRecord[]) => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedRecords));
      setRecords(updatedRecords);
      setErrorMessage("");
      return true;
    } catch (error) {
      console.error("Unable to save travel records:", error);
      setErrorMessage("Unable to save changes. Please try again.");
      return false;
    }
  };

  const months = useMemo(() => {
    return Array.from(
      new Set(
        records
          .map((record) => record.date?.slice(0, 7))
          .filter(Boolean)
      )
    ).sort((a, b) => b.localeCompare(a));
  }, [records]);

  const filteredRecords = useMemo(() => {
    return records
      .filter((record) => {
        const searchText = search.toLowerCase().trim();

        const matchesSearch =
          !searchText ||
          record.from?.toLowerCase().includes(searchText) ||
          record.to?.toLowerCase().includes(searchText) ||
          record.purpose?.toLowerCase().includes(searchText) ||
          record.travelMode?.toLowerCase().includes(searchText);

        const matchesMonth =
          selectedMonth === "all" ||
          record.date?.startsWith(selectedMonth);

        return matchesSearch && matchesMonth;
      })
      .sort((a, b) => {
        return b.date.localeCompare(a.date) ||
          b.createdAt.localeCompare(a.createdAt);
      });
  }, [records, search, selectedMonth]);

  const totalDistance = filteredRecords.reduce(
    (total, record) => total + Number(record.distance || 0),
    0
  );

  const totalAmount = filteredRecords.reduce(
    (total, record) => total + Number(record.amount || 0),
    0
  );

  const totalEligible = filteredRecords.reduce(
    (total, record) => total + Number(record.eligibleAmount || 0),
    0
  );

  const handleDelete = (id: string) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this travel record?"
    );

    if (!confirmed) return;

    const updatedRecords = records.filter((record) => record.id !== id);

    if (saveRecords(updatedRecords)) {
      setSuccessMessage("Travel record deleted successfully.");
      setTimeout(() => setSuccessMessage(""), 3000);
    }
  };

  const handleEditSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!editingRecord) return;

    if (
      !editingRecord.from.trim() ||
      !editingRecord.to.trim() ||
      !editingRecord.date
    ) {
      setErrorMessage("Please complete all required fields.");
      return;
    }

    if (
      editingRecord.from.trim().toLowerCase() ===
      editingRecord.to.trim().toLowerCase()
    ) {
      setErrorMessage("Starting point and destination cannot be the same.");
      return;
    }

    const distance = Number(editingRecord.distance);

    if (!Number.isFinite(distance) || distance <= 0) {
      setErrorMessage("Please enter a valid distance.");
      return;
    }

    const updatedRecord: TravelRecord = {
      ...editingRecord,
      from: editingRecord.from.trim(),
      to: editingRecord.to.trim(),
      distance,
      amount: distance * RATE_PER_KM,
    };

    const updatedRecords = records.map((record) =>
      record.id === updatedRecord.id ? updatedRecord : record
    );

    if (saveRecords(updatedRecords)) {
      setEditingRecord(null);
      setSuccessMessage("Travel record updated successfully.");
      setTimeout(() => setSuccessMessage(""), 3000);
    }
  };

  return (
    <div className="history-page">
      <div className="page-heading">
        <Link href="/dashboard" className="back-link">
          <ArrowLeft size={17} />
          Back to Dashboard
        </Link>

        <div className="history-heading-row">
          <div>
            <h1>Travel History</h1>
            <p>View, search, and manage all your travel records.</p>
          </div>

          <Link href="/travel/add" className="primary-button">
            + Add Travel
          </Link>
        </div>
      </div>

      {successMessage && (
        <div className="success-message">
          {successMessage}
        </div>
      )}

      {errorMessage && (
        <div className="limit-warning">
          {errorMessage}
        </div>
      )}

      <div className="history-stats-grid">
        <div className="history-stat-card">
          <div className="history-stat-icon">
            <ReceiptText size={21} />
          </div>
          <span>Total Trips</span>
          <h2>{filteredRecords.length}</h2>
        </div>

        <div className="history-stat-card">
          <div className="history-stat-icon">
            <Route size={21} />
          </div>
          <span>Total Distance</span>
          <h2>{totalDistance.toFixed(1)} KM</h2>
        </div>

        <div className="history-stat-card">
          <div className="history-stat-icon">
            <IndianRupee size={21} />
          </div>
          <span>Total Travel Amount</span>
          <h2>{formatCurrency(totalAmount)}</h2>
        </div>

        <div className="history-stat-card">
          <div className="history-stat-icon">
            <IndianRupee size={21} />
          </div>
          <span>Eligible Amount</span>
          <h2>{formatCurrency(totalEligible)}</h2>
        </div>
      </div>

      <section className="history-panel">
        <div className="history-toolbar">
          <div className="history-search">
            <Search size={19} />
            <input
              type="search"
              placeholder="Search location or purpose..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>

          <div className="history-filter">
            <Filter size={18} />
            <select
              value={selectedMonth}
              onChange={(event) => setSelectedMonth(event.target.value)}
              aria-label="Filter by month"
            >
              <option value="all">All Months</option>
              {months.map((month) => (
                <option key={month} value={month}>
                  {new Date(`${month}-01T00:00:00`).toLocaleDateString(
                    "en-IN",
                    { month: "long", year: "numeric" }
                  )}
                </option>
              ))}
            </select>
          </div>
        </div>

        {!isLoaded ? (
          <div className="history-empty">
            Loading travel records...
          </div>
        ) : filteredRecords.length === 0 ? (
          <div className="history-empty">
            <div className="history-empty-icon">
              <Route size={30} />
            </div>
            <h3>No travel records found</h3>
            <p>
              {records.length === 0
                ? "Start by adding your first travel record."
                : "Try changing your search or month filter."}
            </p>

            {records.length === 0 && (
              <Link href="/travel/add" className="primary-button">
                Add Your First Trip
              </Link>
            )}
          </div>
        ) : (
          <>
            <div className="history-table-wrapper">
              <table className="history-table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Journey</th>
                    <th>Purpose</th>
                    <th>Distance</th>
                    <th>Amount</th>
                    <th>Eligible</th>
                    <th>Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredRecords.map((record) => (
                    <tr key={record.id}>
                      <td>
                        <div className="history-date">
                          <CalendarDays size={15} />
                          {formatDate(record.date)}
                        </div>
                      </td>

                      <td>
                        <div className="journey-cell">
                          <strong>{record.from}</strong>
                          <span>
                            <MapPin size={13} />
                            {record.to}
                          </span>
                        </div>
                      </td>

                      <td>
                        <span className="purpose-badge">
                          {record.purpose}
                        </span>
                      </td>

                      <td>
                        <strong>{Number(record.distance).toFixed(1)} KM</strong>
                      </td>

                      <td>{formatCurrency(Number(record.amount || 0))}</td>

                      <td>
                        <strong className="eligible-amount">
                          {formatCurrency(
                            Number(record.eligibleAmount || 0)
                          )}
                        </strong>
                      </td>

                      <td>
                        <div className="history-actions">
                          <button
                            type="button"
                            className="icon-action edit-action"
                            title="Edit record"
                            aria-label="Edit record"
                            onClick={() => setEditingRecord({ ...record })}
                          >
                            <Pencil size={17} />
                          </button>

                          <button
                            type="button"
                            className="icon-action delete-action"
                            title="Delete record"
                            aria-label="Delete record"
                            onClick={() => handleDelete(record.id)}
                          >
                            <Trash2 size={17} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="history-footer">
              Showing {filteredRecords.length} of {records.length} travel
              records
            </div>
          </>
        )}
      </section>

      {editingRecord && (
        <div
          className="edit-modal-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setEditingRecord(null);
              setErrorMessage("");
            }
          }}
        >
          <div
            className="edit-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="edit-modal-title"
          >
            <div className="edit-modal-header">
              <div>
                <h2 id="edit-modal-title">Edit Travel Record</h2>
                <p>Update your journey details.</p>
              </div>

              <button
                type="button"
                className="icon-action"
                onClick={() => {
                  setEditingRecord(null);
                  setErrorMessage("");
                }}
                aria-label="Close edit form"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleEditSubmit}>
              <div className="edit-form-grid">
                <div className="field">
                  <label htmlFor="edit-date">Date</label>
                  <input
                    id="edit-date"
                    type="date"
                    value={editingRecord.date}
                    onChange={(event) =>
                      setEditingRecord({
                        ...editingRecord,
                        date: event.target.value,
                      })
                    }
                    required
                  />
                </div>

                <div className="field">
                  <label htmlFor="edit-purpose">Purpose</label>
                  <select
                    id="edit-purpose"
                    value={editingRecord.purpose}
                    onChange={(event) =>
                      setEditingRecord({
                        ...editingRecord,
                        purpose: event.target.value,
                      })
                    }
                  >
                    <option>Office Work</option>
                    <option>Client Visit</option>
                    <option>Field Work</option>
                    <option>Document Collection</option>
                    <option>Bank Work</option>
                    <option>Other</option>
                  </select>
                </div>

                <div className="field">
                  <label htmlFor="edit-from">From</label>
                  <input
                    id="edit-from"
                    value={editingRecord.from}
                    onChange={(event) =>
                      setEditingRecord({
                        ...editingRecord,
                        from: event.target.value,
                      })
                    }
                    required
                  />
                </div>

                <div className="field">
                  <label htmlFor="edit-to">To</label>
                  <input
                    id="edit-to"
                    value={editingRecord.to}
                    onChange={(event) =>
                      setEditingRecord({
                        ...editingRecord,
                        to: event.target.value,
                      })
                    }
                    required
                  />
                </div>

                <div className="field">
                  <label htmlFor="edit-distance">Distance (KM)</label>
                  <input
                    id="edit-distance"
                    type="number"
                    min="0.1"
                    step="0.1"
                    value={editingRecord.distance}
                    onChange={(event) =>
                      setEditingRecord({
                        ...editingRecord,
                        distance: Number(event.target.value),
                      })
                    }
                    required
                  />
                </div>

                <div className="field">
                  <label htmlFor="edit-mode">Travel Mode</label>
                  <select
                    id="edit-mode"
                    value={editingRecord.travelMode}
                    onChange={(event) =>
                      setEditingRecord({
                        ...editingRecord,
                        travelMode: event.target.value,
                      })
                    }
                  >
                    <option>Two Wheeler</option>
                    <option>Four Wheeler</option>
                    <option>Public Transport</option>
                    <option>Other</option>
                  </select>
                </div>
              </div>

              <div className="field">
                <label htmlFor="edit-notes">Notes</label>
                <textarea
                  id="edit-notes"
                  rows={3}
                  value={editingRecord.notes || ""}
                  onChange={(event) =>
                    setEditingRecord({
                      ...editingRecord,
                      notes: event.target.value,
                    })
                  }
                />
              </div>

              <div className="edit-modal-footer">
                <button
                  type="button"
                  className="secondary-button"
                  onClick={() => {
                    setEditingRecord(null);
                    setErrorMessage("");
                  }}
                >
                  Cancel
                </button>

                <button type="submit" className="save-button">
                  <Save size={17} />
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
