"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import AdminLayout from "@/app/layouts/AdminLayout";
import { Skeleton } from "@/shared/ui/skeleton";
import {
  AlertCircle,
  ArrowRight,
  Banknote,
  Boxes,
  Circle,
  FolderTree,
  Package,
  Plus,
  Settings,
  ShoppingBag,
  Users,
} from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatCurrency } from "@/shared/lib/utils";
import { StatusBadge } from "@/shared/ui/StatusBadge";
import { useAdminDashboardStats } from "@/features/admin/hooks/useAdminDashboardStats";
import { useStoreSettings } from "@/app/providers/StoreSettingsContext";
import { useTheme } from "@/app/providers/ThemeContext";

/* Reads the live theme tokens so charts follow light/dark mode. */
function useChartColors() {
  const { theme } = useTheme();
  const [colors, setColors] = useState({
    primary: "oklch(80% 0.135 84)",
    grid: "oklch(27% 0.008 85)",
    muted: "oklch(71% 0.012 85)",
    card: "oklch(18% 0.007 85)",
    foreground: "oklch(95% 0.008 85)",
  });
  useEffect(() => {
    const css = getComputedStyle(document.documentElement);
    const v = (name: string) => css.getPropertyValue(name).trim();
    setColors({
      primary: v("--color-signal"),
      grid: v("--color-rule"),
      muted: v("--color-ink-3"),
      card: v("--color-paper-2"),
      foreground: v("--color-ink"),
    });
  }, [theme]);
  return colors;
}

/* Gold-led categorical palette that reads on both themes. */
const CATEGORY_COLORS = [
  "#D4A82A",
  "#2F9E8F",
  "#C2603D",
  "#6B7FD7",
  "#A3A847",
  "#B35C8F",
  "#7C8B99",
  "#E0B75C",
];

function greeting() {
  const h = new Date().getHours();
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  return "Good evening";
}

const AdminDashboard = () => {
  const { data, isLoading, error } = useAdminDashboardStats();
  const { settings } = useStoreSettings();
  const chart = useChartColors();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const stats = data?.stats;
  const hasRevenue = useMemo(
    () => (data?.revenueData ?? []).some((d) => d.revenue > 0),
    [data?.revenueData],
  );
  const weekRevenue = useMemo(
    () => (data?.revenueData ?? []).reduce((s, d) => s + d.revenue, 0),
    [data?.revenueData],
  );
  const needsSetup = !isLoading && !!stats && stats.totalProducts === 0;

  // Time-dependent text is computed after mount so server and client agree.
  const today = mounted
    ? new Date().toLocaleDateString("en-PK", {
        weekday: "long",
        day: "numeric",
        month: "long",
      })
    : " ";

  if (error) {
    return (
      <AdminLayout>
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
          <div className="rounded-2xl border border-destructive/30 bg-destructive/10 p-8 text-center">
            <AlertCircle className="mx-auto mb-4 h-10 w-10 text-destructive" />
            <h2 className="text-lg font-semibold text-foreground">
              The dashboard couldn&apos;t load
            </h2>
            <p className="mt-2 text-sm text-muted-foreground">
              {error instanceof Error ? error.message : "Unknown error."} Reload
              the page to try again.
            </p>
          </div>
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      <div className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
        {/* Header */}
        <header className="flex flex-col gap-5 border-b border-border pb-8 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="text-sm text-muted-foreground">{today}</p>
            <h1 className="mt-1 font-display text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
              {mounted ? greeting() : "Welcome back"}
            </h1>
            <p className="mt-1.5 text-sm text-muted-foreground">
              Here&apos;s how {settings.store_name || "your store"} is doing.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              href="/admin/orders"
              className="inline-flex h-10 items-center gap-2 rounded-xl border border-border bg-card px-4 text-sm font-medium text-foreground transition-colors hover:bg-muted"
            >
              <ShoppingBag className="h-4 w-4" />
              Orders
              {!!stats?.pendingOrders && (
                <span className="rounded-full bg-primary px-1.5 text-xs font-semibold text-primary-foreground">
                  {stats.pendingOrders}
                </span>
              )}
            </Link>
            <Link
              href="/admin/products"
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
            >
              <Plus className="h-4 w-4" />
              Add product
            </Link>
          </div>
        </header>

        {needsSetup && <SetupChecklist />}

        {/* KPIs */}
        <section
          aria-label="Key figures"
          className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
        >
          {isLoading || !stats ? (
            Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-36 rounded-2xl" />
            ))
          ) : (
            <>
              <StatCard
                label="Revenue"
                value={formatCurrency(stats.revenue)}
                icon={Banknote}
                note={`${formatCurrency(stats.todayRevenue)} today`}
                highlight
              />
              <StatCard
                label="Orders"
                value={stats.totalOrders.toLocaleString()}
                icon={ShoppingBag}
                note={
                  stats.pendingOrders
                    ? `${stats.pendingOrders} waiting to be processed`
                    : "Nothing waiting"
                }
                tone={stats.pendingOrders ? "attention" : "neutral"}
                href="/admin/orders"
              />
              <StatCard
                label="Customers"
                value={stats.totalUsers.toLocaleString()}
                icon={Users}
                note={
                  stats.newCustomers
                    ? `${stats.newCustomers} joined today`
                    : "No sign-ups today"
                }
                href="/admin/customers"
              />
              <StatCard
                label="Products"
                value={stats.totalProducts.toLocaleString()}
                icon={Boxes}
                note={
                  stats.totalProducts === 0
                    ? "Catalog is empty"
                    : stats.lowStockProducts
                      ? `${stats.lowStockProducts} low on stock`
                      : "Stock levels healthy"
                }
                tone={stats.lowStockProducts ? "attention" : "neutral"}
                href="/admin/inventory"
              />
            </>
          )}
        </section>

        {/* Charts */}
        <section className="grid gap-4 lg:grid-cols-3">
          <Panel
            className="lg:col-span-2"
            title="Revenue, last 7 days"
            aside={
              stats && (
                <div className="text-right">
                  <p className="font-display text-2xl font-semibold text-foreground">
                    {formatCurrency(weekRevenue)}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {stats.todayOrders} order
                    {stats.todayOrders === 1 ? "" : "s"} today · avg{" "}
                    {formatCurrency(stats.avgOrderValue || 0)}
                  </p>
                </div>
              )
            }
          >
            <div className="h-72 w-full">
              {isLoading || !mounted ? (
                <Skeleton className="h-full w-full rounded-xl" />
              ) : !hasRevenue ? (
                <EmptyState
                  icon={Banknote}
                  title="No sales in the last 7 days"
                  body="Revenue appears here as soon as orders come in."
                />
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart
                    data={data?.revenueData}
                    margin={{ top: 8, right: 8, left: -8, bottom: 0 }}
                  >
                    <defs>
                      <linearGradient id="revFill" x1="0" y1="0" x2="0" y2="1">
                        <stop
                          offset="0%"
                          stopColor={chart.primary}
                          stopOpacity={0.25}
                        />
                        <stop
                          offset="100%"
                          stopColor={chart.primary}
                          stopOpacity={0}
                        />
                      </linearGradient>
                    </defs>
                    <CartesianGrid
                      vertical={false}
                      stroke={chart.grid}
                      strokeDasharray="3 3"
                    />
                    <XAxis
                      dataKey="date"
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: chart.muted, fontSize: 12 }}
                      dy={8}
                    />
                    <YAxis
                      axisLine={false}
                      tickLine={false}
                      width={56}
                      tick={{ fill: chart.muted, fontSize: 12 }}
                      tickFormatter={(v: number) =>
                        `Rs ${v >= 1000 ? `${Math.round(v / 1000)}k` : v}`
                      }
                    />
                    <Tooltip
                      cursor={{ stroke: chart.grid }}
                      contentStyle={{
                        background: chart.card,
                        border: `1px solid ${chart.grid}`,
                        borderRadius: 12,
                        color: chart.foreground,
                        fontSize: 13,
                      }}
                      labelStyle={{ color: chart.muted }}
                      formatter={(v) => [formatCurrency(Number(v)), "Revenue"]}
                    />
                    <Area
                      type="monotone"
                      dataKey="revenue"
                      stroke={chart.primary}
                      strokeWidth={2.5}
                      fill="url(#revFill)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              )}
            </div>
          </Panel>

          <Panel title="Products by category">
            {isLoading || !mounted ? (
              <Skeleton className="h-72 w-full rounded-xl" />
            ) : !data?.categoryData.length ? (
              <div className="h-72">
                <EmptyState
                  icon={FolderTree}
                  title="No products yet"
                  body="Category split shows once you add products."
                  action={{
                    href: "/admin/categories",
                    label: "Set up categories",
                  }}
                />
              </div>
            ) : (
              <div className="flex flex-col gap-4">
                <div className="h-48 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={data.categoryData}
                        innerRadius={56}
                        outerRadius={84}
                        paddingAngle={2}
                        stroke={chart.card}
                        strokeWidth={2}
                        dataKey="value"
                      >
                        {data.categoryData.map((_, i) => (
                          <Cell
                            key={i}
                            fill={CATEGORY_COLORS[i % CATEGORY_COLORS.length]}
                          />
                        ))}
                      </Pie>
                      <Tooltip
                        contentStyle={{
                          background: chart.card,
                          border: `1px solid ${chart.grid}`,
                          borderRadius: 12,
                          fontSize: 13,
                        }}
                        itemStyle={{ color: chart.foreground }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <ul className="space-y-2">
                  {data.categoryData.slice(0, 6).map((cat, i) => (
                    <li
                      key={cat.name}
                      className="flex items-center justify-between gap-3 text-sm"
                    >
                      <span className="flex min-w-0 items-center gap-2">
                        <span
                          className="h-2.5 w-2.5 shrink-0 rounded-full"
                          style={{
                            backgroundColor:
                              CATEGORY_COLORS[i % CATEGORY_COLORS.length],
                          }}
                        />
                        <span className="truncate capitalize text-foreground">
                          {cat.name}
                        </span>
                      </span>
                      <span className="tabular-nums text-muted-foreground">
                        {cat.value}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </Panel>
        </section>

        {/* Lists */}
        <section className="grid gap-4 lg:grid-cols-2">
          <Panel
            title="Recent orders"
            flush
            aside={<PanelLink href="/admin/orders">All orders</PanelLink>}
          >
            {isLoading ? (
              <ListSkeleton />
            ) : !data?.recentOrders.length ? (
              <div className="p-6">
                <EmptyState
                  icon={ShoppingBag}
                  title="No orders yet"
                  body="New orders will show up here."
                />
              </div>
            ) : (
              <ul className="divide-y divide-border">
                {data.recentOrders.map((order) => (
                  <li key={order.id}>
                    <Link
                      href="/admin/orders"
                      className="flex items-center justify-between gap-4 px-6 py-4 transition-colors hover:bg-muted/50"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary">
                          {(order.customer_name?.[0] || "?").toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium capitalize text-foreground">
                            {order.customer_name || "Guest"}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            #{order.order_number} ·{" "}
                            {new Date(order.created_at).toLocaleDateString(
                              "en-PK",
                              { day: "numeric", month: "short" },
                            )}
                          </p>
                        </div>
                      </div>
                      <div className="flex shrink-0 flex-col items-end gap-1.5">
                        <p className="text-sm font-semibold tabular-nums text-foreground">
                          {formatCurrency(order.total_amount)}
                        </p>
                        <StatusBadge status={order.status} />
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          <Panel
            title="Lowest stock"
            flush
            aside={<PanelLink href="/admin/inventory">Inventory</PanelLink>}
          >
            {isLoading ? (
              <ListSkeleton />
            ) : !data?.lowStockProducts.length ? (
              <div className="p-6">
                <EmptyState
                  icon={Package}
                  title="No products to track"
                  body="Stock levels appear once you add products."
                  action={{ href: "/admin/products", label: "Add a product" }}
                />
              </div>
            ) : (
              <ul className="divide-y divide-border">
                {data.lowStockProducts.map((product) => {
                  const level =
                    product.stock <= 0
                      ? "out"
                      : product.stock <= 5
                        ? "critical"
                        : product.stock <= 10
                          ? "low"
                          : "ok";
                  return (
                    <li
                      key={product.id}
                      className="flex items-center justify-between gap-4 px-6 py-4"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-foreground">
                          {product.name}
                        </p>
                        <p className="text-xs capitalize text-muted-foreground">
                          {product.category || "Uncategorised"} ·{" "}
                          {formatCurrency(product.price)}
                        </p>
                      </div>
                      <span
                        className={
                          "shrink-0 rounded-full px-2.5 py-1 text-xs font-medium tabular-nums " +
                          (level === "out" || level === "critical"
                            ? "bg-destructive/10 text-destructive"
                            : level === "low"
                              ? "bg-primary/10 text-primary"
                              : "bg-muted text-muted-foreground")
                        }
                      >
                        {level === "out"
                          ? "Out of stock"
                          : `${product.stock} left`}
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </Panel>
        </section>
      </div>
    </AdminLayout>
  );
};

/* ── Building blocks ── */

function Panel({
  title,
  aside,
  children,
  className = "",
  flush = false,
}: {
  title: string;
  aside?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  flush?: boolean;
}) {
  return (
    <section
      className={`overflow-hidden rounded-2xl border border-border bg-card ${className}`}
    >
      <div
        className={`flex items-start justify-between gap-4 px-6 pt-5 ${flush ? "border-b border-border pb-4" : "pb-2"}`}
      >
        <h2 className="pt-1 text-base font-semibold text-foreground">
          {title}
        </h2>
        {aside}
      </div>
      <div className={flush ? "" : "px-6 pb-6"}>{children}</div>
    </section>
  );
}

function PanelLink({
  href,
  children,
}: {
  href: string;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      className="inline-flex items-center gap-1 pt-1 text-sm font-medium text-primary hover:underline"
    >
      {children}
      <ArrowRight className="h-3.5 w-3.5" />
    </Link>
  );
}

function StatCard({
  label,
  value,
  icon: Icon,
  note,
  tone = "neutral",
  highlight = false,
  href,
}: {
  label: string;
  value: string;
  icon: React.ElementType;
  note: string;
  tone?: "neutral" | "attention";
  highlight?: boolean;
  href?: string;
}) {
  const body = (
    <div
      className={`h-full rounded-2xl border p-5 transition-colors ${
        highlight ? "border-primary/30 bg-primary/5" : "border-border bg-card"
      } ${href ? "hover:border-primary/40" : ""}`}
    >
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-muted-foreground">{label}</p>
        <Icon
          className={`h-5 w-5 ${highlight ? "text-primary" : "text-muted-foreground"}`}
        />
      </div>
      <p className="mt-3 font-display text-3xl font-semibold tabular-nums tracking-tight text-foreground">
        {value}
      </p>
      <p
        className={`mt-2 text-xs ${tone === "attention" ? "font-medium text-primary" : "text-muted-foreground"}`}
      >
        {note}
      </p>
    </div>
  );
  return href ? (
    <Link
      href={href}
      className="block rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      {body}
    </Link>
  ) : (
    body
  );
}

function EmptyState({
  icon: Icon,
  title,
  body,
  action,
}: {
  icon: React.ElementType;
  title: string;
  body: string;
  action?: { href: string; label: string };
}) {
  return (
    <div className="flex h-full flex-col items-center justify-center rounded-xl border border-dashed border-border px-6 py-10 text-center">
      <Icon className="h-6 w-6 text-muted-foreground" />
      <p className="mt-3 text-sm font-medium text-foreground">{title}</p>
      <p className="mt-1 max-w-xs text-sm text-muted-foreground">{body}</p>
      {action && (
        <Link
          href={action.href}
          className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
        >
          {action.label}
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      )}
    </div>
  );
}

function ListSkeleton() {
  return (
    <div className="space-y-3 p-6">
      {Array.from({ length: 5 }).map((_, i) => (
        <Skeleton key={i} className="h-12 w-full rounded-xl" />
      ))}
    </div>
  );
}

function SetupChecklist() {
  const steps = [
    {
      title: "Create your categories",
      body: "Group products so customers can browse, e.g. Men, Women, Accessories.",
      href: "/admin/categories",
      cta: "Categories",
      icon: FolderTree,
    },
    {
      title: "Add your first product",
      body: "Upload photos, set a price, sizes and stock.",
      href: "/admin/products",
      cta: "Add product",
      icon: Package,
    },
    {
      title: "Check store settings",
      body: "Confirm shipping rates, payment methods and contact details.",
      href: "/admin/settings",
      cta: "Settings",
      icon: Settings,
    },
  ];
  return (
    <section className="rounded-2xl border border-primary/30 bg-primary/5 p-6">
      <h2 className="font-display text-xl font-semibold text-foreground">
        Get your store ready to sell
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Your catalog is empty. These steps get the shop front live.
      </p>
      <ol className="mt-5 grid gap-3 md:grid-cols-3">
        {steps.map((s, i) => (
          <li key={s.href}>
            <Link
              href={s.href}
              className="group flex h-full flex-col rounded-xl border border-border bg-card p-4 transition-colors hover:border-primary/50"
            >
              <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
                <Circle className="h-4 w-4" />
                Step {i + 1}
              </div>
              <p className="mt-2 text-sm font-semibold text-foreground">
                {s.title}
              </p>
              <p className="mt-1 flex-1 text-sm text-muted-foreground">
                {s.body}
              </p>
              <span className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-primary">
                {s.cta}
                <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
              </span>
            </Link>
          </li>
        ))}
      </ol>
    </section>
  );
}

export default AdminDashboard;
