# NestJS Queue Worker Test Project

Ovaj projekat testira kako NestJS i BullMQ rade sa odvojenim HTTP i Worker instancama.

## Problem koji testiramo

Da li NestJS instanca koja služi HTTP zahteve automatski pokreće worker-e koji obrađuju job-ove?
Odgovor: **NE, ako pravilno konfigurišemo!**

## Arhitektura

Projekat ima 3 moda rada:

### 1. HTTP-only mode (bez worker-a)
- Pokreće HTTP server na portu 3000
- Dodaje job-ove u queue
- **NE PROCESIRA job-ove** (nema worker-a)

```bash
npm run start:http
```

### 2. Worker-only mode (bez HTTP servera)
- **NEMA HTTP server** (koristi `createApplicationContext`)
- Samo procesira job-ove iz queue-a
- 5 concurrent worker-a

```bash
npm run start:worker
```

### 3. HTTP + Workers mode
- Ima HTTP server na portu 3001
- Dodaje job-ove u queue
- **TAKOĐE PROCESIRA job-ove** (ima worker-e)

```bash
npm run start:http-with-workers
```

## Kako radi?

### Ključna konfiguracija u `queue.module.ts`:

```typescript
providers: [
  // Processor će biti registrovan samo ako je ENABLE_WORKERS=true
  ...(process.env.ENABLE_WORKERS === 'true' ? [TestQueueProcessor] : []),
],
```

### Različiti entry point-ovi:

1. **`src/main.ts`** - HTTP server bez worker-a (defaultno `ENABLE_WORKERS` nije setovano)
2. **`src/main-worker.ts`** - Samo worker-i, bez HTTP servera
3. **`src/main-http-with-workers.ts`** - I HTTP i worker-i

## Test scenario

### Potrebno:
- Redis server mora biti pokrenut na `localhost:6379`

```bash
# Pokreni Redis (ako nije već pokrenut)
docker run -d -p 6379:6379 redis
# ili
redis-server
```

### Test 1: HTTP bez worker-a

**Terminal 1 - Pokreni HTTP server (bez worker-a):**
```bash
npm run start:http
```

Videćeš:
```
🌐 Starting HTTP SERVER mode
🔧 QueueModule initialized
⚙️  ENABLE_WORKERS: undefined
👷 Workers enabled: NO
✅ HTTP Server running on http://localhost:3000
```

**Terminal 2 - Dodaj job-ove:**
```bash
# Dodaj job
curl -X POST http://localhost:3000/add-job \
  -H "Content-Type: application/json" \
  -d '{"message": "Test job 1"}'

# Proveri status queue-a
curl http://localhost:3000/queue-info
```

**Rezultat:** Job-ovi će biti dodati u queue, ali **neće biti procesovani** jer nema worker-a!

```json
{
  "queue": "test-queue",
  "waiting": 1,  // Job čeka
  "active": 0,
  "completed": 0,
  "failed": 0
}
```

### Test 2: Dodaj Worker instancu

**Zadrži Terminal 1 (HTTP server), u Terminal-u 3 pokreni worker:**
```bash
npm run start:worker
```

Videćeš:
```
👷 Starting WORKER-ONLY mode
🔧 QueueModule initialized
⚙️  ENABLE_WORKERS: true
👷 Workers enabled: YES
✅ TestQueueProcessor instance created!
✅ Worker instance started (NO HTTP SERVER)
```

**Rezultat:** Worker će **odmah početi da procesira job-ove** iz queue-a!

```
🔄 Processing job 1 with data: { message: 'Test job 1' }
📊 Worker processing at: 2025-12-11T15:00:00.000Z
✅ Job 1 completed!
```

### Test 3: HTTP + Workers zajedno

**Terminal 4:**
```bash
npm run start:http-with-workers
```

Dodaj job:
```bash
curl -X POST http://localhost:3001/add-job \
  -H "Content-Type: application/json" \
  -d '{"message": "Test from combined mode"}'
```

**Rezultat:** Job će biti dodat I odmah procesovan u istoj instanci!

## Endpoints

### POST /add-job
Dodaje job u queue.

```bash
curl -X POST http://localhost:3000/add-job \
  -H "Content-Type: application/json" \
  -d '{"message": "Hello", "value": 123}'
```

Response:
```json
{
  "message": "Job added to queue",
  "jobId": "1",
  "data": {
    "message": "Hello",
    "value": 123
  }
}
```

### GET /queue-info
Vraća status queue-a.

```bash
curl http://localhost:3000/queue-info
```

Response:
```json
{
  "queue": "test-queue",
  "waiting": 5,
  "active": 2,
  "completed": 10,
  "failed": 0
}
```

### GET /health
Provera statusa instance.

```bash
curl http://localhost:3000/health
```

Response:
```json
{
  "status": "ok",
  "mode": "HTTP ONLY",
  "timestamp": "2025-12-11T15:00:00.000Z"
}
```

## Zaključak

✅ **DA** - Možeš odvojiti HTTP instance od Worker instanci
✅ **DA** - Možeš kontrolisati broj worker-a po queue-u (concurrency: 5)
✅ **DA** - Worker instanca može raditi bez HTTP servera (`createApplicationContext`)
✅ **DA** - Možeš imati i kombinovane instance (HTTP + Workers)

## Kako se ovo postiže?

1. **Conditional provider registration** u module-u:
   ```typescript
   providers: [
     ...(process.env.ENABLE_WORKERS === 'true' ? [TestQueueProcessor] : []),
   ]
   ```

2. **Različiti entry point-ovi** za različite modove

3. **Environment variable** `ENABLE_WORKERS` kontroliše da li se registruju processor-i

## Production setup

U produkciji bi imao:
- **X HTTP instanci** - Služe API, dodaju job-ove (`npm run start:http`)
- **Y Worker instanci** - Samo procesiraju job-ove (`npm run start:worker`)
- Sve dele isti Redis za queue

```
┌─────────────┐
│  HTTP API   │──┐
│  Instance 1 │  │
└─────────────┘  │
                 │    ┌───────────┐      ┌──────────────┐
┌─────────────┐  │    │           │      │   Worker     │
│  HTTP API   │──┼───>│   Redis   │<────>│  Instance 1  │
│  Instance 2 │  │    │  (Queue)  │      │  (5 workers) │
└─────────────┘  │    │           │      └──────────────┘
                 │    └───────────┘
┌─────────────┐  │                       ┌──────────────┐
│  HTTP API   │──┘                       │   Worker     │
│  Instance 3 │                          │  Instance 2  │
└─────────────┘                          │  (5 workers) │
                                         └──────────────┘
```

Ovo ti omogućava:
- Nezavisno skaliranje HTTP i Worker instanci
- HTTP instance mogu biti na serverima sa više RAM-a
- Worker instance mogu biti na serverima optimizovanim za CPU
- Različite autoscale politike za HTTP i Worker-e
