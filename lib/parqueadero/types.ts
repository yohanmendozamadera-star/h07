import type { ParkingRateType } from "@/lib/parqueadero/tariff";

export type ParkingRate = {
  id: string;
  name: string;
  rate_type: ParkingRateType;
  amount: number;
  is_active: boolean;
};

export type OpenMovement = {
  id: string;
  plate: string;
  client_id: string | null;
  entry_at: string;
  parking_rate: { id: string; name: string; rate_type: ParkingRateType; amount: number };
};

export type ParkingMovement={id:string;plate:string;entry_at:string;exit_at:string|null;charged_amount:number|null;grace_minutes_applied:number;status:string;parking_rate:{name:string;rate_type:ParkingRateType;amount:number};order:{order_number:string;payment_method:string|null}|null};

