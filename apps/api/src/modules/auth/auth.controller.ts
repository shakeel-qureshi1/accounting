import { Controller, Post, Body, Req, SetMetadata, UsePipes } from '@nestjs/common';
import { AuthService } from './auth.service';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { registerSchema, loginSchema } from '@accounting/shared';
import type { RegisterInput, LoginInput } from '@accounting/shared';

@Controller('auth')
export class AuthController {
  constructor(private authService: AuthService) {}

  @Post('register')
  @SetMetadata('isPublic', true)
  async register(@Body(new ZodValidationPipe(registerSchema)) body: RegisterInput) {
    return this.authService.register(body);
  }

  @Post('login')
  @SetMetadata('isPublic', true)
  async login(@Body(new ZodValidationPipe(loginSchema)) body: LoginInput, @Req() req: any) {
    const tenantSlug = req.tenant?.slug;
    return this.authService.login(body, tenantSlug);
  }

  @Post('refresh')
  @SetMetadata('isPublic', true)
  async refresh(@Body() body: { refreshToken: string }) {
    return this.authService.refresh(body.refreshToken);
  }

  @Post('logout')
  @SetMetadata('isPublic', true)
  async logout(@Body() body: { refreshToken: string }) {
    return this.authService.logout(body.refreshToken);
  }
}
