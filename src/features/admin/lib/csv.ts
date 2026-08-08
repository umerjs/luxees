import type { AdminOrder } from "@/features/admin/hooks/useAdminOrders";

const CSV_HEADERS = [
  "Order Number",
  "Placed At",
  "Status",
  "Customer",
  "Email",
  "Total",
  "Payment Method",
  "Payment Status",
  "Items",
  "Tracking Number",
] as const;

export function escapeCsv(field: unknown): string {
  if (field === null || field === undefined) return "";
  const value = String(field);
  if (/[",\r\n]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

export function buildOrdersCsv(orders: AdminOrder[]): string {
  const header = CSV_HEADERS.map((h) => escapeCsv(h)).join(",");
  const rows = orders.map((order) =>
    [
      order.order_number,
      order.created_at,
      order.status,
      order.full_name ?? "",
      order.email ?? "",
      order.total_amount,
      order.payment_method ?? "",
      order.payment_status,
      order.items_count,
      order.tracking_number ?? "",
    ]
      .map(escapeCsv)
      .join(","),
  );
  return `\uFEFF${[header, ...rows].join("\r\n")}`;
}

function pad2(value: number): string {
  return String(value).padStart(2, "0");
}

/**
 * orders-YYYY-MM-DD-HHmm.csv
 */
export function formatExportFilename(date = new Date()): string {
  return (
    [
      "orders",
      `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`,
      `${pad2(date.getHours())}${pad2(date.getMinutes())}`,
    ].join("-") + ".csv"
  );
}

/**
 * Triggers a browser download for the CSV string.
 */
export function downloadOrdersCsv(csv: string, filename: string): void {
  const blob = new Blob([csv], {
    type: "text/csv;charset=utf-8;",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
