export type WorkshopStatus = "received" | "diagnosing" | "awaiting_approval" | "approved" | "in_progress" | "waiting_parts" | "quality_check" | "ready" | "delivered" | "cancelled";
export type QuoteStatus = "draft" | "sent" | "partially_approved" | "approved" | "rejected" | "expired" | "superseded";

export type WorkshopOrder = {
  id: string; code: string; status: WorkshopStatus; delivered_at: string | null; customer_concern: string; diagnosis: string | null; work_notes: string | null; recommendations: string | null; next_service_date: string | null; quality_notes: string | null; quality_approved_at: string | null; exit_mileage: number | null; sale_order_id: string | null; invoiced_at: string | null;
  mileage: number; fuel_level: string | null; visual_condition: string | null; promised_at: string | null; received_at: string;
  vehicle: { id: string; plate: string; make: string; model: string; model_year: number | null };
  client: { id: string; name: string; phone: string | null; email: string | null } | null;
  technician: { id: string; full_name: string } | null;
  logs: { id:string; entry_type:string; description:string; quantity:number; unit_price:number; billable:boolean; performed_at:string; technician:{full_name:string}|null }[];
  sale: { id:string; order_number:string; total_amount:number; payment_method:string|null } | null;
};

export type WorkshopQuote = {
  id: string; code: string; status: QuoteStatus; valid_until: string | null; notes: string | null; workshop_order_id: string; created_at: string; sent_at: string | null; sent_via: "email" | "whatsapp" | null; sent_to: string | null;
  order: { code: string; vehicle: { plate: string; make: string; model: string }; client: { name: string; phone: string | null; email: string | null } | null };
  items: { id: string; item_type: string; description: string; quantity: number; unit_price: number; decision: string }[];
};

export type WorkshopVehicle = { id: string; plate: string; make: string; model: string; model_year: number | null; current_mileage: number; created_at:string; client: { name: string } | null };

export type WorkshopData = { orders: WorkshopOrder[]; quotes: WorkshopQuote[]; vehicles: WorkshopVehicle[]; technicians: { id: string; full_name: string }[] };

