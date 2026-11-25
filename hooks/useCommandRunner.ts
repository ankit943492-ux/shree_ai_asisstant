import { useCallback } from 'react';
import { useRouter } from 'expo-router';
import { useUI } from '@/context/UIProvider';
import { CommandMatch, CommandResult, parseCommand, runCommand } from '@/lib/commands';

export interface CommandRunOutcome {
  handled: boolean;
  message?: string;
  result?: CommandResult;
  match?: CommandMatch;
  cancelled?: boolean;
}

export function useCommandRunner() {
  const { confirm, showToast } = useUI();
  const router = useRouter();

  return useCallback(
    async (text: string): Promise<CommandRunOutcome> => {
      const match = parseCommand(text);
      if (!match) return { handled: false };

      if (match.requiresConfirm) {
        const approved = await confirm({
          title: match.title,
          message: match.confirmText || 'Shree needs your confirmation to continue.',
          confirmLabel: 'Allow',
          cancelLabel: 'Cancel',
        });
        if (!approved) {
          return { handled: true, cancelled: true, match, message: 'Command cancelled.' };
        }
      }

      const result = await runCommand(match, text);
      if (result.navigate) {
        router.push(result.navigate as never);
      } else {
        showToast(result.message, { tone: result.ok ? 'success' : 'error' });
      }
      return { handled: true, message: result.message, result, match };
    },
    [confirm, router, showToast],
  );
}
