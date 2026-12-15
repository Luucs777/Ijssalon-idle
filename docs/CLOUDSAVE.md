# Cloud-save (voorbereid, staat uit)

Scoop Empire bewaart alles lokaal op het toestel, met automatische back-ups en een overzetcode
(Instellingen → *Voortgang bewaren of overzetten*). Daarnaast is een cloud-save voorbereid via
**Supabase** (EU-regio, anonieme login, geen persoonsgegevens). Die staat standaard **uit**.

## Wat Lucas moet aanmaken (2 waarden)

1. Maak een gratis project op supabase.com, regio **EU (Frankfurt)**.
2. Zet onder *Authentication → Sign In / Providers* **Anonymous sign-ins** aan.
3. Voer in de *SQL editor* dit uit:

```sql
create table public.saves (
  user_id uuid primary key references auth.users (id) on delete cascade,
  data jsonb not null,
  updated_at timestamptz not null default now()
);
alter table public.saves enable row level security;
create policy "eigen save lezen" on public.saves for select using (auth.uid() = user_id);
create policy "eigen save schrijven" on public.saves for insert with check (auth.uid() = user_id);
create policy "eigen save bijwerken" on public.saves for update using (auth.uid() = user_id);
```

4. Kopieer uit *Project Settings → API* deze **twee waarden**:
   - **Project URL** (bijv. `https://abcd1234.supabase.co`)
   - **anon public key** (de publieke sleutel; nooit de `service_role`-sleutel gebruiken)

## Aanzetten bij het bouwen

Zet ze als omgevingsvariabelen (niet in de repo):

```
VITE_CLOUD_SAVE=1
VITE_SUPABASE_URL=https://abcd1234.supabase.co
VITE_SUPABASE_ANON_KEY=eyJ...
```

- Lokaal: in een bestand `.env.local` (staat in `.gitignore`).
- GitHub Actions: als *repository secrets* met dezelfde namen; de workflows geven ze door aan `npm run build`.

## Hoe het werkt

- Bij de eerste start logt het spel anoniem in (Supabase maakt een onzichtbaar account aan).
- Elke opslag gaat hooguit eens per 30 seconden naar de tabel `saves` (één rij per speler).
- Bij het opstarten: staat er in de cloud een duidelijk nieuwere versie, dan vraagt het spel of je die wilt laden.
- Zonder internet werkt alles gewoon lokaal door.
- Wisselen van toestel kan nu al met de overzetcode; met cloud-save erbij komt later "inloggen met Google/Apple" om hetzelfde anonieme account te koppelen.
