export type UserRole = 'General User' | 'Admin';

export interface User {
  id: string;
  userId: string;
  password: string;
  role: UserRole;
  name: string;
  department: string;
  status: 'Active' | 'Suspended';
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

export interface Database {
  users: User[];
  records: AccessRecord[];
}

export type PublicUser = Omit<User, 'password'>;
