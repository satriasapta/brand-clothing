export interface AuthenticatedAdmin {
  id: string;
  email: string;
  name: string;
}

export interface AuthenticatedCustomer {
  id: string;
  email: string;
  name: string;
  phone: string | null;
}

declare global {
  namespace Express {
    interface Request {
      /** Diisi oleh middleware requireAdmin. */
      admin?: AuthenticatedAdmin;
      /** Diisi oleh middleware requireCustomer / optionalCustomer. */
      customer?: AuthenticatedCustomer;
    }
  }
}
