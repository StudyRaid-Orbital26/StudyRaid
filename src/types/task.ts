export type TaskPriority = "low" | "medium" | "high" | "urgent";

export type TaskStatus = "pending" | "completed" | "overdue";

export type Task = {
  id: string;
  user_id: string;
  title: string;
  module_code: string;
  deadline_at: string;
  estimated_minutes: number;
  priority: TaskPriority;
  status: TaskStatus;
  created_at: string;
  completed_at: string | null;
  rescheduled_count: number;
};

export type TaskFormValues = {
  title: string;
  moduleCode: string;
  deadlineDate: string;
  deadlineTime: string;
  estimatedMinutes: string;
  priority: TaskPriority;
};
