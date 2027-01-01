# Evolua — treinos e evolução

Aplicativo de acompanhamento de treinos feito com **Expo + React Native + TypeScript**, com interface em português do Brasil, que roda no celular e também como **app desktop no computador** (Electron). O Evolua reúne musculação e cardio em um só lugar: você organiza os exercícios por grupo muscular, registra séries com carga e repetições, edita o histórico, acompanha gráficos de progressão e recordes, e registra treinos de cardio com duração, distância e calorias.

Tudo é salvo **localmente no dispositivo** (sem cadastro obrigatório, conta ou servidor) e já vem com um histórico de demonstração de 6 semanas para você explorar o app antes de começar. Opcionalmente, você pode **entrar com e-mail e senha** para sincronizar seus dados entre celular e computador com **Neon** (cada usuário acessa apenas os próprios dados); o app continua funcionando offline na academia e envia as alterações quando tiver conexão.

## Funcionalidades

### Início
- Saudação personalizada com o nome do perfil e resumo da semana.
- Anel de progresso da meta semanal de dias ativos (musculação e cardio contam juntos; a semana vai de segunda a domingo).
- Comparativo dos últimos 7 dias com os 7 anteriores: volume de musculação, minutos de cardio, distância e tendência.
- Atalhos para Musculação e Cardio, grupos musculares e atividade recente.

### Musculação
- **Treinos**: grade dos 8 grupos musculares (Peito, Costas, Ombros, Bíceps, Tríceps, Pernas, Glúteos e Abdômen) com contagem de exercícios e mini-gráfico semanal, além de busca por nome, grupo ou equipamento.
- **Grupo muscular**: lista de exercícios do grupo com último treino, recorde de carga, sparkline de evolução e botão rápido **Registrar**.
- **Exercício**: gráfico de linha alternável entre **carga máxima** e **volume** por treino, estatísticas (último treino, recorde, 1RM estimado pela fórmula de Epley, total de treinos), histórico completo com séries, variação de carga/volume em relação ao treino anterior e observações.
- **Registro de treino**: séries de peso × repetições com adicionar/remover, pré-preenchimento com as cargas do último treino, volume estimado em tempo real, seletor de data (sem datas futuras), observações e validação. Ao bater um recorde de carga, o app avisa na hora.
- **Histórico editável**: qualquer treino registrado pode ser editado ou excluído (com confirmação).
- **Exercícios personalizados**: crie, edite e exclua exercícios próprios escolhendo grupo muscular e equipamento. Excluir um exercício remove também os treinos registrados nele, após confirmação.

### Cardio
- Modalidades padrão: **Bicicleta**, **Esteira**, **Elíptico** e **Remo**.
- Resumo semanal com tempo, distância, média por sessão e gráfico de minutos das últimas 6 semanas.
- Histórico com filtro por modalidade, selo de recorde de distância e comparação com o melhor resultado anterior.
- Registro e edição de sessões com modalidade, duração (horas/minutos e atalhos de 20, 30, 45 ou 60 min), distância, calorias opcionais, data e observações.
- Página por modalidade com evolução de distância e duração, melhor distância, tempo total e histórico da modalidade.

### Evolução
- Alternância entre visão de **musculação** e **cardio**.
- Gráfico de barras por semana (últimas semanas) comparando com o período anterior.
- Recordes pessoais de força (por carga) e de cardio (por distância), com acesso direto ao exercício.
- Lista de progresso por exercício com variação percentual e sparkline; no cardio, evolução por modalidade.

### Plano semanal e animações
- **Meu plano** (acessível em **Treinos → Meu plano semanal**): monte sua divisão por dia da semana (segunda a domingo) escolhendo grupos musculares e/ou exercícios específicos; vem com uma divisão sugerida editável, card “Treinar” para o dia de hoje e sincronização com sua conta.
- **Como fazer:** cada exercício do plano e da tela do exercício tem um botão de play que abre **animação anatômica articulada específica para aquele exercício** (35 cenas próprias em `src/domain/exerciseScenes.ts`, com postura, banco/polia/barra/halter e trajetória individual) + passo a passo e respiração específicos (`src/domain/exerciseGuides.ts`), com pausar/reproduzir. A animação é renderizada por quadros em JS (compatível com Android/iOS/Web) e funciona 100% offline.

### Rank e sequência
- **Foguinho (streak)**: dias consecutivos com musculação ou cardio, no estilo Duolingo — continua vivo se você treinar hoje ou até o fim do dia seguinte após o último treino; mostra também a melhor sequência e um lembrete para treinar hoje.
- **Rankings diário, semanal, mensal e anual** por pontos (dias ativos × 20 + volume ÷ 100 + minutos de cardio), com filtro **Todos / Seguidos** e sua posição.
- **@usuario e seguidos**: escolha um nome de usuário único, busque pessoas por `@usuario`, siga/deixe de seguir e compare lado a lado pontos, volume, cardio, dias ativos e foguinho.
- **Privacidade**: treinos e séries continuam privados; apenas `@usuario`, pontos agregados e sequência aparecem no ranking. O foguinho e seus pontos funcionam também no modo local (sem conta).

### Configurações
- Edição do nome exibido na saudação.
- Meta semanal de dias ativos (2 a 6 dias por semana).
- **Limpar histórico**: apaga todos os treinos e cardios (mantém perfil e exercícios personalizados).
- **Restaurar demonstração**: recria o histórico de exemplo de 6 semanas com o catálogo padrão (mantém nome e meta).
- **Conta e sincronização**: entrar/criar conta (e-mail e senha), alternar para o modo local sem conta, ver status da sincronização, sincronizar manualmente, exportar backup em JSON e sair da conta.
- Informações de privacidade, funcionamento offline e versão do app.

## Capturas de tela

As imagens abaixo foram geradas a partir da versão web em viewport 390 × 844. A coleção completa (27 imagens) está em [`docs/screenshots/`](docs/screenshots/).

<table>
  <tr>
    <td align="center"><img src="docs/screenshots/01-inicio.png" width="220" alt="Tela inicial com meta semanal" /><br /><sub><b>Início</b> · meta da semana e últimos 7 dias</sub></td>
    <td align="center"><img src="docs/screenshots/02-treinos.png" width="220" alt="Grade de grupos musculares" /><br /><sub><b>Treinos</b> · grupos musculares e busca</sub></td>
    <td align="center"><img src="docs/screenshots/04-grupo-peito-exercicios.png" width="220" alt="Lista de exercícios do grupo Peito" /><br /><sub><b>Grupo muscular</b> · exercícios e recordes</sub></td>
    <td align="center"><img src="docs/screenshots/06-exercicio-grafico.png" width="220" alt="Gráfico de evolução de carga do supino reto" /><br /><sub><b>Exercício</b> · gráfico e histórico editável</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="docs/screenshots/08-registrar-treino.png" width="220" alt="Sheet de registrar treino" /><br /><sub><b>Registrar treino</b> · séries pré-preenchidas</sub></td>
    <td align="center"><img src="docs/screenshots/09-novo-exercicio.png" width="220" alt="Sheet de novo exercício" /><br /><sub><b>Novo exercício</b> · grupo e equipamento</sub></td>
    <td align="center"><img src="docs/screenshots/10-cardio.png" width="220" alt="Aba Cardio com resumo semanal" /><br /><sub><b>Cardio</b> · resumo semanal e modalidades</sub></td>
    <td align="center"><img src="docs/screenshots/13-registrar-cardio.png" width="220" alt="Sheet de registrar cardio" /><br /><sub><b>Registrar cardio</b> · tempo, distância e calorias</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="docs/screenshots/15-cardio-bicicleta-evolucao.png" width="220" alt="Evolução e histórico da bicicleta" /><br /><sub><b>Modalidade</b> · evolução e histórico</sub></td>
    <td align="center"><img src="docs/screenshots/16-evolucao.png" width="220" alt="Aba Evolução com gráfico semanal" /><br /><sub><b>Evolução</b> · volume semanal por período</sub></td>
    <td align="center"><img src="docs/screenshots/18-evolucao-cardio.png" width="220" alt="Evolução do cardio com gráfico de minutos" /><br /><sub><b>Evolução</b> · visão de cardio</sub></td>
    <td align="center"><img src="docs/screenshots/19-configuracoes.png" width="220" alt="Tela de configurações" /><br /><sub><b>Configurações</b> · perfil, meta e dados</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="docs/screenshots/21-conta-login.png" width="220" alt="Tela de login e modo local" /><br /><sub><b>Conta</b> · e-mail/senha ou modo local</sub></td>
    <td align="center"><img src="docs/screenshots/22-sincronizacao.png" width="220" alt="Status de sincronização em Configurações" /><br /><sub><b>Sincronização</b> · status e backup</sub></td>
    <td align="center"><img src="docs/screenshots/23-rank-foguinho.png" width="220" alt="Rank com foguinho de sequência" /><br /><sub><b>Rank</b> · foguinho e pontos pessoais</sub></td>
    <td align="center"><img src="docs/screenshots/24-rank-usuario.png" width="220" alt="Escolha de @usuario no Rank" /><br /><sub><b>Rank</b> · @usuario, seguidos e comparação</sub></td>
    <td align="center"><img src="docs/screenshots/25-atualizacoes.png" width="220" alt="Atualizações em Configurações" /><br /><sub><b>Atualizações</b> · versão e instalação</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="docs/screenshots/26-plano-semanal.png" width="220" alt="Plano semanal por dia da semana" /><br /><sub><b>Plano</b> · divisão e exercícios do dia</sub></td>
    <td align="center"><img src="docs/screenshots/27-animacao-exercicio.png" width="220" alt="Animação de como fazer o exercício" /><br /><sub><b>Como fazer</b> · animação e passo a passo</sub></td>
  </tr>
</table>

## Tecnologias

- [Expo SDK 58](https://expo.dev) / React Native 0.88 / React 19 / TypeScript 6
- [Expo Router](https://docs.expo.dev/router/introduction/) com rotas em `src/app` (abas customizadas + stack)
- [AsyncStorage](https://react-native-async-storage.github.io/async-storage/) para persistência local
- [react-native-svg](https://github.com/software-mansion/react-native-svg) para gráficos próprios (linha, barras, sparkline e anel de progresso)
- `expo-linear-gradient`, `expo-haptics` e `@expo/vector-icons` (Material Community Icons)
- Fontes **Space Grotesk** (títulos e números) e **Inter** (texto) via `@expo-google-fonts`
- **Electron** + **Electron Packager** para a versão desktop (Windows x64)
- **Neon** (Postgres + Neon Auth + Data API) para sincronização opcional por usuário
- Testes de domínio/dados com `node:test` executados via `tsx`

## Como rodar

Requisitos: Node.js 22+ e npm. Para rodar no celular, instale o app **Expo Go** (ou use um emulador Android/iOS).

```bash
# 1. Instalar dependências
npm install

# 2. Iniciar o servidor de desenvolvimento
npm start
```

Depois, leia o QR Code com o Expo Go ou pressione:

- `a` para abrir no emulador Android
- `i` para abrir no simulador iOS
- `w` para abrir no navegador

Ou use diretamente:

```bash
npm run android
npm run ios
npm run web
```

### No computador (app desktop)

O Evolua também roda como aplicativo desktop para Windows, usando o mesmo código da versão web dentro do Electron. Ele abre em uma janela própria (500 × 920, redimensionável, sem barra de navegador) e salva os dados localmente em `%APPDATA%\Evolua`.

**Executar o app já empacotado:**

```text
release\Evolua-win32-x64\Evolua.exe
```

Basta dar dois cliques (ou criar um atalho na área de trabalho). A pasta `release\Evolua-win32-x64` pode ser copiada para outro computador Windows x64 — o app funciona offline sem instalação.

**Rodar em modo desenvolvimento:**

```bash
npm run export:web   # garante a versão web atualizada em dist/
npm run desktop      # abre a janela do Electron
```

**Gerar o executável novamente** (após mudanças no código):

```bash
npm run desktop:package   # exporta a versão web e recria release/Evolua-win32-x64/Evolua.exe
```

Atalhos na janela: `F5` ou `Ctrl+R` recarrega, `F11` alterna tela cheia, `Ctrl` + `+`/`-`/`0` controla o zoom. O app desktop usa uma porta local fixa (`127.0.0.1:47823`) para servir os arquivos e manter os dados salvos entre execuções; apenas uma instância pode ficar aberta por vez.

### No celular Android (APK instalável)

Para usar o app na academia sem depender do computador, o projeto já está configurado para gerar um APK pelo [EAS Build](https://docs.expo.dev/build/introduction/) (`eas.json` + `android.package: com.evolua.app`):

```bash
npm install -g eas-cli
eas login
eas build -p android --profile preview
```

O perfil `preview` gera um **APK** instalável (não precisa publicar na Google Play). Ao terminar, baixe o `.apk` no celular e instale (o Android solicita permissão para “instalar aplicativos de fontes desconhecidas”). As URLs do Neon já são injetadas pelo `env` do `eas.json`, então o APK sai com a sincronização habilitada.

#### Atualizações automáticas pelo GitHub Releases
O app já vem com um atualizador integrado que consulta o último release público de `EXPO_PUBLIC_UPDATE_REPO` (definido em `.env` e `eas.json`, atualmente `Pedro-Queir0z/Dedotorado-evolua`):

1. No GitHub, crie um release com tag de versão (`v1.0.1`, `v1.0.2`...) e anexe o arquivo **`Evolua.apk`** (nome exato).
2. Ao abrir o app, ele compara a tag com a versão instalada; se houver uma mais nova, aparece um aviso na Início e em **Configurações → Atualizações** com as notas do release e o botão para baixar e instalar.
3. O download usa `expo-file-system` e a instalação abre o instalador do Android via `expo-sharing` (o Android exige a confirmação final de “Instalar”). O pacote e a assinatura são preservados, então **os dados e a conta não são perdidos**.
4. Para publicar uma atualização: aumente `expo.version` no `app.json`, rode `eas build -p android --profile preview` e crie a nova Release no GitHub com o APK e a tag correspondente. Também há o script `npm run release:apk` (com `GITHUB_TOKEN` de permissão `Contents: write`), que cria/atualiza a Release e anexa `release/Evolua-android.apk` em um comando:
   ```bash
   $env:GITHUB_TOKEN='seu-token'
   npm run release:apk -- v1.0.1 release/Evolua-android.apk "Notas da versão"
   ```

#### No iPhone e em qualquer navegador (PWA via GitHub Pages)
O projeto também gera uma **PWA** (`public/manifest.json`, `public/sw.js`, ícones 192/512 e metadados injetados no `dist/index.html`), com ícone próprio, modo tela cheia e **cache offline** após o primeiro carregamento. Assim dá para usar no iPhone sem App Store, com a **mesma conta e os mesmos dados do Android**.

Como o Expo Router usa caminhos absolutos (`/_expo/...`), o GitHub Pages precisa servir na **raiz** do domínio:
1. Crie o repositório público **`Pedro-Queir0z.github.io`** (user site) e envie o código do projeto para a branch `main` dele. O repositório `Dedotorado-evolua` continua sendo usado para os Releases do APK.
2. No repositório `Pedro-Queir0z.github.io`, vá em **Settings → Pages → Build and deployment → Source: GitHub Actions**.
3. O workflow [`.github/workflows/pages.yml`](.github/workflows/pages.yml) publica `dist/` automaticamente a cada push em `main` (também pode ser disparado manualmente em **Actions → Publicar Evolua (PWA) → Run workflow**).
4. No iPhone, abra **https://pedro-queir0z.github.io/** no Safari → **Compartilhar → Adicionar à Tela de Início**.
5. **Importante (login pelo site):** no Neon Console, vá em **Auth → Configuration → Domains** e adicione `https://pedro-queir0z.github.io` (com `https://`, sem barra final) como domínio confiável. Sem isso, o Neon Auth recusa cadastro/entrada daquele domínio com `INVALID_ORIGIN` e o navegador mostra “Load failed”. Domínios `localhost` já são liberados automaticamente.

> A PWA abre offline depois da primeira visita e sincroniza quando houver internet; não tem recursos nativos como vibração ou instalação de APK (as atualizações da própria PWA são publicadas pelo GitHub Pages).

#### Publicar tudo com um comando
`npm run publish:all` exporta a web+PWA, sincroniza o código nos repositórios `Pedro-Queir0z.github.io` e `Dedotorado-evolua`, gera o APK no EAS e baixa em `release/Evolua-android.apk` e na Área de Trabalho. Com `GITHUB_TOKEN` definido (permissão `Contents: write`), também publica o Release do APK automaticamente.

#### Automação completa no GitHub Actions (sem comandos locais)
Com os secrets `SYNC_TOKEN` e `EXPO_TOKEN` configurados, basta aumentar `expo.version` no `app.json` e enviar o código:
1. [`pages.yml`](.github/workflows/pages.yml) publica a PWA em `https://pedro-queir0z.github.io/`.
2. [`mirror.yml`](.github/workflows/mirror.yml) espelha `main` para `Dedotorado-evolua` (secret `SYNC_TOKEN`, token fine-grained só com `Contents: Read and write` naquele repositório).
3. [`release.yml`](.github/workflows/release.yml) (em `Dedotorado-evolua`) gera o APK no EAS (secret `EXPO_TOKEN`), baixa via [`ci-download-apk.mjs`](scripts/ci-download-apk.mjs) e cria a Release `v<versão>` com `Evolua.apk` usando o `GITHUB_TOKEN` nativo. Se a Release da versão já existir, o build é pulado.

Em pastas sem Git, use `EAS_NO_VCS=1` (PowerShell: `$env:EAS_NO_VCS='1'`) antes do comando `eas build`. Para testar rapidamente na mesma rede do PC, também funciona com o **Expo Go** via `npm start`, mas nesse modo o app depende do servidor do Expo estar ligado.

### Sincronização online (opcional, com Neon)

Para usar o mesmo histórico no celular e no computador, configure um projeto gratuito no [Neon](https://neon.tech) (plano Free, sem cartão, sem pausa por inatividade e com despertar automático):

1. Crie um projeto no console do Neon (região **São Paulo** se disponível; Postgres **18** ou anterior) e anote as duas URLs:
   - **Auth URL** (`Settings → Better Auth → Project Info`) — habilite **Better Auth / Neon Auth** e **Sign-up with Email**.
   - **Data API URL** (`Postgres database → Data API`) — habilite com **Use Neon Auth** e **Grant public schema access** marcados.
2. Copie `.env.example` para `.env` e preencha:
   ```env
   EXPO_PUBLIC_NEON_AUTH_URL=https://ep-xxxx.neonauth.../neondb/auth
   EXPO_PUBLIC_NEON_DATA_API_URL=https://ep-xxxx.apirest.../neondb/rest/v1
   ```
3. Rode **uma única vez** o script [`neon/migrations/001_init.sql`](neon/migrations/001_init.sql) no **SQL Editor** do Neon e clique em **Refresh schema cache** na página do Data API.
4. Para habilitar **Rank, seguidos e foguinho compartilhado**, rode também [`neon/migrations/002_social.sql`](neon/migrations/002_social.sql) no SQL Editor e clique em **Refresh schema cache** novamente. Sem essa migração, o foguinho e os pontos pessoais continuam funcionando offline, mas o ranking social informa que ainda não foi configurado.
5. Para sincronizar o **plano semanal** e o tipo de animação entre dispositivos, rode [`neon/migrations/003_weekly_plan.sql`](neon/migrations/003_weekly_plan.sql) no SQL Editor e clique em **Refresh schema cache**. Sem ela, o plano funciona localmente e o restante da sincronização continua normal.
4. Reinicie o Expo (`npm start` / `npm run web`) ou regenere o desktop (`npm run desktop:package`).

Sem `.env`, o app roda 100% local (sem tela de login). Com `.env`, a primeira tela permite **entrar/criar conta** ou **usar sem conta (só neste dispositivo)**.

**Como funciona:**
- Offline-first: treinos e cardios são gravados primeiro no AsyncStorage; depois são enviados ao Neon em segundo plano (ao salvar, ao abrir/voltar ao app ou pelo botão **Sincronizar agora**).
- Isolamento por usuário: regras de RLS no Postgres garantem que cada conta só acessa os próprios registros; a sessão fica no navegador/cookie ou no AsyncStorage do celular.
- Conflitos: cada registro tem `updatedAt`; vence a edição mais recente (last-write-wins). Exclusões usam tombstones (`deleted_at`) para propagar entre dispositivos.
- Ao entrar pela primeira vez em um aparelho que já tinha histórico local sem conta, esse histórico é migrado para a conta. Ao sair, os dados da conta são apagados daquele aparelho (permanecem na nuvem).
- A sincronização de `evolua_profiles` filtra sempre `user_id = usuário autenticado` (mesmo com a leitura pública habilitada para o Rank), e uma conta nova nasce com o próprio nome do cadastro — nunca herda o nome de outra conta.
- Em **Configurações** há o status, a última sincronização e a opção de **Exportar backup JSON**.

### Scripts disponíveis

| Script | Descrição |
| --- | --- |
| `npm start` | Inicia o Expo em modo desenvolvimento |
| `npm run android` / `npm run ios` / `npm run web` | Abre o app na plataforma escolhida |
| `npm run export:web` | Gera a versão web estática em `dist/` |
| `npm run desktop` | Abre o app desktop (Electron) usando `dist/` |
| `npm run desktop:package` | Exporta a versão web e gera o executável em `release/` |
| `npm run typecheck` | Verifica os tipos com `tsc --noEmit` |
| `npm test` | Roda os testes de domínio e dados (`tests/*.test.ts`) |

## Estrutura do projeto

```
src/
  app/                      Rotas (Expo Router)
    _layout.tsx             Providers (fontes, dados, toast, tema) e Stack
    (tabs)/                 Abas: index (Início), treinos, cardio, evolucao
    grupo/[id].tsx          Grupo muscular e seus exercícios
    exercicio/[id].tsx      Detalhe do exercício: gráfico, recordes e histórico
    cardio/[modality].tsx   Detalhe da modalidade de cardio
    configuracoes.tsx       Perfil, meta semanal, dados e sobre
    +not-found.tsx          Rota inexistente
  components/
    ui/                     Primitivos: AppText, AppButton, Card, Chip, Sheet,
                            ConfirmDialog, Toast, TextField, ProgressRing...
    charts/                 LineChart, BarChart, Sparkline (react-native-svg)
    sheets/                 LogWorkoutSheet, LogCardioSheet, ExerciseFormSheet
    Screen.tsx              Base das telas (safe area, largura máxima, header)
    AppTabBar.tsx           Barra de abas customizada
    CardioSessionCard.tsx   Card de sessão de cardio reutilizado nas listas
  data/
    catalog.ts              Grupos musculares, 35 exercícios, modalidades de cardio
    seed.ts                 Geração dos dados de demonstração (6 semanas)
  domain/                   Regras puras, sem React Native
    types.ts                Modelo de dados versionado
    dates.ts                Datas locais YYYY-MM-DD, semanas e rótulos
    format.ts               Formatação e parsing de números no padrão pt-BR
    metrics.ts              Volume, 1RM (Epley), recordes, séries semanais...
    ids.ts                  Geração de IDs
  store/
    storage.ts              Carga/salvamento no AsyncStorage + normalização + chaves por usuário
    GymProvider.tsx         Contexto com estado e ações CRUD
    AuthProvider.tsx        Conta online, modo local e migração de dados
    SyncProvider.tsx        Sincronização offline-first e status
    useAppUpdate.ts         Hook de verificação/instalação de atualizações
  services/
    neon.ts                 Cliente Neon Auth (e-mail/senha) + Data API
    updater.ts              Checagem de releases no GitHub + instalação de APK
  theme/index.ts            Cores, tipografia, espaçamentos e raios
  utils/
    haptics.ts              Feedback tátil (ignorado na web)
    backup.ts               Exportação de backup JSON
eas.json                      Perfis de build do EAS (APK Android + env do Neon)
neon/
  migrations/001_init.sql   Tabelas, RLS e permissões do Data API (executar 1x no Neon)
  migrations/002_social.sql Perfis públicos, seguidos e estatísticas de ranking (executar 1x)
  migrations/003_weekly_plan.sql Plano semanal e tipo de animação (executar 1x)
desktop/
  main.cjs                  Janela Electron + servidor local que serve dist/ (rotas SPA)
scripts/
  package-desktop.mjs       Empacotamento com Electron Packager (gera release/)
  patch-web.mjs             Injeta metadados PWA no dist/index.html
public/
  manifest.json             Manifesto PWA (nome, ícones, tela cheia)
  sw.js                     Service worker com cache offline
  icons/                    Ícones PWA 192 e 512
.github/
  workflows/pages.yml       Publica a PWA no GitHub Pages a cada push
  workflows/mirror.yml      Espelha o código no repo do APK
  workflows/release.yml     Gera APK no EAS e publica Release
tests/                      Testes com node:test (datas, formato, métricas, dados, sync)
assets/
  brand/                    Fontes SVG da marca (ícone, splash, favicon)
  images/                   Ícones e splash em PNG (e icon.ico para o desktop)
release/
  Evolua-win32-x64/         App desktop pronto para Windows x64 (gerado, fora do git)
```

## Modelo de dados

Todo o estado do app vive em um único objeto `AppData` serializável em JSON, salvo no AsyncStorage sob `@evolua/app-data/v1` (modo local) ou `@evolua/app-data/u/<userId>/v1` (conta online):

```ts
interface AppData {
  version: 1;
  profile: { name: string; weeklyGoal: number };
  groups: MuscleGroup[];
  exercises: Exercise[];
  strengthSessions: StrengthSession[];
  cardioSessions: CardioSession[];
  isDemo: boolean;
}
```

- **Datas** são salvas como chaves locais no formato `YYYY-MM-DD` (nunca como timestamp UTC), evitando o deslocamento de fuso que troca o dia do treino.
- **Versionamento**: `version` permite migrações futuras em `src/store/storage.ts` sem perder o histórico. A normalização ao carregar já descarta registros inválidos, garante o catálogo padrão de grupos/modalidades e completa campos ausentes.
- **Separação de camadas**: `src/domain` contém apenas funções puras (testáveis sem React Native); `src/store` concentra persistência e ações; `src/components` e `src/app` cuidam apenas de interface.
- **Exercícios do catálogo × personalizados**: os 35 exercícios padrão e os 8 grupos já vêm no estado inicial; exercícios criados pelo usuário recebem `isCustom: true`. Excluir um exercício remove em cascata os treinos dele.
- **Demonstração**: `isDemo` indica que o histórico atual é o de exemplo; ao registrar ou limpar, a flag fica `false` e o aviso de demo some da home.
- **Sincronização**: cada entidade sincronizável carrega `updatedAt` para resolução de conflitos por registro; exclusões ficam registradas como tombstones (`deleted_at` no Neon) até serem confirmadas. O estado de sincronização (cursor `server_updated_at` e tombstones pendentes) fica em `@evolua/sync/u/<userId>/v1`.

### Métricas principais (`src/domain/metrics.ts`)

- **Volume** de uma série = `peso × repetições`; volume do treino = soma das séries.
- **1RM estimado** pela fórmula de Epley: `peso × (1 + repetições / 30)`, usando a melhor série do treino.
- **Recorde de carga**: maior peso já registrado no exercício; **recorde de cardio**: maior distância na modalidade.
- **Séries semanais**: janelas móveis de 7 dias (usadas nos gráficos de evolução) e semana civil de segunda a domingo (usada na meta semanal e no anel de progresso).
- **Deltas**: variação de carga e de volume em relação ao treino anterior do mesmo exercício.

## Dados de demonstração

Na primeira abertura (sem nada salvo), o app usa `createDemoData()` para gerar 6 semanas de histórico relativo à data atual: treinos de musculação com progressão de cargas em diversos grupos, sessões de cardio nas quatro modalidades e alguns recordes recentes. Assim os gráficos, recordes e a meta semanal já aparecem preenchidos.

Em **Configurações → Dados e histórico**:
- **Limpar histórico** zera treinos e cardios mantendo perfil e exercícios personalizados.
- **Restaurar demo** recria o histórico de exemplo mantendo nome e meta semanal.

## Testes e qualidade

```bash
npm run typecheck   # TypeScript estrito
npm test            # 82 testes de domínio/dados (node:test + tsx)
```

Os testes cobrem manipulação de datas locais e rótulos relativos ("Hoje", "Ontem", "Amanhã"), formatação/parsing pt-BR, cálculos de volume, 1RM, recordes, séries semanais, comparação de períodos, resumo de histórico, geração do seed e normalização dos dados persistidos.

## Próximos passos (roadmap)

- Exportar/importar backup dos dados (JSON) e sincronização opcional em nuvem.
- Templates de treino (rotinas A/B/C) e agrupamento de séries por dia.
- Lembretes e notificações locais para manter a meta semanal.
- Medidas corporais e fotos de progresso.
- Mais idiomas e unidades (lb) — a camada de domínio já está isolada para isso.
- Testes de componente e E2E automatizados no repositório.

## Privacidade

O Evolua não envia dados para servidores próprios nem faz rastreamento. No modo local, tudo fica apenas no aparelho. Se você optar por criar uma conta, os dados são guardados no seu projeto Neon (com regras RLS que isolam cada usuário) e podem ser exportados a qualquer momento em **Configurações → Exportar backup**, além de poderem ser apagados do aparelho ao sair da conta. No Rank, só são compartilhados `@usuario`, pontos agregados e sequência — nunca suas séries ou treinos individuais.
