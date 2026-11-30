import { createLocalClient, type LocalClient } from './client';

let client: LocalClient | undefined;

/** Client local du navigateur. La base n'est chargée qu'au premier besoin. */
export function localClient(): LocalClient {
  return (client ??= createLocalClient({
    storage: window.localStorage,
    open: async () => {
      // Condition remplacée à la compilation : la base locale n'entre pas dans le build.
      if (import.meta.env.DEV) {
        const { databaseName, openDatabase } = await import('./database');
        const database = await openDatabase(`idb://${databaseName()}`);
        await database.query('select private.run_midnight()');
        return database;
      }
      throw new Error('Le mode local n’existe qu’en développement.');
    },
  }));
}
