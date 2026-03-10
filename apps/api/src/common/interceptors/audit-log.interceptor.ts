import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
  Inject,
} from '@nestjs/common';
import { Observable, tap } from 'rxjs';
import { DRIZZLE } from '../../database/database.module';
import { auditLogs } from '@accounting/db';

@Injectable()
export class AuditLogInterceptor implements NestInterceptor {
  constructor(@Inject(DRIZZLE) private db: any) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const request = context.switchToHttp().getRequest();
    const method = request.method;

    if (method === 'GET') return next.handle();

    return next.handle().pipe(
      tap(async (responseData) => {
        try {
          const user = request.user;
          const tenant = request.tenant;

          if (!user || !tenant) return;

          let action: 'create' | 'update' | 'delete';
          if (method === 'POST') action = 'create';
          else if (method === 'PUT' || method === 'PATCH') action = 'update';
          else if (method === 'DELETE') action = 'delete';
          else return;

          const recordId = responseData?.id || request.params?.id;
          if (!recordId) return;

          await this.db.insert(auditLogs).values({
            tenantId: tenant.id,
            userId: user.sub,
            tableName: context.getClass().name.replace('Controller', '').toLowerCase(),
            recordId,
            action,
            newValues: method !== 'DELETE' ? responseData : null,
            ipAddress: request.ip,
          });
        } catch {
          // Audit logging should not break the request
        }
      }),
    );
  }
}
