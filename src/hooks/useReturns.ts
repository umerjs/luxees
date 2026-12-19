import { useState, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";
import { getErrorMessage } from "@/lib/utils";

export interface ReturnRequestData {
    orderNumber: string;
    email: string;
    reason: string;
    description?: string;
    items: {
        order_item_id: string;
        quantity: number;
    }[];
}

export interface ReturnLookupOrderItem {
    id: string;
    product_name: string;
    size: string | null;
    color: string | null;
    quantity: number;
}

export interface ReturnLookupOrder {
    id: string;
    order_number: string;
    created_at: string;
    order_items: ReturnLookupOrderItem[];
}

export const useReturns = () => {
    const [loading, setLoading] = useState(false);
    const { user } = useAuth();

    const findOrderByCredentials = useCallback(async (orderNumber: string, email: string): Promise<ReturnLookupOrder | null> => {
        try {
            setLoading(true);
            const { data, error } = await supabase.rpc('track_order_by_credentials', {
                p_order_number: orderNumber,
                p_email: email
            });

            if (error) throw error;
            if (!data || data.length === 0) {
                toast.error("Order not found or email mismatch");
                return null;
            }

            const order = data[0] as ReturnLookupOrder;

            // Eligibility check: 30 days
            const createdAt = new Date(order.created_at);
            const diffDays = Math.ceil((new Date().getTime() - createdAt.getTime()) / (1000 * 3600 * 24));

            if (diffDays > 30) {
                toast.error("This order is past the 30-day return window");
                return null;
            }

            return order;
        } catch (error) {
            console.error("Error finding order:", error);
            toast.error("Failed to find order");
            return null;
        } finally {
            setLoading(false);
        }
    }, []);

    const submitReturnRequest = useCallback(async (data: ReturnRequestData) => {
        try {
            setLoading(true);

            // 1. Get the order ID first
            const { data: orderData, error: orderError } = await supabase
                .from('orders')
                .select('id, user_id')
                .eq('order_number', data.orderNumber)
                .single();

            if (orderError || !orderData) {
                throw new Error("Order not found");
            }

            // 2. Create return request
            const { data: request, error: requestError } = await supabase
                .from('return_requests')
                .insert({
                    order_id: orderData.id,
                    user_id: orderData.user_id,
                    reason: data.reason,
                    admin_notes: data.description,
                    status: 'pending'
                })
                .select()
                .single();

            if (requestError) throw requestError;

            // 3. Create return items
            const returnItems = data.items.map(item => ({
                return_request_id: request.id,
                order_item_id: item.order_item_id,
                quantity: item.quantity
            }));

            const { error: itemsError } = await supabase
                .from('return_items')
                .insert(returnItems);

            if (itemsError) throw itemsError;

            toast.success("Return request submitted successfully!");
            return true;
        } catch (error) {
            console.error("Error submitting return:", error);
            toast.error(getErrorMessage(error, "Failed to submit return request"));
            return false;
        } finally {
            setLoading(false);
        }
    }, []);

    return {
        loading,
        findOrderByCredentials,
        submitReturnRequest
    };
};
