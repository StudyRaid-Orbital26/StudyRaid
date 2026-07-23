export type FocusSession = {
  id: string;
  user_id: string;
  task_id: string | null;
  module_code: string | null;
  started_at: string;
  ended_at: string | null;
  planned_minutes: number | null;
  actual_minutes: number | null;
  completed: boolean | null;
  interruption_count: number | null;
  duration_seconds?: number | null;
  interrupted?: boolean | null;
  created_at: string;
  intended_group_raid_id?: string | null;
};
