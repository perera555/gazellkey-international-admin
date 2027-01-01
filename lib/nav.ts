import { Division } from "@/lib/types";

// Sidebar menu. "privilege" matches the backend's lib/privileges.ts -
// items the user cannot open are hidden (the API still checks every call).
// "division" limits catalogue items to staff of that division.
export interface NavItem {
  href: string;
  label: string;
  privilege?: string;
  division?: Division;
  color?: string;
  badge?: "documents" | "orders" | "rentals" | "jobs" | "transfers" | "giftcards"; // shows how many are waiting for approval
}

export interface NavGroup {
  title: string;
  items: NavItem[];
}

export const NAV_GROUPS: NavGroup[] = [
  {
    title: "Overview",
    items: [{ href: "/", label: "Dashboard", privilege: "enquiries:read" }],
  },
  {
    title: "Sales",
    items: [
      { href: "/enquiries", label: "Enquiries", privilege: "enquiries:read" },
      { href: "/appointments", label: "Appointments", privilege: "appointments:read" },
      { href: "/customers", label: "Customers", privilege: "customers:read" },
      { href: "/members", label: "Members & points", privilege: "customers:read" },
      { href: "/gift-cards", label: "Gift cards", privilege: "customers:read", badge: "giftcards" },
      { href: "/quotations", label: "Quotations", privilege: "quotations:read" },
      { href: "/orders", label: "Orders & bookings", privilege: "orders:read", badge: "orders" },
      { href: "/rentals", label: "Rental bookings", privilege: "orders:read", division: "EVENTS", badge: "rentals" },
      { href: "/jobs/applications", label: "Job applications", privilege: "travel:cases", division: "TRAVEL", badge: "jobs" },
      { href: "/bank-transfers", label: "Bank transfer slips", privilege: "payments:read", badge: "transfers" },
      { href: "/payments", label: "Payments", privilege: "payments:read" },
      { href: "/requests", label: "Cancellations, refunds & complaints", privilege: "orders:read" },
    ],
  },
  {
    title: "Catalogue",
    items: [
      { href: "/catalogue/shop?search=Fertilizer", label: "Fertilizer", privilege: "catalogue:edit", color: "#2E9E4F" },
      { href: "/catalogue/shop", label: "Shop products", privilege: "catalogue:edit", color: "#C9A227" },
      { href: "/catalogue/rentals", label: "Rental items", privilege: "catalogue:edit", division: "EVENTS", color: "#F26B21" },
      { href: "/catalogue/jobs", label: "Job vacancies", privilege: "catalogue:edit", division: "TRAVEL", color: "#1E88E5" },
      { href: "/catalogue/tours", label: "Tour packages", privilege: "catalogue:edit", division: "TRAVEL", color: "#1E88E5" },
      { href: "/catalogue/hotels", label: "Hotels", privilege: "catalogue:edit", division: "TRAVEL", color: "#1E88E5" },
      { href: "/catalogue/events", label: "Events", privilege: "catalogue:edit", division: "EVENTS", color: "#F26B21" },
      { href: "/catalogue/gems", label: "Gems & jewellery", privilege: "catalogue:edit", division: "GEMS", color: "#8E24AA" },
      { href: "/catalogue/vehicles", label: "Vehicles & machinery", privilege: "catalogue:edit", division: "VEHICLES", color: "#2E9E4F" },
      { href: "/catalogue/parts", label: "Spare parts", privilege: "catalogue:edit", division: "VEHICLES", color: "#2E9E4F" },
      { href: "/catalogue/imports", label: "Import products", privilege: "catalogue:edit", division: "IMPORT", color: "#E53935" },
      { href: "/catalogue/exports", label: "Export products", privilege: "catalogue:edit", division: "EXPORT", color: "#E0A100" },
    ],
  },
  {
    title: "Website",
    items: [
      { href: "/success-stories", label: "Visa success stories", privilege: "travel:cases", division: "TRAVEL" },
      { href: "/gallery", label: "Travel gallery", privilege: "catalogue:edit", division: "TRAVEL" },
      { href: "/reviews", label: "Customer reviews", privilege: "reviews:moderate" },
      { href: "/catalogue/team", label: "Directors, managers & team", privilege: "content:edit" },
      { href: "/catalogue/banners", label: "Ads & banners", privilege: "content:edit" },
      { href: "/catalogue/backgrounds", label: "Background photos", privilege: "content:edit" },
      { href: "/catalogue/wishes", label: "Wishes (Poya, festivals)", privilege: "content:edit" },
      { href: "/policies", label: "Policies & terms", privilege: "content:edit" },
      { href: "/catalogue/branches", label: "Branches", privilege: "content:edit" },
      { href: "/catalogue/partners", label: "Partners", privilege: "content:edit" },
      { href: "/website-switches", label: "Show / hide on website", privilege: "content:edit" },
    ],
  },
  {
    title: "Administration",
    items: [
      { href: "/documents", label: "Document approvals", privilege: "documents:approve", badge: "documents" },
      { href: "/suppliers", label: "Suppliers", privilege: "suppliers:read" },
      { href: "/users", label: "Users", privilege: "users:read" },
      { href: "/backup", label: "Backup & restore", privilege: "users:edit" }, // administrators
      { href: "/compliance", label: "Compliance checklist", privilege: "users:edit" }, // administrators
    ],
  },
  {
    title: "Help",
    items: [{ href: "/guide", label: "User guide" }], // every staff member
  },
];

export const DIVISIONS = [
  "TRAVEL",
  "EVENTS",
  "GEMS",
  "VEHICLES",
  "IMPORT",
  "EXPORT",
] as const;
