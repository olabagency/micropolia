// Types écrits à la main en attendant la connexion au projet de développement.
// Ensuite, `npm run dev-project -- types` remplace ce fichier.
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

type ReadOnlyTable<Row> = {
  Row: Row;
  Insert: never;
  Update: never;
  Relationships: [];
};

export type Database = {
  public: {
    Tables: {
      accounts: ReadOnlyTable<{
        id: string;
        adult_attested_at: string;
        adult_attestation_method: string;
        created_at: string;
      }>;
      account_roles: ReadOnlyTable<{ account_id: string; role: string; granted_at: string }>;
      game_config: ReadOnlyTable<{
        key: string;
        version: number;
        value: Json;
        description: string;
        created_at: string;
      }>;
    };
    Views: Record<never, never>;
    Functions: Record<never, never>;
    Enums: Record<never, never>;
    CompositeTypes: Record<never, never>;
  };
};
