import { describe, expect, it } from 'vitest';
import mermaid from 'mermaid';
import { repairMermaidSyntax } from '@/lib/mermaid/repair';

mermaid.initialize({ startOnLoad: false, securityLevel: 'strict' });

describe('repairMermaidSyntax', () => {
  it('repairs flowchart nodes missing brackets around double-quoted labels (Startup HRIS template)', () => {
    const tasksBroken = `flowchart LR
  P0 "Phase 0 lock decisions" --> P1 "Phase 1 skeleton and store"
  P1 --> P2 "Phase 2 auth and roles"
  P2 --> P3 "Phase 3 employee profiles"`;

    expect(repairMermaidSyntax(tasksBroken)).toBe(`flowchart LR
  P0["Phase 0 lock decisions"] --> P1["Phase 1 skeleton and store"]
  P1 --> P2["Phase 2 auth and roles"]
  P2 --> P3["Phase 3 employee profiles"]`);

    const prdBroken = `flowchart LR
  A "Employee requests leave" --> B "Balance validated"
  B -->|"insufficient"| C "Request blocked"
  B -->|"sufficient"| D "Pending approval"
  D -->|"approve"| E "Counts in payroll CSV"]
  D -->|"reject"| F "Excluded from payroll"]`;

    expect(repairMermaidSyntax(prdBroken)).toBe(`flowchart LR
  A["Employee requests leave"] --> B["Balance validated"]
  B -->|"insufficient"| C["Request blocked"]
  B -->|"sufficient"| D["Pending approval"]
  D -->|"approve"| E["Counts in payroll CSV"]
  D -->|"reject"| F["Excluded from payroll"]`);

    const archBroken1 = `flowchart TB
  B "Browser (admin + employees)" --> M "Role middleware"
  M --> ST "Store layer (SQL)"
  ST --> DB "SQLite file (WAL mode)"`;

    expect(repairMermaidSyntax(archBroken1)).toBe(`flowchart TB
  B["Browser (admin + employees)"] --> M["Role middleware"]
  M --> ST["Store layer (SQL)"]
  ST --> DB["SQLite file (WAL mode)"]`);

    const archBroken2 = `flowchart LR
  R "POST leave request" --> V "Validate balance in same txn"
  V -->|"insufficient"| B "409 blocked"
  V -->|"ok"| Q "Status pending"`;

    expect(repairMermaidSyntax(archBroken2)).toBe(`flowchart LR
  R["POST leave request"] --> V["Validate balance in same txn"]
  V -->|"insufficient"| B["409 blocked"]
  V -->|"ok"| Q["Status pending"]`);
  });

  it('repairs semicolons inside sequenceDiagram messages so mermaid.parse succeeds', async () => {
    const hrisSeq = `sequenceDiagram
  participant E as Employee
  participant H as HTTP layer
  participant S as Service layer
  participant DB as SQLite

  E->>H: POST /attendance/clock-in
  H->>S: attendance.clockIn(employee_id, now_utc)
  S->>DB: BEGIN IMMEDIATE; check no open row today; INSERT
  DB-->>S: row id
  S-->>H: 201
  E->>H: POST /attendance/clock-out
  H->>S: attendance.clockOut(employee_id, now_utc)
  S->>DB: UPDATE open row; COMMIT`;

    const repairedHris = repairMermaidSyntax(hrisSeq);
    expect(repairedHris).not.toContain(';');
    await expect(mermaid.parse(repairedHris)).resolves.toBeTruthy();

    const coffeeSeq = `sequenceDiagram
  participant B as Buyer
  participant N as Next.js
  participant D as Postgres

  B->>N: POST /api/orders {items, buyer, utm}
  N->>D: BEGIN; UPDATE variants SET stock_qty=stock_qty-q WHERE id=? AND stock_qty>=q
  alt stock insufficient
    D-->>N: rowCount=0
    N-->>B: 409 OUT_OF_STOCK
  else ok
    N->>D: INSERT orders, order_items; COMMIT
    N-->>B: 302 redirect_url
  end`;

    const repairedCoffee = repairMermaidSyntax(coffeeSeq);
    expect(repairedCoffee).not.toContain(';');
    await expect(mermaid.parse(repairedCoffee)).resolves.toBeTruthy();
  });

  it('quotes unquoted rectangular labels containing inner quotes or punctuation', () => {
    const broken = `flowchart TD
  A[Founder intent: "aplikasi kasir"] --> B[Browser (admin/user)]
  B --> C[Simple node]`;

    expect(repairMermaidSyntax(broken)).toBe(`flowchart TD
  A["Founder intent: 'aplikasi kasir'"] --> B["Browser (admin/user)"]
  B --> C[Simple node]`);
  });

  it('strips SQL type parameters inside erDiagram blocks so mermaid.parse succeeds', async () => {
    const erBroken = `erDiagram
  users ||--o{ orders : places
  users {
    VARCHAR(36) id PK
    VARCHAR(255) email UK
    DECIMAL(10, 2) balance
  }`;

    const repairedEr = repairMermaidSyntax(erBroken);
    expect(repairedEr).toContain('VARCHAR id PK');
    expect(repairedEr).toContain('VARCHAR email UK');
    expect(repairedEr).toContain('DECIMAL balance');
    await expect(mermaid.parse(repairedEr)).resolves.toBeTruthy();
  });

  it('leaves already-valid flowchart edge labels, subgraphs, and erDiagrams intact', async () => {
    const validFlow = `flowchart TD
  subgraph APP["Node + Express"]
    A["Request"] --> B{"Sesi valid?"}
    B -- "Tidak" --> E401["401 UNAUTHORIZED"]
    B -- "Ya" --> OK["200 OK"]
  end`;

    expect(repairMermaidSyntax(validFlow)).toBe(validFlow);

    const validEr = `erDiagram
  employees ||--|| users : "has one account"
  employees {
    INTEGER id PK
    TEXT email UK
  }`;

    expect(repairMermaidSyntax(validEr)).toBe(validEr);
    await expect(mermaid.parse(validEr)).resolves.toBeTruthy();
  });
});
