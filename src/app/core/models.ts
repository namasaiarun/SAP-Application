export type UserRole = 'General User' | 'Admin';
export type UserStatus = 'Active' | 'Suspended';

export interface User {
  id: string;
  userId: string;
  role: UserRole;
  name: string;
  department: string;
  status: UserStatus;
  lastLogin?: string;
}

export interface AccessRecord {
  id: string;
  ownerId: string;
  title: string;
  region: string;
  accessLevel: 'Read' | 'Write' | 'Approve' | 'Admin';
  updatedAt: string;
}

export interface LoginPayload {
  userId: string;
  password: string;
  role: UserRole;
  delayMs?: number;
}

export interface UserPayload {
  userId: string;
  password: string;
  role: UserRole;
  name: string;
  department: string;
  status: UserStatus;
}
