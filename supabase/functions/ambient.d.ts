declare module "std/http/server.ts" {
    export function serve(handler: (req: Request) => Promise<Response> | Response): void;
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
    namespace Stripe {
        type Event = any;
        namespace Checkout {
            type Session = any;
        }
        type PaymentIntent = any;
        type Charge = any;
        type Dispute = any;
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
            constructEvent(body: string | Uint8Array, signature: string, secret: string): any;
        };
        customers: {
            create(params: any): Promise<any>;
            list(params: any): Promise<any>;
        };
    }
}
