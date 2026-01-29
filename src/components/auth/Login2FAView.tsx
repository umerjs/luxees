import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { KeyRound, Loader2, ArrowRight, RefreshCw, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface Login2FAViewProps {
    email: string;
    userId: string;
    onVerified: () => void;
    onCancel: () => void;
}

export const Login2FAView = ({
    email,
    userId,
    onVerified,
    onCancel
}: Login2FAViewProps) => {
    const [otp, setOtp] = useState("");
    const [verifying, setVerifying] = useState(false);
    const [resending, setResending] = useState(false);
    const [countdown, setCountdown] = useState(60);

    useEffect(() => {
        if (countdown > 0) {
            const timer = setTimeout(() => setCountdown(countdown - 1), 1000);
            return () => clearTimeout(timer);
        }
    }, [countdown]);

    const handleResend = async () => {
        if (countdown > 0 || resending) return;

        setResending(true);
        try {
            const { error } = await supabase.functions.invoke('send-2fa-code', {
                body: { userId, email, type: 'login' }
            });

            if (error) throw error;

            toast.success("Verification code resent!");
            setCountdown(60);
            setOtp("");
        } catch (error: any) {
            toast.error(error.message || "Failed to resend code");
        } finally {
            setResending(false);
        }
    };

    const handleVerify = async () => {
        if (otp.length !== 6) {
            toast.error("Please enter the 6-digit code");
            return;
        }

        setVerifying(true);
        try {
            const { data, error } = await supabase.functions.invoke('verify-2fa-code', {
                body: { userId, code: otp }
            });

            if (error || !data?.valid) {
                toast.error(data?.error || "Invalid or expired verification code");
                return;
            }

            toast.success("Identity verified successfully!");
            onVerified();
        } catch (error: any) {
            toast.error("Verification failed. Please try again.");
        } finally {
            setVerifying(false);
        }
    };

    return (
        <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="text-center space-y-6"
        >
            <div className="inline-flex items-center justify-center w-20 h-20 bg-gradient-to-br from-amber-500 to-pink-500 rounded-full shadow-lg shadow-amber-500/30">
                <KeyRound className="h-10 w-10 text-white" />
            </div>

            <div className="space-y-2">
                <h2 className="text-2xl font-display font-bold text-foreground">
                    Two-Factor Authentication
                </h2>
                <p className="text-muted-foreground">
                    For your security, please enter the code sent to
                </p>
                <p className="font-semibold text-foreground bg-muted/50 px-4 py-2 rounded-lg inline-block">
                    {email}
                </p>
            </div>

            <div className="space-y-4 pt-2">
                <div className="flex justify-center">
                    <InputOTP
                        maxLength={6}
                        value={otp}
                        onChange={(value) => setOtp(value)}
                    >
                        <InputOTPGroup>
                            <InputOTPSlot index={0} className="w-12 h-14 text-xl border-muted-foreground/30" />
                            <InputOTPSlot index={1} className="w-12 h-14 text-xl border-muted-foreground/30" />
                            <InputOTPSlot index={2} className="w-12 h-14 text-xl border-muted-foreground/30" />
                            <InputOTPSlot index={3} className="w-12 h-14 text-xl border-muted-foreground/30" />
                            <InputOTPSlot index={4} className="w-12 h-14 text-xl border-muted-foreground/30" />
                            <InputOTPSlot index={5} className="w-12 h-14 text-xl border-muted-foreground/30" />
                        </InputOTPGroup>
                    </InputOTP>
                </div>

                <Button
                    onClick={handleVerify}
                    disabled={otp.length !== 6 || verifying}
                    className="w-full h-12 bg-gradient-to-r from-amber-500 to-pink-500 hover:from-amber-600 hover:to-pink-600 text-white font-semibold rounded-xl shadow-lg shadow-amber-500/30"
                >
                    {verifying ? (
                        <>
                            <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                            Verifying...
                        </>
                    ) : (
                        <>
                            Verify Identity
                            <ArrowRight className="ml-2 h-5 w-5" />
                        </>
                    )}
                </Button>

                <div className="pt-2">
                    <Button
                        variant="ghost"
                        onClick={handleResend}
                        disabled={countdown > 0 || resending}
                        className="text-amber-600 hover:text-amber-700 hover:bg-amber-50"
                    >
                        {resending ? (
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        ) : (
                            <RefreshCw className="mr-2 h-4 w-4" />
                        )}
                        {countdown > 0 ? `Resend code in ${countdown}s` : "Resend verification code"}
                    </Button>
                </div>

                <Button
                    variant="outline"
                    onClick={onCancel}
                    className="w-full h-12 rounded-xl"
                >
                    <LogOut className="mr-2 h-4 w-4" />
                    Cancel & Sign Out
                </Button>
            </div>
        </motion.div>
    );
};
