import { Badge } from "@/components/ui/badge";
import { TASK_STATUS_LABEL, type Priority, type TaskStatus, type ProposalStatus } from "@/lib/constants";

export function PriorityBadge({ value }: { value: string }) {
  const v = value as Priority;
  const tone = v === "HIGH" ? "danger" : v === "MEDIUM" ? "warning" : "muted";
  return <Badge tone={tone}>{v[0] + v.slice(1).toLowerCase()}</Badge>;
}

export function TaskStatusBadge({ value }: { value: string }) {
  const v = value as TaskStatus;
  const tone =
    v === "DONE" ? "success" : v === "IN_PROGRESS" ? "primary" : v === "BLOCKED" ? "danger" : "muted";
  return <Badge tone={tone}>{TASK_STATUS_LABEL[v] ?? value}</Badge>;
}

export function ProposalStatusBadge({ value }: { value: string }) {
  const v = value as ProposalStatus;
  const tone = v === "APPROVED" ? "success" : v === "REJECTED" ? "danger" : "warning";
  const label = v === "PENDING" ? "Awaiting review" : v[0] + v.slice(1).toLowerCase();
  return <Badge tone={tone}>{label}</Badge>;
}
