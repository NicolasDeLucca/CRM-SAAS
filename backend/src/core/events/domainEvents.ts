export const EventTypes = {
  ACCOUNT_DELETED: 'account.deleted'
} as const;

export interface AccountDeletedEventData {
  accountId: string;
  deletedAt: Date;
  deletedBy?: string;
}