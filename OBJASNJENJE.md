# Odgovori na pitanja

## Glavno pitanje

> Da li ako podignem instancu NestJS-a koja služi za HTTP pozive, ali logično u sebi ima queues i dodaje job-ove, da li ta ista instanca i zavrće worker-e koji opslužuju te job-ove?

**ODGOVOR: ZAVISI OD KONFIGURACIJE!**

### Default ponašanje NestJS + BullMQ

Kada registruješ `@Processor()` klasu u NestJS module, **DA - automatski se pokreću worker-i**.

Primer:
```typescript
@Module({
  providers: [TestQueueProcessor], // <-- Ovo će pokrenuti worker-e!
})
```

Ako imaš ovo u svom module-u, svaka instanca aplikacije će:
1. Pokrenuti HTTP server
2. **I pokrenuti worker-e koji procesiraju job-ove**

### Kako ODVOJITI HTTP od Worker-a?

U ovom test projektu pokazujem **3 načina**:

## 1. Conditional Provider Registration (Najbolje rešenje)

U `queue.module.ts`:
```typescript
providers: [
  // Processor će biti registrovan samo ako je ENABLE_WORKERS=true
  ...(process.env.ENABLE_WORKERS === 'true' ? [TestQueueProcessor] : []),
],
```

Sa ovim pristupom:
- HTTP instanca: `npm run start:http` → **BEZ worker-a**
- Worker instanca: `npm run start:worker` → **SAMO worker-i**

## 2. Različiti Entry Point-ovi

Imaš 3 entry point-a:

### `src/main.ts` - HTTP bez worker-a
```typescript
// ENABLE_WORKERS nije setovano
const app = await NestFactory.create(AppModule);
await app.listen(3000);
```

### `src/main-worker.ts` - Worker bez HTTP-a
```typescript
process.env.ENABLE_WORKERS = 'true';
const app = await NestFactory.createApplicationContext(AppModule); // Bez HTTP servera!
```

### `src/main-http-with-workers.ts` - HTTP + Worker-i
```typescript
process.env.ENABLE_WORKERS = 'true';
const app = await NestFactory.create(AppModule);
await app.listen(3001);
```

## 3. Potpuno Odvojeni Module-i (Alternativa)

Umesto conditional provider-a, možeš imati:
- `QueueModule` - samo setup queue-a, bez processor-a
- `WorkerModule` - sadrži processor-e

Onda:
```typescript
// HTTP instanca
@Module({
  imports: [QueueModule], // Samo queue, bez worker-a
})

// Worker instanca
@Module({
  imports: [QueueModule, WorkerModule], // Queue + Worker-i
})
```

## Odgovori na specifična pitanja

### "Da li možemo odvojeno da podignemo instance koje će samo raditi job-ove?"

✅ **DA!** Koristi:
```bash
npm run start:worker
```

Ova instanca:
- Nema HTTP server (koristi `createApplicationContext`)
- Samo povezuje se na Redis
- Procesira job-ove

### "Da li možemo da biramo broj worker-a po queue-u?"

✅ **DA!** U `@Processor()` dekoratoru:
```typescript
@Processor('test-queue', {
  concurrency: 5, // 5 concurrent worker-a za ovaj queue
})
```

Možeš imati različite concurrency za različite queue-ove:
```typescript
@Processor('email-queue', { concurrency: 10 })
@Processor('pdf-queue', { concurrency: 3 })
@Processor('video-queue', { concurrency: 2 })
```

### "Da li instanca može da nema web server, već samo da obrađuje?"

✅ **DA!** Koristi `NestFactory.createApplicationContext()`:
```typescript
const app = await NestFactory.createApplicationContext(AppModule);
// Nema app.listen() - nema HTTP servera!
```

### "Ako mora da ima webserver, nije smak sveta"

Može i tako! Onda koristi:
```bash
npm run start:http-with-workers
```

Ali u produkciji je **bolje odvojiti** jer:
- HTTP instance skaliraš horizontalno za traffic
- Worker instance skaliraš za processing power
- Možeš ih staviti na različite servere (HTTP na više RAM-a, Worker na više CPU)

## Kako testirati?

### Scenario 1: HTTP bez worker-a

**Terminal 1:**
```bash
npm run start:http
```

**Terminal 2:**
```bash
./test-api.sh
```

**Rezultat:** Job-ovi se dodaju ali **NE procesiraju se**.

```bash
curl http://localhost:3000/queue-info
# {
#   "waiting": 6,    // Job-ovi čekaju!
#   "active": 0,
#   "completed": 0
# }
```

### Scenario 2: Dodaj Worker

**Terminal 3 (zadrži Terminal 1):**
```bash
npm run start:worker
```

**Rezultat:** Worker **ODMAH** počinje da procesira job-ove iz queue-a!

U konzoli worker instance ćeš videti:
```
🔄 Processing job 1 with data: ...
✅ Job 1 completed!
🔄 Processing job 2 with data: ...
✅ Job 2 completed!
```

### Scenario 3: HTTP + Worker u jednoj instanci

**Terminal 4:**
```bash
npm run start:http-with-workers
```

**Terminal 5:**
```bash
./test-api.sh 3001
```

**Rezultat:** Job-ovi se **odmah procesiraju** jer ista instanca ima i HTTP i worker-e.

## Tvoj trenutni setup

Ako imaš:
- `index.ts` - HTTP + BullMQ setup **ALI NE worker-e**
- `index-queues.ts` - BullMQ + worker-e

Onda već radiš pravu stvar! Ovaj test projekat pokazuje kako to uraditi u NestJS okruženju.

## Production arhitektura

```
Load Balancer
     │
     ├──> HTTP Instance 1 (port 3000) ───┐
     ├──> HTTP Instance 2 (port 3000) ───┤
     └──> HTTP Instance 3 (port 3000) ───┼──> Redis (Queue)
                                         │
         ┌──────────────────────────────┘
         │
         ├──> Worker Instance 1 (5 workers)
         ├──> Worker Instance 2 (5 workers)
         └──> Worker Instance 3 (5 workers)
```

### Kubernetes example:
```yaml
# HTTP Deployment
apiVersion: apps/v1
kind: Deployment
metadata:
  name: api-http
spec:
  replicas: 3
  template:
    spec:
      containers:
      - name: api
        command: ["npm", "run", "start:http"]

---
# Worker Deployment
apiVersion: apps/v1
kind: Deployment
metadata:
  name: api-workers
spec:
  replicas: 5
  template:
    spec:
      containers:
      - name: worker
        command: ["npm", "run", "start:worker"]
```

## Zaključak

✅ Default NestJS + BullMQ POKREĆE worker-e u svakoj instanci
✅ Možeš ODVOJITI HTTP od Worker-a sa `ENABLE_WORKERS` environment variable
✅ Možeš KONTROLISATI broj worker-a per queue (`concurrency`)
✅ Worker instanca MOŽE raditi BEZ HTTP servera (`createApplicationContext`)
✅ Možeš NEZAVISNO skalirati HTTP i Worker instance

**Ovaj pristup ti omogućava:**
- 3 HTTP instance za API
- 5 Worker instanci za procesiranje
- Sve dele isti Redis queue
- Nezavisno skaliranje
