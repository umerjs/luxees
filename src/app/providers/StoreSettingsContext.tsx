import React, { createContext, useContext, useEffect, useState } from 'react';
import { supabase } from "@/shared/lib/supabase/client";
import { logger } from '@/shared/lib/logger';

export interface StoreSettings {
    store_name: string;
    support_email: string;
    sender_email: string;
    footer_description: string;
    social_facebook: string;
    social_instagram: string;
    social_whatsapp: string;
    social_x: string;
    store_phone: string;
    store_address: string;
    cod_enabled: boolean;
    stripe_enabled: boolean;
    currency: string;
    announcement_text?: string;
    announcement_enabled?: boolean;
}

interface StoreSettingRow {
    key: keyof StoreSettings;
    value: string;
}

interface StoreSettingsContextType {
    settings: StoreSettings;
    loading: boolean;
    refreshSettings: () => Promise<void>;
}

const defaultSettings: StoreSettings = {
    store_name: 'LUXEE',
    support_email: 'support@luxee.store',
    sender_email: 'onboarding@resend.dev',
    footer_description: 'Premium fashion for the modern lifestyle. Elevating your everyday look with timeless essentials.',
    social_facebook: '#',
    social_instagram: '#',
    social_whatsapp: '#',
    social_x: '#',
    store_phone: '',
    store_address: '',
    cod_enabled: true,
    stripe_enabled: true,
    currency: 'PKR',
};

const StoreSettingsContext = createContext<StoreSettingsContextType | undefined>(undefined);

export const StoreSettingsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const [settings, setSettings] = useState<StoreSettings>(defaultSettings);
    const [loading, setLoading] = useState(true);

    const fetchSettings = async () => {
        try {
            const { data, error } = await supabase
                .from('store_settings')
                .select('key, value');

            if (error) {
                logger.warn("Store settings not available, using defaults", error);
                return;
            }

            if (data) {
                const mappedSettings = (data as StoreSettingRow[]).reduce<Record<string, unknown>>((acc, item) => {
                    // Handle boolean strings
                    if (item.value === 'true') acc[item.key] = true;
                    else if (item.value === 'false') acc[item.key] = false;
                    else acc[item.key] = item.value;
                    return acc;
                }, {});

                setSettings(prev => ({
                    ...prev,
                    ...mappedSettings
                }));
            }
        } catch (err) {
            logger.warn("Failed to load store settings, using defaults", err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchSettings();
    }, []);

    return (
        <StoreSettingsContext.Provider value={{ settings, loading, refreshSettings: fetchSettings }}>
            {children}
        </StoreSettingsContext.Provider>
    );
};

export const useStoreSettings = () => {
    const context = useContext(StoreSettingsContext);
    if (context === undefined) {
        throw new Error('useStoreSettings must be used within a StoreSettingsProvider');
    }
    return context;
};
