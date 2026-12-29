import { type TRPCDefaultErrorShape } from '@trpc/server';

const INTERNAL_ERROR_MESSAGE = 'Something went wrong.';

/**
 * Options for `initTRPC.create()` on every surface. By default tRPC sends the message of any thrown
 * error to the caller, plus its stack unless `NODE_ENV` is `production` (so on staging too), and
 * these APIs answer the public. The HTTP layer still logs the original error.
 */
export const errorOptions = {
  isDev: false,
  errorFormatter({ shape }: { shape: TRPCDefaultErrorShape }): TRPCDefaultErrorShape {
    if (shape.data.code !== 'INTERNAL_SERVER_ERROR') return shape;
    return { ...shape, message: INTERNAL_ERROR_MESSAGE };
  },
};
