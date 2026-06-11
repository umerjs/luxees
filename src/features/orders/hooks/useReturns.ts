import { useState, useCallback } from "react";
import { supabase } from "@/shared/lib/supabase/client";
import { toast } from "sonner";
import { useAuth } from "@/app/providers/AuthContext";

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

export const useReturns = () => {
    const [loading, setLoading] = useState(false);
    const { user } = useAuth();

    const findOrderByCredentials = useCallback(async (orderNumber: string, email: string) => {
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

            const order = data[0];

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

            // Verify order belongs to the authenticated user
            if (!user || orderData.user_id !== user.id) {
                throw new Error("You can only submit returns for your own orders");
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
    } catch (error: unknown) {
      console.error("Error submitting return:", error);
      toast.error(error instanceof Error ? error.message : "Failed to submit return request");
            return false;
        } finally {
            setLoading(false);
        }
    }, [user]);

    return {
        loading,
        findOrderByCredentials,
        submitReturnRequest
    };
};
