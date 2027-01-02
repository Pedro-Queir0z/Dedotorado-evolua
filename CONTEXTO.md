# CONTEXTO DO PROJETO EVOLUA

Este arquivo serve para retomar o desenvolvimento em outro computador / nova conversa.
Leia este arquivo primeiro e depois `README.md` na raiz do projeto.

**Data do último resumo:** 02/01/2027 · **Versão atual:** `1.0.9` (app.json)

---

## 1. O que é o Evolua
App de acompanhamento de treinos em **pt-BR**, tema dark grafite/verde-limão (`#090D0B`, `#D4F56A`, coral `#FF8A5B`), feito com **Expo SDK 58 + React Native 0.88 + React 19 + TypeScript 6 + Expo Router**. Roda em:
- **Android** (APK instalável distribuído por GitHub Releases, com atualizador embutido)
- **Web / iPhone** (PWA no GitHub Pages, com cache offline e "Adicionar à Tela de Início")
- **Computador Windows** (Electron empacotado em `release/Evolua-win32-x64/Evolua.exe`)

Tudo funciona **offline-first**: salva local no AsyncStorage e sincroniza com o Neon quando há internet. Há também **modo sem conta** (100% local).

## 2. Funcionalidades entregues
- **Início:** saudação, anel da meta semanal, comparativo de 7 dias, atalhos, grupos musculares, atividade recente, **chip do foguinho**, chip de sincronização.
- **Musculação:** 8 grupos, 35 exercícios padrão, busca, exercícios personalizados (CRUD), registro de séries com pré-preenchimento, volume, 1RM (Epley), gráficos, histórico editável, recordes.
- **Cardio:** 4 modalidades, duração/distância/calorias, gráfico de minutos, histórico, recordes e evolução.
- **Evolução:** visão musculação × cardio, gráficos semanais, PRs e progresso.
- **Plano semanal e passo a passo:** `src/app/plano.tsx` (divisão Seg–Dom por grupos + exercícios avulsos, sugestão editável, "Treinar hoje"), `src/domain/plan.ts`, `src/domain/exerciseGuides.ts` (35 guias individuais: 3 passos + respiração), `src/components/sheets/HowToSheet.tsx` (apenas texto, sem animações/SVG). `AppData.weeklyPlan`, tabela `evolua_weekly_plans` (migração 003). **Animações vetoriais foram removidas** a pedido — causavam fechamento do app no Android.
- **Rank (5ª aba):** **foguinho** de dias consecutivos (Duolingo), pontos por **dia / semana / mês / ano** (`dias ativos × 20 + volume ÷ 100 + minutos de cardio`), `@usuario` único, busca por `@usuario`, seguir/deixar de seguir, filtro **Todos / Seguidos** e comparação lado a lado. Só `@usuario`, pontos agregados e sequência são públicos — séries/treinos permanecem privados via RLS.
- **Conta e sincronização:** login/cadastro por e-mail e senha (Neon Auth), migração do histórico local ao criar conta, status, "Sincronizar agora", "Exportar backup JSON", "Sair da conta", editar `@usuario`.
- **Atualizador:** consulta `GitHub Releases` do repo do APK; mostra aviso na Início e em Configurações; baixa APK e abre **diretamente o instalador do Android** via `expo-intent-launcher` + `getContentUriAsync`/FileProvider (`ACTION_VIEW` com `com.android.packageinstaller` → `ACTION_VIEW` com MIME → `ACTION_INSTALL_PACKAGE` → configurações de "instalar apps desconhecidos"). **Nunca** usar `expo-sharing` para atualizar (abria WhatsApp/Gmail).
- **PWA:** `manifest.json`, ícones 192/512, `sw.js` com precache de todos os bundles, modo tela cheia e offline.

## 3. Serviços e credenciais (URLs públicas, não segredos)

### Neon (backend)
- Conta/console: https://console.neon.tech (projeto **Evolua**, região São Paulo, Postgres 18)
- **Auth URL:** `https://ep-fancy-truth-b6bxsvgz.neonauth.c-2.sa-east-1.aws.neon.tech/neondb/auth`
- **Data API URL:** `https://ep-fancy-truth-b6bxsvgz.apirest.c-2.sa-east-1.aws.neon.tech/neondb/rest/v1`
- Chave local: `@evolua/app-data/v1` (sem conta) ou `@evolua/app-data/u/<userId>/v1` (conta); sessão `@evolua/auth/v1`; sync `@evolua/sync/u/<userId>/v1`.
- **Migrations:**
  - `neon/migrations/001_init.sql` — **executada**: tabelas `evolua_profiles`, `evolua_exercises`, `evolua_strength_sessions`, `evolua_cardio_sessions`, RLS por usuário, trigger `server_updated_at`, grants.
  - `neon/migrations/002_social.sql` — fornece colunas `username/display_name/avatar_color` em `evolua_profiles` + tabelas `evolua_user_stats`, `evolua_follows` + RLS. **Verificar no Neon se foi executada** (e dar "Refresh schema cache" no Data API); sem ela o Rank social avisa "não configurado", mas foguinho/pontos pessoais funcionam offline.
- **Pendente/verificar:** em **Neon → Auth → Configuration → Domains**, adicionar `https://pedro-queir0z.github.io` (sem barra final). Sem isso, login/cadastro pelo site falha com `INVALID_ORIGIN` ("Load failed"). `localhost` já é liberado. O cliente nativo envia `Origin: http://localhost:8081` (aceito pelo Neon) e persiste cookie manual via AsyncStorage (`expo-file-system` não usado para isso; ver `src/services/neon.ts`).

### GitHub
- Usuário: **`Pedro-Queir0z`** · Expo/EAS account: **`dedotorado`**
- **Repo web/PWA:** `Pedro-Queir0z/Pedro-Queir0z.github.io` → site https://pedro-queir0z.github.io/ (Pages via GitHub Actions; precisa ser *user site* na raiz porque o Expo Router usa caminhos absolutos `/_expo/...`)
- **Repo APK/Releases:** `Pedro-Queir0z/Dedotorado-evolua` → Releases `v1.0.0`, `v1.0.1`, `v1.0.2` (asset `Evolua.apk`)
- `EXPO_PUBLIC_UPDATE_REPO=Pedro-Queir0z/Dedotorado-evolua` (em `.env`, `eas.json` e workflows) → o atualizador consulta `https://api.github.com/repos/<repo>/releases?per_page=1`
- **Secrets configurados no GitHub Actions:**
  - `SYNC_TOKEN` em `Pedro-Queir0z.github.io` (PAT fine-grained, só `Dedotorado-evolua`, `Contents: Read and write`)
  - `EXPO_TOKEN` em `Dedotorado-evolua` (Personal Access Token da conta `dedotorado` em expo.dev)
- **Workflows:**
  - `.github/workflows/pages.yml` (só no repo web): `npm run export:web` + deploy `dist/` no Pages
  - `.github/workflows/mirror.yml` (só no repo web): espelha `main` no repo do APK via `SYNC_TOKEN`
  - `.github/workflows/release.yml` (só no repo APK): lê versão do `app.json`, pula se Release já existe, `eas build -p android --profile preview` com `EXPO_TOKEN`, baixa via `scripts/ci-download-apk.mjs`, publica Release `v<versão>` com `Evolua.apk` via `GITHUB_TOKEN` nativo

## 4. Estrutura principal
```
src/app/_layout.tsx         Providers (fonts, Toast, UpdateProvider, AuthProvider,
                            GymProvider, SyncProvider, SocialProvider), SplashScreen, Stack
src/app/(tabs)/             index (Início), treinos, cardio, evolucao, rank
src/app/configuracoes.tsx   Perfil, meta, conta/sync, @usuario, atualizações, dados, sobre
src/components/             Screen, AppTabBar (5 abas), BrandMark, AuthScreen, etc.
src/domain/                 types, dates, format, metrics, ids, sync, social, updater (puros)
src/store/                  storage, GymProvider, AuthProvider, SyncProvider,
                            SocialProvider, useAppUpdate.tsx
src/services/               neon.ts (Auth + Data API + social), updater.ts (GitHub + instalador)
src/utils/                  pwa.ts, backup.ts, haptics.ts
public/                     manifest.json, sw.js, icons/icon-192.png, icon-512.png
scripts/                    patch-web.mjs, package-desktop.mjs, publish-release.mjs,
                            publish-all.mjs, ci-download-apk.mjs
neon/migrations/            001_init.sql, 002_social.sql, 003_weekly_plan.sql
.github/workflows/          pages.yml, mirror.yml, release.yml
desktop/main.cjs            Electron + servidor local (127.0.0.1:47823) que serve dist/
eas.json                    Perfis preview (APK) e production (AAB) + env público
```

## 5. Comandos importantes
```bash
npm install                # reinstalar dependências (não copiar node_modules)
npm start                  # Expo dev (QR Code / Expo Go)
npm run web                # web local
npm run typecheck          # tsc --noEmit
npm test                   # 81 testes (node:test + tsx)
npm run export:web         # expo export --platform web + patch PWA em dist/index.html + sw.js
npm run desktop            # abrir Electron usando dist/
npm run desktop:package    # exporta web + gera release/Evolua-win32-x64/Evolua.exe
npm run publish:all        # exporta web/PWA + git push nos 2 repos + EAS APK + baixa
npm run publish:all -- --no-apk   # só web + repos
npm run release:apk -- v1.0.2 release/Evolua-android.apk   # com $env:GITHUB_TOKEN
```
Sem Git no PATH, `publish-all.mjs` usa o Git embutido do GitHub Desktop (`%LOCALAPPDATA%\GitHubDesktop\app-*\resources\app\git\cmd\git.exe`).
Em comandos `eas build` fora do Actions, usar `$env:EAS_NO_VCS='1'` se a pasta não for repo Git.

## 6. Como atualizar de agora em diante
**Caminho automático (recomendado):** aumentar `"version"` em `app.json` → **Commit to main → Push origin** (GitHub Desktop) ou `npm run publish:all`. O GitHub Actions cuida de: PWA no Pages → mirror para o repo do APK → build EAS → Release `v<versão>` com `Evolua.apk`. O app no Android detecta e oferece "Atualizar" (instalador direto); a PWA atualiza sozinha.

## 7. Verificação já feita
- `typecheck` OK · **72 testes** passando · `git status` limpo (commit `2137a9c` nos dois repos).
- E2E web: autenticação, modo local, sincronização entre 2 dispositivos/2 usuários (upload/pull/edição/exclusão com tombstone/offline→online/logout→login), Rank/seguidos/foguinho/@usuario/comparação, aviso de atualização simulado, PWA offline (7/7) — **0 erros de console**.
- Desktop Electron: login + sincronização validados no `.exe` empacotado.
- Automação Actions: Release **`v1.0.2`** publicada automaticamente com `Evolua.apk` (96,8 MB); site https://pedro-queir0z.github.io/ no ar com PWA.

## 8. Armadilhas já resolvidas (não repetir erros)
- **Splash nativo travado:** `SplashScreen.hideAsync()` precisa ser chamado também na tela de login (`AuthGate`), não só no `AppShell`; há failsafe de 8 s.
- **Login "Load failed" no site:** Neon Auth exige domínio confiável (`INVALID_ORIGIN`); adicionar no console. No React Native o Origin usado é `http://localhost:8081` e o cookie é salvo manualmente no AsyncStorage.
- **EAS Android falhava com `WORKLETS_STABLE_API_TARGET`:** Expo SDK 58 exige versões fixadas `react-native-reanimated@4.7.1`, `react-native-worklets@0.13.3`, `react-native-gesture-handler@~3.3.0`.
- **Atualizador abria compartilhamento:** usar `getContentUriAsync` de `expo-file-system/legacy` + `IntentLauncher.startActivityAsync` (`ACTION_VIEW` → `ACTION_INSTALL_PACKAGE`), nunca `expo-sharing` como caminho principal.
- **GitHub Pages em subpath não funciona** com Expo Router (paths absolutos): usar repo *user site* `Pedro-Queir0z.github.io` na raiz.
- **Service worker:** precache precisa incluir **todos** os bundles sob `dist/_expo` (inclusive routes lazy); gerado automaticamente por `scripts/patch-web.mjs`.
- **Versão instalada:** ler de `app.json` importado diretamente (`src/services/updater.ts`), pois `Constants.expoConfig?.version` retorna `null` na exportação web estática.
- **Sincronização de perfil entre contas:** após a migração 002 (`evolua_profiles` legível por todos para o Rank), `pullRemote` filtra `user_id=eq.<eu>` e `parseRemotePull` valida o dono; conta nova já nasce com o próprio nome do cadastro. Contas antigas contaminadas são reparadas no login/restauração pelo nome do Neon Auth (`healProfileName`), respeitando nomes editados manualmente em Configurações (`profileNameCustomizedKey`).
- **NV web:** evitar `useNativeDriver: true` no web (guard em `Sheet.tsx`/`Toast.tsx`); labels renderizam em UPPERCASE no DOM; datas são chaves locais `YYYY-MM-DD` (nunca `new Date('YYYY-MM-DD')`); sem `Pressable` aninhados.

## 9. Pendências / decisões
- Confirmar no Neon: domínio confiável `https://pedro-queir0z.github.io` e execução da `002_social.sql` + "Refresh schema cache".
- Google Play e App Store **não** foram usados (custo US$ 25 / US$ 99 por ano); distribuição via GitHub Releases (Android) e PWA/GitHub Pages (iPhone/web).
- Opcional futuro: **EAS Update** (OTA) para correções de JS sem novo APK; backup/importação JSON; lembretes; templates de treino.

## 10. Ao mudar de computador
Levar no pendrive a pasta `ações` **sem `node_modules`** (incluir `.env`, `.git` e este `CONTEXTO.md`). No novo PC: instalar Node.js 22+, GitHub Desktop/Git, `npm install`, entrar com as contas e seguir usando. Tokens/segredos já estão no GitHub Actions — não precisam ser copiados.
