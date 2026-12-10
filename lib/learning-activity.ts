import { createSupabaseClient } from "./supabase";

export async function recordLearningActivity(
  activityType: string,
  score: number | null,
  details: Record<string, unknown> = {},
) {
  const supabase = createSupabaseClient();
  const { data: { user }, error: userError } = await supabase.auth.getUser();
  if (userError) throw userError;
  if (!user) return;

  const { error } = await (supabase as any).from("learning_activities").insert({
    user_id: user.id,
    activity_type: activityType,
    score,
    details,
  });
  if (error) throw error;
}
