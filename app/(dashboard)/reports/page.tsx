
"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import ExcelJS from "exceljs";

import {
  ArrowLeft,
  CalendarDays,
  Route,
  ReceiptText,
  IndianRupee,
  Wallet,
  TrendingUp,
  MapPin,
  FileText,
  Download,
  LoaderCircle,
} from "lucide-react";

import {
  getAppSettings,
  type AppSettings,
} from "../../../lib/app-settings";

const STORAGE_KEY = "travelmate_records_v1";

interface TravelRecord {
  id: string;
  date: string;
  from: string;
  to: string;
  purpose: string;
  distance: number;
  travelMode: string;
  notes?: string;
  amount: number;
  eligibleAmount: number;
  createdAt: string;
}

interface ReportRecord extends TravelRecord {
  calculatedAmount: number;
  reportEligibleAmount: number;
}

interface DailySummary {
  date: string;
  trips: number;
  distance: number;
  amount: number;
  eligible: number;
}

function getCurrentMonth() {
  const date = new Date();

  return `${date.getFullYear()}-${String(
    date.getMonth() + 1
  ).padStart(2, "0")}`;
}

function formatCurrency(amount: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}

function formatDate(date: string) {
  if (!date) return "-";

  const [year, month, day] = date.split("-");

  return `${day}-${month}-${year}`;
}

function formatDateTime(value?: string) {
  if (!value) return "-";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "-";

  return date.toLocaleString("en-IN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function getMonthName(month: string) {
  if (!month) return "";

  const [year, monthNumber] = month.split("-");

  return new Date(
    Number(year),
    Number(monthNumber) - 1
  ).toLocaleDateString("en-IN", {
    month: "long",
    year: "numeric",
  });
}

export default function ReportsPage() {
  const [records, setRecords] = useState<TravelRecord[]>([]);
  const [selectedMonth, setSelectedMonth] = useState("");

  const [appSettings, setAppSettings] = useState<AppSettings>({
    ratePerKm: 5,
    monthlyLimit: 3000,
  });

  const [isLoaded, setIsLoaded] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const ratePerKm = appSettings.ratePerKm;
  const monthlyLimit = appSettings.monthlyLimit;

  // Initialize month after client rendering.
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      setSelectedMonth(getCurrentMonth());
    });

    return () => cancelAnimationFrame(frame);
  }, []);

  // Load settings and listen for changes.
  useEffect(() => {
    const updateSettings = () => {
      setAppSettings(getAppSettings());
    };

    const frame = requestAnimationFrame(updateSettings);

    window.addEventListener(
      "travelmate-settings-updated",
      updateSettings
    );

    return () => {
      cancelAnimationFrame(frame);

      window.removeEventListener(
        "travelmate-settings-updated",
        updateSettings
      );
    };
  }, []);

  // Load saved records.
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      try {
        const savedRecords = localStorage.getItem(STORAGE_KEY);

        if (savedRecords) {
          const parsed: unknown = JSON.parse(savedRecords);

          if (Array.isArray(parsed)) {
            setRecords(parsed as TravelRecord[]);
          }
        }
      } catch (error) {
        console.error("Unable to load travel records:", error);
        setErrorMessage("Unable to load saved travel records.");
      } finally {
        setIsLoaded(true);
      }
    });

    return () => cancelAnimationFrame(frame);
  }, []);

  // Calculate monthly records using current settings.
  const monthlyRecords = useMemo((): ReportRecord[] => {
    if (!selectedMonth) return [];

    const selectedRecords = records
      .filter(
        (record) => record.date?.slice(0, 7) === selectedMonth
      )
      .sort(
        (a, b) =>
          a.date.localeCompare(b.date) ||
          (a.createdAt || "").localeCompare(b.createdAt || "")
      );

    const result = selectedRecords.reduce(
      (acc, record) => {
        const distance = Math.max(
          0,
          Number(record.distance) || 0
        );

        const calculatedAmount = distance * ratePerKm;

        const reportEligibleAmount = Math.min(
          calculatedAmount,
          acc.remaining
        );

        return {
          remaining: Math.max(
            0,
            acc.remaining - reportEligibleAmount
          ),
          items: [
            ...acc.items,
            {
              ...record,
              calculatedAmount,
              reportEligibleAmount,
            },
          ],
        };
      },
      {
        remaining: monthlyLimit,
        items: [] as ReportRecord[],
      }
    );

    return result.items;
  }, [records, selectedMonth, ratePerKm, monthlyLimit]);

  // Monthly statistics.
  const totalTrips = monthlyRecords.length;

  const totalDistance = monthlyRecords.reduce(
    (total, record) =>
      total + Number(record.distance || 0),
    0
  );

  const totalAmount = monthlyRecords.reduce(
    (total, record) => total + record.calculatedAmount,
    0
  );

  const eligibleAmount = monthlyRecords.reduce(
    (total, record) => total + record.reportEligibleAmount,
    0
  );

  const remainingAllowance = Math.max(
    0,
    monthlyLimit - eligibleAmount
  );

  const exceededAmount = Math.max(
    0,
    totalAmount - eligibleAmount
  );

  const averageDistance =
    totalTrips > 0 ? totalDistance / totalTrips : 0;

  const progressPercentage =
    monthlyLimit > 0
      ? Math.min(100, (eligibleAmount / monthlyLimit) * 100)
      : 0;

  // Purpose-wise breakdown.
  const purposeBreakdown = useMemo(() => {
    const grouped = monthlyRecords.reduce<Record<string, number>>(
      (acc, record) => {
        const purpose = record.purpose || "Other";

        return {
          ...acc,
          [purpose]:
            (acc[purpose] || 0) + record.calculatedAmount,
        };
      },
      {}
    );

    return Object.entries(grouped).sort(
      (a, b) => b[1] - a[1]
    );
  }, [monthlyRecords]);

  // Date-wise breakdown.
  const dailyBreakdown = useMemo((): DailySummary[] => {
    const grouped = monthlyRecords.reduce<
      Record<string, DailySummary>
    >((acc, record) => {
      const existing = acc[record.date] || {
        date: record.date,
        trips: 0,
        distance: 0,
        amount: 0,
        eligible: 0,
      };

      return {
        ...acc,
        [record.date]: {
          date: record.date,
          trips: existing.trips + 1,
          distance:
            existing.distance + Number(record.distance || 0),
          amount:
            existing.amount + record.calculatedAmount,
          eligible:
            existing.eligible + record.reportEligibleAmount,
        },
      };
    }, {});

    return Object.values(grouped).sort((a, b) =>
      b.date.localeCompare(a.date)
    );
  }, [monthlyRecords]);

  // Export a print-ready Conveyance Expense Claim Voucher.
  const handleExport = async () => {
    if (monthlyRecords.length === 0) {
      setErrorMessage("No travel records available for this month.");
      return;
    }

    setIsExporting(true);
    setErrorMessage("");

    try {
      const workbook = new ExcelJS.Workbook();
      workbook.creator = "TravelMate";
      workbook.lastModifiedBy = "TravelMate";
      workbook.subject = "Conveyance Expense Claim Voucher";
      workbook.title = `Conveyance Expense Claim Voucher - ${getMonthName(selectedMonth)}`;
      workbook.created = new Date();
      workbook.modified = new Date();

      const sheet = workbook.addWorksheet("Claim Voucher", {
        pageSetup: {
          paperSize: 9, // A4
          orientation: "landscape",
          fitToPage: true,
          fitToWidth: 1,
          fitToHeight: 1,
          margins: {
            left: 0.2,
            right: 0.2,
            top: 0.35,
            bottom: 0.35,
            header: 0.15,
            footer: 0.15,
          },
        },
        properties: { defaultRowHeight: 21 },
        views: [{ state: "normal", showGridLines: false }],
      });

      const navy = "1B3A5F";
      const blue = "24527A";
      const teal = "087C83";
      const paleBlue = "DCE7F2";
      const lightBlue = "F1F5F9";
      const borderColor = "AFC3D8";
      const white = "FFFFFF";
      const dark = "172B45";

      // Seven columns match the voucher's travel-detail layout.
      sheet.columns = [
        { key: "date", width: 15 },
        { key: "from", width: 19 },
        { key: "to", width: 23 },
        { key: "purpose", width: 23 },
        { key: "distance", width: 14 },
        { key: "mode", width: 19 },
        { key: "amount", width: 17 },
      ];

      const applyBorder = (cell: ExcelJS.Cell) => {
        cell.border = {
          top: { style: "thin", color: { argb: borderColor } },
          left: { style: "thin", color: { argb: borderColor } },
          bottom: { style: "thin", color: { argb: borderColor } },
          right: { style: "thin", color: { argb: borderColor } },
        };
      };


      // Voucher title and company name.
      sheet.mergeCells("A1:G1");
      const titleCell = sheet.getCell("A1");
      titleCell.value = "CONVEYANCE EXPENSE CLAIM VOUCHER";
      titleCell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: navy } };
      titleCell.font = { name: "Arial", size: 15, bold: true, color: { argb: white } };
      titleCell.alignment = { horizontal: "center", vertical: "middle" };
      sheet.getRow(1).height = 29;

      sheet.mergeCells("A2:G2");
      const companyCell = sheet.getCell("A2");
      companyCell.value = "Process Services India Pvt. Ltd.";
      companyCell.font = { name: "Arial", size: 10, bold: true, color: { argb: navy } };
      companyCell.alignment = { horizontal: "center", vertical: "middle" };
      sheet.getRow(2).height = 23;
      sheet.getRow(3).height = 12;

      // Employee and claim details.
      const detailRows = [
        ["LOCATION", "BATALA", "EMPLOYEE NAME", "Parminder Singh"],
        ["EMPLOYEE ID", "C306905", "CLAIM MONTH", getMonthName(selectedMonth)],
      ];

      detailRows.forEach((details, index) => {
        const rowNumber = 4 + index;
        sheet.mergeCells(`B${rowNumber}:C${rowNumber}`);
        sheet.mergeCells(`E${rowNumber}:G${rowNumber}`);
        const [leftLabel, leftValue, rightLabel, rightValue] = details;
        sheet.getCell(`A${rowNumber}`).value = leftLabel;
        sheet.getCell(`B${rowNumber}`).value = leftValue;
        sheet.getCell(`D${rowNumber}`).value = rightLabel;
        sheet.getCell(`E${rowNumber}`).value = rightValue;

        for (const address of [`A${rowNumber}`, `D${rowNumber}`]) {
          const cell = sheet.getCell(address);
          cell.font = { name: "Arial", size: 9, bold: true, color: { argb: blue } };
          cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: lightBlue } };
          cell.alignment = { vertical: "middle", wrapText: true };
          applyBorder(cell);
        }
        for (const address of [`B${rowNumber}`, `E${rowNumber}`]) {
          const cell = sheet.getCell(address);
          cell.font = { name: "Arial", size: 10, bold: true, color: { argb: dark } };
          cell.alignment = { vertical: "middle", wrapText: true };
          applyBorder(cell);
        }
        sheet.getRow(rowNumber).height = 22;
      });

      sheet.getRow(6).height = 12;

      // Travel details section.
      sheet.mergeCells("A7:G7");
      const travelSection = sheet.getCell("A7");
      travelSection.value = "TRAVEL DETAILS";
      travelSection.fill = { type: "pattern", pattern: "solid", fgColor: { argb: teal } };
      travelSection.font = { name: "Arial", size: 10, bold: true, color: { argb: white } };
      travelSection.alignment = { vertical: "middle", horizontal: "left" };
      sheet.getRow(7).height = 23;

      const travelHeaders = [
        "Date",
        "From Location",
        "To Location",
        "Purpose of Travel",
        "Distance (KM)",
        "Mode of Travel",
        "Amount (₹)",
      ];
      const headerRow = sheet.addRow(travelHeaders);
      headerRow.height = 27;
      headerRow.eachCell((cell) => {
        cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: blue } };
        cell.font = { name: "Arial", size: 9, bold: true, color: { argb: white } };
        cell.alignment = { horizontal: "center", vertical: "middle", wrapText: true };
        applyBorder(cell);
      });

      monthlyRecords.forEach((record) => {
        const row = sheet.addRow([
          formatDate(record.date),
          record.from || "-",
          record.to || "-",
          record.purpose || "Other",
          Number(record.distance) || 0,
          record.travelMode || "-",
          record.calculatedAmount,
        ]);
        row.height = 22;
        row.eachCell((cell, columnNumber) => {
          cell.font = { name: "Arial", size: 9, color: { argb: dark } };
          cell.alignment = {
            vertical: "middle",
            horizontal: columnNumber === 5 || columnNumber === 7 ? "right" : "left",
            wrapText: true,
          };
          if (row.number % 2 === 0) {
            cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: lightBlue } };
          }
          applyBorder(cell);
        });
        row.getCell(5).numFmt = "0.##";
        row.getCell(7).numFmt = '"₹"#,##0.00';
      });

      const totalRowNumber = sheet.rowCount + 1;
      sheet.mergeCells(`A${totalRowNumber}:D${totalRowNumber}`);
      const totalLabel = sheet.getCell(`A${totalRowNumber}`);
      totalLabel.value = "TOTAL";
      totalLabel.font = { name: "Arial", size: 10, bold: true, color: { argb: navy } };
      totalLabel.fill = { type: "pattern", pattern: "solid", fgColor: { argb: paleBlue } };
      totalLabel.alignment = { horizontal: "center", vertical: "middle" };
      applyBorder(totalLabel);

      const totalDistanceCell = sheet.getCell(`E${totalRowNumber}`);
      totalDistanceCell.value = { formula: `SUM(E9:E${totalRowNumber - 1})` };
      totalDistanceCell.numFmt = "0.##";
      const totalAmountCell = sheet.getCell(`G${totalRowNumber}`);
      totalAmountCell.value = { formula: `SUM(G9:G${totalRowNumber - 1})` };
      totalAmountCell.numFmt = '"₹"#,##0.00';

      for (const cell of [totalDistanceCell, sheet.getCell(`F${totalRowNumber}`), totalAmountCell]) {
        cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: paleBlue } };
        cell.font = { name: "Arial", size: 10, bold: true, color: { argb: navy } };
        cell.alignment = { horizontal: "center", vertical: "middle" };
        applyBorder(cell);
      }
      sheet.getRow(totalRowNumber).height = 25;
      sheet.getRow(totalRowNumber + 1).height = 13;

      // Verification and approval section.
      const approvalTitleRow = totalRowNumber + 2;
      sheet.mergeCells(`A${approvalTitleRow}:G${approvalTitleRow}`);
      const approvalTitle = sheet.getCell(`A${approvalTitleRow}`);
      approvalTitle.value = "VERIFICATION & APPROVAL";
      approvalTitle.fill = { type: "pattern", pattern: "solid", fgColor: { argb: teal } };
      approvalTitle.font = { name: "Arial", size: 10, bold: true, color: { argb: white } };
      approvalTitle.alignment = { vertical: "middle", horizontal: "left" };
      sheet.getRow(approvalTitleRow).height = 23;

      const approvalHeaderRow = approvalTitleRow + 1;
      const approvalHeaders = [
        "Verification Status",
        "Name",
        "Designation",
        "Employee ID",
        "Signature",
      ];
      // The five approval columns are laid out across the seven voucher columns.
      sheet.mergeCells(`B${approvalHeaderRow}:C${approvalHeaderRow}`);
      sheet.mergeCells(`D${approvalHeaderRow}:E${approvalHeaderRow}`);
      sheet.getCell(`A${approvalHeaderRow}`).value = approvalHeaders[0];
      sheet.getCell(`B${approvalHeaderRow}`).value = approvalHeaders[1];
      sheet.getCell(`D${approvalHeaderRow}`).value = approvalHeaders[2];
      sheet.getCell(`F${approvalHeaderRow}`).value = approvalHeaders[3];
      sheet.getCell(`G${approvalHeaderRow}`).value = approvalHeaders[4];
      for (const address of [
        `A${approvalHeaderRow}`,
        `B${approvalHeaderRow}`,
        `D${approvalHeaderRow}`,
        `F${approvalHeaderRow}`,
        `G${approvalHeaderRow}`,
      ]) {
        const cell = sheet.getCell(address);
        cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: blue } };
        cell.font = { name: "Arial", size: 9, bold: true, color: { argb: white } };
        cell.alignment = { horizontal: "center", vertical: "middle", wrapText: true };
        applyBorder(cell);
      }
      sheet.getRow(approvalHeaderRow).height = 30;

      const approvals = [
        ["Prepared by", "PARMINDER SINGH", "CONSULTANT", "C306905", ""],
        ["Checked by", "KIRANBIR KAUR", "RM", "90123213", ""],
        ["Approved by", "LAXMISHREE", "RHS", "243261", ""],
      ];

      approvals.forEach((approval, index) => {
        const rowNumber = approvalHeaderRow + index + 1;
        sheet.mergeCells(`B${rowNumber}:C${rowNumber}`);
        sheet.mergeCells(`D${rowNumber}:E${rowNumber}`);
        sheet.getCell(`A${rowNumber}`).value = approval[0];
        sheet.getCell(`B${rowNumber}`).value = approval[1];
        sheet.getCell(`D${rowNumber}`).value = approval[2];
        sheet.getCell(`F${rowNumber}`).value = approval[3];
        sheet.getCell(`G${rowNumber}`).value = approval[4];

        for (const address of [
          `A${rowNumber}`,
          `B${rowNumber}`,
          `D${rowNumber}`,
          `F${rowNumber}`,
          `G${rowNumber}`,
        ]) {
          const cell = sheet.getCell(address);
          cell.font = { name: "Arial", size: 9, color: { argb: dark } };
          cell.alignment = {
            vertical: "middle",
            horizontal: address.startsWith("F") || address.startsWith("G") ? "center" : "left",
            wrapText: true,
          };
          if (index % 2 === 0) {
            cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: lightBlue } };
          }
          applyBorder(cell);
        }
        sheet.getRow(rowNumber).height = 34;
      });

      // Keep the voucher centered and fit it to a single A4 landscape page.
      sheet.pageSetup.printArea = `A1:G${approvalHeaderRow + approvals.length}`;
      sheet.pageSetup.horizontalCentered = true;
      sheet.pageSetup.verticalCentered = false;
      sheet.pageSetup.fitToPage = true;
      sheet.pageSetup.fitToWidth = 1;
      sheet.pageSetup.fitToHeight = 1;
      sheet.views = [{ state: "normal", showGridLines: false }];

      const buffer = await workbook.xlsx.writeBuffer();
      const blob = new Blob([buffer as BlobPart], {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `Conveyance_Claim_Voucher_${selectedMonth}.xlsx`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
    } catch (error) {
      console.error("Excel export failed:", error);
      setErrorMessage("Excel export failed. Please try again.");
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="report-page">
      <div className="report-heading-row">
        <div>
          <Link href="/dashboard" className="back-link">
            <ArrowLeft size={17} />
            Back to Dashboard
          </Link>

          <div className="page-heading">
            <div>
              <span className="page-eyebrow">
                FINANCIAL OVERVIEW
              </span>

              <h1>Monthly Expense Report</h1>

              <p>
                Review your monthly travel expenses and reimbursement.
              </p>
            </div>
          </div>
        </div>

        <div className="report-heading-actions">
          <label className="report-month-picker">
            <CalendarDays size={18} />

            <input
              type="month"
              value={selectedMonth}
              onChange={(event) =>
                setSelectedMonth(event.target.value)
              }
            />
          </label>

          <button
            type="button"
            className="export-button"
            onClick={handleExport}
            disabled={
              !isLoaded ||
              !selectedMonth ||
              monthlyRecords.length === 0 ||
              isExporting
            }
          >
            {isExporting ? (
              <LoaderCircle size={18} className="spin-icon" />
            ) : (
              <Download size={18} />
            )}

            {isExporting ? "Exporting..." : "Export Excel"}
          </button>
        </div>
      </div>

      <p className="report-period-label">
        Report for {selectedMonth ? getMonthName(selectedMonth) : "..."}
      </p>

      {errorMessage && (
        <div className="report-limit-notice" role="alert">
          {errorMessage}
        </div>
      )}

      {!isLoaded || !selectedMonth ? (
        <div className="report-empty">
          <LoaderCircle size={28} className="spin-icon" />
          <p>Loading your travel report...</p>
        </div>
      ) : (
        <>
          <div className="report-stats-grid">
            <div className="report-stat-card">
              <div className="report-stat-icon blue">
                <Route size={21} />
              </div>

              <span>Total Trips</span>
              <strong>{totalTrips}</strong>
              <small>Trips this month</small>
            </div>

            <div className="report-stat-card">
              <div className="report-stat-icon purple">
                <MapPin size={21} />
              </div>

              <span>Total Distance</span>
              <strong>
                {totalDistance.toLocaleString("en-IN")} KM
              </strong>
              <small>
                {averageDistance.toFixed(1)} KM average per trip
              </small>
            </div>

            <div className="report-stat-card">
              <div className="report-stat-icon orange">
                <IndianRupee size={21} />
              </div>

              <span>Total Travel Amount</span>
              <strong>{formatCurrency(totalAmount)}</strong>
              <small>
                Calculated at {formatCurrency(ratePerKm)} per KM
              </small>
            </div>

            <div className="report-stat-card">
              <div className="report-stat-icon green">
                <Wallet size={21} />
              </div>

              <span>Eligible Reimbursement</span>
              <strong>{formatCurrency(eligibleAmount)}</strong>
              <small>
                Monthly limit: {formatCurrency(monthlyLimit)}
              </small>
            </div>
          </div>

          <div className="report-main-grid">
            <section className="report-card">
              <div className="report-card-heading">
                <div>
                  <h2>Monthly Allowance</h2>
                  <p>Your reimbursement limit overview</p>
                </div>

                <Wallet size={21} />
              </div>

              <div className="report-allowance-total">
                <div>
                  <span>Eligible amount</span>
                  <h2>{formatCurrency(eligibleAmount)}</h2>
                </div>

                <strong>{progressPercentage.toFixed(0)}%</strong>
              </div>

              <div className="report-progress-track">
                <div
                  className="report-progress-fill"
                  style={{
                    width: `${progressPercentage}%`,
                  }}
                />
              </div>

              <div className="report-allowance-details">
                <div>
                  <span>Monthly limit</span>
                  <strong>{formatCurrency(monthlyLimit)}</strong>
                </div>

                <div>
                  <span>Remaining allowance</span>
                  <strong className="report-positive">
                    {formatCurrency(remainingAllowance)}
                  </strong>
                </div>

                <div>
                  <span>Amount above limit</span>
                  <strong className="report-negative">
                    {formatCurrency(exceededAmount)}
                  </strong>
                </div>
              </div>

              {exceededAmount > 0 && (
                <div className="report-limit-notice">
                  Your travel amount exceeds the monthly
                  reimbursement limit. Eligible reimbursement
                  is capped at {formatCurrency(monthlyLimit)}.
                </div>
              )}
            </section>

            <section className="report-card">
              <div className="report-card-heading">
                <div>
                  <h2>Purpose Breakdown</h2>
                  <p>Travel expenses by purpose</p>
                </div>

                <TrendingUp size={21} />
              </div>

              {purposeBreakdown.length > 0 ? (
                <div className="purpose-breakdown-list">
                  {purposeBreakdown.map(([purpose, amount]) => (
                    <div
                      className="purpose-breakdown-item"
                      key={purpose}
                    >
                      <div>
                        <span>{purpose}</span>
                        <strong>{formatCurrency(amount)}</strong>
                      </div>

                      <div className="purpose-progress-track">
                        <div
                          className="purpose-progress-fill"
                          style={{
                            width: `${
                              totalAmount > 0
                                ? (amount / totalAmount) * 100
                                : 0
                            }%`,
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="report-empty small">
                  <FileText size={26} />
                  <p>No purpose data available.</p>
                </div>
              )}
            </section>
          </div>

          <section className="report-card report-table-card">
            <div className="report-card-heading">
              <div>
                <h2>Travel Details</h2>
                <p>
                  All recorded journeys for {getMonthName(selectedMonth)}
                </p>
              </div>

              <ReceiptText size={21} />
            </div>

            {monthlyRecords.length > 0 ? (
              <div className="report-table-wrapper">
                <table className="report-table">
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Journey</th>
                      <th>Purpose</th>
                      <th>Distance</th>
                      <th>Total Amount</th>
                      <th>Eligible Amount</th>
                    </tr>
                  </thead>

                  <tbody>
                    {monthlyRecords.map((record) => (
                      <tr key={record.id}>
                        <td>{formatDate(record.date)}</td>

                        <td>
                          <div className="report-journey">
                            <strong>{record.from}</strong>
                            <span>to {record.to}</span>
                          </div>
                        </td>

                        <td>{record.purpose || "Other"}</td>

                        <td>
                          {Number(record.distance).toLocaleString("en-IN")} KM
                        </td>

                        <td>
                          {formatCurrency(record.calculatedAmount)}
                        </td>

                        <td className="report-eligible-cell">
                          {formatCurrency(record.reportEligibleAmount)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="report-empty">
                <ReceiptText size={34} />
                <h3>No travel records found</h3>
                <p>
                  Add a travel entry to see your monthly report here.
                </p>

                <Link href="/travel/add" className="primary-button">
                  Add Travel
                </Link>
              </div>
            )}
          </section>

          <section className="report-card daily-report-card">
            <div className="report-card-heading">
              <div>
                <h2>Daily Summary</h2>
                <p>Your day-wise travel overview</p>
              </div>

              <CalendarDays size={21} />
            </div>

            {dailyBreakdown.length > 0 ? (
              <div className="daily-breakdown-list">
                {dailyBreakdown.map((day) => (
                  <div
                    className="daily-breakdown-item"
                    key={day.date}
                  >
                    <div>
                      <strong>{formatDate(day.date)}</strong>
                      <span>
                        {day.trips} {day.trips === 1 ? "trip" : "trips"} ·{" "}
                        {day.distance} KM
                      </span>
                    </div>

                    <div>
                      <strong>{formatCurrency(day.amount)}</strong>
                      <span>
                        Eligible: {formatCurrency(day.eligible)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="report-muted">
                No daily data available.
              </p>
            )}
          </section>
        </>
      )}
    </div>
  );
}
