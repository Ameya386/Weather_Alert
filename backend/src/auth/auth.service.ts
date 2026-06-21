import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { UsersService } from '../users/users.service';

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
  ) {}

  async validateUser(email: string) {
    const user = await this.usersService.findByEmail(email);
    if (!user || user.status === 'REJECTED') {
      return null;
    }
    return user;
  }

  async login(user: { id: string; email: string; role: 'ADMIN' | 'USER'; status: 'PENDING' | 'APPROVED' | 'REJECTED' }) {
    const payload = {
      sub: user.id,
      email: user.email,
      role: user.role,
      status: user.status,
    };

    return {
      access_token: this.jwtService.sign(payload),
    };
  }
}
