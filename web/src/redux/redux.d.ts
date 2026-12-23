import type { ThunkAction } from 'redux-thunk';

// Lets every 'dispatch' function accept thunks, and actions that are declared as an interface.
declare module 'redux' {
  // The type parameter has to match the original declaration.
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  interface Dispatch<A extends Action = UnknownAction> {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    <R>(thunk: ThunkAction<R, any, unknown, any>): R;
    <T extends { type: string }>(action: T): T;
  }
}
