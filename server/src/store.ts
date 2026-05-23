import { promises as fs } from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { AccessRecord, Database, PublicUser, User, UserRole } from './models.js';

const dbPath = path.join(process.cwd(), 'server', 'data', 'db.json');

const seed: Database = {
  users: [
    {
      id: 'usr-admin',
      userId: 'admin',
      password: 'admin123',
      role: 'Admin',
      name: 'Aditi Rao',
      department: 'Platform Operations',
      status: 'Active',
      lastLogin: '2026-05-20T09:30:00.000Z'
    },
    {
      id: 'usr-general',
      userId: 'user',
      password: 'user123',
      role: 'General User',
      name: 'Rohan Mehta',
      department: 'Customer Success',
      status: 'Active',
      lastLogin: '2026-05-19T14:10:00.000Z'
    }
  ],
  records: [
    {
      id: 'rec-101',
      ownerId: 'usr-general',
      title: 'Onboarding Checklist',
      region: 'South',
      accessLevel: 'Read',
      updatedAt: '2026-05-21T10:20:00.000Z'
    },
    {
      id: 'rec-102',
      ownerId: 'usr-general',
      title: 'Support Escalation Queue',
      region: 'West',
      accessLevel: 'Write',
      updatedAt: '2026-05-20T16:45:00.000Z'
    },
    {
      id: 'rec-201',
      ownerId: 'usr-admin',
      title: 'Tenant Access Matrix',
      region: 'All',
      accessLevel: 'Admin',
      updatedAt: '2026-05-22T08:15:00.000Z'
    },
    {
      id: 'rec-202',
      ownerId: 'usr-admin',
      title: 'Release Approval Board',
      region: 'All',
      accessLevel: 'Approve',
      updatedAt: '2026-05-21T13:35:00.000Z'
    }
  ]
};

async function ensureDatabase(): Promise<void> {
  await fs.mkdir(path.dirname(dbPath), { recursive: true });

  try {
    await fs.access(dbPath);
  } catch {
    await fs.writeFile(dbPath, JSON.stringify(seed, null, 2));
  }
}

async function readDb(): Promise<Database> {
  await ensureDatabase();
  const content = await fs.readFile(dbPath, 'utf-8');
  return JSON.parse(content) as Database;
}

async function writeDb(db: Database): Promise<void> {
  await fs.writeFile(dbPath, JSON.stringify(db, null, 2));
}

export function toPublicUser(user: User): PublicUser {
  const { password: _password, ...publicUser } = user;
  return publicUser;
}

export async function login(userId: string, password: string, role: UserRole): Promise<PublicUser | null> {
  const db = await readDb();
  const user = db.users.find(
    item => item.userId === userId && item.password === password && item.role === role && item.status === 'Active'
  );

  if (!user) {
    return null;
  }

  user.lastLogin = new Date().toISOString();
  await writeDb(db);
  return toPublicUser(user);
}

export async function findUserById(id: string): Promise<PublicUser | null> {
  const db = await readDb();
  const user = db.users.find(item => item.id === id);
  return user ? toPublicUser(user) : null;
}

export async function listRecordsFor(userId: string, role: UserRole): Promise<AccessRecord[]> {
  const db = await readDb();
  return role === 'Admin' ? db.records : db.records.filter(record => record.ownerId === userId);
}

export async function listUsers(): Promise<PublicUser[]> {
  const db = await readDb();
  return db.users.map(toPublicUser);
}

export async function addUser(input: Omit<User, 'id' | 'lastLogin'>): Promise<PublicUser> {
  const db = await readDb();

  if (db.users.some(user => user.userId.toLowerCase() === input.userId.toLowerCase())) {
    throw new Error('USER_EXISTS');
  }

  const user: User = {
    ...input,
    id: randomUUID(),
    lastLogin: undefined
  };

  db.users.push(user);
  db.records.push({
    id: randomUUID(),
    ownerId: user.id,
    title: `${user.department} Workspace`,
    region: input.role === 'Admin' ? 'All' : 'Assigned',
    accessLevel: input.role === 'Admin' ? 'Admin' : 'Read',
    updatedAt: new Date().toISOString()
  });
  await writeDb(db);
  return toPublicUser(user);
}

export async function updateUser(id: string, input: Partial<Omit<User, 'id' | 'userId' | 'lastLogin'>>): Promise<PublicUser | null> {
  const db = await readDb();
  const user = db.users.find(item => item.id === id);

  if (!user) {
    return null;
  }

  Object.assign(user, input);
  await writeDb(db);
  return toPublicUser(user);
}

export async function removeUser(id: string): Promise<boolean> {
  const db = await readDb();
  const before = db.users.length;
  db.users = db.users.filter(user => user.id !== id);
  db.records = db.records.filter(record => record.ownerId !== id);
  await writeDb(db);
  return db.users.length !== before;
}
