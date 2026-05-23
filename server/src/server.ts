import cors from 'cors';
import express, { NextFunction, Request, Response } from 'express';
import helmet from 'helmet';
import {
  addUser,
  findUserById,
  listRecordsFor,
  listUsers,
  login,
  removeUser,
  updateUser
} from './store.js';
import { UserRole } from './models.js';

const app = express();
const port = Number(process.env['PORT'] ?? 3000);
const roles: UserRole[] = ['General User', 'Admin'];

app.use(helmet());
app.use(cors());
app.use(express.json());

function delayFrom(req: Request): number {
  const raw = req.query['delayMs'] ?? req.headers['x-api-delay'] ?? req.body?.delayMs ?? 0;
  const value = Number(raw);
  return Number.isFinite(value) ? Math.min(Math.max(value, 0), 5000) : 0;
}

async function withDelay(req: Request, _res: Response, next: NextFunction): Promise<void> {
  const delay = delayFrom(req);
  if (delay > 0) {
    await new Promise(resolve => setTimeout(resolve, delay));
  }
  next();
}

function roleFrom(value: unknown): UserRole | null {
  return roles.includes(value as UserRole) ? (value as UserRole) : null;
}

function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  if (req.header('x-role') !== 'Admin') {
    res.status(403).json({ message: 'Admin role required' });
    return;
  }

  next();
}

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', storage: 'local-json' });
});

app.post('/api/auth/login', withDelay, async (req, res) => {
  const { userId, password } = req.body as { userId?: string; password?: string; role?: UserRole };
  const role = roleFrom(req.body?.role);

  if (!userId || !password || !role) {
    res.status(400).json({ message: 'User ID, password and role are required' });
    return;
  }

  const user = await login(userId, password, role);
  if (!user) {
    res.status(401).json({ message: 'Invalid credentials or inactive user' });
    return;
  }

  res.json({ user });
});

app.get('/api/me', withDelay, async (req, res) => {
  const id = req.header('x-user-id');
  if (!id) {
    res.status(401).json({ message: 'Missing user context' });
    return;
  }

  const user = await findUserById(id);
  if (!user) {
    res.status(404).json({ message: 'User not found' });
    return;
  }

  res.json({ user });
});

app.get('/api/records', withDelay, async (req, res) => {
  const userId = req.header('x-user-id');
  const role = roleFrom(req.header('x-role'));

  if (!userId || !role) {
    res.status(401).json({ message: 'Missing user context' });
    return;
  }

  const records = await listRecordsFor(userId, role);
  res.json({ records });
});

app.get('/api/users', withDelay, requireAdmin, async (_req, res) => {
  res.json({ users: await listUsers() });
});

app.post('/api/users', withDelay, requireAdmin, async (req, res) => {
  const role = roleFrom(req.body?.role);
  const { userId, password, name, department, status } = req.body;

  if (!userId || !password || !name || !department || !role) {
    res.status(400).json({ message: 'All user fields are required' });
    return;
  }

  try {
    const user = await addUser({
      userId,
      password,
      name,
      department,
      role,
      status: status === 'Suspended' ? 'Suspended' : 'Active'
    });
    res.status(201).json({ user });
  } catch (error) {
    if ((error as Error).message === 'USER_EXISTS') {
      res.status(409).json({ message: 'User ID already exists' });
      return;
    }

    throw error;
  }
});

app.patch('/api/users/:id', withDelay, requireAdmin, async (req, res) => {
  const role = req.body?.role ? roleFrom(req.body.role) ?? undefined : undefined;
  const user = await updateUser(req.params['id'], {
    password: req.body?.password,
    name: req.body?.name,
    department: req.body?.department,
    role,
    status: req.body?.status === 'Suspended' ? 'Suspended' : req.body?.status === 'Active' ? 'Active' : undefined
  });

  if (!user) {
    res.status(404).json({ message: 'User not found' });
    return;
  }

  res.json({ user });
});

app.delete('/api/users/:id', withDelay, requireAdmin, async (req, res) => {
  const removed = await removeUser(req.params['id']);
  res.status(removed ? 204 : 404).send();
});

app.use((error: Error, _req: Request, res: Response, _next: NextFunction) => {
  res.status(500).json({ message: error.message || 'Unexpected API error' });
});

app.listen(port, () => {
  console.log(`API listening on http://127.0.0.1:${port}`);
});
