/**
 * API Demo Guard
 *
 * Prevents destructive actions in demo mode.
 */

export const checkDemoModeForDestructiveAction = (action: string): any => {
  if (process.env.NEXT_PUBLIC_DEMO_MODE === 'true') {
    return {
      status: 403,
      error: 'Destructive actions are disabled in demo mode',
    };
  }
  return null;
};

export const apiDemoGuard = {
  checkDemoModeForDestructiveAction,
};
