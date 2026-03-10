import { Injectable, Inject, BadRequestException, NotFoundException } from '@nestjs/common';
import { eq, and } from 'drizzle-orm';
import { DRIZZLE } from '../../database/database.module';
import { users, tenantUsers, roles } from '@accounting/db';

@Injectable()
export class UserService {
  constructor(@Inject(DRIZZLE) private db: any) {}

  async listTenantUsers(tenantId: string) {
    return this.db
      .select({
        id: tenantUsers.id,
        userId: users.id,
        email: users.email,
        name: users.name,
        role: roles.name,
        status: tenantUsers.status,
        joinedAt: tenantUsers.joinedAt,
      })
      .from(tenantUsers)
      .innerJoin(users, eq(tenantUsers.userId, users.id))
      .innerJoin(roles, eq(tenantUsers.roleId, roles.id))
      .where(eq(tenantUsers.tenantId, tenantId));
  }

  async inviteUser(tenantId: string, email: string, roleId: string, invitedBy: string) {
    let [user] = await this.db
      .select()
      .from(users)
      .where(eq(users.email, email.toLowerCase()))
      .limit(1);

    if (!user) {
      [user] = await this.db.insert(users).values({
        email: email.toLowerCase(),
        passwordHash: 'INVITED',
        name: email.split('@')[0]!,
      }).returning();
    }

    const existing = await this.db
      .select()
      .from(tenantUsers)
      .where(and(eq(tenantUsers.userId, user.id), eq(tenantUsers.tenantId, tenantId)))
      .limit(1);

    if (existing.length > 0) {
      throw new BadRequestException('User is already a member of this organization');
    }

    const [membership] = await this.db.insert(tenantUsers).values({
      tenantId,
      userId: user.id,
      roleId,
      status: 'invited',
      invitedBy,
    }).returning();

    return membership;
  }

  async updateUserRole(tenantId: string, userId: string, roleId: string) {
    const [updated] = await this.db
      .update(tenantUsers)
      .set({ roleId })
      .where(and(eq(tenantUsers.userId, userId), eq(tenantUsers.tenantId, tenantId)))
      .returning();

    if (!updated) throw new NotFoundException('User not found in this organization');
    return updated;
  }

  async removeUser(tenantId: string, userId: string) {
    const [deleted] = await this.db
      .delete(tenantUsers)
      .where(and(eq(tenantUsers.userId, userId), eq(tenantUsers.tenantId, tenantId)))
      .returning();

    if (!deleted) throw new NotFoundException('User not found in this organization');
    return { message: 'User removed' };
  }
}
