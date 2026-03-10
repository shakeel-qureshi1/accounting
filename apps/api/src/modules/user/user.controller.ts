import { Controller, Get, Post, Put, Delete, Body, Param, UseGuards } from '@nestjs/common';
import { UserService } from './user.service';
import { CurrentUser, RequirePermissions } from '../../common/decorators';
import { RbacGuard } from '../../common/guards';
import type { JwtPayload } from '@accounting/shared';

@Controller('users')
@UseGuards(RbacGuard)
export class UserController {
  constructor(private userService: UserService) {}

  @Get()
  @RequirePermissions('user:read')
  async list(@CurrentUser() user: JwtPayload) {
    return this.userService.listTenantUsers(user.tenantId);
  }

  @Post('invite')
  @RequirePermissions('user:invite')
  async invite(
    @CurrentUser() user: JwtPayload,
    @Body() body: { email: string; roleId: string },
  ) {
    return this.userService.inviteUser(user.tenantId, body.email, body.roleId, user.sub);
  }

  @Put(':id/role')
  @RequirePermissions('user:update')
  async updateRole(
    @CurrentUser() user: JwtPayload,
    @Param('id') userId: string,
    @Body() body: { roleId: string },
  ) {
    return this.userService.updateUserRole(user.tenantId, userId, body.roleId);
  }

  @Delete(':id')
  @RequirePermissions('user:delete')
  async remove(@CurrentUser() user: JwtPayload, @Param('id') userId: string) {
    return this.userService.removeUser(user.tenantId, userId);
  }
}
