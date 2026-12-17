import {
  Injectable,
  ExecutionContext,
} from '@nestjs/common';

import { AuthGuard } from '@nestjs/passport';
import { Reflector } from '@nestjs/core';

import { IS_PUBLIC_KEY } from './public.decorator.js';

@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {

  constructor(
    private readonly reflector: Reflector
  ) {
    super();
  }

  canActivate(context: ExecutionContext) {

    const esPublica =
      this.reflector.getAllAndOverride<boolean>(
        IS_PUBLIC_KEY,
        [
          context.getHandler(),
          context.getClass(),
        ]
      );

    if (esPublica) {
      return true;
    }

    return super.canActivate(context);
  }
}