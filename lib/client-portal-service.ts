/**
 * Client Portal Service
 *
 * Handles client portal operations.
 */

export const getAllClientFeedback = async (): Promise<any[]> => {
  return [];
};

export const sendClientInvitation = async (email: string, accountId: string): Promise<boolean> => {
  return true;
};

export const clientPortalService = {
  getAllClientFeedback,
  sendClientInvitation,
};
