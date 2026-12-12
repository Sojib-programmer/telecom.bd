// Domain types mirror the database enums.
export type AppRole = "admin" | "supplier" | "buyer";
export type UrgencyLevel = "normal" | "urgent" | "emergency";
export type QualityTier = "oem" | "high_copy" | "copy";
export type RequestStatus = "open" | "quoted" | "accepted" | "closed" | "cancelled";
export type QuoteStatus = "pending" | "accepted" | "rejected" | "withdrawn";
export type OrderStatus = "accepted" | "paid" | "processing" | "dispatched" | "delivered" | "cancelled";
export type SupplierApprovalStatus = "pending" | "approved" | "rejected" | "suspended";

export const URGENCY_OPTIONS: { value: UrgencyLevel; label: string; eta: string }[] = [
  { value: "normal",    label: "Normal",    eta: "1–3 days" },
  { value: "urgent",    label: "Urgent",    eta: "Same day" },
  { value: "emergency", label: "Emergency", eta: "Within hours" },
];

export const QUALITY_OPTIONS: { value: QualityTier; label: string; desc: string }[] = [
  { value: "oem",       label: "OEM",       desc: "Original manufacturer" },
  { value: "high_copy", label: "High Copy", desc: "Premium aftermarket" },
  { value: "copy",      label: "Copy",      desc: "Standard aftermarket" },
];

export const BD_DISTRICTS = [
  "Bagerhat","Bandarban","Barguna","Barisal","Bhola","Bogura","Brahmanbaria","Chandpur","Chapainawabganj","Chattogram","Chuadanga","Comilla","Cox's Bazar","Dhaka","Dinajpur","Faridpur","Feni","Gaibandha","Gazipur","Gopalganj","Habiganj","Jamalpur","Jashore","Jhalokati","Jhenaidah","Joypurhat","Khagrachhari","Khulna","Kishoreganj","Kurigram","Kushtia","Lakshmipur","Lalmonirhat","Madaripur","Magura","Manikganj","Meherpur","Moulvibazar","Munshiganj","Mymensingh","Naogaon","Narail","Narayanganj","Narsingdi","Natore","Netrokona","Nilphamari","Noakhali","Pabna","Panchagarh","Patuakhali","Pirojpur","Rajbari","Rajshahi","Rangamati","Rangpur","Satkhira","Shariatpur","Sherpur","Sirajganj","Sunamganj","Sylhet","Tangail","Thakurgaon",
];
