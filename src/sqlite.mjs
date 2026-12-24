import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
export function open(file = ':memory:') {
  const db = new DatabaseSync(file);
  db.exec(readFileSync(new URL('../drizzle/0000_workspace.sql', import.meta.url), 'utf8'));
  return {
    prepare(sql) {
      const query = db.prepare(sql);
      return {
        bind(...args) {
          return {
            first: () => query.get(...args),
            run: () => ({
              meta: query.run(...args)
            })
          };
        }
      };
    },
    batch(stmts) {
      db.exec('BEGIN IMMEDIATE');
      try {
        const results = stmts.map(stmt => stmt.run());
        db.exec('COMMIT');
        return results;
      } catch (e) {
        db.exec('ROLLBACK');
        throw e;
      }
    },
    close: () => db.close()
  };
}
