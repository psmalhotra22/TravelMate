
"use client";

import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import Link from "next/link";

import {
  getAppSettings,
  type AppSettings,
} from "../../../../lib/app-settings";

import {
  ArrowLeft,
  CalendarDays,
  MapPin,
  Route,
  Wallet,
  Clock,
  FileText,
  Save,
  CheckCircle2,
  AlertCircle,
  IndianRupee,
  Calculator,
} from "lucide-react";

const STORAGE_KEY = "travelmate_records_v1";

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

const getLocalDate = () => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

const formatCurrency = (amount: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);

// Calculate eligible allowance chronologically.
const calculateMonthlyUsage = (
  records: TravelRecord[],
  ratePerKm: number,
  monthlyLimit: number
) => {
  const sortedRecords = [...records].sort((a, b) => {
    const dateDifference = a.date.localeCompare(b.date);

    if (dateDifference !== 0) return dateDifference;

    return a.createdAt.localeCompare(b.createdAt);
  });

  let remaining = monthlyLimit;
  let totalEligible = 0;

  for (const record of sortedRecords) {
    const distance = Math.max(0, Number(record.distance) || 0);
    const amount = distance * ratePerKm;
    const eligible = Math.min(amount, remaining);

    totalEligible += eligible;
    remaining = Math.max(0, remaining - eligible);
  }

  return totalEligible;
};

export default function AddTravelPage() {
  const [appSettings, setAppSettings] = useState<AppSettings>({
    ratePerKm: 5,
    monthlyLimit: 3000,
  });

  // Keep date empty during prerendering.
  const [date, setDate] = useState("");

  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [purpose, setPurpose] = useState("Office Work");
  const [distance, setDistance] = useState("");
  const [travelMode, setTravelMode] = useState("Two Wheeler");
  const [notes, setNotes] = useState("");

  const [records, setRecords] = useState<TravelRecord[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  // Load current date after the component mounts.
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      setDate(getLocalDate());
    });

    return () => cancelAnimationFrame(frame);
  }, []);

  // Load settings and listen for changes.
  useEffect(() => {
    const loadSettings = () => {
      setAppSettings(getAppSettings());
    };

    const frame = requestAnimationFrame(loadSettings);

    window.addEventListener(
      "travelmate-settings-updated",
      loadSettings
    );

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener(
        "travelmate-settings-updated",
        loadSettings
      );
    };
  }, []);

  // Load saved travel records.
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
        setErrorMessage("Unable to load saved travel records.");
      }

      setIsLoaded(true);
    });

    return () => cancelAnimationFrame(frame);
  }, []);

  // Selected month.
  const selectedMonth = date.slice(0, 7);

  const monthlyRecords = records.filter(
    (record) => record.date?.slice(0, 7) === selectedMonth
  );

  // Current settings.
  const ratePerKm = appSettings.ratePerKm;
  const monthlyLimit = appSettings.monthlyLimit;

  // Recalculate saved records using current settings.
  const monthlyUsed = calculateMonthlyUsage(
    monthlyRecords,
    ratePerKm,
    monthlyLimit
  );

  const monthlyRemaining = Math.max(
    0,
    monthlyLimit - monthlyUsed
  );

  // Current form calculation.
  const enteredDistance = Number(distance) || 0;
  const calculatedAmount = enteredDistance * ratePerKm;

  // Calculate allowance used before the new trip.
  const usedBeforeThisTrip = calculateMonthlyUsage(
    monthlyRecords.filter((record) => record.date <= date),
    ratePerKm,
    monthlyLimit
  );

  const remainingBeforeThisTrip = Math.max(
    0,
    monthlyLimit - usedBeforeThisTrip
  );

  const eligibleAmount = Math.min(
    calculatedAmount,
    remainingBeforeThisTrip
  );

  const totalTrips = monthlyRecords.length;

  const totalDistance = monthlyRecords.reduce(
    (total, record) =>
      total + (Number(record.distance) || 0),
    0
  );

  const allowancePercentage =
    monthlyLimit > 0
      ? Math.min(100, (monthlyUsed / monthlyLimit) * 100)
      : 0;

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    setSuccessMessage("");
    setErrorMessage("");

    if (!isLoaded || !date) {
      setErrorMessage("Please wait while your page loads.");
      return;
    }

    if (!from.trim() || !to.trim()) {
      setErrorMessage(
        "Please enter both starting point and destination."
      );
      return;
    }

    if (from.trim().toLowerCase() === to.trim().toLowerCase()) {
      setErrorMessage(
        "Starting point and destination cannot be the same."
      );
      return;
    }

    if (!Number.isFinite(enteredDistance) || enteredDistance <= 0) {
      setErrorMessage(
        "Please enter a valid distance greater than 0."
      );
      return;
    }

    const createdAt = new Date().toISOString();

    const newRecord: TravelRecord = {
      id: crypto.randomUUID(),
      date,
      from: from.trim(),
      to: to.trim(),
      purpose,
      distance: enteredDistance,
      travelMode,
      notes: notes.trim(),
      amount: calculatedAmount,
      eligibleAmount,
      createdAt,
    };

    const updatedRecords = [...records, newRecord];

    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(updatedRecords)
      );

      setRecords(updatedRecords);

      setFrom("");
      setTo("");
      setDistance("");
      setNotes("");
      setPurpose("Office Work");
      setTravelMode("Two Wheeler");

      setSuccessMessage("Travel record saved successfully!");

      window.setTimeout(() => {
        setSuccessMessage("");
      }, 4000);
    } catch (error) {
      console.error("Unable to save travel record:", error);
      setErrorMessage(
        "Unable to save your record. Please try again."
      );
    }
  };

  return (
    <div className="travel-entry-page">
      <div className="page-heading">
        <Link href="/dashboard" className="back-link">
          <ArrowLeft size={17} />
          Back to Dashboard
        </Link>

        <div>
          <h1>Add Travel Record</h1>
          <p>
            Record your journey and calculate your travel allowance.
          </p>
        </div>
      </div>

      {!isLoaded && (
        <div className="success-message">
          Loading your saved travel records...
        </div>
      )}

      {successMessage && (
        <div className="success-message">
          <CheckCircle2 size={19} />
          {successMessage}
        </div>
      )}

      {errorMessage && (
        <div className="limit-warning">
          <AlertCircle size={19} />
          {errorMessage}
        </div>
      )}

      <div className="travel-entry-layout">
        <form className="travel-form" onSubmit={handleSubmit}>
          <div className="form-section-heading">
            <div className="form-section-icon">
              <Route size={20} />
            </div>
            <div>
              <h2>Journey Details</h2>
              <p>Enter your travel information below.</p>
            </div>
          </div>

          <div className="form-grid">
            <div className="field">
              <label htmlFor="travel-date">Travel Date</label>
              <div className="input-with-icon">
                <CalendarDays size={18} />
                <input
                  id="travel-date"
                  type="date"
                  value={date}
                  onChange={(event) => setDate(event.target.value)}
                  required
                />
              </div>
            </div>

            <div className="field">
              <label htmlFor="travel-purpose">
                Purpose of Travel
              </label>
              <select
                id="travel-purpose"
                value={purpose}
                onChange={(event) => setPurpose(event.target.value)}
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
              <label htmlFor="from">From</label>
              <div className="input-with-icon">
                <MapPin size={18} />
                <input
                  id="from"
                  type="text"
                  placeholder="Starting location"
                  value={from}
                  onChange={(event) => setFrom(event.target.value)}
                  required
                />
              </div>
            </div>

            <div className="field">
              <label htmlFor="to">To</label>
              <div className="input-with-icon">
                <MapPin size={18} />
                <input
                  id="to"
                  type="text"
                  placeholder="Destination"
                  value={to}
                  onChange={(event) => setTo(event.target.value)}
                  required
                />
              </div>
            </div>

            <div className="field">
              <label htmlFor="distance">Total Distance (KM)</label>
              <div className="input-with-icon">
                <Route size={18} />
                <input
                  id="distance"
                  type="number"
                  placeholder="Enter distance manually"
                  min="0.1"
                  step="0.1"
                  value={distance}
                  onChange={(event) => setDistance(event.target.value)}
                  required
                />
              </div>
            </div>

            <div className="field">
              <label htmlFor="travel-mode">Travel Mode</label>
              <select
                id="travel-mode"
                value={travelMode}
                onChange={(event) => setTravelMode(event.target.value)}
              >
                <option>Two Wheeler</option>
                <option>Four Wheeler</option>
                <option>Public Transport</option>
                <option>Other</option>
              </select>
            </div>
          </div>

          <div className="field">
            <label htmlFor="notes">
              Additional Notes (Optional)
            </label>
            <div className="input-with-icon">
              <FileText size={18} />
              <textarea
                id="notes"
                placeholder="Add any additional travel details..."
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
                rows={4}
              />
            </div>
          </div>

          <div className="calculation-box">
            <div className="form-section-heading">
              <Calculator size={20} />
              <h2>Travel Calculation</h2>
            </div>

            <div className="calculation-row">
              <span>Distance</span>
              <strong>{enteredDistance.toFixed(1)} KM</strong>
            </div>

            <div className="calculation-row">
              <span>Rate per KM</span>
              <strong>{formatCurrency(ratePerKm)}</strong>
            </div>

            <div className="calculation-row">
              <span>Total Travel Amount</span>
              <strong>{formatCurrency(calculatedAmount)}</strong>
            </div>

            <div className="calculation-row eligible-row">
              <span>Eligible Reimbursement</span>
              <strong>{formatCurrency(eligibleAmount)}</strong>
            </div>

            {calculatedAmount > remainingBeforeThisTrip && (
              <div className="limit-warning">
                <AlertCircle size={17} />
                Monthly limit will be reached. Only the remaining
                allowance is eligible.
              </div>
            )}
          </div>

          <button
            type="submit"
            className="save-button"
            disabled={!isLoaded || !date}
          >
            <Save size={19} />
            Save Travel Record
          </button>
        </form>

        <aside className="travel-side-panel">
          <div className="allowance-summary">
            <div className="form-section-heading">
              <div className="form-section-icon">
                <Wallet size={20} />
              </div>
              <div>
                <h2>Monthly Allowance</h2>
                <p>{selectedMonth || "Loading month..."}</p>
              </div>
            </div>

            <div className="allowance-amount">
              <span>Remaining Balance</span>
              <h2>{formatCurrency(monthlyRemaining)}</h2>
            </div>

            <div className="allowance-progress">
              <div
                className="allowance-progress-fill"
                style={{
                  width: `${allowancePercentage}%`,
                }}
              />
            </div>

            <div className="allowance-row">
              <span>Monthly Limit</span>
              <strong>{formatCurrency(monthlyLimit)}</strong>
            </div>

            <div className="allowance-row">
              <span>Used Allowance</span>
              <strong>{formatCurrency(monthlyUsed)}</strong>
            </div>
          </div>

          <div className="quick-summary">
            <h3>Monthly Summary</h3>

            <div className="allowance-row">
              <span>
                <Route size={16} />
                Total Distance
              </span>
              <strong>{totalDistance.toFixed(1)} KM</strong>
            </div>

            <div className="allowance-row">
              <span>
                <IndianRupee size={16} />
                Total Eligible
              </span>
              <strong>{formatCurrency(monthlyUsed)}</strong>
            </div>

            <div className="allowance-row">
              <span>
                <Clock size={16} />
                Total Trips
              </span>
              <strong>{totalTrips}</strong>
            </div>
          </div>

          <div className="travel-tip">
            <div className="form-section-icon">
              <CheckCircle2 size={19} />
            </div>
            <div>
              <h3>TravelMate Tip</h3>
              <p>
                Enter the actual distance travelled. Your reimbursement
                is calculated at ₹{ratePerKm} per KM, subject to the
                ₹{monthlyLimit.toLocaleString("en-IN")} monthly limit.
              </p>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
