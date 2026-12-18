import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const SUPABASE_URL = 'https://kezskzsnukjecsaormil.supabase.co';
const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_HE6EMjUldgLze8EskJtQSA_GbroGbg9';

export const supabase = createClient(
  SUPABASE_URL,
  SUPABASE_PUBLISHABLE_KEY
);
