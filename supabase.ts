import { createClient } from "@supabase/supabase-js";

const SUPABASE_URL = "https://wzqmomnnkxiwpjzrakkn.supabase.co";
const SUPABASE_KEY = "sb_publishable_IeSYyhpjxM6SVabdNnyD5w_XhJCM2Sj";

export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);
