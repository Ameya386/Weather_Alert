import { Injectable, NotFoundException } from '@nestjs/common';
import { User, UserRole, UserStatus } from './user.interface';
import { v4 as uuidv4 } from 'uuid';

@Injectable()
export class UsersService {
  private users: User[] = [
    {
      id: '1',
      email: 'admin@weatherapp.com',
      status: 'APPROVED',
      role: 'ADMIN',
    },
  ];

  async createInviteRequest(email: string): Promise<User> {
    const existingUser = this.users.find((user) => user.email === email);
    if (existingUser) {
      return existingUser;
    }

    const user: User = {
      id: uuidv4(),
      email,
      status: 'PENDING',
      role: 'USER',
    };
    this.users.push(user);
    return user;
  }

  async findByEmail(email: string): Promise<User | undefined> {
    return this.users.find((user) => user.email === email);
  }

  async findById(id: string): Promise<User | undefined> {
    return this.users.find((user) => user.id === id);
  }

  async approveUser(id: string): Promise<User> {
    const user = await this.findById(id);
    if (!user) {
      throw new NotFoundException('User not found');
    }
    user.status = 'APPROVED';
    return user;
  }

  async rejectUser(id: string): Promise<User> {
    const user = await this.findById(id);
    if (!user) {
      throw new NotFoundException('User not found');
    }
    user.status = 'REJECTED';
    return user;
  }

  async getApprovedUsers(): Promise<User[]> {
    return this.users.filter((user) => user.status === 'APPROVED');
  }

  async getAllUsers(): Promise<User[]> {
    return [...this.users];
  }
}
