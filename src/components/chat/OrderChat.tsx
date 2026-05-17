import { useEffect, useState, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Send, User, Truck } from "lucide-react";
import { format } from "date-fns";
import { toast } from "sonner";

interface Message {
    id: string;
    order_id: string;
    sender_id: string;
    content: string;
    created_at: string;
    is_read: boolean;
}

interface OrderChatProps {
    orderId: string;
    currentUserId: string;
    role: 'customer' | 'employee' | 'admin';
}

export function OrderChat({ orderId, currentUserId, role }: OrderChatProps) {
    const [messages, setMessages] = useState<Message[]>([]);
    const [newMessage, setNewMessage] = useState("");
    const [loading, setLoading] = useState(true);
    const scrollRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        // Fetch initial messages
        const fetchMessages = async () => {
            const { data, error } = await (supabase
                .from('order_chat_messages' as any) as any)
                .select('*')
                .eq('order_id', orderId)
                .order('created_at', { ascending: true });

            if (error) {
                console.error("Error fetching messages:", error);
                toast.error("Failed to load messages");
            } else {
                setMessages((data as any) || []);
            }
            setLoading(false);
        };

        fetchMessages();

        const channel = supabase
            .channel(`order_chat:${orderId}`)
            .on(
                'postgres_changes',
                {
                    event: 'INSERT',
                    schema: 'public',
                    table: 'order_chat_messages',
                    filter: `order_id=eq.${orderId}`,
                },
                (payload) => {
                    const newMsg = payload.new as Message;
                    setMessages((prev) => [...prev, newMsg]);

                    // If we receive a message while chat is open, mark it as read
                    if (newMsg.sender_id !== currentUserId) {
                        supabase
                            .from('order_chat_messages' as any)
                            .update({ is_read: true } as any)
                            .eq('id', newMsg.id)
                            .then();
                    }
                }
            )
            .subscribe();

        // Mark existing messages as read
        const markAsRead = async () => {
            const { error } = await supabase
                .from('order_chat_messages' as any)
                .update({ is_read: true } as any)
                .eq('order_id', orderId)
                .neq('sender_id', currentUserId)
                .eq('is_read', false);

            if (error) console.error("Error marking messages as read:", error);
        };

        markAsRead();

        return () => {
            supabase.removeChannel(channel);
        };
    }, [orderId, currentUserId]);

    useEffect(() => {
        // Scroll to bottom on new messages
        if (scrollRef.current) {
            scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
        }
    }, [messages]);

    const handleSendMessage = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!newMessage.trim()) return;

        const messageContent = newMessage.trim();
        setNewMessage("");

        const { error } = await (supabase
            .from('order_chat_messages' as any) as any)
            .insert({
                order_id: orderId,
                sender_id: currentUserId,
                content: messageContent,
            });

        if (error) {
            console.error("Error sending message:", error);
            toast.error("Failed to send message");
            setNewMessage(messageContent); // Put it back if it failed
        }
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center h-64">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
            </div>
        );
    }

    return (
        <div className="flex flex-col h-[500px] bg-white rounded-xl shadow-sm border overflow-hidden">
            <div className="p-4 border-b bg-muted/50 flex items-center justify-between">
                <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-full bg-amber-100 flex items-center justify-center text-amber-600">
                        {role === 'customer' ? <Truck className="h-4 w-4" /> : <User className="h-4 w-4" />}
                    </div>
                    <div>
                        <h3 className="font-semibold text-sm">
                            {role === 'customer' ? 'Delivery Courier' : 'Customer'}
                        </h3>
                        <p className="text-xs text-muted-foreground whitespace-nowrap overflow-hidden text-ellipsis max-w-[150px]">
                            Order Chat
                        </p>
                    </div>
                </div>
            </div>

            <ScrollArea className="flex-1 p-4" ref={scrollRef}>
                <div className="space-y-4">
                    {messages.length === 0 ? (
                        <div className="text-center py-8">
                            <p className="text-sm text-muted-foreground">No messages yet. Say hello!</p>
                        </div>
                    ) : (
                        messages.map((msg) => {
                            const isMe = msg.sender_id === currentUserId;
                            return (
                                <div
                                    key={msg.id}
                                    className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}
                                >
                                    <div className={`flex gap-2 max-w-[80%] ${isMe ? 'flex-row-reverse' : 'flex-row'}`}>
                                        <Avatar className="h-8 w-8 shrink-0">
                                            <AvatarFallback className={isMe ? 'bg-amber-100 text-amber-600' : 'bg-blue-100 text-blue-600'}>
                                                {isMe ? 'Me' : role === 'customer' ? 'DC' : 'CU'}
                                            </AvatarFallback>
                                        </Avatar>
                                        <div>
                                            <div
                                                className={`p-3 rounded-2xl text-sm ${isMe
                                                    ? 'bg-amber-500 text-white rounded-tr-none'
                                                    : 'bg-secondary text-muted-foreground rounded-tl-none'
                                                    }`}
                                            >
                                                {msg.content}
                                            </div>
                                            <p className={`text-[10px] mt-1 text-muted-foreground ${isMe ? 'text-right' : 'text-left'}`}>
                                                {format(new Date(msg.created_at), 'HH:mm')}
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            );
                        })
                    )}
                </div>
            </ScrollArea>

            <div className="p-4 border-t">
                <form onSubmit={handleSendMessage} className="flex gap-2">
                    <Input
                        placeholder="Type a message..."
                        value={newMessage}
                        onChange={(e) => setNewMessage(e.target.value)}
                        className="flex-1"
                    />
                    <Button type="submit" size="icon" className="shrink-0 bg-amber-500 hover:bg-amber-600">
                        <Send className="h-4 w-4" />
                    </Button>
                </form>
            </div>
        </div>
    );
}
