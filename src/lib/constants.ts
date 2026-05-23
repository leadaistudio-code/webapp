// Shared domain constants. SQLite has no enums, so these string unions are the
// single source of truth for valid values across the app.

export const PROPOSAL_STATUS = ["PENDING", "APPROVED", "REJECTED"] as const;
export type ProposalStatus = (typeof PROPOSAL_STATUS)[number];

export const TASK_STATUS = ["TODO", "IN_PROGRESS", "DONE", "BLOCKED"] as const;
export type TaskStatus = (typeof TASK_STATUS)[number];

export const PRIORITY = ["LOW", "MEDIUM", "HIGH"] as const;
export type Priority = (typeof PRIORITY)[number];

export const USER_ROLE = ["OWNER", "ADMIN", "MEMBER"] as const;
export type UserRole = (typeof USER_ROLE)[number];

/** Owners and admins can manage the team and approve agent work; members are read-only. */
export function isManager(role: string): boolean {
  return role === "OWNER" || role === "ADMIN";
}

export const INVITE_STATUS = ["PENDING", "ACCEPTED", "REVOKED"] as const;
export type InviteStatus = (typeof INVITE_STATUS)[number];

export const ACTIVITY_TYPE = ["REPORT", "PROPOSAL", "TASK", "INFO"] as const;
export type ActivityType = (typeof ACTIVITY_TYPE)[number];

export const PRIORITY_RANK: Record<Priority, number> = {
  HIGH: 3,
  MEDIUM: 2,
  LOW: 1,
};

export const TASK_STATUS_LABEL: Record<TaskStatus, string> = {
  TODO: "To do",
  IN_PROGRESS: "In progress",
  DONE: "Done",
  BLOCKED: "Blocked",
};

export const APP_NAME = "AISOLUTIONDESK";
export const APP_TAGLINE = "Your AI workforce, reporting for duty.";
