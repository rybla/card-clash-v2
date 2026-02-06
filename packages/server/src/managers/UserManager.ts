import { User } from '@card-clash/shared';

export class UserManager {
  private users: Map<string, User> = new Map();

  createUser(username: string): User {
    const id = crypto.randomUUID();
    const user: User = { id, username };
    this.users.set(id, user);
    return user;
  }

  getUser(id: string): User | undefined {
    return this.users.get(id);
  }
}

export const userManager = new UserManager();
