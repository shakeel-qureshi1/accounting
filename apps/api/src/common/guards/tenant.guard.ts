import { Injectable, CanActivate, ExecutionContext, NotFoundException } from '@nestjs/common';

@Injectable()
export class TenantGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    if (!request.tenant) {
      throw new NotFoundException('Tenant not found');
    }
    return true;
  }
}
