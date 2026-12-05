import { Button } from "@/shared/ui/button";
import { Mail, Link as LinkIcon, Check } from "lucide-react";
import { FacebookIcon, WhatsAppIcon, XIcon } from "@/shared/ui/SocialIcons";
import { toast } from "sonner";
import { useState, useCallback, useMemo } from "react";
import { logger } from "@/shared/lib/logger";

export interface SocialShareProps {
  productName: string;
  productUrl: string;
  className?: string;
}

const SHARE_PLATFORMS = {
  facebook: {
    name: "Facebook",
    color: "hover:text-[#1877F2] hover:bg-[#1877F2]/10",
    getUrl: (url: string) =>
      `https://www.facebook.com/sharer/sharer.php?u=${url}`,
  },
  x: {
    name: "X",
    color: "hover:text-foreground hover:bg-muted",
    getUrl: (url: string, title: string) =>
      `https://twitter.com/intent/tweet?url=${url}&text=${title}`,
  },
  whatsapp: {
    name: "WhatsApp",
    color: "hover:text-[#25D366] hover:bg-[#25D366]/10",
    getUrl: (url: string, title: string) =>
      `https://wa.me/?text=${title}%20${url}`,
  },
} as const;

export const SocialShare = ({
  productName,
  productUrl,
  className = "",
}: SocialShareProps) => {
  const [copied, setCopied] = useState(false);

  const fullUrl = useMemo(() => {
    if (typeof window === "undefined") return "";
    const url = productUrl.startsWith("/") ? productUrl : `/${productUrl}`;
    return `${window.location.origin}${url}`;
  }, [productUrl]);

  const encodedUrl = useMemo(() => encodeURIComponent(fullUrl), [fullUrl]);
  const encodedTitle = useMemo(
    () => encodeURIComponent(productName || "Check this out"),
    [productName],
  );

  const handleShare = useCallback(
    (platform: keyof typeof SHARE_PLATFORMS) => {
      try {
        const config = SHARE_PLATFORMS[platform];
        const shareUrl =
          platform === "facebook"
            ? (config.getUrl as (url: string) => string)(encodedUrl)
            : (config.getUrl as (url: string, title: string) => string)(
                encodedUrl,
                encodedTitle,
              );

        const popup = window.open(
          shareUrl,
          "_blank",
          "noopener,noreferrer,width=600,height=600",
        );
        if (!popup) {
          toast.error("Please allow popups to share");
        }
      } catch (error) {
        logger.error(`Error sharing to ${platform}`, error);
        toast.error(`Failed to share on ${SHARE_PLATFORMS[platform].name}`);
      }
    },
    [encodedUrl, encodedTitle],
  );

  const handleEmail = useCallback(() => {
    try {
      const subject = encodedTitle;
      const body = encodeURIComponent(`Check out this product: ${fullUrl}`);
      window.location.href = `mailto:?subject=${subject}&body=${body}`;
    } catch (error) {
      logger.error("Error opening email", error);
      toast.error("Failed to open email client");
    }
  }, [encodedTitle, fullUrl]);

  const copyToClipboard = useCallback(async () => {
    try {
      if (!navigator.clipboard) {
        // Fallback for older browsers
        const textArea = document.createElement("textarea");
        textArea.value = fullUrl;
        textArea.style.position = "fixed";
        textArea.style.left = "-999999px";
        document.body.appendChild(textArea);
        textArea.select();
        document.execCommand("copy");
        document.body.removeChild(textArea);
      } else {
        await navigator.clipboard.writeText(fullUrl);
      }

      setCopied(true);
      toast.success("Link copied to clipboard!");
      setTimeout(() => setCopied(false), 2000);
    } catch (error) {
      logger.error("Error copying to clipboard", error);
      toast.error("Failed to copy link");
    }
  }, [fullUrl]);

  if (!fullUrl || !productName) {
    return null;
  }

  return (
    <div className={`flex items-center gap-3 ${className}`}>
      <span className="text-sm font-semibold text-foreground">Share:</span>
      <div className="flex gap-1.5">
        <Button
          variant="ghost"
          size="icon"
          className={`h-10 w-10 rounded-xl transition-all ${SHARE_PLATFORMS.facebook.color}`}
          onClick={() => handleShare("facebook")}
          title="Share on Facebook"
          aria-label="Share on Facebook"
        >
          <FacebookIcon className="h-4 w-4" />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          className={`h-10 w-10 rounded-xl transition-all ${SHARE_PLATFORMS.x.color}`}
          onClick={() => handleShare("x")}
          title="Share on X"
          aria-label="Share on X"
        >
          <XIcon className="h-4 w-4" />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          className={`h-10 w-10 rounded-xl transition-all ${SHARE_PLATFORMS.whatsapp.color}`}
          onClick={() => handleShare("whatsapp")}
          title="Share on WhatsApp"
          aria-label="Share on WhatsApp"
        >
          <WhatsAppIcon className="h-4 w-4" />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          className="h-10 w-10 rounded-xl transition-all hover:text-amber-600 hover:bg-amber-500/10"
          onClick={handleEmail}
          title="Share via Email"
          aria-label="Share via Email"
        >
          <Mail className="h-4 w-4" />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          className="h-10 w-10 rounded-xl transition-all hover:text-amber-600 hover:bg-amber-500/10"
          onClick={copyToClipboard}
          title="Copy Link"
          aria-label="Copy Link"
          disabled={copied}
        >
          {copied ? (
            <Check className="h-4 w-4 text-green-600" />
          ) : (
            <LinkIcon className="h-4 w-4" />
          )}
        </Button>
      </div>
    </div>
  );
};
