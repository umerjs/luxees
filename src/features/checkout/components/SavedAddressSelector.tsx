import { motion } from "framer-motion";
import { MapPin, Check, Plus, Star } from "lucide-react";
import type { CustomerAddress } from "@/features/checkout/hooks/useCheckout";

interface SavedAddressSelectorProps {
    addresses: CustomerAddress[];
    selectedId: string | null;
    onSelect: (id: string | null) => void;
}

export const SavedAddressSelector = ({
    addresses,
    selectedId,
    onSelect,
}: SavedAddressSelectorProps) => {
    return (
        <div className="space-y-4 mb-8">
            <div className="flex items-center gap-2 mb-1">
                <MapPin className="h-4 w-4 text-primary" />
                <span className="text-xs font-bold text-muted-foreground uppercase tracking-widest">
                    Saved Addresses
                </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {addresses.map((addr) => {
                    const isSelected = selectedId === addr.id;
                    return (
                        <motion.button
                            key={addr.id}
                            type="button"
                            onClick={() => onSelect(addr.id)}
                            whileTap={{ scale: 0.98 }}
                            className={`relative text-left p-5 rounded-2xl border-2 transition-all duration-200 cursor-pointer group ${isSelected
                                ? "border-primary bg-primary/5 shadow-sm"
                                : "border-border bg-card hover:border-primary/30 hover:shadow-md"
                                }`}
                        >
                            {/* Selection indicator */}
                            <div
                                className={`absolute top-3 right-3 w-6 h-6 rounded-full flex items-center justify-center transition-all ${isSelected
                                    ? "bg-primary text-primary-foreground shadow-sm"
                                    : "border-2 border-border group-hover:border-primary/30"
                                    }`}
                            >
                                {isSelected && <Check className="h-3.5 w-3.5" />}
                            </div>

                            {/* Default badge */}
                            {addr.is_default && (
                                <span className="inline-flex items-center gap-1 text-[9px] font-bold uppercase tracking-widest text-primary bg-primary/10 px-2 py-0.5 rounded-md mb-2">
                                    <Star className="h-2.5 w-2.5" />
                                    Default
                                </span>
                            )}

                            <p className="font-bold text-sm text-foreground pr-8 leading-snug">
                                {addr.full_name}
                            </p>
                            <p className="text-xs text-muted-foreground mt-1.5 leading-relaxed">
                                {addr.address_line1}
                                {addr.address_line2 ? `, ${addr.address_line2}` : ""}
                            </p>
                            <p className="text-xs text-muted-foreground leading-relaxed">
                                {addr.city}, {addr.state} {addr.postal_code}
                            </p>
                            <p className="text-xs text-muted-foreground leading-relaxed">
                                {addr.country}
                            </p>
                            {addr.phone && (
                                <p className="text-xs text-muted-foreground mt-1">{addr.phone}</p>
                            )}
                        </motion.button>
                    );
                })}

                {/* "Use a new address" card */}
                <motion.button
                    type="button"
                    onClick={() => onSelect(null)}
                    whileTap={{ scale: 0.98 }}
                    className={`relative text-left p-5 rounded-2xl border-2 border-dashed transition-all duration-200 cursor-pointer group flex flex-col items-center justify-center min-h-[120px] ${selectedId === null
                        ? "border-primary bg-primary/5 shadow-sm"
                        : "border-border bg-background hover:border-primary/30 hover:shadow-md"
                        }`}
                >
                    <div
                        className={`w-10 h-10 rounded-xl flex items-center justify-center mb-2 transition-all ${selectedId === null
                            ? "bg-primary text-primary-foreground shadow-sm"
                            : "bg-muted text-muted-foreground group-hover:bg-accent group-hover:text-accent-foreground"
                            }`}
                    >
                        <Plus className="h-5 w-5" />
                    </div>
                    <span
                        className={`text-xs font-bold uppercase tracking-widest ${selectedId === null
                            ? "text-primary"
                            : "text-muted-foreground group-hover:text-foreground"
                            }`}
                    >
                        New Address
                    </span>
                </motion.button>
            </div>
        </div>
    );
};
