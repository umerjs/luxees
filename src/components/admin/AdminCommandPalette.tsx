import * as React from "react";
import { useNavigate } from "react-router-dom";
import {
    Calculator,
    Calendar,
    CreditCard,
    Settings,
    Smile,
    User,
    Search,
    Package,
    ShoppingCart,
    Users,
    Tag,
    Zap,
    Image,
    Star,
    RotateCcw,
    Percent,
    ShoppingBag,
    Mail,
    FileText
} from "lucide-react";

import {
    CommandDialog,
    CommandEmpty,
    CommandGroup,
    CommandInput,
    CommandItem,
    CommandList,
    CommandSeparator,
    CommandShortcut,
} from "@/components/ui/command";
import { supabase } from "@/integrations/supabase/client";

import { LayoutDashboard, BarChart3 } from "lucide-react";

export function AdminCommandPalette() {
    const [open, setOpen] = React.useState(false);
    const [search, setSearch] = React.useState("");
    interface ProductResult { id: string; name: string }
    interface OrderResult { id: string; order_number: string }
    interface CustomerResult { id: string; full_name: string | null; email: string | null }
    const [results, setResults] = React.useState<{
        products: ProductResult[];
        orders: OrderResult[];
        customers: CustomerResult[];
    }>({
        products: [],
        orders: [],
        customers: [],
    });
    const navigate = useNavigate();

    React.useEffect(() => {
        const down = (e: KeyboardEvent) => {
            if (e.key === "k" && (e.metaKey || e.ctrlKey)) {
                e.preventDefault();
                setOpen((open) => !open);
            }
        };

        document.addEventListener("keydown", down);
        return () => document.removeEventListener("keydown", down);
    }, []);

    React.useEffect(() => {
        if (!search || search.length < 2) {
            setResults({ products: [], orders: [], customers: [] });
            return;
        }

        const delayDebounceFn = setTimeout(async () => {
            // Search Products
            const { data: products } = await supabase
                .from("products")
                .select("id, name")
                .ilike("name", `%${search}%`)
                .limit(5);

            // Search Orders (by order_number)
            const { data: orders } = await supabase
                .from("orders")
                .select("id, order_number")
                .ilike("order_number", `%${search}%`)
                .limit(5);

            // Search Customers (Profiles by full_name or email)
            const { data: customers } = await supabase
                .from("profiles")
                .select("id, full_name, email")
                .or(`full_name.ilike.%${search}%,email.ilike.%${search}%`)
                .limit(5);

            setResults({
                products: products || [],
                orders: orders || [],
                customers: customers || [],
            });
        }, 300);

        return () => clearTimeout(delayDebounceFn);
    }, [search]);

    const runCommand = React.useCallback((command: () => void) => {
        setOpen(false);
        command();
    }, []);

    return (
        <>
            <button
                onClick={() => setOpen(true)}
                className="hidden xl:flex items-center gap-2 px-3 py-1.5 text-sm font-medium text-muted-foreground bg-muted/50 rounded-lg hover:bg-muted transition-colors border border-border/50 ml-4 group"
            >
                <Search className="h-4 w-4 group-hover:text-foreground transition-colors" />
                <span>Search admin...</span>
                <kbd className="pointer-events-none inline-flex h-5 select-none items-center gap-1 rounded border bg-muted px-1.5 font-mono text-[10px] font-medium text-muted-foreground opacity-100">
                    <span className="text-xs">⌘</span>K
                </kbd>
            </button>

            <CommandDialog open={open} onOpenChange={setOpen}>
                <CommandInput
                    placeholder="Type a command or search..."
                    value={search}
                    onValueChange={setSearch}
                />
                <CommandList>
                    <CommandEmpty>No results found.</CommandEmpty>

                    {/* Dynamic Results */}
                    {results.products.length > 0 && (
                        <CommandGroup heading="Products">
                            {results.products.map((p) => (
                                <CommandItem key={p.id} onSelect={() => runCommand(() => navigate(`/admin/products`))}>
                                    <Package className="mr-2 h-4 w-4" />
                                    <span>{p.name}</span>
                                </CommandItem>
                            ))}
                        </CommandGroup>
                    )}

                    {results.orders.length > 0 && (
                        <CommandGroup heading="Orders">
                            {results.orders.map((o) => (
                                <CommandItem key={o.id} onSelect={() => runCommand(() => navigate(`/admin/orders`))}>
                                    <ShoppingCart className="mr-2 h-4 w-4" />
                                    <span>Order: {o.order_number}</span>
                                </CommandItem>
                            ))}
                        </CommandGroup>
                    )}

                    {results.customers.length > 0 && (
                        <CommandGroup heading="Customers">
                            {results.customers.map((c) => (
                                <CommandItem key={c.id} onSelect={() => runCommand(() => navigate(`/admin/customers`))}>
                                    <Users className="mr-2 h-4 w-4" />
                                    <span>{c.full_name || c.email}</span>
                                </CommandItem>
                            ))}
                        </CommandGroup>
                    )}

                    <CommandSeparator />

                    <CommandGroup heading="Quick Links">
                        <CommandItem onSelect={() => runCommand(() => navigate("/admin"))}>
                            <LayoutDashboard className="mr-2 h-4 w-4" />
                            <span>Dashboard</span>
                        </CommandItem>
                        <CommandItem onSelect={() => runCommand(() => navigate("/admin/products"))}>
                            <Package className="mr-2 h-4 w-4" />
                            <span>Manage Products</span>
                        </CommandItem>
                        <CommandItem onSelect={() => runCommand(() => navigate("/admin/orders"))}>
                            <ShoppingCart className="mr-2 h-4 w-4" />
                            <span>View Orders</span>
                        </CommandItem>
                        <CommandItem onSelect={() => runCommand(() => navigate("/admin/analytics"))}>
                            <BarChart3 className="mr-2 h-4 w-4" />
                            <span>Analytics</span>
                        </CommandItem>
                        <CommandItem onSelect={() => runCommand(() => navigate("/admin/emails"))}>
                            <Mail className="mr-2 h-4 w-4" />
                            <span>Email Marketing</span>
                        </CommandItem>
                        <CommandItem onSelect={() => runCommand(() => navigate("/admin/settings"))}>
                            <Settings className="mr-2 h-4 w-4" />
                            <span>Settings</span>
                        </CommandItem>
                    </CommandGroup>
                </CommandList>
            </CommandDialog>
        </>
    );
}

