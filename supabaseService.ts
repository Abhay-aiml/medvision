
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://fuhsimfqojgwgbmasewy.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZ1aHNpbWZxb2pnd2dibWFzZXd5Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjkxMDYwMzcsImV4cCI6MjA4NDY4MjAzN30.1qyapxk6rLxFhlkG1BRL2TtlIW5lxJc5ZkaZO69rghQ';

export const supabase = createClient(supabaseUrl, supabaseKey);
