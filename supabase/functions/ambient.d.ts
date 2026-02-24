declare module "std/http/server.ts" {
  export function serve(
    handler: (req: Request) => Promise<Response> | Response,
  ): void;
}

declare module "resend" {
  export class Resend {
    constructor(apiKey?: string);
    emails: {
      send(payload: any): PromiseLike<{ data: any; error: any }>;
      get(id: string): PromiseLike<{ data: any; error: any }>;
    };
  }
}

declare module "zod" {
  export const z: any;
}

declare module "stripe" {
  export interface StripeEvent {
    id: string;
    type: string;
    data: {
      object: any;
    };
  }

  export interface StripeCheckoutSession {
    id: string;
    metadata?: Record<string, string | undefined>;
    shipping_details?: {
      address?: {
        line1?: string;
        line2?: string;
        city?: string;
        state?: string;
        postal_code?: string;
        country?: string;
      };
    } | null;
    customer_details?: {
      address?: {
        line1?: string;
        line2?: string;
        city?: string;
        state?: string;
        postal_code?: string;
        country?: string;
      };
    } | null;
  }

  export interface StripePaymentIntent {
    id: string;
    amount: number;
    metadata?: Record<string, string | undefined>;
    last_payment_error?: {
      message?: string;
    } | null;
  }

  export interface StripeCharge {
    id: string;
    refunded: boolean;
    amount_refunded: number;
    payment_intent?: string | { id: string } | null;
  }

  export interface StripeDispute {
    id: string;
    reason: string;
    amount: number;
    charge: string;
  }

  export default class Stripe {
    constructor(apiKey: string, options?: any);
    checkout: {
      sessions: {
        create(params: any): Promise<any>;
        retrieve(id: string, options?: any): Promise<any>;
      };
    };
    webhooks: {
      constructEvent(
        body: string | Uint8Array,
        signature: string,
        secret: string,
      ): StripeEvent;
    };
    customers: {
      create(params: any): Promise<any>;
      list(params: any): Promise<any>;
    };
    coupons: {
      create(params: any): Promise<any>;
    };
  }
}
