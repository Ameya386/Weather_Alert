export type UserStatus = 'PENDING' | 'APPROVED' | 'REJECTED';
export type UserRole = 'ADMIN' | 'USER';

export interface User {
  id: string;
  email: string;
  status: UserStatus;
  role: UserRole;
}
