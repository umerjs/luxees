import { useEffect } from "react";
import { generateOrganizationSchema } from "@/shared/lib/structuredData";
import { useStoreSettings } from "@/app/providers/StoreSettingsContext";

/**
 * Component that injects organization structured data into the page head
 * Should be included once in the root layout/page
 */
export const OrganizationSchema = () => {
  const { settings } = useStoreSettings();

  useEffect(() => {
    // Create script element
    const script = document.createElement("script");
    script.type = "application/ld+json";
    script.text = JSON.stringify(generateOrganizationSchema(settings));
    script.id = "organization-schema";

    // Append to head
    document.head.appendChild(script);

    // Cleanup on unmount
    return () => {
      const existingScript = document.getElementById("organization-schema");
      if (existingScript) {
        existingScript.remove();
      }
    };
  }, [settings]);

  return null;
};
