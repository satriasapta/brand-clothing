export interface AuthenticatedAdmin {
  id: string;
  email: string;
  name: string;
}

declare global {
  namespace Express {
    interface Request {
      /** Diisi oleh middleware requireAdmin. */
      admin?: AuthenticatedAdmin;
    }
  }
}
