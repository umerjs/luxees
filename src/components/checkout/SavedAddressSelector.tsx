import { motion } from "framer-motion";
import { MapPin, Check, Plus, Star } from "lucide-react";
import type { CustomerAddress } from "@/hooks/useCheckout";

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
                <MapPin className="h-4 w-4 text-amber-500" />
                <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">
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
                                ? "border-amber-500 bg-amber-50/60 dark:bg-amber-950/20 shadow-lg shadow-amber-500/10"
                                : "border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/40 hover:border-slate-300 dark:hover:border-slate-700 hover:shadow-md"
                                }`}
                        >
                            {/* Selection indicator */}
                            <div
                                className={`absolute top-3 right-3 w-6 h-6 rounded-full flex items-center justify-center transition-all ${isSelected
                                    ? "bg-amber-500 text-white shadow-md shadow-amber-500/30"
                                    : "border-2 border-slate-300 dark:border-slate-600 group-hover:border-slate-400"
                                    }`}
                            >
                                {isSelected && <Check className="h-3.5 w-3.5" />}
                            </div>

                            {/* Default badge */}
                            {addr.is_default && (
                                <span className="inline-flex items-center gap-1 text-[9px] font-bold uppercase tracking-widest text-amber-600 dark:text-amber-400 bg-amber-100 dark:bg-amber-900/40 px-2 py-0.5 rounded-md mb-2">
                                    <Star className="h-2.5 w-2.5" />
                                    Default
                                </span>
                            )}

                            <p className="font-bold text-sm text-slate-900 dark:text-white pr-8 leading-snug">
                                {addr.full_name}
                            </p>
                            <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">
                                {addr.address_line1}
                                {addr.address_line2 ? `, ${addr.address_line2}` : ""}
                            </p>
                            <p className="text-xs text-slate-500 leading-relaxed">
                                {addr.city}, {addr.state} {addr.postal_code}
                            </p>
                            <p className="text-xs text-slate-400 leading-relaxed">
                                {addr.country}
                            </p>
                            {addr.phone && (
                                <p className="text-xs text-slate-400 mt-1">{addr.phone}</p>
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
                        ? "border-amber-500 bg-amber-50/60 dark:bg-amber-950/20 shadow-lg shadow-amber-500/10"
                        : "border-slate-300 dark:border-slate-700 bg-slate-50/30 dark:bg-slate-900/20 hover:border-slate-400 dark:hover:border-slate-600 hover:shadow-md"
                        }`}
                >
                    <div
                        className={`w-10 h-10 rounded-xl flex items-center justify-center mb-2 transition-all ${selectedId === null
                            ? "bg-amber-500 text-white shadow-md shadow-amber-500/30"
                            : "bg-slate-200 dark:bg-slate-700 text-slate-400 group-hover:bg-slate-300 dark:group-hover:bg-slate-600"
                            }`}
                    >
                        <Plus className="h-5 w-5" />
                    </div>
                    <span
                        className={`text-xs font-bold uppercase tracking-widest ${selectedId === null
                            ? "text-amber-600 dark:text-amber-400"
                            : "text-slate-400 group-hover:text-slate-500"
                            }`}
                    >
                        New Address
                    </span>
                </motion.button>
            </div>
        </div>
    );
};
