/**
 * Client Invitation Email Template
 */

export const clientInvitationEmailHtml = (inviteUrl: string, senderName: string): string => {
  return <html><body><p>You have been invited to join Worklo by \.</p><a href="\">Accept Invitation</a></body></html>;
};

export const clientInvitationEmailText = (inviteUrl: string, senderName: string): string => {
  return You have been invited to join Worklo by \.\n\nAccept here: \;
};

export const clientInvitationEmail = {
  clientInvitationEmailHtml,
  clientInvitationEmailText,
};
