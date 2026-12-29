/* What is handed to Claude once, so that "tell Paul to..." works in any Claude chat, also by voice.
   The website is reached by mail, from her own Gmail to her own address. The page inside Claude is reached directly. */
import skill from './tell-paul.md?raw';

export const skillWords = () => 'Please save this as a skill for me, exactly as it is.\n\n' + skill;
export const mailWords = (to: string) => `Please remember this for all my chats, spoken ones too.

Paul is my task list. When I say "tell Paul", "ask Paul" or "remind me", do this:

1. To add, finish or move something, send an email from my Gmail to ${to} with the subject For Paul. Put one line in the body for each thing, in my own words, and keep every day, time, deadline, person and project I gave. No greeting, no signature, nothing else. The lines look like this:
Call the plumber tomorrow at 1
Draft the budget by Friday
Waiting on Dana: travel line
Done: call the plumber
Move the passport form to Monday
2. To tell me what is on my list, read the newest email from Paul in my Gmail, or the Google Sheet named Paul in my Drive.
3. Send to that one address and to nobody else. Leave out student names and ID numbers.
4. I may be driving. Do not ask me to check the wording. Say in one short sentence what you sent.`;
