import { createClient } from '@supabase/supabase-js'

const supabaseUrl = 'https://avkrngjambdxitsjvduv.supabase.co'
const supabaseAnonKey = 'sb_publishable_fCeFUPLIrOpZC_YP6ce9ZA_n_2XmXyl'

export const supabase = createClient(supabaseUrl, supabaseAnonKey)