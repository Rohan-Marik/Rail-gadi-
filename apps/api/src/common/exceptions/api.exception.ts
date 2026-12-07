import { HttpException, HttpStatus } from '@nestjs/common';
import type { ApiErrorCode } from '@railgaadi/shared';

export class ApiDomainException extends HttpException {
  constructor(
    public readonly code: ApiErrorCode,
    message: string,
    status: HttpStatus = HttpStatus.BAD_REQUEST,
    public readonly details?: Record<string, unknown>,
  ) {
    super({ code, message, details }, status);
    this.message = message;
  }
}
