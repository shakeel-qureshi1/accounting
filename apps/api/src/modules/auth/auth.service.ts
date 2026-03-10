import { Injectable, Inject, BadRequestException, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcryptjs';
import { eq, and } from 'drizzle-orm';
import { sql } from 'drizzle-orm';
import { DRIZZLE } from '../../database/database.module';
import {
  users, tenants, tenantUsers, refreshTokens,
  roles, permissions, rolePermissions,
} from '@accounting/db';
import { ROLE_DEFINITIONS, ALL_PERMISSIONS } from '@accounting/shared';
import type { RegisterInput, LoginInput, JwtPayload } from '@accounting/shared';
import * as crypto from 'crypto';

@Injectable()
export class AuthService {
  constructor(
    @Inject(DRIZZLE) private db: any,
    private jwtService: JwtService,
    private config: ConfigService,
  ) {}

  async register(input: RegisterInput) {
    const existingUser = await this.db
      .select()
      .from(users)
      .where(eq(users.email, input.email.toLowerCase()))
      .limit(1);

    if (existingUser.length > 0) {
      throw new BadRequestException('Email already registered');
    }

    const existingTenant = await this.db
      .select()
      .from(tenants)
      .where(eq(tenants.slug, input.tenantSlug))
      .limit(1);

    if (existingTenant.length > 0) {
      throw new BadRequestException('Organization slug already taken');
    }

    const rounds = parseInt(this.config.get<string>('BCRYPT_ROUNDS') || '12');
    const passwordHash = await bcrypt.hash(input.password, rounds);

    const [tenant] = await this.db.insert(tenants).values({
      name: input.tenantName,
      slug: input.tenantSlug,
      status: 'trial',
    }).returning();

    const [user] = await this.db.insert(users).values({
      email: input.email.toLowerCase(),
      passwordHash,
      name: input.name,
    }).returning();

    const createdRoles = await this.createDefaultRoles(tenant.id);
    const ownerRole = createdRoles.find(r => r.name === 'Owner')!;

    await this.db.insert(tenantUsers).values({
      tenantId: tenant.id,
      userId: user.id,
      roleId: ownerRole.id,
      status: 'active',
    });

    const userPermissions = ALL_PERMISSIONS;
    const tokens = await this.generateTokens(user, tenant.id, 'Owner', userPermissions as string[]);

    return {
      user: { id: user.id, email: user.email, name: user.name },
      tenant: { id: tenant.id, name: tenant.name, slug: tenant.slug },
      ...tokens,
    };
  }

  async login(input: LoginInput, tenantSlug?: string) {
    const [user] = await this.db
      .select()
      .from(users)
      .where(eq(users.email, input.email.toLowerCase()))
      .limit(1);

    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const validPassword = await bcrypt.compare(input.password, user.passwordHash);
    if (!validPassword) {
      throw new UnauthorizedException('Invalid credentials');
    }

    let tenantId: string;
    let roleName: string;
    let userPermissions: string[];

    if (tenantSlug) {
      const [tenant] = await this.db
        .select()
        .from(tenants)
        .where(eq(tenants.slug, tenantSlug))
        .limit(1);

      if (!tenant) throw new UnauthorizedException('Tenant not found');

      const membership = await this.getUserTenantMembership(user.id, tenant.id);
      if (!membership) throw new UnauthorizedException('Not a member of this organization');

      tenantId = tenant.id;
      roleName = membership.roleName;
      userPermissions = membership.permissions;
    } else {
      const memberships = await this.db
        .select({
          tenantId: tenantUsers.tenantId,
          roleId: tenantUsers.roleId,
        })
        .from(tenantUsers)
        .where(eq(tenantUsers.userId, user.id))
        .limit(1);

      if (memberships.length === 0) {
        throw new UnauthorizedException('No organization membership found');
      }

      const membership = await this.getUserTenantMembership(user.id, memberships[0].tenantId);
      tenantId = memberships[0].tenantId;
      roleName = membership!.roleName;
      userPermissions = membership!.permissions;
    }

    const tokens = await this.generateTokens(user, tenantId, roleName, userPermissions);

    return {
      user: { id: user.id, email: user.email, name: user.name },
      ...tokens,
    };
  }

  async refresh(refreshToken: string) {
    const tokenHash = crypto.createHash('sha256').update(refreshToken).digest('hex');

    const [stored] = await this.db
      .select()
      .from(refreshTokens)
      .where(eq(refreshTokens.tokenHash, tokenHash))
      .limit(1);

    if (!stored || new Date(stored.expiresAt) < new Date()) {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }

    const [user] = await this.db
      .select()
      .from(users)
      .where(eq(users.id, stored.userId))
      .limit(1);

    if (!user) throw new UnauthorizedException('User not found');

    const membership = await this.getUserTenantMembership(user.id, stored.tenantId);
    if (!membership) throw new UnauthorizedException('Membership not found');

    await this.db.delete(refreshTokens).where(eq(refreshTokens.id, stored.id));

    return this.generateTokens(user, stored.tenantId, membership.roleName, membership.permissions);
  }

  async logout(refreshToken: string) {
    const tokenHash = crypto.createHash('sha256').update(refreshToken).digest('hex');
    await this.db.delete(refreshTokens).where(eq(refreshTokens.tokenHash, tokenHash));
    return { message: 'Logged out successfully' };
  }

  private async getUserTenantMembership(userId: string, tenantId: string) {
    const [tu] = await this.db
      .select({
        roleId: tenantUsers.roleId,
        roleName: roles.name,
      })
      .from(tenantUsers)
      .innerJoin(roles, eq(tenantUsers.roleId, roles.id))
      .where(and(eq(tenantUsers.userId, userId), eq(tenantUsers.tenantId, tenantId)))
      .limit(1);

    if (!tu) return null;

    const perms = await this.db
      .select({
        module: permissions.module,
        action: permissions.action,
      })
      .from(rolePermissions)
      .innerJoin(permissions, eq(rolePermissions.permissionId, permissions.id))
      .where(eq(rolePermissions.roleId, tu.roleId));

    return {
      roleName: tu.roleName,
      permissions: perms.map((p: any) => `${p.module}:${p.action}`),
    };
  }

  private async generateTokens(
    user: any,
    tenantId: string,
    role: string,
    permissions: string[],
  ) {
    const payload: JwtPayload = {
      sub: user.id,
      email: user.email,
      tenantId,
      role,
      permissions,
    };

    const accessToken = this.jwtService.sign(payload, {
      secret: this.config.get('JWT_SECRET'),
      expiresIn: this.config.get('JWT_ACCESS_EXPIRY') || '15m',
    });

    const refreshToken = crypto.randomBytes(64).toString('hex');
    const tokenHash = crypto.createHash('sha256').update(refreshToken).digest('hex');
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7);

    await this.db.insert(refreshTokens).values({
      userId: user.id,
      tenantId,
      tokenHash,
      expiresAt,
    });

    return { accessToken, refreshToken };
  }

  private async createDefaultRoles(tenantId: string) {
    const allPerms = await this.db.select().from(permissions);
    const permMap = new Map(allPerms.map((p: any) => [`${p.module}:${p.action}`, p.id]));
    const created = [];

    for (const [key, def] of Object.entries(ROLE_DEFINITIONS)) {
      const [role] = await this.db.insert(roles).values({
        tenantId,
        name: def.name,
        description: def.description,
        isSystem: true,
      }).returning();

      const permIds = def.permissions
        .map(p => permMap.get(p))
        .filter(Boolean);

      if (permIds.length > 0) {
        await this.db.insert(rolePermissions).values(
          permIds.map((pid: any) => ({ roleId: role.id, permissionId: pid })),
        );
      }

      created.push(role);
    }

    return created;
  }
}
